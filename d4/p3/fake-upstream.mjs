#!/usr/bin/env node
// Scripted OpenAI Responses API upstream for offline D4-P3 qualification.
//
// It is the only simulated component: the native OCR commands and the bounded
// proxy run unmodified, and the proxy forwards real HTTP to this server. Nothing
// here contacts a provider or holds a credential.
//
// Dialect: POST /responses, JSON (and SSE when the request asks for it), with the
// response fields the OCR `openai-responses` client reads: `output` items
// (message/output_text and function_call), `usage.input_tokens`/`output_tokens`.
//
// Scenarios exist to prove the proxy's fail-closed branches, not to model a real
// provider: normal, refusal, timeout, missing-usage, error, partial.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};

const PORT = Number(flag("port", 0));
const SCENARIO = flag("scenario", "normal");
const SCRIPT_FILE = flag("script", null);
const RECEIPTS = flag("receipts", null);
// --capture keeps the exact model-visible request body per turn, so qualification
// can assert what the native loop actually sent instead of trusting a manifest.
const CAPTURE = flag("capture", null);
const MODEL = flag("model", "openai/gpt-5.2");

const script = SCRIPT_FILE ? JSON.parse(fs.readFileSync(SCRIPT_FILE, "utf8")) : [];
let turn = 0;

const record = (entry) => {
  if (RECEIPTS === null) return;
  fs.appendFileSync(RECEIPTS, `${JSON.stringify(entry)}\n`, { mode: 0o600 });
};

function responseItem(text) {
  if (text === null || text === undefined) return [];
  return [{ type: "message", role: "assistant", content: [{ type: "output_text", text }] }];
}

function toolItems(calls) {
  return (calls ?? []).map((call, index) => ({
    type: "function_call",
    call_id: call.call_id ?? `call_${turn}_${index}`,
    name: call.name,
    arguments: typeof call.arguments === "string" ? call.arguments : JSON.stringify(call.arguments ?? {}),
    status: "completed",
  }));
}

const server = http.createServer((req, res) => {
  if (req.url !== "/responses" && req.url !== "/v1/responses") {
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: { message: "fake_upstream_path" } }));
    return;
  }
  const chunks = [];
  req.on("data", (chunk) => chunks.push(chunk));
  req.on("end", () => {
    const raw = Buffer.concat(chunks).toString("utf8");
    let body = null;
    try {
      body = JSON.parse(raw);
    } catch {
      body = null;
    }
    turn += 1;
    record({
      at: new Date().toISOString(),
      turn,
      bytes: Buffer.byteLength(raw),
      model: body?.model ?? null,
      maxOutputTokens: body?.max_output_tokens ?? null,
      reasoningEffort: body?.reasoning?.effort ?? null,
      scenario: SCENARIO,
    });
    if (CAPTURE !== null) {
      fs.mkdirSync(CAPTURE, { recursive: true });
      fs.writeFileSync(path.join(CAPTURE, `turn-${String(turn).padStart(2, "0")}.json`), `${JSON.stringify(body, null, 2)}\n`, { mode: 0o600 });
    }

    if (SCENARIO === "refusal") {
      res.writeHead(429, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { message: "fake_upstream_refusal", type: "rate_limit" } }));
      return;
    }
    if (SCENARIO === "timeout") return; // never answer; the proxy timeout fires
    if (SCENARIO === "partial") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end('{"id":"fake-partial","output":[{"type":"message","cont');
      return;
    }
    if (SCENARIO === "error") {
      res.writeHead(500, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { message: "fake_upstream_error" } }));
      return;
    }

    const step = script.length === 0 ? {} : script[Math.min(turn - 1, script.length - 1)];
    const text = step.text ?? null;
    const payload = {
      id: `fake-${turn}`,
      object: "response",
      created_at: Math.floor(Date.now() / 1000),
      status: "completed",
      model: MODEL,
      output: [...responseItem(text), ...toolItems(step.tool_calls)],
      usage:
        SCENARIO === "missing-usage"
          ? undefined
          : {
              input_tokens: step.input_tokens ?? 512,
              output_tokens: step.output_tokens ?? 24,
              total_tokens: (step.input_tokens ?? 512) + (step.output_tokens ?? 24),
            },
    };

    if (body?.stream === true) {
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.write(`event: response.completed\ndata: ${JSON.stringify({ type: "response.completed", response: payload })}\n\n`);
      res.end();
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(payload));
  });
});

server.listen(PORT, "127.0.0.1", () => {
  process.stdout.write(`fake upstream listening on http://127.0.0.1:${server.address().port}\n`);
  process.stdout.write(`fake upstream scenario=${SCENARIO} turns=${script.length} receipts=${RECEIPTS ?? "<disabled>"}\n`);
});

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
