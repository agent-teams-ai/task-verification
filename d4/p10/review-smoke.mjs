#!/usr/bin/env node
// Qualification only: proves the ordinary `review` entry point also reaches the
// provider through the bounded proxy, with no credential in the child environment.
// Its output is plumbing evidence, never a semantic result.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { scriptFor } from "../p3/script.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const PROXY = path.join(ROOT, "synthetic", "tooling", "openrouter-bounded-proxy.mjs");
const FAKE = path.join(ROOT, "d4", "p3", "fake-upstream.mjs");
const RUN_DIR = path.join(HERE, "runs", "qual-review");
const SENTINEL = "p10-qualification-sentinel-not-a-credential";

const binary = "D:/Project/_d4p1/p10/bin/ocr-after.exe";
const worktree = path.join(HERE, "runs", "qual-control", "worktrees", "P10-C-S1");
const out = path.join(RUN_DIR, "review.json");
fs.mkdirSync(RUN_DIR, { recursive: true });

const scriptPath = path.join(RUN_DIR, "fake-script.json");
fs.writeFileSync(scriptPath, JSON.stringify(scriptFor("O"), null, 2));
const rulePath = path.join(RUN_DIR, "review-rules.json");
fs.writeFileSync(rulePath, JSON.stringify({
  rules: [{ path: "**", rule: "Owner task (verbatim):\nExplain why the quota window is not re-armed at startup.\n", merge_system_rule: true }],
}, null, 2));

const open = (command, args, env, logPath, cwd) => {
  const fd = fs.openSync(logPath, "a");
  const child = spawn(command, args, { env, cwd, stdio: ["ignore", fd, fd] });
  fs.closeSync(fd);
  return child;
};

const port = async (logPath, timeoutMs = 20_000) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (fs.existsSync(logPath)) {
      const m = fs.readFileSync(logPath, "utf8").match(/127\.0\.0\.1:(\d+)/);
      if (m) return Number(m[1]);
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  return null;
};

const fakeLog = path.join(RUN_DIR, "fake-upstream.log");
const fake = open(process.execPath, [
  FAKE, "--port", "0", "--scenario", "normal", "--script", scriptPath,
  "--receipts", path.join(RUN_DIR, "upstream-receipts.jsonl"),
  "--capture", path.join(RUN_DIR, "model-requests"), "--model", "z-ai/glm-5.3",
], process.env, fakeLog);
const fakePort = await port(fakeLog);
if (fakePort === null) throw new Error("fake upstream did not bind");

const proxyLog = path.join(RUN_DIR, "proxy.log");
const ledger = path.join(RUN_DIR, "proxy-ledger.jsonl");
const proxy = open(process.execPath, [
  PROXY, "--port", "0", "--ledger-replay", "--reserve-records", "--inject-profile",
  "--stage", "P10-QUAL-REVIEW", "--ledger", ledger,
  "--max-requests", "12", "--max-input-tokens", String(12 * 262720), "--max-output-tokens", String(12 * 16384),
  "--request-input-tokens", "262720", "--request-input-bytes", "262144", "--request-output-tokens", "16384",
  "--input-enforcement", "bytes", "--model", "z-ai/glm-5.3", "--service-tier", "default",
  "--effort", "medium", "--request-timeout-ms", "150000",
  "--upstream", `http://127.0.0.1:${fakePort}`, "--allow-insecure-upstream",
], { ...process.env, OPENROUTER_API_KEY: SENTINEL, OPENROUTER_BASE_URL: "" }, proxyLog);
const proxyPort = await port(proxyLog);
if (proxyPort === null) throw new Error("proxy did not bind");

const env = { ...process.env };
for (const key of ["OPENROUTER_API_KEY", "OPENROUTER_BASE_URL", "OPENAI_API_KEY", "ANTHROPIC_API_KEY"]) delete env[key];
env.OCR_LLM_URL = `http://127.0.0.1:${proxyPort}/responses`;
env.OCR_LLM_TOKEN = "p10-qual-review-capability";
env.OCR_LLM_MODEL = "z-ai/glm-5.3";
env.OCR_LLM_PROTOCOL = "openai-responses";

const started = Date.now();
const child = open(binary, [
  "review",
  "--from", "edca0d56d5364d91ba77e51f8976408ce472f1b0",
  "--to", "805d737a37466d57adad66eab83f03fe595b8e60",
  "--rule", rulePath,
  "--format", "json",
  "--output", out,
  "--timeout", "5",
  "--concurrency", "1",
], env, path.join(RUN_DIR, "run.log"), worktree);

const status = await new Promise((resolve) => child.on("exit", (code) => resolve(code)));
proxy.kill();
fake.kill();

const records = fs.existsSync(ledger)
  ? fs.readFileSync(ledger, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l))
  : [];
const forwarded = records.filter((r) => r.decision === "forwarded").length;
const text = fs.readFileSync(ledger, "utf8");
if (text.includes(SENTINEL)) throw new Error("sentinel reached the ledger");

const summary = {
  entry_point: "review",
  exit: status,
  elapsed_ms: Date.now() - started,
  requests_forwarded: forwarded,
  requests_refused: records.filter((r) => r.decision === "refused").length,
  output_written: fs.existsSync(out),
  child_had_provider_credential: false,
  output: out.replace(/\\/g, "/"),
};
fs.writeFileSync(path.join(RUN_DIR, "smoke.json"), JSON.stringify(summary, null, 2) + "\n");
process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
if (forwarded === 0) process.exit(1);
