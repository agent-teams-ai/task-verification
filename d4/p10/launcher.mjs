#!/usr/bin/env node
// D4-P10 bounded launcher.
//
// It is the P5 launcher's contract with three changes, all recorded in
// d4/p10/design-v2.json: the run matrix comes from design-v2 (three arms, matched
// pairs), the binary must match a signed-off attestation receipt before dispatch,
// and a --qualification mode lets the unmodified proxy forward to the committed
// fake upstream without a provider credential.
//
// Nothing here prices, admits or counts a request: that stays in
// synthetic/tooling/openrouter-bounded-proxy.mjs, which is reused unchanged.
//
// Usage:
//   node d4/p10/launcher.mjs --arm after --qualification --out d4/p10/runs/qual-after
//   node d4/p10/launcher.mjs --arm after --live --authorize-live --ceiling-usd 8.20
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { scriptFor } from "../p3/script.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const PROXY = path.join(ROOT, "synthetic", "tooling", "openrouter-bounded-proxy.mjs");
const FAKE_UPSTREAM = path.join(ROOT, "d4", "p3", "fake-upstream.mjs");
const DESIGN = path.join(HERE, "design-v2.json");

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const index = argv.indexOf(`--${name}`);
  return index === -1 ? fallback : argv[index + 1];
};
const has = (name) => argv.includes(`--${name}`);

const design = JSON.parse(fs.readFileSync(DESIGN, "utf8"));
const candidates = JSON.parse(fs.readFileSync(path.join(HERE, "candidates.json"), "utf8")).candidates;
const p5 = JSON.parse(fs.readFileSync(path.join(ROOT, "d4", "p5", "manifest.json"), "utf8"));

const ARM = flag("arm", null);
const OUT_DIR = path.resolve(flag("out", path.join(HERE, "runs", ARM ?? "unset")));
const ONLY = flag("runs")?.split(",").map((v) => v.trim()).filter(Boolean) ?? null;
const PHASE = flag("phase", "primary");
const QUALIFICATION = has("qualification");
const PREFLIGHT = has("preflight");
const LIVE = has("live");
const AUTHORIZE_LIVE = has("authorize-live");
const CEILING_USD = Number(flag("ceiling-usd", String(design.budget.batch_ceiling_usd)));
const SENTINEL = "p10-qualification-sentinel-not-a-credential";

const log = (line) => process.stdout.write(`${line}\n`);

if (!ARM) throw new Error("--arm is required");
if (!design.arms.some((a) => a.arm === ARM)) throw new Error(`unknown arm: ${ARM}`);

function sha256(file) {
  return "sha256:" + crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function git(repo, ...args) {
  const result = spawnSync("git", ["-C", repo, ...args], { maxBuffer: 64 * 1024 * 1024 });
  if (result.error || result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr?.toString() ?? result.error}`);
  }
  return result.stdout.toString("utf8").trim();
}

function run(command, args, { env = process.env, logPath, cwd } = {}) {
  const out = fs.openSync(logPath, "a");
  const child = spawn(command, args, { env, cwd, stdio: ["ignore", out, out] });
  fs.closeSync(out);
  return child;
}

function exited(child) {
  return new Promise((resolve) => child.on("exit", (code, signal) => resolve({ code, signal })));
}

async function readPort(logPath, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (fs.existsSync(logPath)) {
      const match = fs.readFileSync(logPath, "utf8").match(/127\.0\.0\.1:(\d+)/);
      if (match) return Number(match[1]);
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  return null;
}

// ---- B3: the binary is refused unless an attestation receipt matches it -------
function attestedBinary() {
  const receiptPath = path.join(HERE, "binaries", `${ARM}.json`);
  if (!fs.existsSync(receiptPath)) {
    throw new Error(`no attestation receipt for arm ${ARM}: ${path.relative(ROOT, receiptPath)}`);
  }
  const receipt = JSON.parse(fs.readFileSync(receiptPath, "utf8"));
  for (const build of receipt.builds ?? []) {
    if (build.reproducible !== true) throw new Error(`arm ${ARM} build is not reproducible: ${build.binary}`);
  }
  const dir = process.env.RuntimeDir; // unused; keeps the check explicit
  void dir;
  const found = (receipt.builds ?? []).map((b) => path.resolve(ROOT, b.path))
    .find((p) => fs.existsSync(p) && sha256(p) === receipt.binary_sha256);
  if (!found) {
    throw new Error(`arm ${ARM}: no built binary matches receipt ${receipt.binary_sha256}`);
  }
  return { path: found, receipt };
}

// ---- environment -------------------------------------------------------------
function childEnv({ proxyUrl, token }) {
  const env = { ...process.env };
  for (const key of [
    "OPENROUTER_API_KEY", "OPENROUTER_BASE_URL", "OPENAI_API_KEY", "ANTHROPIC_API_KEY",
    "OPENROUTER_KEY", "OPENROUTER_API", "OCR_LLM_EXTRA_HEADERS",
  ]) delete env[key];
  env.OCR_LLM_URL = `${proxyUrl}/responses`;
  env.OCR_LLM_TOKEN = token;
  env.OCR_LLM_MODEL = p5.model.id;
  env.OCR_LLM_PROTOCOL = "openai-responses";
  env.OCR_LLM_TIMEOUT = "150";
  env.HOME = path.join(OUT_DIR, "home");
  return env;
}

function proxyEnv() {
  // Qualification uses a synthetic sentinel because the proxy refuses to start
  // without a value; it is never a real credential and never leaves this process.
  const env = { ...process.env, OPENROUTER_BASE_URL: "" };
  if (QUALIFICATION) env.OPENROUTER_API_KEY = SENTINEL;
  return env;
}

// One place builds the proxy command line, so --preflight reports exactly what a
// dispatch would run and cannot drift from the code path that runs it.
function proxyArgsFor({ entry, proxyLedger }) {
  const proxyArgs = [
    PROXY,
    "--port", "0",
    "--ledger-replay",
    "--reserve-records",
    "--inject-profile",
    "--stage", entry.run,
    "--ledger", proxyLedger,
    "--max-requests", String(entry.requests),
    "--max-input-tokens", String(entry.requests * design.budget.enforced_caps.request_input_tokens),
    "--max-output-tokens", String(entry.requests * design.budget.enforced_caps.request_output_tokens),
    "--request-input-tokens", String(design.budget.enforced_caps.request_input_tokens),
    "--request-input-bytes", String(design.budget.enforced_caps.request_input_bytes),
    "--request-output-tokens", String(design.budget.enforced_caps.request_output_tokens),
    "--input-enforcement", "bytes",
    "--model", p5.model.id,
    "--service-tier", p5.model.serviceTier ?? "default",
    "--effort", p5.model.reasoningEffort ?? "medium",
    "--request-timeout-ms", "150000",
  ];
  let fakeSpec = null;
  if (QUALIFICATION) {
    const runDir = path.join(OUT_DIR, entry.run);
    fs.mkdirSync(runDir, { recursive: true });
    const scriptPath = path.join(runDir, "fake-script.json");
    fs.writeFileSync(scriptPath, JSON.stringify(scriptFor(entry.kind), null, 2));
    fakeSpec = {
      args: [
        "--port", "0",
        "--scenario", "normal",
        "--script", scriptPath,
        "--receipts", path.join(runDir, "upstream-receipts.jsonl"),
        "--capture", path.join(runDir, "model-requests"),
        "--model", p5.model.id,
      ],
    };
  } else {
    // Live shape: the only upstream is the provider origin, and the insecure-upstream
    // escape hatch is never added on this path.
    proxyArgs.push("--upstream", (process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1").replace(/\/+$/, ""));
  }
  return { proxyArgs, fakeSpec };
}

function reservationFor(entry) {
  return entry.requests === 16 ? design.budget.run_reservation_usd.fixture16 : design.budget.run_reservation_usd.real24;
}

function spentUsd() {
  if (!fs.existsSync(OUT_DIR)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(OUT_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const receipt = path.join(OUT_DIR, entry.name, "receipt.json");
    if (!fs.existsSync(receipt)) continue;
    total += Number(JSON.parse(fs.readFileSync(receipt, "utf8")).charged?.usd ?? 0);
  }
  return Number(total.toFixed(8));
}

// ---- arguments ---------------------------------------------------------------
function requirementsArgs({ entry, candidate, worktree, runDir, proxyUrl, token, taskPath }) {
  const args = [
    "requirements",
    "--repo", worktree,
    "--base", candidate.base,
    "--head", candidate.head,
    "--max-requests", String(entry.requests),
    "--out", path.join(runDir, "requirements"),
    "--live",
    "--llm-url", `${proxyUrl}/responses`,
    "--llm-token", token,
    "--model", p5.model.id,
    "--llm-protocol", "openai-responses",
    "--max-completion-tokens", String(design.budget.enforced_caps.request_output_tokens),
    "--run-label", entry.run,
    "--task-file", taskPath,
  ];
  for (const source of candidate.authorized[entry.access]) args.push("--candidate", source);
  return args;
}

const TASKS = { quota: p5.tasks.quota, real: p5.tasks.real };

async function execute(entry, binary) {
  const candidate = candidates[entry.candidate];
  const taskPath = path.resolve(ROOT, candidate.task ?? TASKS[entry.project]);
  const runDir = path.join(OUT_DIR, entry.run);
  fs.mkdirSync(runDir, { recursive: true });

  const worktree = path.join(OUT_DIR, "worktrees", entry.run);
  fs.rmSync(worktree, { recursive: true, force: true });
  git(candidate.repo, "worktree", "prune");
  fs.mkdirSync(path.dirname(worktree), { recursive: true });
  git(candidate.repo, "worktree", "add", "--detach", worktree, candidate.head);

  const proxyLog = path.join(runDir, "proxy.log");
  const proxyLedger = path.join(runDir, "proxy-ledger.jsonl");
  const token = `p10-${entry.run.toLowerCase()}-capability`;

  const { proxyArgs, fakeSpec } = proxyArgsFor({ entry, proxyLedger });
  if (PREFLIGHT) {
    // Prints the exact live dispatch shape without starting anything: the endpoint,
    // the absence of a fake upstream, and the keys the child will and will not see.
    const env = childEnv({ proxyUrl: "http://127.0.0.1:PORT", token });
    const report = {
      schema: "d4-p10.preflight/v1",
      run: entry.run,
      arm: ARM,
      binary: { path: binary.path, sha256: binary.receipt.binary_sha256 },
      mode: QUALIFICATION ? "qualification" : "live",
      provider_upstream: proxyArgs[proxyArgs.indexOf("--upstream") + 1] ?? null,
      allow_insecure_upstream: proxyArgs.includes("--allow-insecure-upstream"),
      fake_upstream_configured: fakeSpec !== null,
      proxy_command: [process.execPath, PROXY, ...proxyArgs].join(" "),
      child_env: {
        set: ["OCR_LLM_URL", "OCR_LLM_TOKEN", "OCR_LLM_MODEL", "OCR_LLM_PROTOCOL", "OCR_LLM_TIMEOUT", "HOME"],
        removed: ["OPENROUTER_API_KEY", "OPENROUTER_BASE_URL", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "OPENROUTER_KEY", "OPENROUTER_API", "OCR_LLM_EXTRA_HEADERS"],
        provider_credential_present: ["OPENROUTER_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "OPENROUTER_KEY", "OPENROUTER_API"].some((k) => env[k] !== undefined),
        llm_url: env.OCR_LLM_URL,
      },
      envelope: {
        requests: entry.requests,
        request_input_bytes: design.budget.enforced_caps.request_input_bytes,
        request_output_tokens: design.budget.enforced_caps.request_output_tokens,
        reserved_usd: reservationFor(entry),
        ledger_replay: proxyArgs.includes("--ledger-replay"),
        reserve_records: proxyArgs.includes("--reserve-records"),
      },
      task: { path: candidate.task ?? TASKS[entry.project], digest: sha256(taskPath) },
      candidate: { base: candidate.base, head: candidate.head },
      authorized_sources: candidate.authorized[entry.access].length,
    };
    log(JSON.stringify(report, null, 2));
    return { run: entry.run, status: "preflight", report };
  }

  const proxyArgsFinal = proxyArgs;
  let fake = null;
  if (fakeSpec !== null) {
    const fakeLog = path.join(runDir, "fake-upstream.log");
    fake = run(process.execPath, [FAKE_UPSTREAM, ...fakeSpec.args], { logPath: fakeLog, env: process.env });
    const fakePort = await readPort(fakeLog);
    if (fakePort === null) throw new Error(`${entry.run}: fake upstream did not bind`);
    proxyArgsFinal.push("--upstream", `http://127.0.0.1:${fakePort}`, "--allow-insecure-upstream");
  }

  const proxy = run(process.execPath, proxyArgsFinal, { logPath: proxyLog, env: proxyEnv() });
  const port = await readPort(proxyLog);
  if (port === null) {
    proxy.kill("SIGTERM");
    fake?.kill("SIGTERM");
    log(`STOP ${entry.run}: proxy did not bind`);
    return { run: entry.run, status: "error" };
  }

  const proxyUrl = `http://127.0.0.1:${port}`;
  const args = requirementsArgs({ entry, candidate, worktree, runDir, proxyUrl, token, taskPath });
  const commandLine = [binary.path, ...args].join(" ");
  fs.writeFileSync(path.join(runDir, "command.txt"), `${commandLine}\n`);

  const started = Date.now();
  const child = run(binary.path, args, {
    env: childEnv({ proxyUrl, token }),
    logPath: path.join(runDir, "run.log"),
    cwd: worktree,
  });
  const outcome = await exited(child);
  const elapsedMs = Date.now() - started;
  proxy.kill("SIGTERM");
  fake?.kill("SIGTERM");
  await new Promise((r) => setTimeout(r, 300));

  const records = fs.existsSync(proxyLedger)
    ? fs.readFileSync(proxyLedger, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line))
    : [];
  const forwarded = records.filter((r) => r.decision === "forwarded");
  const refusal = records.filter((r) => r.decision === "refused");
  const chargedUsd = forwarded.reduce((sum, r) => sum + Number(r.usage?.cost ?? 0), 0);
  const unresolved = forwarded.filter((r) => r.usage?.cost === undefined).length;

  const artifacts = {};
  for (const name of ["requirements/result.json"]) {
    const file = path.join(runDir, name);
    if (fs.existsSync(file)) artifacts[name] = sha256(file);
  }

  const receipt = {
    schema: "d4-p10.run-receipt/v1",
    design: { path: "d4/p10/design-v2.json", sha256: sha256(DESIGN) },
    qualification: QUALIFICATION,
    run: entry.run,
    arm: entry.arm,
    case: entry.case,
    candidate: { base: candidate.base, head: candidate.head, repo: candidate.repo },
    binary: { path: binary.path, sha256: binary.receipt.binary_sha256, source_commit: binary.receipt.source_commit },
    model: p5.model.id,
    task: { path: candidate.task ?? TASKS[entry.project], digest: sha256(taskPath) },
    envelope: {
      requests: entry.requests,
      request_input_bytes: design.budget.enforced_caps.request_input_bytes,
      request_output_tokens: design.budget.enforced_caps.request_output_tokens,
      reserved_usd: reservationFor(entry),
    },
    command: commandLine,
    exit: outcome.code,
    elapsed_ms: elapsedMs,
    requests_forwarded: forwarded.length,
    requests_refused: refusal.length,
    charged: {
      usd: Number(chargedUsd.toFixed(8)),
      unresolved_requests: unresolved,
      input_tokens: forwarded.reduce((s, r) => s + Number(r.chargedInputTokens ?? 0), 0),
      output_tokens: forwarded.reduce((s, r) => s + Number(r.chargedOutputTokens ?? 0), 0),
    },
    artifacts,
  };
  fs.writeFileSync(path.join(runDir, "receipt.json"), JSON.stringify(receipt, null, 2) + "\n");

  // A credential or sentinel must never reach a retained artifact.
  for (const name of ["run.log", "proxy-ledger.jsonl", "proxy.log", "receipt.json"]) {
    const file = path.join(runDir, name);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    if (text.includes(SENTINEL)) throw new Error(`${entry.run}: sentinel reached ${name}`);
    const key = process.env.OPENROUTER_API_KEY;
    if (!QUALIFICATION && key && text.includes(key)) throw new Error(`${entry.run}: credential reached ${name}`);
  }

  log(`DONE ${entry.run} exit=${outcome.code} fwd=${forwarded.length} refused=${refusal.length} usd=${chargedUsd.toFixed(6)} ${elapsedMs}ms`);
  return { run: entry.run, status: "done", receipt };
}

// ---- dispatch ----------------------------------------------------------------
const binary = attestedBinary();
log(`arm ${ARM} binary ${path.relative(ROOT, binary.path)} ${binary.receipt.binary_sha256}`);

const selected = design.runs.filter((r) => r.arm === ARM && r.phase === PHASE)
  .filter((r) => (ONLY ? ONLY.includes(r.run) : true));

// --preflight only reports the dispatch shape; it never starts a process or spends.
if (!PREFLIGHT && !QUALIFICATION && (!LIVE || !AUTHORIZE_LIVE)) {
  throw new Error("live execution needs --live and --authorize-live; qualification runs need --qualification");
}
if (!PREFLIGHT && !QUALIFICATION && !process.env.OPENROUTER_API_KEY) {
  throw new Error("live execution needs OPENROUTER_API_KEY in the launcher environment");
}

const results = [];
for (const entry of selected) {
  const reserve = reservationFor(entry);
  const spent = spentUsd();
  if (!QUALIFICATION && spent + reserve > CEILING_USD) {
    log(`STOP ${entry.run}: spent ${spent} + reservation ${reserve} exceeds ceiling ${CEILING_USD}`);
    results.push({ run: entry.run, status: "refused" });
    break;
  }
  const result = await execute(entry, binary);
  results.push(result);
  if (result.status !== "done") break;
}

fs.writeFileSync(path.join(OUT_DIR, "batch.json"), JSON.stringify({
  schema: "d4-p10.batch/v1",
  arm: ARM,
  phase: PHASE,
  qualification: QUALIFICATION,
  ceiling_usd: CEILING_USD,
  spent_usd: spentUsd(),
  results: results.map((r) => ({ run: r.run, status: r.status })),
}, null, 2) + "\n");
log(`TOTAL charged ${spentUsd()} of ceiling ${CEILING_USD}`);
