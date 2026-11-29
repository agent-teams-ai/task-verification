#!/usr/bin/env node
// Bounded launcher for the D4-P5 autonomous-understanding comparison.
//
// It is an orchestrator, not a review engine. Every run executes a native OCR
// command in a detached worktree of a frozen commit, and every model request
// crosses synthetic/tooling/openrouter-bounded-proxy.mjs, which is the only
// component that holds a provider credential and the only place a request can be
// counted, capped or priced.
//
// The P5 difference from P3 is the input: the requirements runs receive the
// owner's sentence and nothing else (no requirement inventory), so the run has to
// derive its own obligations; the ordinary-review runs receive the same sentence
// through the native system-rule document.
//
// Usage:
//   node d4/p5/launcher.mjs --ocr-bin D:/Project/_d4p1/ocr-p5.exe --dry-run
//   OPENROUTER_API_KEY=… node d4/p5/launcher.mjs --live --authorize-live \
//     --ceiling-usd 2 --ocr-bin D:/Project/_d4p1/ocr-p5.exe
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const PROXY = path.join(ROOT, "synthetic", "tooling", "openrouter-bounded-proxy.mjs");

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const index = argv.indexOf(`--${name}`);
  return index === -1 ? fallback : argv[index + 1];
};
const has = (name) => argv.includes(`--${name}`);

const MANIFEST_PATH = path.resolve(flag("manifest", path.join(HERE, "manifest.json")));
const OUT_DIR = path.resolve(flag("out", path.join(HERE, "runs")));
const OCR_BIN = flag("ocr-bin", null);
const ONLY = flag("runs")?.split(",").map((v) => v.trim()).filter(Boolean) ?? null;
const DRY_RUN = has("dry-run");
const LIVE = has("live");
const AUTHORIZE_LIVE = has("authorize-live");
const CEILING_USD = Number(flag("ceiling-usd", "2"));

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
const { model, limits } = manifest;
const log = (line) => process.stdout.write(`${line}\n`);

function sha256(file) {
  return "sha256:" + crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function git(repo, ...args) {
  const result = spawnSync("git", ["-C", repo, ...args]);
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

async function readPort(logPath, timeoutMs = 15_000) {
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

function childEnv({ proxyUrl, token }) {
  const env = { ...process.env };
  for (const key of ["OPENROUTER_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "OCR_LLM_EXTRA_HEADERS"]) delete env[key];
  env.OCR_LLM_URL = `${proxyUrl}/responses`;
  env.OCR_LLM_TOKEN = token;
  env.OCR_LLM_MODEL = model.id;
  env.OCR_LLM_PROTOCOL = "openai-responses";
  env.OCR_LLM_TIMEOUT = "150";
  env.HOME = path.join(OUT_DIR, "home");
  return env;
}

// Dollar reservation for one run, priced at the observed-rate multiplier rather
// than list price: P4 measured provider charges up to 9.7× list per request, so a
// list-price reservation is not a bound.
function requestsFor(entry) {
  return limits.requestsByProject?.[entry.project]?.[entry.kind] ?? limits.requestsByKind?.[entry.kind] ?? limits.requests;
}

function reservationUsd(entry) {
  const kind = entry.kind;
  const requests = requestsFor(entry);
  const outputTokens = limits.outputTokensByKind?.[kind] ?? limits.requestOutputTokens;
  const input = requests * limits.requestInputTokens * limits.usdPerInputToken * limits.observedMultiplier;
  const output = requests * outputTokens * limits.usdPerOutputToken * limits.observedMultiplier;
  return Number((input + output).toFixed(6));
}

function spentUsd() {
  if (!fs.existsSync(OUT_DIR)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(OUT_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const receipt = path.join(OUT_DIR, entry.name, "receipt.json");
    if (!fs.existsSync(receipt)) continue;
    total += Number(JSON.parse(fs.readFileSync(receipt, "utf8")).charged.usd ?? 0);
  }
  return Number(total.toFixed(8));
}

function requirementsArgs({ entry, candidate, worktree, runDir, proxyUrl, token, taskPath }) {
  const args = [
    "requirements",
    "--repo", worktree,
    "--base", candidate.base,
    "--head", candidate.head,
    "--max-requests", String(requestsFor(entry)),
    "--out", path.join(runDir, "requirements"),
    "--live",
    "--llm-url", `${proxyUrl}/responses`,
    "--llm-token", token,
    "--model", model.id,
    "--llm-protocol", "openai-responses",
    "--max-completion-tokens", String(limits.outputTokensByKind?.R ?? limits.requestOutputTokens),
    "--run-label", entry.run,
    "--task-file", taskPath,
  ];
  // The authorized inventory is what the model may read, not the decisive files:
  // it contains the whole tracked source of the change plus, in the contract
  // condition, the repository's own tests. The model still has to decide what to
  // inspect, and nothing tells it which obligation each file settles.
  for (const source of candidate.authorized[entry.access]) args.push("--candidate", source);
  return args;
}

function reviewArgs({ candidate, runDir, rulePath }) {
  // No --analysis: the comparator is the ordinary Review pipeline.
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

async function execute(entry) {
  const candidate = manifest.candidates[entry.candidate];
  const taskPath = path.resolve(ROOT, manifest.tasks[entry.project]);
  const task = JSON.parse(fs.readFileSync(taskPath, "utf8"));
  const runDir = path.join(OUT_DIR, entry.run);
  fs.mkdirSync(runDir, { recursive: true });

  const worktree = path.join(OUT_DIR, "worktrees", entry.run);
  fs.rmSync(worktree, { recursive: true, force: true });
  git(candidate.repo, "worktree", "prune");
  fs.mkdirSync(path.dirname(worktree), { recursive: true });
  git(candidate.repo, "worktree", "add", "--detach", worktree, candidate.head);

  const rulePath = path.join(runDir, "review-rules.json");
  const ruleText = [
    "Owner task (verbatim):",
    task.owner_text.trim(),
    "",
    "Review this change against the task above, in the repository's normal review format.",
  ].join("\n");
  fs.writeFileSync(rulePath, JSON.stringify({ rules: [{ path: "**", rule: ruleText, merge_system_rule: true }] }, null, 2));

  const proxyLog = path.join(runDir, "proxy.log");
  const proxyLedger = path.join(runDir, "proxy-ledger.jsonl");
  const token = `p5-run-${entry.run.toLowerCase()}-capability`;
  const upstream = (process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1").replace(/\/+$/, "");

  const requests = requestsFor(entry);
  const outputTokens = limits.outputTokensByKind?.[entry.kind] ?? limits.requestOutputTokens;
  const proxyArgs = [
    PROXY,
    "--port", "0",
    "--ledger-replay",
    "--reserve-records",
    "--inject-profile",
    "--stage", entry.run,
    "--ledger", proxyLedger,
    "--max-requests", String(requests),
    "--max-input-tokens", String(requests * limits.requestInputTokens),
    "--max-output-tokens", String(requests * outputTokens),
    "--request-input-tokens", String(limits.requestInputTokens),
    "--request-input-bytes", String(limits.requestInputBytes),
    "--request-output-tokens", String(outputTokens),
    "--input-enforcement", "bytes",
    "--model", model.id,
    "--service-tier", model.serviceTier ?? "default",
    "--effort", model.reasoningEffort ?? "medium",
    "--request-timeout-ms", "150000",
    "--upstream", upstream,
  ];
  if (DRY_RUN) {
    fs.writeFileSync(path.join(runDir, "planned-command.txt"), [OCR_BIN, ...requirementsArgs({
      entry, candidate, worktree, runDir, proxyUrl: "http://127.0.0.1:PORT", token, taskPath,
    })].join(" "));
    log(`DRY ${entry.run} ${entry.kind} ${candidate.head.slice(0, 8)} -> ${runDir}`);
    return { run: entry.run, status: "dry" };
  }
  if (!LIVE || !AUTHORIZE_LIVE) {
    throw new Error("live execution needs --live and --authorize-live");
  }

  const spent = spentUsd();
  const reserve = reservationUsd(entry);
  if (spent + reserve > CEILING_USD) {
    log(`STOP ${entry.run}: spent ${spent} + reservation ${reserve} exceeds ceiling ${CEILING_USD}`);
    return { run: entry.run, status: "refused" };
  }

  const proxy = run(process.execPath, proxyArgs, { logPath: proxyLog, env: process.env });
  const port = await readPort(proxyLog);
  if (port === null) {
    proxy.kill("SIGTERM");
    log(`STOP ${entry.run}: proxy did not bind`);
    return { run: entry.run, status: "error" };
  }
  const proxyUrl = `http://127.0.0.1:${port}`;
  const args =
    entry.kind === "R"
      ? requirementsArgs({ entry, candidate, worktree, runDir, proxyUrl, token, taskPath })
      : reviewArgs({ candidate, runDir, rulePath });
  const commandLine = [OCR_BIN, ...args].join(" ");
  fs.writeFileSync(path.join(runDir, "command.txt"), `${commandLine}\n`);

  const started = Date.now();
  const child = run(OCR_BIN, args, { env: childEnv({ proxyUrl, token }), logPath: path.join(runDir, "run.log"), cwd: worktree });
  const outcome = await exited(child);
  const elapsedMs = Date.now() - started;
  proxy.kill("SIGTERM");
  await new Promise((r) => setTimeout(r, 300));

  const records = fs.existsSync(proxyLedger)
    ? fs.readFileSync(proxyLedger, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line))
    : [];
  const forwarded = records.filter((r) => r.decision === "forwarded");
  const chargedUsd = forwarded.reduce((sum, r) => sum + Number(r.usage?.cost ?? 0), 0);
  const unresolved = forwarded.filter((r) => r.usage?.cost === undefined).length;
  const chargedInput = forwarded.reduce((sum, r) => sum + Number(r.chargedInputTokens ?? 0), 0);
  const chargedOutput = forwarded.reduce((sum, r) => sum + Number(r.chargedOutputTokens ?? 0), 0);

  const artifacts = {};
  for (const name of ["requirements/result.json", "review.json"]) {
    const file = path.join(runDir, name);
    if (fs.existsSync(file)) artifacts[name] = sha256(file);
  }
  const receipt = {
    schema: "d4-p5.run-receipt/v1",
    run: entry.run,
    kind: entry.kind,
    project: entry.project,
    access: entry.access,
    candidate: { base: candidate.base, head: candidate.head, repo: candidate.repo },
    model: model.id,
    task: { path: manifest.tasks[entry.project], digest: sha256(taskPath) },
    command: commandLine,
    exit: outcome.code,
    elapsed_ms: elapsedMs,
    requests: forwarded.length,
    charged: {
      input_tokens: chargedInput,
      output_tokens: chargedOutput,
      usd: Number(chargedUsd.toFixed(8)),
      unresolved_requests: unresolved,
    },
    artifacts,
  };
  fs.writeFileSync(path.join(runDir, "receipt.json"), JSON.stringify(receipt, null, 2) + "\n");
  log(`DONE ${entry.run} exit=${outcome.code} requests=${forwarded.length} usd=${chargedUsd.toFixed(6)} ${elapsedMs}ms`);
  return { run: entry.run, status: "done", receipt };
}

const runs = ONLY ? manifest.runs.filter((r) => ONLY.includes(r.run)) : manifest.runs;
if (!OCR_BIN) throw new Error("--ocr-bin is required");
for (const entry of runs) {
  await execute(entry);
}
log(`TOTAL spent ${spentUsd()} of ceiling ${CEILING_USD}`);
