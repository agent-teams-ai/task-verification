// One bounded native check-citation evaluation, version 2. The existing native binary and
// the existing bounded proxy are used unchanged; the credential stays in the
// proxy only. Pre-registration is in PRE-REGISTRATION.md.
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";

import {
  BASE,
  EFFORT,
  MODEL,
  RUN_DIR,
  SERVICE_TIER,
  V1,
  sha256,
  writeJson,
  writeText,
} from "../lib.mjs";

const NATIVE = path.join(RUN_DIR, "native-v2");
const FREEZE = JSON.parse(fs.readFileSync(path.join(NATIVE, "FREEZE-NATIVE-V2.json"), "utf8"));
const fail = (code, message, exit = 3) => { console.error(`${code}: ${message}`); process.exit(exit); };

// The original Direction B helper is intentionally fixed at one request per
// formal arm. Native V2 is a separately frozen three-request profile, so it
// owns this explicit proxy configuration instead of inheriting that arm cap.
function nativeProxyArgs({ stage, port, ledger, caps, maxRequests }) {
  return [
    "--stage", stage,
    "--port", String(port),
    "--max-requests", String(maxRequests),
    "--max-input-tokens", String(caps.inputTokens * maxRequests),
    "--max-output-tokens", String(caps.outputTokens * maxRequests),
    "--request-input-bytes", String(caps.inputBodyBytes),
    "--request-input-tokens", String(caps.inputTokens),
    "--request-output-tokens", String(caps.outputTokens),
    "--input-special-token-allowance", String(caps.specialTokenAllowance),
    "--request-timeout-ms", "150000",
    "--model", MODEL,
    "--service-tier", SERVICE_TIER,
    "--effort", EFFORT,
    "--enforce-identity",
    "--require-observed-model",
    "--allow-observed-provider", "OpenRouter,OpenAI",
    "--ledger", ledger,
  ];
}

const provider = (process.env.D12_INFERENCE_PROVIDER ?? "").trim();
const baseUrl = (process.env.D12_INFERENCE_BASE_URL ?? "").trim();
const keyFile = (process.env.D12_INFERENCE_API_KEY_FILE ?? "").trim();
const providerModel = (process.env.D12_INFERENCE_MODEL ?? "").trim();
const binary = (process.env.D12_B4_NATIVE_BINARY ?? "").trim();
if (provider !== "sub2api") fail("PROVIDER_NOT_SELECTED", "D12_INFERENCE_PROVIDER=sub2api is required");
if (baseUrl !== "http://127.0.0.1:8080/v1") fail("UNEXPECTED_ORIGIN", "only the verified loopback origin is admitted");
if (!keyFile || !fs.existsSync(keyFile)) fail("CREDENTIAL_UNAVAILABLE", "private credential file absent");
if (providerModel !== "gpt-6.1-terra") fail("MODEL_MISMATCH", "expected gpt-6.1-terra");
if (!binary || !fs.existsSync(binary)) fail("BINARY_MISSING", "D12_B4_NATIVE_BINARY must be the built OCR binary");
if (sha256(fs.readFileSync(binary)) !== FREEZE.binarySha256) fail("BINARY_DRIFT", "native binary does not match the pre-registered hash");
if (process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_BASE_URL) fail("FALLBACK_PRESENT", "no OpenRouter fallback is permitted");

const freePort = async () => {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
};
const port = await freePort();
const ledgerPath = path.join(NATIVE, "request", "ledger.jsonl");
fs.mkdirSync(path.dirname(ledgerPath), { recursive: true });
const caps = FREEZE.caps;
const proxy = spawn(process.execPath, [
  FREEZE.proxyPath,
  ...nativeProxyArgs({ stage: "d12-b4-native-citation-v2", port, ledger: ledgerPath, caps, maxRequests: FREEZE.maxRequests }),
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

const out = path.join(NATIVE, "artifacts");
fs.mkdirSync(out, { recursive: true });
const startedAt = new Date().toISOString();
const args = [
  "requirements",
  "--repo", FREEZE.repo,
  "--base", BASE,
  "--head", FREEZE.head,
  ...FREEZE.authorizedFiles.flatMap((file) => ["--candidate", file]),
  "--task-file", FREEZE.taskFile,
  "--checks-file", FREEZE.checksFile,
  "--max-requests", String(FREEZE.maxRequests),
  "--out", out,
  "--live",
  "--llm-url", `http://127.0.0.1:${port}/v1`,
  "--llm-token", "loopback-execution-bearer",
  "--model", "openai/gpt-6.1-terra",
  "--run-label", "d12-b4-native-citation-v2",
];

let exitCode = 0;
let stdout = "";
let stderr = "";
let elapsedMs = null;
try {
  await waitReady();
  const started = Date.now();
  const run = spawn(binary, args, { cwd: FREEZE.repo, stdio: ["ignore", "pipe", "pipe"] });
  run.stdout.on("data", (chunk) => (stdout += chunk.toString("utf8")));
  run.stderr.on("data", (chunk) => (stderr += chunk.toString("utf8")));
  const code = await new Promise((resolve) => run.on("close", resolve));
  elapsedMs = Date.now() - started;
  const ledgerLines = fs.existsSync(ledgerPath)
    ? fs.readFileSync(ledgerPath, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse)
    : [];
  const forwarded = ledgerLines.filter((line) => line.decision === "forwarded");
  const resultPath = path.join(out, "result.json");
  const result = fs.existsSync(resultPath) ? JSON.parse(fs.readFileSync(resultPath, "utf8")) : null;
  const findings = result?.findings ?? [];
  const checkFindings = findings.filter((finding) => finding.evidence_kind === "check");
  writeJson(path.join(NATIVE, "result.json"), {
    schema: "d12-direction-b-v2.native-evaluation/v2",
    preRegistration: "native-v2/PRE-REGISTRATION.md",
    freezeSha256: sha256(fs.readFileSync(path.join(NATIVE, "FREEZE-NATIVE-V2.json"))),
    startedAt,
    elapsedMs,
    nativeExitCode: code,
    forwardedRequests: forwarded.length,
    charged: {
      inputTokens: forwarded.reduce((sum, line) => sum + (line.chargedInputTokens ?? 0), 0),
      outputTokens: forwarded.reduce((sum, line) => sum + (line.chargedOutputTokens ?? 0), 0),
    },
    observedModels: forwarded.map((line) => line.observedModel),
    statuses: Object.fromEntries((result?.requirements ?? []).map((item) => [item.id, item.status])),
    findingEvidenceKinds: findings.map((finding) => finding.evidence_kind),
    checkCitations: checkFindings.map((finding) => ({
      requirementId: finding.requirement_id,
      checkId: finding.check_id,
      status: finding.status,
      claim: finding.claim,
    })),
    outcome: checkFindings.length > 0 ? "CHECK_CITATION_OBSERVED" : "SOURCE_ONLY_DECISION",
  });
  writeText(path.join(NATIVE, "stdout.txt"), stdout);
  writeText(path.join(NATIVE, "stderr.txt"), stderr);
  if (code !== 0) exitCode = 5;
  console.log(JSON.stringify({
    nativeExitCode: code,
    forwardedRequests: forwarded.length,
    statuses: Object.fromEntries((result?.requirements ?? []).map((item) => [item.id, item.status])),
    findingEvidenceKinds: findings.map((finding) => finding.evidence_kind),
    checkCitations: checkFindings.length,
    elapsedMs,
  }, null, 2));
} catch (error) {
  writeJson(path.join(NATIVE, "result.json"), { schema: "d12-direction-b-v2.native-evaluation/v2", outcome: "launcher_error", error: String(error?.message ?? error) });
  console.error(`launcher_error: ${String(error?.message ?? error)}`);
  exitCode = 5;
} finally {
  proxy.kill("SIGKILL");
  writeText(path.join(NATIVE, "request", "proxy.log"), proxyOut);
}
process.exit(exitCode);
