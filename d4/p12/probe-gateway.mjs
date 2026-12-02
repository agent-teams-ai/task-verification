#!/usr/bin/env node
// D4-P12 compatibility probe for a loopback inference gateway (Sub2API standalone).
//
// It answers PART D's mandatory questions with real HTTP exchanges and records what
// it actually saw. A 200 is never treated as compatibility: model echo, tool-call
// shape, call identifiers, argument JSON, continuation, usage and error shape are
// each checked and each verdict is one of pass / fail / blocked / not_run.
//
// Credential rules: reads D4_SUB2API_API_KEY only, never prints or stores it, and
// keeps request headers out of the evidence except the gateway's request id.
//
// Usage:
//   node d4/p12/probe-gateway.mjs [--model <id>] [--out d4/p12/evidence/gateway-probe.json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? fallback : argv[i + 1];
};

const BASE = (flag("base", "http://127.0.0.1:8080/v1")).replace(/\/+$/, "");
const OUT = path.resolve(flag("out", path.join(HERE, "evidence", "gateway-probe.json")));
const MODEL = flag("model", null);
const KEY = (process.env.D4_SUB2API_API_KEY ?? "").trim();
const TIMEOUT_MS = Number(flag("timeout-ms", "60000"));

if (BASE !== "http://127.0.0.1:8080/v1") {
  process.stderr.write(`probe: refusing base ${BASE}; only http://127.0.0.1:8080/v1 is authorized\n`);
  process.exit(2);
}
if (KEY === "") {
  process.stderr.write("probe: D4_SUB2API_API_KEY is not set; nothing to authenticate with\n");
  process.exit(2);
}

const redact = (text) => (typeof text === "string" && KEY !== "" ? text.split(KEY).join("<redacted>") : text);
const checks = [];
const record = (check) => {
  checks.push(check);
  process.stdout.write(`${check.id.padEnd(4)} ${String(check.verdict).padEnd(8)} ${check.question}\n`);
};

async function call(method, suffix, body) {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response = null;
  let text = "";
  let failure = null;
  try {
    response = await fetch(`${BASE}${suffix}`, {
      method,
      headers: {
        authorization: `Bearer ${KEY}`,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    text = await response.text();
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error);
  } finally {
    clearTimeout(timer);
  }
  let json = null;
  try {
    json = text === "" ? null : JSON.parse(text);
  } catch {
    json = null;
  }
  return {
    status: response?.status ?? null,
    request_id: response?.headers.get("x-request-id") ?? null,
    ms: Date.now() - started,
    json,
    text: redact(text.slice(0, 4000)),
    failure,
  };
}

const tool = {
  type: "function",
  name: "read_file",
  description: "Read one file from the authorized snapshot.",
  parameters: {
    type: "object",
    properties: { path: { type: "string" } },
    required: ["path"],
    additionalProperties: false,
  },
  strict: false,
};

const userText = (text) => [{ role: "user", content: [{ type: "input_text", text }] }];
const outputText = (response) =>
  (response?.output ?? [])
    .filter((item) => item.type === "message")
    .flatMap((item) => item.content ?? [])
    .filter((part) => part.type === "output_text")
    .map((part) => part.text)
    .join("\n");

// ---- D1: model discovery -----------------------------------------------------
const discovery = await call("GET", "/models");
const models = Array.isArray(discovery.json?.data) ? discovery.json.data.map((m) => m.id) : [];
record({
  id: "D1",
  question: "model discovery returns documented ids",
  verdict: discovery.status === 200 && models.length > 0 ? "pass" : "fail",
  observed: { status: discovery.status, request_id: discovery.request_id, models, body: discovery.json ?? discovery.text, failure: discovery.failure },
});

const authBlocked = discovery.status === 401 || discovery.status === 403;
if (authBlocked || discovery.status !== 200) {
  for (const [id, question] of [
    ["D2", "reasoning configuration is accepted"],
    ["D3", "a tool call is returned with an identifier"],
    ["D4", "tool-call arguments are valid JSON"],
    ["D5", "a tool-result continuation completes"],
    ["D6", "the final response decodes to text"],
    ["D7", "partial or incomplete output is signalled"],
    ["D8", "token accounting is usable"],
    ["D9", "an unknown model is refused explicitly"],
  ]) {
    record({ id, question, verdict: "blocked", observed: { blocked_by: "D1", discovery_status: discovery.status } });
  }
  const evidence = {
    schema: "d4-p12.gateway-probe/v1",
    at: new Date().toISOString(),
    base: BASE,
    model: MODEL,
    outcome: authBlocked ? "blocked_gateway_refused_credential" : "blocked_model_discovery",
    blocker: discovery.json ?? discovery.text,
    checks,
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify(evidence, null, 2)}\n`);
  process.stdout.write(`probe blocked at D1; evidence written to ${path.relative(ROOT, OUT)}\n`);
  process.exit(3);
}

const MODEL_ID = MODEL ?? (models.length === 1 ? models[0] : null);
if (MODEL_ID === null) {
  process.stderr.write(`probe: --model is required; gateway offers ${models.join(", ")}\n`);
  process.exit(2);
}
if (!models.includes(MODEL_ID)) {
  process.stderr.write(`probe: ${MODEL_ID} is not in the gateway's model list\n`);
  process.exit(2);
}

// ---- D2/D3: reasoning configuration and a tool call --------------------------
const toolCall = await call("POST", "/responses", {
  model: MODEL_ID,
  input: userText("Read the file internal/quota/rearm.go and report only its first line."),
  tools: [tool],
  tool_choice: "auto",
  reasoning: { effort: "medium" },
  max_output_tokens: 2048,
});
const toolItems = (toolCall.json?.output ?? []).filter((item) => item.type === "function_call");
const callItem = toolItems[0] ?? null;
record({
  id: "D2",
  question: "reasoning configuration is accepted",
  verdict: toolCall.status === 200 && !/reasoning/i.test(toolCall.text) ? "pass" : "fail",
  observed: { status: toolCall.status, request_id: toolCall.request_id, ms: toolCall.ms, model_echo: toolCall.json?.model ?? null, body: toolCall.json ?? toolCall.text },
});
record({
  id: "D3",
  question: "a tool call is returned with an identifier",
  verdict: callItem && typeof callItem.call_id === "string" && callItem.call_id !== "" ? "pass" : "fail",
  observed: { status: toolCall.status, items: toolItems, all_output_types: (toolCall.json?.output ?? []).map((i) => i.type) },
});

let parsedArgs = null;
try {
  parsedArgs = callItem ? JSON.parse(callItem.arguments ?? "") : null;
} catch {
  parsedArgs = null;
}
record({
  id: "D4",
  question: "tool-call arguments are valid JSON",
  verdict: parsedArgs && typeof parsedArgs.path === "string" ? "pass" : "fail",
  observed: { name: callItem?.name ?? null, arguments: callItem?.arguments ?? null, parsed: parsedArgs },
});

// ---- D5/D6: continuation with the tool result --------------------------------
if (callItem === null) {
  record({ id: "D5", question: "a tool-result continuation completes", verdict: "blocked", observed: { blocked_by: "D3" } });
  record({ id: "D6", question: "the final response decodes to text", verdict: "blocked", observed: { blocked_by: "D3" } });
} else {
  const continuation = await call("POST", "/responses", {
    model: MODEL_ID,
    input: [
      ...userText("Read the file internal/quota/rearm.go and report only its first line."),
      callItem,
      { type: "function_call_output", call_id: callItem.call_id, output: "package quota" },
    ],
    tools: [tool],
    reasoning: { effort: "medium" },
    max_output_tokens: 2048,
  });
  const text = outputText(continuation.json);
  record({
    id: "D5",
    question: "a tool-result continuation completes",
    verdict: continuation.status === 200 && continuation.json?.status === "completed" ? "pass" : "fail",
    observed: { status: continuation.status, request_id: continuation.request_id, response_status: continuation.json?.status ?? null, ms: continuation.ms, body: continuation.json ?? continuation.text },
  });
  record({
    id: "D6",
    question: "the final response decodes to text",
    verdict: continuation.status === 200 && text.trim() !== "" ? "pass" : "fail",
    observed: { text: text.slice(0, 500) },
  });
}

// ---- D7: incomplete handling -------------------------------------------------
const incomplete = await call("POST", "/responses", {
  model: MODEL_ID,
  input: userText("Write a 2000 word essay about quota rearm semantics."),
  max_output_tokens: 16,
});
const incompleteSignalled =
  incomplete.status === 200
    ? incomplete.json?.status === "incomplete" || incomplete.json?.incomplete_details != null
    : incomplete.status !== null && incomplete.status >= 400;
record({
  id: "D7",
  question: "partial or incomplete output is signalled",
  verdict: incompleteSignalled ? "pass" : "fail",
  observed: { status: incomplete.status, response_status: incomplete.json?.status ?? null, incomplete_details: incomplete.json?.incomplete_details ?? null, body: incomplete.json ?? incomplete.text },
});

// ---- D8: usage accounting ----------------------------------------------------
const usage = toolCall.json?.usage ?? null;
const usable = usage !== null && Number.isFinite(Number(usage.input_tokens)) && Number.isFinite(Number(usage.output_tokens));
record({
  id: "D8",
  question: "token accounting is usable",
  verdict: usable ? "pass" : "fail",
  observed: { usage },
});

// ---- D9: explicit provider error --------------------------------------------
const unknownModel = await call("POST", "/responses", {
  model: "d4-nonexistent-model-probe",
  input: userText("ping"),
  max_output_tokens: 16,
});
const explicitError = unknownModel.status !== null && unknownModel.status >= 400 && unknownModel.json?.error != null;
record({
  id: "D9",
  question: "an unknown model is refused explicitly",
  verdict: explicitError ? "pass" : "fail",
  observed: { status: unknownModel.status, request_id: unknownModel.request_id, body: unknownModel.json ?? unknownModel.text },
});

const verdicts = checks.map((c) => c.verdict);
const outcome = verdicts.includes("fail") ? "incompatible" : verdicts.includes("blocked") ? "blocked" : "compatible";
const evidence = {
  schema: "d4-p12.gateway-probe/v1",
  at: new Date().toISOString(),
  base: BASE,
  model: MODEL_ID,
  models_offered: models,
  outcome,
  tool_call_round_trip: outcome === "compatible",
  checks,
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, `${JSON.stringify(evidence, null, 2)}\n`);
process.stdout.write(`probe ${outcome}; evidence written to ${path.relative(ROOT, OUT)}\n`);
process.exit(outcome === "compatible" ? 0 : 1);
