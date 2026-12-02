// One formal V2 request per arm. The proxy is the only credential holder; the
// model reply is frozen before any scoring. No retry, no tuning, no fallback.
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";

import {
  ATTEMPTS_DIR,
  BUDGET_DIR,
  EFFORT,
  FREEZE_PATH,
  MODEL,
  PILOT_PATH,
  PROMPT_VERSION,
  RUN_DIR,
  SERVICE_TIER,
  V1,
  proxyArgs,
  readJson,
  sha256,
  writeJson,
  writeText,
} from "./lib.mjs";
import { buildTask, measureTask } from "../d12-direction-b/measure.mjs";
import { validateAssessmentV2 } from "./validate.mjs";
import { SDK_LLM_DIST, proxyPath } from "../../next-family/lib/paths.mjs";
import { requestMaxUsd } from "../../next-family/lib/limits.mjs";

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) out[key] = true;
    else { out[key] = next; i += 1; }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const arm = typeof args.arm === "string" ? args.arm : "";
if (!["before", "after"].includes(arm)) {
  console.error("usage: node assess.mjs --arm before|after --live");
  process.exit(2);
}
const fail = (code, message, exitCode = 3) => {
  console.error(`${code}: ${message}`);
  process.exit(exitCode);
};

const freeze = readJson(FREEZE_PATH);
const pilot = readJson(PILOT_PATH);
const bundlePath = path.join(RUN_DIR, "bundles", `${arm}.json`);
const textPath = path.join(RUN_DIR, "bundles", `${arm}.txt`);
if (!fs.existsSync(bundlePath) || !fs.existsSync(textPath)) fail("bundle_missing", "run prepare.mjs first");
const bundleText = fs.readFileSync(textPath, "utf8");
const bundleJson = fs.readFileSync(bundlePath, "utf8");
const expected = pilot.bundles[arm];
if (sha256(bundleText) !== expected.textSha256 || sha256(bundleJson) !== expected.jsonSha256) {
  fail("bundle_drift", `the ${arm} bundle no longer matches the V2 freeze`);
}
if (sha256(bundleText) !== freeze.bundles[arm].textSha256) fail("freeze_drift", "bundle disagrees with FREEZE-V2.json");

const measurement = await measureTask({ arm, input: bundleText });
if (!measurement.inputTextMatchesBundle || !measurement.instructionsMatch || !measurement.schemaMatches) {
  fail("serialization_mismatch", "the SDK body does not carry the frozen bundle, instructions and schema");
}
if (measurement.bodyBytes !== freeze.bundles[arm].bodyBytes || measurement.bodySha256 !== freeze.bundles[arm].bodySha256) {
  fail("body_drift", `serialized request body differs from the frozen ${arm} hash`);
}
if (sha256(fs.readFileSync(PILOT_PATH, "utf8")) !== freeze.pilot.sha256) {
  fail("pilot_drift", "pilot-v2.json changed after freeze");
}

// Provider gate: explicit Sub2API selection, loopback origin, private key file.
const provider = (process.env.D12_INFERENCE_PROVIDER ?? "").trim();
const baseUrl = (process.env.D12_INFERENCE_BASE_URL ?? "").trim();
const keyFile = (process.env.D12_INFERENCE_API_KEY_FILE ?? "").trim();
const providerModel = (process.env.D12_INFERENCE_MODEL ?? "").trim();
if (provider !== "sub2api") fail("PROVIDER_NOT_SELECTED", "D12_INFERENCE_PROVIDER=sub2api is required");
if (baseUrl !== "http://127.0.0.1:8080/v1") fail("UNEXPECTED_ORIGIN", "only the verified loopback Sub2API origin is admitted");
if (!keyFile || !fs.existsSync(keyFile)) fail("CREDENTIAL_UNAVAILABLE", "the approved private credential file is absent");
if (providerModel !== "gpt-6.1-terra") fail("MODEL_MISMATCH", "D12_INFERENCE_MODEL must be gpt-6.1-terra");
if (process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_BASE_URL) {
  fail("FALLBACK_PRESENT", "OpenRouter variables must not be present; no automatic fallback is permitted");
}

const startedAt = new Date().toISOString();
const preflight = {
  schema: "d12-direction-b-v2.preflight/v1",
  arm,
  pilotId: pilot.pilotId,
  head: freeze.source.head,
  startedAt,
  bundle: { jsonSha256: expected.jsonSha256, textSha256: expected.textSha256 },
  body: { bytes: measurement.bodyBytes, sha256: measurement.bodySha256 },
  caps: pilot.caps,
  provider: { name: "Sub2API", baseUrl, model: providerModel, fallback: false },
  live: "will-dispatch-after-admission",
};
writeJson(path.join(RUN_DIR, `preflight-${arm}.json`), preflight);

// Durable, append-only request admission.
const budgetFile = path.join(BUDGET_DIR, "ledger.json");
const budget = fs.existsSync(budgetFile)
  ? readJson(budgetFile)
  : { schema: "d12-direction-b-v2.budget-ledger/v1", ceilingUsd: pilot.budget.ceilingUsd, requests: [], createdAt: startedAt };
const held = budget.requests.reduce((sum, entry) => sum + (entry.state === "settled" ? entry.settledUsd : entry.maxUsd), 0);
if (held + pilot.budget.perRequestReservationUsd > pilot.budget.ceilingUsd + 1e-9) {
  fail("BUDGET_CEILING", "the next reservation would exceed the frozen budget", 5);
}
const requestKey = sha256(JSON.stringify({
  pilotId: pilot.pilotId,
  arm,
  bundle: expected.textSha256,
  body: measurement.bodySha256,
  prompt: freeze.prompt.instructionsSha256,
  model: MODEL,
  provider: "sub2api",
}));
if (budget.requests.some((entry) => entry.requestKey === requestKey)) fail("DUPLICATE_REQUEST", "this exact V2 request was already admitted", 5);
const budgetEntry = { requestKey, arm, state: "reserved", maxUsd: pilot.budget.perRequestReservationUsd, reservedAt: startedAt };
budget.requests.push(budgetEntry);
writeJson(budgetFile, budget);

const stamp = startedAt.replace(/[-:.]/g, "");
const attemptId = `att-d12b-v2-${arm}-${stamp}-${crypto.randomBytes(3).toString("hex")}`;
const attemptDir = path.join(ATTEMPTS_DIR, attemptId);
fs.mkdirSync(path.join(attemptDir, "request"), { recursive: true });
const attempt = {
  schema: "d12-direction-b-v2.attempt/v1",
  attemptId, pilotId: pilot.pilotId, arm, head: freeze.source.head,
  startedAt, state: "admitted", requestKey,
  bundle: { jsonSha256: expected.jsonSha256, textSha256: expected.textSha256 },
  body: { bytes: measurement.bodyBytes, sha256: measurement.bodySha256 },
  profile: { model: MODEL, serviceTier: SERVICE_TIER, effort: EFFORT, promptVersion: PROMPT_VERSION, instructionsSha256: freeze.prompt.instructionsSha256, schemaSha256: freeze.prompt.schemaSha256 },
  provider: { name: "Sub2API", baseUrl, model: providerModel, credentialHolder: "bounded-proxy-only" },
  reservationUsd: pilot.budget.perRequestReservationUsd,
};
writeJson(path.join(attemptDir, "attempt.json"), attempt);

const freePort = async () => {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
};
const port = await freePort();
const proxyUrl = `http://127.0.0.1:${port}/v1/responses`;
const ledgerPath = path.join(attemptDir, "request", "ledger.jsonl");
const proxy = spawn(process.execPath, [
  proxyPath(),
  ...proxyArgs({ stage: `d12-direction-b-v2-${arm}`, port, ledger: ledgerPath, caps: pilot.caps }),
], { stdio: ["ignore", "pipe", "pipe"] });
let proxyOut = "";
proxy.stdout.on("data", (chunk) => (proxyOut += chunk.toString("utf8")));
proxy.stderr.on("data", (chunk) => (proxyOut += chunk.toString("utf8")));

const waitReady = async () => {
  for (let i = 0; i < 150; i += 1) {
    const ready = await new Promise((resolve) => {
      const socket = net.connect(port, "127.0.0.1");
      socket.on("connect", () => { socket.destroy(); resolve(true); });
      socket.on("error", () => resolve(false));
    });
    if (ready) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("proxy did not become ready");
};

let exitCode = 0;
let stopReason = null;
try {
  await waitReady();
  const { createLlmClient } = await import(pathToFileURL(SDK_LLM_DIST).href);
  const control = {
    async runAccess(intent) {
      const accountRef = intent.accountRefs[0];
      const executionRef = `exec_${intent.operationId}`;
      return {
        operation: { operationRef: intent.operationId, state: "applied", result: { kind: "execution", executionRef, accountRef, authorizationEpoch: 1, deadline: intent.deadline, state: "active" } },
        bearer: "loopback-execution-bearer",
        admission: { invocationRef: intent.invocationRef, attemptRef: intent.attemptRef, accountRef, authorizationEpoch: 1, subjectRef: intent.subjectRef, policyRevision: intent.policyRevision, bindingRevision: intent.bindingRevision, profileId: intent.profileId, limits: { ...intent.limits }, expiresAt: intent.deadline },
      };
    },
  };
  let forwardedBodies = 0;
  const connectExecution = () => ({
    async request(executionRef, req, { signal } = {}) {
      const bytes = Buffer.from(req.body);
      if (bytes.length !== measurement.bodyBytes || sha256(bytes) !== measurement.bodySha256) {
        throw new Error("serialized body changed after admission; refusing to forward");
      }
      forwardedBodies += 1;
      const response = await fetch(proxyUrl, { method: "POST", body: req.body, headers: { "content-type": "application/json" }, signal });
      return { kind: "stream", requestRef: req.requestId, body: response.body, cancel: async () => {} };
    },
    async status(executionRef, requestId) { return { requestRef: requestId, effect: "completed", status: "completed" }; },
    async close(executionRef, input) { return { operationRef: input.operationId, state: "applied" }; },
  });
  const client = createLlmClient({ control, connectExecution });
  const task = buildTask({ arm, input: bundleText, maxOutputTokens: pilot.caps.outputTokens });
  const started = Date.now();
  const result = await client.generate(task);
  const elapsedMs = Date.now() - started;
  const rawText = result.ok && typeof result.text === "string" ? result.text : "";
  if (rawText !== "") {
    fs.mkdirSync(path.join(attemptDir, "raw"), { recursive: true });
    fs.writeFileSync(path.join(attemptDir, "raw", "response.txt"), rawText, { flag: "wx" });
  }

  const ledgerLines = fs.existsSync(ledgerPath)
    ? fs.readFileSync(ledgerPath, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse)
    : [];
  const forwarded = ledgerLines.filter((line) => line.decision === "forwarded");
  const refusals = ledgerLines.filter((line) => line.decision === "refused");
  const chargedIn = forwarded.reduce((sum, line) => sum + (line.chargedInputTokens ?? 0), 0);
  const chargedOut = forwarded.reduce((sum, line) => sum + (line.chargedOutputTokens ?? 0), 0);
  const usageReliable = forwarded.length === 1 && forwarded[0].status === 200 && forwarded[0].usagePresent === true && forwarded[0].halted === null;
  const validation = result.ok
    ? validateAssessmentV2(result.value, JSON.parse(bundleJson))
    : { ok: false, errors: [{ code: "MODEL_FAILURE", requirementId: null, detail: String(result.code ?? "unknown") }] };
  const nominalSettledUsd = usageReliable ? requestMaxUsd({ inputTokens: chargedIn, outputTokens: chargedOut }) : budgetEntry.maxUsd;
  budgetEntry.state = usageReliable ? "settled" : "unresolved";
  budgetEntry.settledUsd = nominalSettledUsd;
  budgetEntry.charged = { inputTokens: chargedIn, outputTokens: chargedOut };
  budgetEntry.settledAt = new Date().toISOString();
  writeJson(budgetFile, budget);

  const record = {
    schema: "d12-direction-b-v2.attempt-result/v1",
    attemptId, pilotId: pilot.pilotId, arm, head: freeze.source.head,
    startedAt, endedAt: new Date().toISOString(), elapsedMs,
    outcome: result.ok ? "completed" : "failed",
    modelResult: result.ok
      ? { ok: true, usage: result.usage, receipt: result.receipt, cleanup: result.cleanup }
      : { ok: false, code: result.code, effect: result.effect, retry: result.retry, usage: result.usage, cleanup: result.cleanup },
    validation,
    execution: {
      forwardedBodies, forwardedRequests: forwarded.length, refusals: refusals.map((line) => line.code),
      charged: { inputTokens: chargedIn, outputTokens: chargedOut }, usageReliable,
      nominalSettlement: { state: budgetEntry.state, nominalUsd: nominalSettledUsd, basis: "frozen OpenRouter price sheet accounting; Sub2API exposes no authoritative USD price" },
      observed: forwarded.map((line) => ({ status: line.status, model: line.observedModel, provider: line.observedProvider, identityVerified: line.identityVerified, providerVerified: line.providerVerified, halted: line.halted })),
    },
    transport: { directProviderEgress: false, credentialHolder: "bounded-proxy-only", provider: "Sub2API", fallback: "none", note: "account-level settlement was not read; the proxy ledger is authoritative for usage only" },
    rawResponsePath: rawText === "" ? null : `synthetic/runs/d12-direction-b-v2/attempts/${attemptId}/raw/response.txt`,
  };
  writeJson(path.join(attemptDir, "result.json"), record);
  if (!result.ok) { stopReason = result.code; exitCode = 5; }
  if (!validation.ok) { stopReason = stopReason ?? "VALIDATION_FAILED"; exitCode = 5; }
  if (forwarded.some((line) => line.halted !== null)) { stopReason = forwarded.find((line) => line.halted !== null).halted; exitCode = 4; }
  console.log(JSON.stringify({ attemptId, outcome: record.outcome, validation, execution: record.execution }, null, 2));
} catch (error) {
  stopReason = "launcher_error";
  writeJson(path.join(attemptDir, "result.json"), { schema: "d12-direction-b-v2.attempt-result/v1", attemptId, pilotId: pilot.pilotId, arm, outcome: "failed", stopReason, error: String(error?.message ?? error) });
  console.error(`launcher_error: ${String(error?.message ?? error)}`);
  exitCode = 5;
} finally {
  proxy.kill("SIGKILL");
  writeText(path.join(attemptDir, "request", "proxy.log"), proxyOut);
}
process.exit(exitCode);
