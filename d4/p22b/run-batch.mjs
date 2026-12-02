import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";

const HERE = import.meta.dirname;
const ROOT = path.resolve(HERE, "..", "..");
const args = process.argv.slice(2);
const option = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const arm = option("--arm");
const caseId = option("--case");
const dryRun = args.includes("--dry-run");
if (!new Set(["before", "after"]).has(arm)) throw new Error("usage: node run-batch.mjs --arm before|after [--case id] [--dry-run]");
const manifestPath = path.join(HERE, "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const sha = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const digest = (file) => `sha256:${sha(file)}`;
const fail = (message, code = 1) => { console.error(`P22B_SAFETY_STOP: ${message}`); process.exit(code); };

// The freeze file binds this harness and the manifest before any dispatch.
const freezePath = path.join(HERE, "FREEZE.sha256");
if (!fs.existsSync(freezePath)) fail("FREEZE.sha256 is missing");
const freeze = new Map(fs.readFileSync(freezePath, "utf8").trim().split("\n").filter(Boolean).map((line) => {
  const [hash, file] = line.split(/\s+/);
  return [path.resolve(ROOT, file.replace(/^\*/, "")), hash];
}));
const expectedManifest = freeze.get(manifestPath);
if (!expectedManifest || expectedManifest !== sha(manifestPath)) fail("manifest does not match FREEZE.sha256");
if (manifest.status !== "PRE_REGISTERED") fail(`manifest status is ${manifest.status}, not PRE_REGISTERED`);

const binary = manifest.binaries[arm];
if (!binary || !fs.existsSync(binary.path)) fail(`missing ${arm} binary`);
if (sha(binary.path) !== binary.sha256) fail(`${arm} binary hash mismatch`);
if (sha(manifest.treatment[`${arm}Path`]) !== manifest.treatment[`${arm}Sha256`].replace(/^sha256:/, "")) {
  fail(`${arm} prompt digest mismatch`);
}
if (process.env.D12_INFERENCE_PROVIDER !== "sub2api") fail("D12_INFERENCE_PROVIDER must be sub2api");
if (process.env.D12_INFERENCE_BASE_URL !== manifest.model.baseUrl) fail("Sub2API base URL mismatch");
if (process.env.D12_INFERENCE_MODEL !== "gpt-6.1-terra") fail("Sub2API model env mismatch");
if (!process.env.D12_INFERENCE_API_KEY_FILE || !fs.existsSync(process.env.D12_INFERENCE_API_KEY_FILE)) fail("private Sub2API key file is missing");
if (process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_BASE_URL) fail("OpenRouter fallback is forbidden");
if (manifest.caps.bodyBytes !== 327680 || manifest.caps.requests !== 12 || manifest.caps.requestInputTokens !== 328256 || manifest.caps.aggregateInputTokens !== 3939072) fail("P22 successor cap drift");

const selected = caseId ? manifest.cases.filter((c) => c.id === caseId) : manifest.cases;
if (selected.length === 0) fail(`unknown case ${caseId}`);
for (const runCase of selected) {
  if (!fs.existsSync(path.join(ROOT, runCase.task))) fail(`${runCase.id}: task file missing`);
  if (digest(path.join(ROOT, runCase.task)) !== runCase.taskSha256) fail(`${runCase.id}: task digest mismatch`);
  for (const commit of [runCase.base, runCase.head]) {
    const probe = spawnSyncGit(runCase.repo, ["cat-file", "-e", `${commit}^{commit}`]);
    if (probe !== 0) fail(`${runCase.id}: missing commit ${commit}`);
  }
  for (const oracle of runCase.oracleExcluded) {
    if (runCase.authorized.some((file) => file === oracle || file.endsWith(`/${oracle}`))) {
      fail(`${runCase.id}: oracle file ${oracle} is authorized`);
    }
  }
  if (runCase.authorized.length === 0) fail(`${runCase.id}: empty authorized scope`);
}
if (dryRun) {
  console.log(JSON.stringify({ dryRun: true, arm, cases: selected.map((c) => c.id), binary: binary.sha256, manifest: expectedManifest }, null, 2));
  process.exit(0);
}

function spawnSyncGit(repo, gitArgs) {
  const result = spawnSync("git", ["-C", repo, ...gitArgs], { stdio: "ignore" });
  return result.status;
}

const proxyPath = manifest.proxy.path;
if (!fs.existsSync(proxyPath)) fail("bounded proxy is missing");
if (sha(proxyPath) !== manifest.proxy.sha256) fail("bounded proxy hash mismatch");

async function waitForPort(port) {
  for (let i = 0; i < 200; i++) {
    const open = await new Promise((resolve) => {
      const socket = net.connect(port, "127.0.0.1");
      socket.on("connect", () => { socket.destroy(); resolve(true); });
      socket.on("error", () => resolve(false));
    });
    if (open) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("proxy did not start");
}

for (const runCase of selected) {
  const out = path.join(HERE, "runs", runCase.id, arm);
  if (fs.existsSync(out)) fail(`${runCase.id}/${arm} already exists; a formal identity is immutable`);
  fs.mkdirSync(out, { recursive: true });
  const port = await new Promise((resolve) => {
    const server = net.createServer();
    server.listen(0, "127.0.0.1", () => { const p = server.address().port; server.close(() => resolve(p)); });
  });
  const ledger = path.join(out, "proxy-ledger.jsonl");
  const trace = path.join(out, "private-tool-trace.jsonl");
  const proxyArgs = [
    proxyPath, "--stage", `P22B-${runCase.id}-${arm}`, "--port", String(port),
    "--max-requests", String(manifest.caps.requests),
    "--max-input-tokens", String(manifest.caps.aggregateInputTokens),
    "--max-output-tokens", String(manifest.caps.aggregateOutputTokens),
    "--request-input-bytes", String(manifest.caps.bodyBytes),
    "--request-input-tokens", String(manifest.caps.requestInputTokens),
    "--request-output-tokens", String(manifest.caps.requestOutputTokens),
    "--input-special-token-allowance", String(manifest.caps.specialTokens),
    "--request-timeout-ms", String(manifest.caps.timeoutMs),
    "--model", manifest.model.requested,
    "--service-tier", manifest.model.serviceTier,
    "--effort", manifest.model.effort,
    "--enforce-identity", "--require-observed-model",
    "--allow-observed-provider", "OpenRouter,OpenAI",
    "--ledger", ledger,
  ];
  let proxyLog = "";
  const proxy = spawn(process.execPath, proxyArgs, { stdio: ["ignore", "pipe", "pipe"] });
  proxy.stdout.on("data", (b) => { proxyLog += b; });
  proxy.stderr.on("data", (b) => { proxyLog += b; });
  let stdout = "", stderr = "", code = -1;
  const startedAt = new Date().toISOString();
  const began = Date.now();
  try {
    await waitForPort(port);
    const nativeArgs = [
      "requirements", "--repo", runCase.repo, "--base", runCase.base, "--head", runCase.head,
      "--max-requests", String(manifest.caps.requests),
      "--max-completion-tokens", String(manifest.caps.requestOutputTokens),
      "--out", path.join(out, "requirements"),
      "--record-tool-trace", trace,
      "--live", "--llm-url", `http://127.0.0.1:${port}/v1`,
      "--llm-token", `p22b-${runCase.id}-${arm}-capability`,
      "--model", manifest.model.requested,
      "--llm-protocol", "openai-responses",
      "--run-label", `P22B-${runCase.id}-${arm}`,
      "--task-file", path.join(ROOT, runCase.task),
    ];
    for (const source of runCase.authorized) nativeArgs.push("--candidate", source);
    fs.writeFileSync(path.join(out, "command.json"), JSON.stringify({
      binary: binary.path, binarySha256: binary.sha256, arm, case: runCase.id,
      args: [...nativeArgs.slice(0, 18), "--candidate", `<${runCase.authorized.length} authorized paths>`],
      caps: manifest.caps, promptSha256: manifest.treatment[`${arm}Sha256`],
    }, null, 2) + "\n");
    const child = spawn(binary.path, nativeArgs, { cwd: runCase.repo, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.on("data", (b) => { stdout += b; });
    child.stderr.on("data", (b) => { stderr += b; });
    code = await new Promise((resolve) => child.on("close", resolve));
  } finally {
    proxy.kill("SIGKILL");
    fs.writeFileSync(path.join(out, "proxy.log"), proxyLog);
    fs.writeFileSync(path.join(out, "stdout.txt"), stdout);
    fs.writeFileSync(path.join(out, "stderr.txt"), stderr);
  }
  const elapsedMs = Date.now() - began;
  const records = fs.existsSync(ledger) ? fs.readFileSync(ledger, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
  const forwarded = records.filter((record) => record.decision === "forwarded");
  const refused = records.filter((record) => record.decision === "refused");
  const resultPath = path.join(out, "requirements", "result.json");
  const result = fs.existsSync(resultPath) ? JSON.parse(fs.readFileSync(resultPath, "utf8")) : null;
  const traceRecords = fs.existsSync(trace) ? fs.readFileSync(trace, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
  const intentRevisions = traceRecords.filter((record) => record.tool === "declare_intent" && record.status === "complete").map((record) => ({
    intent: record.intent_after,
    requirements: record.arguments?.requirements ?? [],
    revises: record.arguments?.revises ?? null,
    reason: record.arguments?.revision_reason ?? null,
  }));
  const observed = forwarded.map((record) => record.observedModel);
  if (observed.some((model) => model !== manifest.model.expectedObserved)) fail(`${runCase.id}/${arm}: observed model mismatch ${JSON.stringify(observed)}`, 5);
  if (forwarded.some((record) => record.identityVerified === false)) fail(`${runCase.id}/${arm}: provider identity not verified`, 5);
  const bodySeries = forwarded.map((record) => record.inputBytes);
  const envelopeFailure = refused.some((record) => record.code === "proxy_input_ceiling_exceeded") || (result?.stop_cause === "execution_failed" && /413|ceiling_exceeded/.test(result?.errors?.join(" ") ?? ""));
  const controlViolation = runCase.role === "control" && (result?.findings ?? []).some((finding) => finding.claim_kind === "violation");
  const receipt = {
    schema: "d4-p22b.run-receipt/v1",
    arm, case: runCase.id, family: runCase.family, role: runCase.role,
    startedAt, elapsedMs,
    binarySha256: binary.sha256, promptSha256: manifest.treatment[`${arm}Sha256`],
    ocrCommit: manifest.baseline[arm === "before" ? "ocrBefore" : "ocrAfter"],
    manifestSha256: expectedManifest,
    task: { path: runCase.task, sha256: runCase.taskSha256 },
    candidate: { repo: runCase.repo, base: runCase.base, head: runCase.head, authorizedSources: runCase.authorized.length, oracleExcluded: runCase.oracleExcluded },
    model: { requested: manifest.model.requested, observed },
    caps: manifest.caps,
    nativeExitCode: code,
    forwardedRequests: forwarded.length,
    refusedRequests: refused.length,
    charged: {
      inputTokens: forwarded.reduce((sum, record) => sum + Number(record.chargedInputTokens ?? record.usage?.input_tokens ?? 0), 0),
      outputTokens: forwarded.reduce((sum, record) => sum + Number(record.chargedOutputTokens ?? record.usage?.output_tokens ?? 0), 0),
    },
    serialized: { bodySeries, maxBodyBytes: bodySeries.length ? Math.max(...bodySeries) : null, firstBodyBytes: bodySeries.length ? bodySeries[0] : null },
    requirementsStatus: result?.status ?? null,
    stopCause: result?.stop_cause ?? null,
    statuses: Object.fromEntries((result?.requirements ?? []).map((item) => [item.id, item.status])),
    findings: (result?.findings ?? []).map((finding) => ({
      requirement: finding.requirement_id, kind: finding.claim_kind, path: finding.path,
      commit: finding.commit, revision: finding.revision, claim: finding.claim,
    })),
    intentRevisions,
    finalIntent: result?.intent ?? null,
    coverage: result?.coverage ?? null,
    errors: result?.errors ?? [],
    privateTrace: { path: "private-tool-trace.jsonl", sha256: fs.existsSync(trace) ? sha(trace) : null, events: traceRecords.length },
    envelopeFailure,
    controlViolation,
  };
  fs.writeFileSync(path.join(out, "receipt.json"), JSON.stringify(receipt, null, 2) + "\n");
  const retain = ["command.json", "receipt.json", "proxy-ledger.jsonl", "proxy.log", "stdout.txt", "stderr.txt", "requirements/result.json"];
  fs.writeFileSync(path.join(out, "FREEZE.sha256"), retain.filter((rel) => fs.existsSync(path.join(out, rel))).map((rel) => `${sha(path.join(out, rel))}  ${rel}`).join("\n") + "\n");
  console.log(JSON.stringify({
    arm, case: runCase.id, status: receipt.requirementsStatus, stop: receipt.stopCause,
    requests: receipt.forwardedRequests, refused: receipt.refusedRequests,
    inputTokens: receipt.charged.inputTokens, outputTokens: receipt.charged.outputTokens,
    maxBody: receipt.serialized.maxBodyBytes, findings: receipt.findings.length,
    envelopeFailure, controlViolation,
  }));
  if (envelopeFailure) fail(`${runCase.id}/${arm}: context envelope failure; batch stops`, 3);
  if (controlViolation) fail(`${runCase.id}/${arm}: correct control produced a violation; batch stops`, 4);
  if (code !== 0 && result?.status !== "partial") fail(`${runCase.id}/${arm}: native exit ${code} without a partial result`, 5);
}
