#!/usr/bin/env node
// One bounded paid compatibility probe for D4-P3.
//
// It exists because a metadata call proves nothing about the two things the formal
// batch depends on: that the Responses dialect accepts a tool definition and returns
// a decodable tool call, and that usage is reported in a form the proxy can bill.
// The probe therefore goes through the same bounded proxy, under the same pinned
// model, effort and service tier, and is admitted by the same ceilings. It is a
// separate reservation of exactly one request and it writes its own ledger; it can
// never enlarge the batch's allowance.
//
// Rules it keeps:
//   - the credential exists only in the proxy's environment, never in this process's
//     request or in the record it writes;
//   - no header, token or key is ever serialized into the artifact;
//   - a failure is preserved as written evidence and nothing is retried silently.
//
// Usage: node d4/p3/probe.mjs --authorize-live --out <fresh dir> [--grant-usd n]
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  INPUT_BODY_BYTES,
  INPUT_TOKEN_CEILING,
  MODEL,
  PATHS,
  PRICING,
  REASONING_EFFORT,
  SERVICE_TIER,
} from "./limits.mjs";
import { assertProxyTarget, proxyEnvironment, resolveMode } from "./mode.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RESEARCH_ROOT = path.resolve(HERE, "..", "..");
const PROXY = path.join(RESEARCH_ROOT, "synthetic", "tooling", "openrouter-bounded-proxy.mjs");
const MANIFEST_PATH = path.join(HERE, "manifest.json");

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const index = argv.indexOf(`--${name}`);
  return index === -1 ? fallback : argv[index + 1];
};
const OUT = path.resolve(flag("out", path.join(HERE, "runs", "probe")));
// A candidate model may be probed before it is frozen, so selection can be based on
// evidence instead of a list entry. The frozen run always uses limits.mjs.
const PROBED_MODEL = flag("model", MODEL);
const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));

const mode = resolveMode({ live: true, authorizeLive: argv.includes("--authorize-live"), manifest });
if (mode.mode !== "live") throw new Error("probe_refuses_offline");
assertProxyTarget({ resolved: mode, upstream: mode.upstream });

fs.mkdirSync(OUT, { recursive: true });
const proxyLog = path.join(OUT, "proxy.log");
const ledger = path.join(OUT, "probe-ledger.jsonl");

// The probe is admitted at the ordinary path's envelope: it is the stricter of the
// two (16,384 output) and is the shape the review side will use unchanged.
const outTokens = PATHS.O.outputTokens;
const proxyArgs = [
  PROXY,
  "--port", "0",
  "--ledger-replay",
  "--reserve-records",
  "--inject-profile",
  "--stage", "P3-PROBE",
  "--ledger", ledger,
  "--max-requests", "1",
  "--max-input-tokens", String(INPUT_TOKEN_CEILING),
  "--max-output-tokens", String(outTokens),
  "--request-input-tokens", String(INPUT_TOKEN_CEILING),
  "--request-input-bytes", String(INPUT_BODY_BYTES),
  "--request-output-tokens", String(outTokens),
  "--input-enforcement", "bytes",
  "--model", PROBED_MODEL,
  "--service-tier", SERVICE_TIER,
  "--effort", REASONING_EFFORT,
  "--request-timeout-ms", "150000",
  "--upstream", mode.upstream,
];
const logFd = fs.openSync(proxyLog, "a");
const proxy = spawn(process.execPath, proxyArgs, {
  env: proxyEnvironment({ mode: "live", home: path.join(OUT, "home") }),
  stdio: ["ignore", logFd, logFd],
});
fs.closeSync(logFd);

function readPort() {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (fs.existsSync(proxyLog)) {
      const match = fs.readFileSync(proxyLog, "utf8").match(/127\.0\.0\.1:(\d+)/);
      if (match) return Number(match[1]);
    }
    const until = Date.now() + 100;
    while (Date.now() < until) {
      /* bounded spin */
    }
  }
  return null;
}

const port = readPort();
if (port === null) {
  proxy.kill("SIGTERM");
  fs.writeFileSync(path.join(OUT, "probe.json"), `${JSON.stringify({ schema: "d4-p3.probe/v1", ok: false, failure: "proxy_not_ready" }, null, 2)}\n`);
  process.stderr.write("PROBE fail proxy_not_ready\n");
  process.exit(2);
}

// One request. The tool schema is the minimum that proves the channel: a function
// with one string argument, offered with tool_choice "auto" so the model decides.
const body = {
  model: PROBED_MODEL,
  max_output_tokens: 1024,
  reasoning: { effort: REASONING_EFFORT },
  service_tier: SERVICE_TIER,
  input: [
    {
      role: "system",
      content: "You are a transport conformance probe. Do not explain; use the tool.",
    },
    {
      role: "user",
      content: "Call the read_file tool exactly once with path \"README.md\".",
    },
  ],
  tools: [
    {
      type: "function",
      name: "read_file",
      description: "Read one file from the repository.",
      parameters: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
        additionalProperties: false,
      },
    },
  ],
  tool_choice: "auto",
};
const payload = JSON.stringify(body);

const started = Date.now();
let status = null;
let replyText = null;
let failure = null;
try {
  const response = await fetch(`http://127.0.0.1:${port}/responses`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer p3-probe-capability" },
    body: payload,
    signal: AbortSignal.timeout(160_000),
  });
  status = response.status;
  replyText = await response.text();
} catch (error) {
  failure = `transport:${error.name}`;
}
const elapsedMs = Date.now() - started;
proxy.kill("SIGTERM");

let reply = null;
try {
  reply = replyText === null ? null : JSON.parse(replyText);
} catch {
  failure = failure ?? "reply_not_json";
}
const usage = reply?.usage ?? null;
const output = Array.isArray(reply?.output) ? reply.output : [];
const functionCall = output.find((item) => item?.type === "function_call") ?? null;
const message = output.find((item) => item?.type === "message") ?? null;
const visibleText = message?.content?.map?.((part) => part?.text ?? "").join("") ?? null;
const charge = usage && Number.isFinite(usage.input_tokens) && Number.isFinite(usage.output_tokens)
  ? Number(((usage.input_tokens * PRICING.inputPerMillion + usage.output_tokens * PRICING.outputPerMillion) / 1_000_000).toFixed(8))
  : null;

const ledgerRecords = fs.existsSync(ledger)
  ? fs.readFileSync(ledger, "utf8").split("\n").filter(Boolean).map((line) => {
    try {
      return JSON.parse(line);
    } catch {
      return { corrupt: true };
    }
  })
  : [];
const forwarded = ledgerRecords.filter((record) => record.decision === "forwarded");
const halted = ledgerRecords.find((record) => record.halted)?.halted ?? null;

const record = {
  schema: "d4-p3.probe/v1",
  at: new Date().toISOString(),
  mode: mode.mode,
  dispatch: mode.dispatch,
  provider_credential_in_proxy: mode.credential.present,
  provider_credential_source: mode.credential.source,
  credential_in_probe_process_request: false,
  model: PROBED_MODEL,
  reasoning_effort: REASONING_EFFORT,
  service_tier: SERVICE_TIER,
  endpoint: `${mode.upstream}${manifest.model.endpoint_path}`,
  request: {
    bytes: payload.length,
    input_ceiling_bytes: INPUT_BODY_BYTES,
    max_output_tokens: body.max_output_tokens,
    tool_count: body.tools.length,
    tool_choice: body.tool_choice,
  },
  response: {
    status,
    id: reply?.id ?? null,
    object: reply?.object ?? null,
    model: reply?.model ?? null,
    status_field: reply?.status ?? null,
    output_types: output.map((item) => item?.type ?? null),
    function_call: functionCall === null ? null : { name: functionCall.name ?? null, arguments: functionCall.arguments ?? null },
    visible_text: visibleText,
    usage,
  },
  checks: {
    authenticated: status === 200,
    model_identity_matches: (reply?.model ?? null) === PROBED_MODEL || String(reply?.model ?? "").startsWith(`${PROBED_MODEL}`),
    responses_api: reply?.object === "response",
    reasoning_accepted: status === 200 && halted === null,
    tool_call_returned: functionCall !== null,
    usage_reported: usage !== null && Number.isFinite(usage?.input_tokens) && Number.isFinite(usage?.output_tokens),
    completion_decoded: functionCall !== null || visibleText !== null,
    proxy_forwarded: forwarded.length === 1,
  },
  charged: {
    input_tokens: usage?.input_tokens ?? null,
    output_tokens: usage?.output_tokens ?? null,
    usd: charge,
    note: "computed from reported usage at the frozen list price; the provider statement is authoritative",
  },
  proxy: { forwarded: forwarded.length, halted, refusals: ledgerRecords.filter((record) => record.decision === "refused").map((record) => record.code) },
  elapsed_ms: elapsedMs,
  failure,
  ok: false,
};
record.ok = Object.values(record.checks).every(Boolean) && failure === null;
fs.writeFileSync(path.join(OUT, "probe.json"), `${JSON.stringify(record, null, 2)}\n`);
process.stdout.write(`PROBE ok=${record.ok} status=${status} model=${record.response.model} charge=${charge} checks=${JSON.stringify(record.checks)}\n`);
process.exit(record.ok ? 0 : 1);
