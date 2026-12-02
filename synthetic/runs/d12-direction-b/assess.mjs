// One bounded assessment per arm.
//
//   node assess.mjs --arm before --dry-run
//   node assess.mjs --arm after  --dry-run
//   node assess.mjs --arm before --live
//   node assess.mjs --arm after  --live
//
// The dry run measures the exact SDK body and enforces the admitted ceilings
// offline. The live path requires an already-exported provider credential,
// reserves the request maximum before forwarding, holds the credential only in
// the bounded proxy, writes the raw reply before parsing, and never retries.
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
  MODEL,
  PILOT_PATH,
  RUN_DIR,
  SERVICE_TIER,
  proxyArgs,
  readJson,
  sha256,
  writeJson,
  writeText,
} from "./lib.mjs";
import { buildTask, measureTask } from "./measure.mjs";
import { validateAssessment } from "./validate.mjs";
import { SDK_LLM_DIST, proxyPath } from "../../next-family/lib/paths.mjs";
import { requestMaxUsd } from "../../next-family/lib/limits.mjs";

function parseArgs(argv) {
  const out = { dryRun: true, live: false };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      out[key] = true;
    } else {
      out[key] = next;
      i += 1;
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const arm = typeof args.arm === "string" ? args.arm : "";
if (!["before", "after"].includes(arm)) {
  console.error("usage: node assess.mjs --arm before|after [--dry-run|--live]");
  process.exit(2);
}
const live = Boolean(args.live);
if (live) args.dryRun = false;

const fail = (code, message, exitCode = 3) => {
  console.error(`${code}: ${message}`);
  process.exit(exitCode);
};

const pilot = readJson(PILOT_PATH);
const bundlePath = path.join(RUN_DIR, "bundles", `${arm}.json`);
const textPath = path.join(RUN_DIR, "bundles", `${arm}.txt`);
if (!fs.existsSync(bundlePath) || !fs.existsSync(textPath)) {
  fail("bundle_missing", `run prepare.mjs first; ${arm} bundle is absent`);
}
const bundleText = fs.readFileSync(textPath, "utf8");
const bundleJson = fs.readFileSync(bundlePath, "utf8");
const expected = pilot.bundles[arm];
if (sha256(bundleText) !== expected.textSha256 || sha256(bundleJson) !== expected.jsonSha256) {
  fail("bundle_drift", `the ${arm} bundle no longer matches the frozen hash`);
}
const bundle = JSON.parse(bundleJson);

const measurement = await measureTask({ arm, input: bundleText });
if (!measurement.inputTextMatchesBundle || !measurement.instructionsMatch || !measurement.schemaMatches) {
  fail("serialization_mismatch", "the SDK body does not carry the frozen bundle, instructions and schema");
}
if (measurement.bodyBytes > pilot.caps.inputBodyBytes) {
  fail(
    "input_ceiling_exceeded",
    `${measurement.bodyBytes} B exceeds ${pilot.caps.inputBodyBytes} B; nothing was dispatched`,
    4,
  );
}

const startedAt = new Date().toISOString();
const preflight = {
  schema: "d12-direction-b.preflight/v1",
  arm,
  pilotId: pilot.pilotId,
  head: pilot.pr.headSha,
  startedAt,
  bundle: { jsonSha256: expected.jsonSha256, textSha256: expected.textSha256 },
  body: {
    bytes: measurement.bodyBytes,
    sha256: measurement.bodySha256,
    inputBytes: measurement.inputBytes,
    inputSha256: measurement.inputSha256,
    addressed: measurement.addressed,
    admissionRequestBytes: measurement.admissionRequestBytes,
  },
  caps: pilot.caps,
  budget: pilot.budget,
  live: live ? "will-dispatch-after-admission" : "not-dispatched",
};
writeJson(path.join(RUN_DIR, `preflight-${arm}.json`), preflight);

if (!live) {
  console.log(JSON.stringify({ ...preflight, dryRun: true, dispatched: false }, null, 2));
  process.exit(0);
}

if (!process.env.OPENROUTER_API_KEY || !process.env.OPENROUTER_BASE_URL) {
  const blocked = {
    schema: "d12-direction-b.blocked/v1",
    arm,
    checkedAt: new Date().toISOString(),
    reason: "LIVE_BLOCKED_MISSING_CREDENTIAL",
    detail:
      "OPENROUTER_API_KEY and OPENROUTER_BASE_URL must be exported in this shell; nothing was dispatched and nothing was reserved",
    requests: 0,
    spendUsd: 0,
  };
  writeJson(path.join(RUN_DIR, `blocked-${arm}.json`), blocked);
  fail("LIVE_BLOCKED_MISSING_CREDENTIAL", blocked.detail, 3);
}

// ---- USD guard: one append-only ledger, reserve before forwarding -----------
const budgetFile = path.join(BUDGET_DIR, "ledger.json");
const budget = fs.existsSync(budgetFile)
  ? readJson(budgetFile)
  : {
      schema: "d12-direction-b.budget-ledger/v1",
      ceilingUsd: pilot.budget.ceilingUsd,
      requests: [],
      createdAt: new Date().toISOString(),
    };
const held = budget.requests.reduce(
  (sum, entry) => sum + (entry.state === "settled" ? entry.settledUsd : entry.maxUsd),
  0,
);
if (held + pilot.budget.perRequestReservationUsd > pilot.budget.ceilingUsd + 1e-9) {
  fail(
    "BUDGET_CEILING",
    `held ${held.toFixed(8)} + reservation ${pilot.budget.perRequestReservationUsd} exceeds ${pilot.budget.ceilingUsd}`,
    5,
  );
}
const requestKey = sha256(
  JSON.stringify({
    pilotId: pilot.pilotId,
    arm,
    bundle: expected.textSha256,
    body: measurement.bodySha256,
    prompt: pilot.prompt.instructionsSha256,
    model: MODEL,
  }),
);
if (budget.requests.some((entry) => entry.requestKey === requestKey)) {
  fail("DUPLICATE_REQUEST", `this exact ${arm} request was already admitted`, 5);
}
const budgetEntry = {
  requestKey,
  arm,
  state: "reserved",
  maxUsd: pilot.budget.perRequestReservationUsd,
  reservedAt: new Date().toISOString(),
};
budget.requests.push(budgetEntry);
writeJson(budgetFile, budget);

const stamp = new Date().toISOString().replace(/[-:.]/g, "");
const attemptId = `att-d12b-${arm}-${stamp}-${crypto.randomBytes(3).toString("hex")}`;
const attemptDir = path.join(ATTEMPTS_DIR, attemptId);
fs.mkdirSync(path.join(attemptDir, "request"), { recursive: true });
const attempt = {
  schema: "d12-direction-b.attempt/v1",
  attemptId,
  pilotId: pilot.pilotId,
  arm,
  head: pilot.pr.headSha,
  startedAt,
  state: "admitted",
  requestKey,
  bundle: { jsonSha256: expected.jsonSha256, textSha256: expected.textSha256 },
  body: { bytes: measurement.bodyBytes, sha256: measurement.bodySha256 },
  profile: {
    model: MODEL,
    serviceTier: SERVICE_TIER,
    effort: EFFORT,
    instructionsSha256: pilot.prompt.instructionsSha256,
    schemaSha256: pilot.prompt.schemaSha256,
  },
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
  ...proxyArgs({ stage: `d12-direction-b-${arm}`, port, ledger: ledgerPath, caps: pilot.caps }),
], { stdio: ["ignore", "pipe", "pipe"] });
let proxyOut = "";
proxy.stdout.on("data", (chunk) => (proxyOut += chunk.toString("utf8")));
proxy.stderr.on("data", (chunk) => (proxyOut += chunk.toString("utf8")));

const waitReady = async () => {
  for (let i = 0; i < 150; i += 1) {
    const ready = await new Promise((resolve) => {
      const socket = net.connect(port, "127.0.0.1");
      socket.on("connect", () => {
        socket.destroy();
        resolve(true);
      });
      socket.on("error", () => resolve(false));
    });
    if (ready) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("proxy did not become ready");
};

let exitCode = 0;
let stopReason = null;
let record = null;
try {
  await waitReady();
  const { createLlmClient } = await import(pathToFileURL(SDK_LLM_DIST).href);
  const control = {
    async runAccess(intent) {
      const accountRef = intent.accountRefs[0];
      const executionRef = `exec_${intent.operationId}`;
      return {
        operation: {
          operationRef: intent.operationId,
          state: "applied",
          result: {
            kind: "execution",
            executionRef,
            accountRef,
            authorizationEpoch: 1,
            deadline: intent.deadline,
            state: "active",
          },
        },
        bearer: "loopback-execution-bearer",
        admission: {
          invocationRef: intent.invocationRef,
          attemptRef: intent.attemptRef,
          accountRef,
          authorizationEpoch: 1,
          subjectRef: intent.subjectRef,
          policyRevision: intent.policyRevision,
          bindingRevision: intent.bindingRevision,
          profileId: intent.profileId,
          limits: { ...intent.limits },
          expiresAt: intent.deadline,
        },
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
      const response = await fetch(proxyUrl, {
        method: "POST",
        body: req.body,
        headers: { "content-type": "application/json" },
        signal,
      });
      return { kind: "stream", requestRef: req.requestId, body: response.body, cancel: async () => {} };
    },
    async status(executionRef, requestId) {
      return { requestRef: requestId, effect: "completed", status: "completed" };
    },
    async close(executionRef, input) {
      return { operationRef: input.operationId, state: "applied" };
    },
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
  const usageReliable =
    forwarded.length === 1 &&
    forwarded[0].status === 200 &&
    forwarded[0].usagePresent === true &&
    forwarded[0].halted === null;

  const validation = result.ok
    ? validateAssessment(result.value, bundle)
    : { ok: false, errors: [{ code: "MODEL_FAILURE", requirementId: null, detail: String(result.code ?? "unknown") }] };

  const settledUsd = usageReliable
    ? requestMaxUsd({ inputTokens: chargedIn, outputTokens: chargedOut })
    : budgetEntry.maxUsd;
  budgetEntry.state = usageReliable ? "settled" : "unresolved";
  budgetEntry.settledUsd = settledUsd;
  budgetEntry.charged = { inputTokens: chargedIn, outputTokens: chargedOut };
  budgetEntry.settledAt = new Date().toISOString();
  writeJson(budgetFile, budget);

  record = {
    schema: "d12-direction-b.attempt-result/v1",
    attemptId,
    pilotId: pilot.pilotId,
    arm,
    head: pilot.pr.headSha,
    startedAt,
    endedAt: new Date().toISOString(),
    elapsedMs,
    outcome: result.ok ? "completed" : "failed",
    modelResult: result.ok
      ? { ok: true, usage: result.usage, receipt: result.receipt, cleanup: result.cleanup }
      : {
          ok: false,
          code: result.code,
          effect: result.effect,
          retry: result.retry,
          usage: result.usage,
          cleanup: result.cleanup,
        },
    validation,
    execution: {
      forwardedBodies,
      forwardedRequests: forwarded.length,
      refusals: refusals.map((line) => line.code),
      charged: { inputTokens: chargedIn, outputTokens: chargedOut },
      usageReliable,
      settlement: { state: budgetEntry.state, settledUsd },
      observed: forwarded.map((line) => ({
        status: line.status,
        model: line.observedModel,
        provider: line.observedProvider,
        identityVerified: line.identityVerified,
        providerVerified: line.providerVerified,
        halted: line.halted,
      })),
    },
    transport: {
      directProviderEgress: false,
      credentialHolder: "bounded-proxy-only",
      note: "cost is reconciled from the proxy ledger's reported usage; the provider account is not read directly",
    },
    rawResponsePath: rawText === "" ? null : `synthetic/runs/d12-direction-b/attempts/${attemptId}/raw/response.txt`,
  };
  writeJson(path.join(attemptDir, "result.json"), record);

  if (!result.ok) {
    stopReason = result.code;
    exitCode = 5;
  }
  if (!validation.ok) {
    stopReason = stopReason ?? "VALIDATION_FAILED";
    exitCode = 5;
  }
  if (forwarded.some((line) => line.halted !== null)) {
    stopReason = forwarded.find((line) => line.halted !== null).halted;
    exitCode = 4;
  }
  console.log(JSON.stringify({ attemptId, outcome: record.outcome, validation, execution: record.execution }, null, 2));
} catch (error) {
  stopReason = "launcher_error";
  writeJson(path.join(attemptDir, "result.json"), {
    schema: "d12-direction-b.attempt-result/v1",
    attemptId,
    pilotId: pilot.pilotId,
    arm,
    outcome: "failed",
    stopReason,
    error: String(error?.message ?? error),
  });
  console.error(`launcher_error: ${String(error?.message ?? error)}`);
  exitCode = 5;
} finally {
  proxy.kill("SIGKILL");
  writeText(path.join(attemptDir, "request", "proxy.log"), proxyOut);
}

process.exit(exitCode);
