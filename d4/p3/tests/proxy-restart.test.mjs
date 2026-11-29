// The proxy is the only component that speaks to the provider. These tests pin the
// D4-P3 additions — restart replay and pre-forward reservations — and the
// enforcement the launcher relies on: request cap, input byte bound, output ceiling
// and fail-closed handling of an unknown outcome.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  INPUT_BODY_BYTES,
  INPUT_TOKEN_CEILING,
  MODEL,
  REASONING_EFFORT,
  SERVICE_TIER,
  SPECIAL_TOKEN_ALLOWANCE,
} from "../limits.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROXY = path.join(HERE, "..", "..", "..", "synthetic", "tooling", "openrouter-bounded-proxy.mjs");
const FAKE = path.join(HERE, "..", "fake-upstream.mjs");
const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), "d4-p3-proxy-"));

function waitForPort(file, { timeoutMs = 10_000 } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (fs.existsSync(file)) {
      // The last banner wins: a restarted proxy appends to the same log.
      const matches = [...fs.readFileSync(file, "utf8").matchAll(/127\.0\.0\.1:(\d+)/g)];
      if (matches.length > 0) return Number(matches[matches.length - 1][1]);
    }
  }
  throw new Error(`no port in ${file}`);
}

function start(command, args, logPath, env = {}) {
  const out = fs.openSync(logPath, "a");
  const child = spawn(command, args, { env: { ...process.env, ...env }, stdio: ["ignore", out, out] });
  fs.closeSync(out);
  return child;
}

async function startPair({ dir, scenario = "normal", maxRequests = 3, outputCeiling = 2048 }) {
  const fakeLog = path.join(dir, "fake.log");
  fs.rmSync(fakeLog, { force: true });
  const fake = start(process.execPath, [FAKE, "--port", "0", "--scenario", scenario], fakeLog);
  const fakePort = waitForPort(fakeLog);
  const proxyLog = path.join(dir, "proxy.log");
  fs.rmSync(proxyLog, { force: true });
  const ledger = path.join(dir, "proxy-ledger.jsonl");
  const proxy = start(process.execPath, [
    PROXY,
    "--port", "0",
    "--stage", "test",
    "--ledger", ledger,
    "--ledger-replay",
    "--reserve-records",
    "--max-requests", String(maxRequests),
    "--max-input-tokens", String(maxRequests * INPUT_TOKEN_CEILING),
    "--max-output-tokens", String(maxRequests * outputCeiling),
    "--request-input-tokens", String(INPUT_TOKEN_CEILING),
    "--request-input-bytes", String(INPUT_BODY_BYTES),
    "--request-output-tokens", String(outputCeiling),
    "--input-enforcement", "bytes",
    "--model", MODEL,
    "--service-tier", SERVICE_TIER,
    "--effort", REASONING_EFFORT,
    "--request-timeout-ms", "400",
    "--upstream", `http://127.0.0.1:${fakePort}`,
    "--allow-insecure-upstream",
  ], proxyLog, { OPENROUTER_API_KEY: "offline-fake-upstream" });
  const proxyPort = waitForPort(proxyLog);
  return {
    proxy,
    fake,
    ledger,
    url: `http://127.0.0.1:${proxyPort}/responses`,
    async stop() {
      proxy.kill("SIGTERM");
      fake.kill("SIGTERM");
      await new Promise((resolve) => setTimeout(resolve, 100));
    },
  };
}

const body = (index, overrides = {}) =>
  JSON.stringify({ model: MODEL, input: `request ${index}`, max_output_tokens: 1024, ...overrides });

const call = (url, text) =>
  fetch(url, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer capability" }, body: text });

test("request N is admitted and N+1 is refused before dispatch", async () => {
  const dir = tempDir();
  const pair = await startPair({ dir, maxRequests: 2 });
  try {
    assert.equal((await call(pair.url, body(1))).status, 200);
    assert.equal((await call(pair.url, body(2))).status, 200);
    const refused = await call(pair.url, body(3));
    assert.equal(refused.status, 429);
    assert.equal((await refused.json()).error.code, "request_cap");
    const log = fs.readFileSync(pair.ledger, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(log.filter((entry) => entry.decision === "forwarded").length, 2);
    assert.equal(log.filter((entry) => entry.decision === "refused").length, 1);
  } finally {
    await pair.stop();
  }
});

test("a restart replays the ledger and cannot reset the request allowance", async () => {
  const dir = tempDir();
  const first = await startPair({ dir, maxRequests: 2 });
  assert.equal((await call(first.url, body(1))).status, 200);
  assert.equal((await call(first.url, body(2))).status, 200);
  await first.stop();

  const second = await startPair({ dir, maxRequests: 2 });
  try {
    const refused = await call(second.url, body(3));
    assert.equal(refused.status, 429, "the restarted proxy admitted a third request");
    assert.equal((await refused.json()).error.code, "request_cap");
  } finally {
    await second.stop();
  }
});

test("an in-flight reservation survives a kill and halts the restarted stage", async () => {
  const dir = tempDir();
  const first = await startPair({ dir, scenario: "timeout", maxRequests: 3 });
  // Forward a request the upstream never answers, then kill the proxy mid-flight.
  call(first.url, body(1)).catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 150));
  first.proxy.kill("SIGKILL");
  first.fake.kill("SIGTERM");
  await new Promise((resolve) => setTimeout(resolve, 150));

  const log = fs.readFileSync(path.join(dir, "proxy-ledger.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line));
  const pending = log.filter((entry) => entry.decision === "reserved");
  assert.equal(pending.length, 1, "the pre-forward reservation was not written");

  const second = await startPair({ dir, scenario: "normal", maxRequests: 3 });
  try {
    const halted = await call(second.url, body(2));
    assert.equal(halted.status, 402);
    const error = await halted.json();
    assert.equal(error.error.code, "proxy_halted");
    assert.equal(error.error.message, "proxy_halted");
  } finally {
    await second.stop();
  }
});

// The reservation must dominate what is actually forwarded, after the proxy has
// injected the output ceiling and the reasoning profile. That is the only version of
// the bound that can be defended: the provider tokenizes the forwarded bytes.
test("the reservation dominates every forwarded byte plus the framing allowance", async () => {
  const dir = tempDir();
  const pair = await startPair({ dir, maxRequests: 1 });
  try {
    const payload = { model: MODEL, input: "y".repeat(INPUT_BODY_BYTES - 600) };
    const response = await call(pair.url, JSON.stringify(payload));
    assert.equal(response.status, 200);
    const log = fs.readFileSync(pair.ledger, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    const reserved = log.find((entry) => entry.decision === "reserved");
    const forwarded = log.find((entry) => entry.decision === "forwarded");
    assert.equal(reserved.reservedIn, INPUT_TOKEN_CEILING);
    assert.ok(
      reserved.reservedIn - forwarded.forwardedBytes >= SPECIAL_TOKEN_ALLOWANCE,
      `reservation ${reserved.reservedIn} does not leave ${SPECIAL_TOKEN_ALLOWANCE} tokens over ${forwarded.forwardedBytes} forwarded bytes`,
    );
  } finally {
    await pair.stop();
  }
});

// A body admitted at the byte ceiling is still refused when the proxy's own
// injections would push the forwarded payload past it: the check runs on the final
// bytes, not the received ones.
test("a body at the byte ceiling is refused once proxy mutations grow it", async () => {
  const dir = tempDir();
  const pair = await startPair({ dir, maxRequests: 2 });
  try {
    const empty = JSON.stringify({ model: MODEL, input: "" });
    const pad = INPUT_BODY_BYTES - Buffer.byteLength(empty);
    const padded = JSON.stringify({ model: MODEL, input: "z".repeat(pad) });
    assert.equal(Buffer.byteLength(padded), INPUT_BODY_BYTES);
    assert.doesNotThrow(() => JSON.parse(padded));
    const refused = await call(pair.url, padded);
    assert.equal(refused.status, 413);
    const body = await refused.json();
    assert.match(JSON.stringify(body), /proxy_forward_bytes_exceeded|proxy_input_ceiling_exceeded/);
    const log = fs.readFileSync(pair.ledger, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(log.filter((entry) => entry.decision === "forwarded").length, 0);
  } finally {
    await pair.stop();
  }
});

test("malformed JSON is refused before dispatch", async () => {
  const dir = tempDir();
  const pair = await startPair({ dir, maxRequests: 2 });
  try {
    const refused = await call(pair.url, '{"model": "openai/gpt-5.2", "input": ');
    assert.ok([400, 413].includes(refused.status), `status ${refused.status}`);
    const log = fs.readFileSync(pair.ledger, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(log.filter((entry) => entry.decision === "forwarded").length, 0);
  } finally {
    await pair.stop();
  }
});

test("an oversized body is refused before it reaches the upstream", async () => {
  const dir = tempDir();
  const pair = await startPair({ dir, maxRequests: 3 });
  try {
    const huge = JSON.stringify({ model: MODEL, input: "x".repeat(INPUT_BODY_BYTES + 10), max_output_tokens: 256 });
    const refused = await call(pair.url, huge);
    assert.equal(refused.status, 413);
    assert.equal((await refused.json()).error.code, "proxy_input_ceiling_exceeded");
    // The refusal is counted as an attempt but nothing was forwarded.
    const log = fs.readFileSync(pair.ledger, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(log.filter((entry) => entry.decision === "forwarded").length, 0);
  } finally {
    await pair.stop();
  }
});

test("a declared output ceiling above the request ceiling is refused, not clamped", async () => {
  const dir = tempDir();
  const pair = await startPair({ dir, maxRequests: 3, outputCeiling: 2048 });
  try {
    const refused = await call(pair.url, body(1, { max_output_tokens: 16384 }));
    assert.equal(refused.status, 413);
    assert.equal((await refused.json()).error.code, "proxy_output_ceiling_exceeded");
  } finally {
    await pair.stop();
  }
});

test("a missing output ceiling is injected so the provider cannot spend beyond the reservation", async () => {
  const dir = tempDir();
  const pair = await startPair({ dir, maxRequests: 3, outputCeiling: 2048 });
  try {
    const request = JSON.stringify({ model: MODEL, input: "no ceiling declared" });
    const response = await call(pair.url, request);
    assert.equal(response.status, 200);
    const log = fs.readFileSync(pair.ledger, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    const forwarded = log.find((entry) => entry.decision === "forwarded");
    assert.equal(forwarded.injectedMaxOutputTokens, 2048);
    assert.equal(forwarded.usagePresent, true);
    assert.ok(forwarded.chargedInputTokens <= INPUT_TOKEN_CEILING);
  } finally {
    await pair.stop();
  }
});

test("missing usage keeps the full reservation and halts the stage", async () => {
  const dir = tempDir();
  const pair = await startPair({ dir, scenario: "missing-usage", maxRequests: 3 });
  try {
    assert.equal((await call(pair.url, body(1))).status, 200);
    const log = fs.readFileSync(pair.ledger, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    const forwarded = log.find((entry) => entry.decision === "forwarded");
    assert.equal(forwarded.usagePresent, false);
    assert.equal(forwarded.halted, "usage_unreliable");
    assert.equal(forwarded.chargedInputTokens, INPUT_TOKEN_CEILING);
    const halted = await call(pair.url, body(2));
    assert.equal(halted.status, 402);
  } finally {
    await pair.stop();
  }
});

test("an upstream error keeps the reservation and halts instead of retrying for free", async () => {
  const dir = tempDir();
  const pair = await startPair({ dir, scenario: "refusal", maxRequests: 3 });
  try {
    assert.equal((await call(pair.url, body(1))).status, 429);
    const log = fs.readFileSync(pair.ledger, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    const forwarded = log.find((entry) => entry.decision === "forwarded");
    assert.equal(forwarded.halted, "ambiguous_upstream_outcome");
    assert.equal((await call(pair.url, body(2))).status, 402);
  } finally {
    await pair.stop();
  }
});
