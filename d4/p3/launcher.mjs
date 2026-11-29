#!/usr/bin/env node
// Bounded launcher for the frozen D4-P3 six-run comparison.
//
// It is an orchestrator, not a review engine: both paths run the native OCR
// commands, and every model call crosses the existing bounded proxy. The launcher
// verifies the frozen identities, reserves each run's maximum liability in the
// shared batch ledger, starts the proxy with the run's ceilings, launches the
// native command, then settles the run against what the proxy charged.
//
// Offline (default): the proxy forwards to d4/p3/fake-upstream.mjs, so the whole
// path is exercised without a provider, a credential or a paid request.
// Live: requires --authorize-live, an OPENROUTER_API_KEY in the environment, and an
// explicit --ceiling-usd that matches the card. The launcher never prints the key.
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  APPROVED_CEILING_USD,
  INPUT_BODY_BYTES,
  INPUT_TOKEN_CEILING,
  MODEL,
  PATHS,
  PRICING,
  REASONING_EFFORT,
  RUN_MATRIX,
  SERVICE_TIER,
  batchAllocation,
  marginUsd,
  requestMaxUsd,
  runLiabilityUsd,
} from "./limits.mjs";
import { readState, releaseRun, reserveRun, settleRun, totals } from "./ledger.mjs";
import { assertProxyTarget, ModeError, proxyEnvironment, resolveMode, reviewRuleDocument } from "./mode.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RESEARCH_ROOT = path.resolve(HERE, "..", "..");
const PROXY = path.join(RESEARCH_ROOT, "synthetic", "tooling", "openrouter-bounded-proxy.mjs");

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const index = argv.indexOf(`--${name}`);
  return index === -1 ? fallback : argv[index + 1];
};
const has = (name) => argv.includes(`--${name}`);

const MANIFEST_PATH = path.resolve(flag("manifest", path.join(HERE, "manifest.json")));
const OUT_DIR = path.resolve(flag("out", path.join(HERE, "runs")));
const LEDGER_DIR = path.resolve(flag("ledger-dir", path.join(OUT_DIR, "ledger")));
const OCR_BIN = flag("ocr-bin", null);
const ONLY = flag("runs", null)?.split(",").map((value) => value.trim()).filter(Boolean) ?? null;
const DRY_RUN = has("dry-run");
const LIVE = has("live");
const AUTHORIZE_LIVE = has("authorize-live");
const CEILING = Number(flag("ceiling-usd", APPROVED_CEILING_USD));

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
const failures = [];
let mode;
try {
  mode = resolveMode({ live: LIVE, authorizeLive: AUTHORIZE_LIVE, env: process.env, manifest });
} catch (error) {
  if (!(error instanceof ModeError)) throw error;
  mode = null;
  failures.push({ code: error.code, detail: error.detail });
}
const log = (line) => process.stdout.write(`${line}\n`);

function fail(code, detail) {
  failures.push({ code, detail });
  log(`FAIL ${code}${detail ? ` ${JSON.stringify(detail)}` : ""}`);
}

function git(repo, ...rest) {
  const result = spawnSync("git", ["-C", repo, ...rest]);
  if (result.status !== 0) return null;
  return result.stdout.toString("utf8").trim();
}

function spawnSync(command, args) {
  // Small synchronous git wrapper: the launcher verifies before it starts anything.
  const { execFileSync } = require("node:child_process");
  try {
    return { status: 0, stdout: execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) };
  } catch (error) {
    return { status: error.status ?? 1, stdout: error.stdout ?? "" };
  }
}
const { createRequire } = await import("node:module");
const require = createRequire(import.meta.url);

const sha256 = (buffer) => crypto.createHash("sha256").update(buffer).digest("hex");

// ---- 1. frozen identity verification --------------------------------------
function verifyIdentities() {
  const ocr = manifest.repositories.ocr;
  const head = git(ocr.path, "rev-parse", "HEAD");
  // The frozen baseline must be HEAD or an ancestor of it: the P0 integration adds
  // commits, but it may not rewrite or silently advance past the qualified state.
  // An unrelated HEAD (a different branch checked out by mistake) is refused.
  if (head !== ocr.commit && git(ocr.path, "merge-base", "--is-ancestor", ocr.commit, head) === null) {
    fail("ocr_commit_mismatch", { expected: ocr.commit, actual: head });
  }
  // A live run must run the reviewed integration commit, not merely its baseline.
  if (ocr.qualification_commit && head !== ocr.qualification_commit) {
    fail("ocr_qualification_commit_mismatch", { expected: ocr.qualification_commit, actual: head });
  }
  // A live run must start from a committed state; offline qualification may carry
  // the integration changes and records their diff digest instead.
  if (LIVE || has("require-clean")) {
    const dirty = git(ocr.path, "status", "--porcelain");
    if (dirty !== "") fail("ocr_worktree_dirty", { dirty: dirty.split("\n").slice(0, 5) });
  }

  const research = manifest.repositories.research;
  const researchHead = git(research.path, "rev-parse", "HEAD");
  // Evidence commits advance this branch; the declared commit must remain an
  // ancestor so the launcher cannot run from a rewritten or unrelated checkout.
  if (
    manifest.repositories.research.commit &&
    researchHead !== manifest.repositories.research.commit &&
    git(research.path, "merge-base", "--is-ancestor", manifest.repositories.research.commit, researchHead) === null
  ) {
    fail("research_commit_mismatch", { expected: manifest.repositories.research.commit, actual: researchHead });
  }

  for (const [id, candidate] of Object.entries(manifest.candidates)) {
    for (const ref of [candidate.base, candidate.head]) {
      if (git(candidate.repo, "cat-file", "-e", `${ref}^{commit}`) === null) fail("candidate_ref_missing", { candidate: id, ref });
    }
    const changed = (git(candidate.repo, "diff", "--name-only", candidate.base, candidate.head) ?? "")
      .split("\n")
      .filter(Boolean)
      .sort();
    const declared = [...candidate.paths].sort();
    if (JSON.stringify(changed) !== JSON.stringify(declared)) {
      fail("candidate_paths_mismatch", { candidate: id, changed, declared });
    }
  }

  const taskBytes = fs.readFileSync(manifest.owner_task.path);
  const task = JSON.parse(taskBytes.toString("utf8"));
  const digest = sha256(Buffer.from(task.owner_text.trim(), "utf8"));
  if (task.id !== "d4-p2b-quota-rollover") fail("owner_task_identity", { id: task.id });
  return { task, digest, ocrHead: head };
}

// ---- 2. run command lines --------------------------------------------------
function requirementsCommand({ run, candidate, worktree, task, runDir, proxyUrl, token }) {
  const args = [
    "requirements",
    "--repo", worktree,
    "--base", candidate.base,
    "--head", candidate.head,
    "--max-requests", String(PATHS.R.requests),
    "--out", path.join(runDir, "requirements"),
    "--live",
    "--llm-url", `${proxyUrl}/responses`,
    "--llm-token", token,
    "--model", MODEL,
    "--llm-protocol", "openai-responses",
    "--max-completion-tokens", String(PATHS.R.outputTokens),
    "--run-label", run,
  ];
  // Authorized inventory is not the changed-file set: the investigation may read
  // relevant unchanged sources on both pinned revisions, subject to the native
  // allowlist and its hard exclusions. Identity of the change stays separate.
  for (const sourcePath of candidate.sources ?? candidate.paths) args.push("--candidate", sourcePath);
  // The frozen task document carries the owner's own words and the structured
  // interpretation (clauses, optionality, ambiguity, provenance) in one seam.
  args.push("--task-file", manifest.owner_task.path);
  return args;
}

function reviewCommand({ candidate, runDir, rulePath }) {
  // Analysis is deliberately absent: the accepted comparator is the ordinary
  // Review pipeline only. The owner task and accepted contracts reach the prompt
  // through the supported system-rule document, not through a requirements schema.
  return [
    "review",
    "--from", candidate.base,
    "--to", candidate.head,
    "--rule", rulePath,
    "--format", "json",
    "--output", path.join(runDir, "review.json"),
    "--timeout", "10",
    "--concurrency", "1",
  ];
}

function childEnv({ proxyUrl, token }) {
  const env = { ...process.env };
  // The experiment child must not hold any provider credential: the proxy is the
  // only component with one, and a direct call is impossible without a key.
  for (const key of ["OPENROUTER_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "OCR_LLM_EXTRA_HEADERS"]) delete env[key];
  env.OCR_LLM_URL = `${proxyUrl}/responses`;
  env.OCR_LLM_TOKEN = token;
  env.OCR_LLM_MODEL = MODEL;
  env.OCR_LLM_PROTOCOL = "openai-responses";
  env.OCR_LLM_TIMEOUT = "150";
  env.HOME = path.join(OUT_DIR, "home");
  return env;
}

// ---- 3. process helpers ----------------------------------------------------
function start(command, args, { env = process.env, logPath, cwd } = {}) {
  const out = fs.openSync(logPath, "a");
  const child = spawn(command, args, { env, cwd, stdio: ["ignore", out, out] });
  fs.closeSync(out);
  return child;
}

async function waitForHttp(url, { timeoutMs = 10_000 } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { method: "GET" });
      if (response.status > 0) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
}

function readPort(logPath, pattern) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    if (fs.existsSync(logPath)) {
      const match = fs.readFileSync(logPath, "utf8").match(pattern);
      if (match) return Number(match[1]);
    }
    const until = Date.now() + 50;
    while (Date.now() < until) {
      /* spin */
    }
  }
  return null;
}

function runToCompletion(child) {
  return new Promise((resolve) => {
    child.on("exit", (code, signal) => resolve({ code, signal }));
  });
}

// ---- 4. one run ------------------------------------------------------------
async function executeRun(entry, context) {
  const { task, taskDigest } = context;
  const candidate = manifest.candidates[entry.candidate];
  const pathKey = entry.path;
  const conf = PATHS[pathKey];
  const runDir = path.join(OUT_DIR, entry.run);
  fs.mkdirSync(runDir, { recursive: true });

  const reservation = reserveRun({ dir: LEDGER_DIR, run: entry.run });
  if (!reservation.admitted) {
    log(`STOP ${entry.run}: ${reservation.reason}`);
    return { run: entry.run, status: "refused", reason: reservation.reason };
  }

  const worktree = path.join(OUT_DIR, "worktrees", entry.run);
  fs.rmSync(worktree, { recursive: true, force: true });
  git(candidate.repo, "worktree", "prune");
  fs.mkdirSync(path.dirname(worktree), { recursive: true });
  if (git(candidate.repo, "worktree", "add", "--detach", worktree, candidate.head) === null) {
    fail("worktree_add_failed", { run: entry.run });
    releaseRun({ dir: LEDGER_DIR, run: entry.run, evidence: `worktree_add_failed before the proxy started; no request forwarded` });
    return { run: entry.run, status: "error", reason: "worktree_add_failed" };
  }

  const fakeLog = path.join(runDir, "fake-upstream.log");
  const proxyLog = path.join(runDir, "proxy.log");
  const proxyLedger = path.join(runDir, "proxy-ledger.jsonl");
  const receipts = path.join(runDir, "upstream-receipts.jsonl");
  const scriptPath = path.join(runDir, "script.json");
  fs.writeFileSync(scriptPath, JSON.stringify(require("./script.js").scriptFor(pathKey), null, 2));

  // The fake upstream exists only in offline mode. Live mode never starts it, so a
  // live run cannot be answered by a script no matter what the receipt says.
  let fake = null;
  let fakePort = null;
  if (mode.useFake) {
    fake = start(process.execPath, [
      path.join(HERE, "fake-upstream.mjs"),
      "--port", "0",
      "--script", scriptPath,
      "--receipts", receipts,
      "--capture", path.join(runDir, "model-requests"),
      "--model", MODEL,
    ], { logPath: fakeLog });
    fakePort = readPort(fakeLog, /127\.0\.0\.1:(\d+)/);
    if (fakePort === null) {
      fake.kill("SIGTERM");
      fail("fake_upstream_not_ready", { run: entry.run });
      releaseRun({ dir: LEDGER_DIR, run: entry.run, evidence: `fake_upstream_not_ready; the proxy never started` });
      return { run: entry.run, status: "error", reason: "fake_upstream_not_ready" };
    }
  }
  const upstream = mode.useFake ? `http://127.0.0.1:${fakePort}` : mode.upstream;
  try {
    assertProxyTarget({ resolved: mode, upstream });
  } catch (error) {
    if (fake) fake.kill("SIGTERM");
    fail("mode_dispatch_invalid", { run: entry.run, code: error.code, detail: error.detail });
    releaseRun({ dir: LEDGER_DIR, run: entry.run, evidence: `mode_dispatch_invalid (${error.code}); nothing dispatched` });
    return { run: entry.run, status: "error", reason: error.code };
  }

  const proxyArgs = [
    PROXY,
    "--port", "0",
    "--ledger-replay",
    "--reserve-records",
    "--inject-profile",
    "--stage", entry.run,
    "--ledger", proxyLedger,
    "--max-requests", String(conf.requests),
    "--max-input-tokens", String(conf.requests * INPUT_TOKEN_CEILING),
    "--max-output-tokens", String(conf.requests * conf.outputTokens),
    "--request-input-tokens", String(INPUT_TOKEN_CEILING),
    "--request-input-bytes", String(INPUT_BODY_BYTES),
    "--request-output-tokens", String(conf.outputTokens),
    "--input-enforcement", "bytes",
    "--model", MODEL,
    "--service-tier", SERVICE_TIER,
    "--effort", REASONING_EFFORT,
    "--request-timeout-ms", "150000",
    "--upstream", upstream,
  ];
  if (mode.allowInsecureUpstream) proxyArgs.push("--allow-insecure-upstream");
  // The proxy is the only component holding a provider credential, and offline it
  // holds none: the environment is rebuilt, never inherited wholesale.
  const proxyEnv = proxyEnvironment({ mode: mode.mode, env: process.env, home: path.join(OUT_DIR, "home") });
  const proxy = start(process.execPath, proxyArgs, { env: proxyEnv, logPath: proxyLog });
  const proxyPort = readPort(proxyLog, /127\.0\.0\.1:(\d+)/);
  if (proxyPort === null) {
    proxy.kill("SIGTERM");
    if (fake) fake.kill("SIGTERM");
    fail("proxy_not_ready", { run: entry.run });
    releaseRun({ dir: LEDGER_DIR, run: entry.run, evidence: `proxy_not_ready; no listener was bound, so no request could be forwarded` });
    return { run: entry.run, status: "error", reason: "proxy_not_ready" };
  }
  fs.writeFileSync(path.join(runDir, "dispatch.json"), JSON.stringify({
    mode: mode.mode,
    dispatch: mode.dispatch,
    proxy_upstream: upstream,
    fake_upstream_used: mode.useFake,
    allow_insecure_upstream: mode.allowInsecureUpstream,
    proxy_credential_source: mode.credential.source,
    provider_credential_in_proxy: mode.credential.present,
    credential_in_native_child: false,
    model: MODEL,
    reasoning_effort: REASONING_EFFORT,
    endpoint_path: manifest.model.endpoint_path,
  }, null, 2));
  const proxyUrl = `http://127.0.0.1:${proxyPort}`;
  const token = `p3-run-${entry.run.toLowerCase()}-capability`;

  const rulePath = path.join(runDir, "review-rules.json");
  if (pathKey === "O") {
    fs.writeFileSync(rulePath, JSON.stringify(reviewRuleDocument({
      ownerText: task.owner_text,
      contracts: task.base_contracts ?? [],
    }), null, 2));
  }
  const commandArgs =
    pathKey === "R"
      ? requirementsCommand({ run: entry.run, candidate, worktree, task, runDir, proxyUrl, token })
      : reviewCommand({ candidate, runDir, rulePath });
  const commandLine = [OCR_BIN, ...commandArgs].join(" ");
  fs.writeFileSync(path.join(runDir, "command.txt"), `${commandLine}\n`);
  fs.writeFileSync(path.join(runDir, "environment.json"), JSON.stringify({
    OCR_LLM_URL: `${proxyUrl}/responses`,
    OCR_LLM_MODEL: MODEL,
    OCR_LLM_PROTOCOL: "openai-responses",
    mode: mode.mode,
    provider_credential_present: false,
    provider_credential_in_proxy: mode.credential.present,
  }, null, 2));

  const started = Date.now();
  const child = start(OCR_BIN, commandArgs, { env: childEnv({ proxyUrl, token }), logPath: path.join(runDir, "run.log"), cwd: worktree });
  const outcome = await runToCompletion(child);
  const elapsedMs = Date.now() - started;
  proxy.kill("SIGTERM");
  if (fake) fake.kill("SIGTERM");

  const proxyRecords = fs.existsSync(proxyLedger)
    ? fs.readFileSync(proxyLedger, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line))
    : [];
  const forwarded = proxyRecords.filter((record) => record.decision === "forwarded");
  const refused = proxyRecords.filter((record) => record.decision === "refused");
  const chargedInput = forwarded.reduce((sum, record) => sum + Number(record.chargedInputTokens ?? 0), 0);
  const chargedOutput = forwarded.reduce((sum, record) => sum + Number(record.chargedOutputTokens ?? 0), 0);
  const chargedUsd = Number(
    ((chargedInput * PRICING.inputPerMillion + chargedOutput * PRICING.outputPerMillion) / 1_000_000).toFixed(8),
  );
  const halted = proxyRecords.find((record) => record.halted)?.halted ?? null;

  // The run reservation is settled once, against the proxy's charged totals.
  const unresolved = forwarded.some((record) => !record.usagePresent) || halted !== null;
  let settlement = null;
  try {
    settlement = settleRun({
      dir: LEDGER_DIR,
      run: entry.run,
      outcome: unresolved ? "unresolved" : "settled",
      chargedUsd,
      detail: { forwarded: forwarded.length, refused: refused.length, halted, chargedInput, chargedOutput },
    });
  } catch (error) {
    fail("run_settlement_failed", { run: entry.run, code: error.code ?? error.message });
  }

  // The Requirements artifact reports its own outcome; a request-budget stop is a
  // partial result, not a failure and not a completion.
  const requirementsResult = path.join(runDir, "requirements", "result.json");
  const requirementsStatus = fs.existsSync(requirementsResult)
    ? JSON.parse(fs.readFileSync(requirementsResult, "utf8"))
    : null;
  const nativePartial = requirementsStatus !== null && requirementsStatus.status !== "completed";

  const receipt = {
    schema: "d4-p3.run-receipt/v1",
    run: entry.run,
    path: pathKey,
    candidate: entry.candidate,
    candidate_base: candidate.base,
    candidate_head: candidate.head,
    owner_task_sha256: taskDigest,
    model: MODEL,
    reasoning_effort: REASONING_EFFORT,
    mode: mode.mode,
    dispatch: { ...mode.dispatch, upstream: upstream, fake_upstream_used: mode.useFake },
    credential: { in_proxy: mode.credential.present, source: mode.credential.source, in_native_child: false },
    context: {
      owner_text_chars: task.owner_text.trim().length,
      requirements: task.requirements.length,
      authorized_sources: (candidate.sources ?? candidate.paths).length,
      changed_paths: candidate.paths.length,
      binary: OCR_BIN,
    },
    proxies: { requests_admitted: forwarded.length, refusals: refused.map((record) => record.code), halted },
    charged: { input_tokens: chargedInput, output_tokens: chargedOutput, usd: chargedUsd },
    envelope: {
      requests: conf.requests,
      input_token_ceiling: INPUT_TOKEN_CEILING,
      output_token_ceiling: conf.outputTokens,
      reserved_usd: runLiabilityUsd(pathKey),
      per_request_max_usd: requestMaxUsd({ inputTokens: INPUT_TOKEN_CEILING, outputTokens: conf.outputTokens }),
    },
    native: {
      exit_code: outcome.code,
      signal: outcome.signal,
      elapsed_ms: elapsedMs,
      command: commandLine,
      requirements_status: requirementsStatus?.status ?? null,
      requirements_stop_cause: requirementsStatus?.stop_cause ?? null,
      requirements_requests: requirementsStatus?.requests ?? null,
      requirements_max_requests: requirementsStatus?.max_requests ?? null,
    },
    status: outcome.code === 0 ? (unresolved || nativePartial ? "partial" : "complete") : "failed",
    partial: outcome.code !== 0 || unresolved || nativePartial,
    receipt_paths: { proxy_ledger: proxyLedger, upstream_receipts: receipts, run_log: path.join(runDir, "run.log") },
    settled: Boolean(settlement),
  };
  fs.writeFileSync(path.join(runDir, "receipt.json"), `${JSON.stringify(receipt, null, 2)}\n`);
  log(`RUN ${entry.run} exit=${outcome.code} forwarded=${forwarded.length} usd=${chargedUsd} status=${receipt.status}`);
  return receipt;
}

// ---- 5. main ---------------------------------------------------------------
const identity = verifyIdentities();
if (failures.length > 0) {
  log(`IDENTITY_FAILURES ${JSON.stringify(failures)}`);
  process.exit(2);
}
const allocation = batchAllocation();
log(`model=${MODEL} effort=${REASONING_EFFORT} transport=${manifest.model.protocol}->${manifest.model.endpoint_path}`);
log(`allocation requests=${allocation.requests} input_tokens=${allocation.inputTokens} output_tokens=${allocation.outputTokens} usd=${allocation.usd} margin=${marginUsd(allocation)}`);
log(`mode=${mode.mode} dispatch=${mode.dispatch.kind} fake_upstream=${mode.useFake} proxy_credential=${mode.credential.source}`);
if (allocation.usd > CEILING) {
  fail("allocation_exceeds_ceiling", { allocationUsd: allocation.usd, ceilingUsd: CEILING });
  process.exit(2);
}
if (DRY_RUN) {
  log(`DRY_RUN ok owner_task_sha256=${identity.digest}`);
  process.exit(0);
}
if (!OCR_BIN) {
  fail("ocr_bin_required", { hint: "pass --ocr-bin <path to a built ocr binary>" });
  process.exit(2);
}

fs.mkdirSync(LEDGER_DIR, { recursive: true });
fs.mkdirSync(path.join(OUT_DIR, "home", ".opencodereview"), { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, "home", ".opencodereview", "config.json"), JSON.stringify({
  provider: "p3-proxy",
  telemetry: { enabled: false },
  custom_providers: {
    "p3-proxy": {
      protocol: manifest.model.protocol,
      url: "http://127.0.0.1:0",
      api_key: "Bearer p3-loopback-capability",
      model: MODEL,
      timeout_sec: 150,
      extra_body: { service_tier: SERVICE_TIER, reasoning: { effort: REASONING_EFFORT } },
    },
  },
}, null, 2));

const selected = manifest.runs.filter((entry) => (ONLY ? ONLY.includes(entry.run) : true));
const receipts = [];
for (const entry of selected) {
  const state = readState(LEDGER_DIR);
  if (state.corrupt) {
    fail("ledger_corrupt", { corrupt: state.corrupt });
    break;
  }
  if (totals(state).overrunUsd > 0) {
    log(`STOP recorded overrun ${totals(state).overrunUsd}; the batch ceiling was exceeded and no further dispatch is allowed`);
    break;
  }
  if (totals(state).unresolvedUsd > 0) {
    log(`STOP unresolved liability ${totals(state).unresolvedUsd}; reconcile before continuing`);
    break;
  }
  const receipt = await executeRun(entry, identity);
  receipts.push(receipt);
  if (receipt.status === "refused" || receipt.refused === true) break;
  if (receipt.proxies?.halted) {
    log(`STOP after ${entry.run}: proxy halted (${receipt.proxies.halted}); no further run starts`);
    break;
  }
}

const result = {
  schema: "d4-p3.result-manifest/v1",
  generated_at: new Date().toISOString(),
  manifest: MANIFEST_PATH,
  identity: {
    ocr_commit: git(manifest.repositories.ocr.path, "rev-parse", "HEAD"),
    research_commit: git(manifest.repositories.research.path, "rev-parse", "HEAD"),
    owner_task_sha256: identity.digest,
  },
  allocation,
  approved_ceiling_usd: APPROVED_CEILING_USD,
  ledger: totals(readState(LEDGER_DIR)),
  runs: receipts,
  live: LIVE,
  mode: mode.mode,
  dispatch: mode.dispatch,
  fake_upstream_used: mode.useFake,
  credential_in_proxy: mode.credential.present,
};
fs.writeFileSync(path.join(OUT_DIR, "result-manifest.json"), `${JSON.stringify(result, null, 2)}\n`);
log(`RESULT ${JSON.stringify({ runs: receipts.length, ledger: result.ledger })}`);
