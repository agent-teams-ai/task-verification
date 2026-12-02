import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");
const PROXY = path.join(ROOT, "synthetic", "tooling", "openrouter-bounded-proxy.mjs");
const PROBE = path.join(ROOT, "d4", "p12", "probe-gateway.mjs");
const GATEWAY_ORIGIN = "http://127.0.0.1:8080/v1";
const SENTINEL_KEY = "d4-p12-test-sentinel-not-a-credential";

// The environment each child may see: no inherited provider or gateway credential,
// so a test can never accidentally use a real one.
function cleanEnv(extra = {}) {
  const env = { ...process.env };
  for (const key of [
    "OPENROUTER_API_KEY", "OPENROUTER_BASE_URL", "OPENAI_API_KEY", "ANTHROPIC_API_KEY",
    "D4_SUB2API_API_KEY",
  ]) delete env[key];
  return { ...env, ...extra };
}

function runProxySync(args, extraEnv = {}) {
  return spawnSync(process.execPath, [PROXY, ...args], {
    env: cleanEnv(extraEnv),
    encoding: "utf8",
    timeout: 20_000,
  });
}

function startProxy(args, extraEnv = {}) {
  const child = spawn(process.execPath, [PROXY, ...args], {
    env: cleanEnv(extraEnv),
    stdio: ["ignore", "pipe", "pipe"],
  });
  return new Promise((resolve, reject) => {
    let out = "";
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`proxy did not start: ${out}`));
    }, 15_000);
    child.stdout.on("data", (chunk) => {
      out += chunk.toString("utf8");
      const listening = out.match(/proxy listening on http:\/\/127\.0\.0\.1:(\d+)/);
      // The profile banner is a second write; wait for it so a test never asserts
      // against a half-written startup.
      if (listening && /inference-mode=(real|simulated)/.test(out)) {
        clearTimeout(timer);
        resolve({ child, port: Number(listening[1]), banner: out });
      }
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      if (!/proxy listening on/.test(out)) reject(new Error(`proxy exited ${code}: ${out}`));
    });
  });
}

async function stop(child) {
  if (child.exitCode !== null) return;
  const exited = new Promise((r) => child.on("exit", r));
  child.kill();
  await exited;
}

// ---- the gateway profile cannot be widened -----------------------------------
test("the gateway profile refuses any origin other than the authorized one", () => {
  for (const upstream of [
    "http://127.0.0.1:8081/v1",
    "http://127.0.0.1:8080",
    "http://localhost:8080/v1",
    "https://openrouter.ai/api/v1",
    "http://10.0.0.5:8080/v1",
  ]) {
    const result = runProxySync(
      ["--gateway", "sub2api_standalone", "--upstream", upstream, "--port", "0"],
      { D4_SUB2API_API_KEY: SENTINEL_KEY }
    );
    assert.equal(result.status, 2, `accepted ${upstream}`);
    assert.match(result.stderr, /permits only http:\/\/127\.0\.0\.1:8080\/v1/);
  }
});

test("the gateway profile is an exact allowlist, not an http escape hatch", () => {
  const combined = runProxySync(
    ["--gateway", "sub2api_standalone", "--upstream", GATEWAY_ORIGIN, "--allow-insecure-upstream", "--port", "0"],
    { D4_SUB2API_API_KEY: SENTINEL_KEY }
  );
  assert.equal(combined.status, 2);
  assert.match(combined.stderr, /cannot be combined with --allow-insecure-upstream/);

  const unknown = runProxySync(["--gateway", "some_other_gateway", "--upstream", GATEWAY_ORIGIN], {
    D4_SUB2API_API_KEY: SENTINEL_KEY,
  });
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /unknown --gateway/);
});

test("plain http is still refused when no gateway profile authorizes it", () => {
  const result = runProxySync(
    ["--upstream", GATEWAY_ORIGIN, "--port", "0"],
    { OPENROUTER_API_KEY: SENTINEL_KEY }
  );
  assert.equal(result.status, 2);
  assert.match(result.stderr, /upstream is not an https origin/);
});

test("the gateway profile reads its own credential and never falls back", () => {
  const missing = runProxySync(
    ["--gateway", "sub2api_standalone", "--upstream", GATEWAY_ORIGIN, "--port", "0"],
    { OPENROUTER_API_KEY: SENTINEL_KEY }
  );
  assert.equal(missing.status, 2, "an OpenRouter credential must not satisfy a gateway run");
  assert.match(missing.stderr, /D4_SUB2API_API_KEY is not set/);
  assert.ok(!missing.stderr.includes(SENTINEL_KEY));
});

test("a gateway run starts and reports its gateway metadata without the credential", async () => {
  const { child, banner } = await startProxy(
    ["--gateway", "sub2api_standalone", "--upstream", GATEWAY_ORIGIN, "--port", "0", "--model", "gpt-probe-model"],
    { D4_SUB2API_API_KEY: SENTINEL_KEY }
  );
  try {
    assert.match(banner, /gateway=sub2api_standalone@loopback/);
    assert.match(banner, /inference-mode=real/);
    assert.match(banner, /model=gpt-probe-model/);
    assert.ok(!banner.includes(SENTINEL_KEY), "the credential must never reach the banner");
  } finally {
    await stop(child);
  }
});

test("offline traffic under the gateway profile is recorded as simulated", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "d4-p12-ledger-"));
  const ledger = path.join(dir, "ledger.jsonl");
  const { child, port } = await startProxy(
    [
      "--gateway", "sub2api_standalone", "--upstream", GATEWAY_ORIGIN, "--offline",
      "--port", "0", "--ledger", ledger, "--stage", "P12-LEDGER", "--model", "gpt-probe-model",
    ],
    { D4_SUB2API_API_KEY: SENTINEL_KEY }
  );
  try {
    const response = await fetch(`http://127.0.0.1:${port}/responses`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: "gpt-probe-model", input: [] }),
    });
    assert.equal(response.status, 200);
  } finally {
    await stop(child);
  }
  const records = fs.readFileSync(ledger, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const forwarded = records.find((r) => r.decision === "forwarded");
  assert.ok(forwarded, "offline mode must still ledger the forwarded request");
  assert.equal(forwarded.inferenceMode, "simulated", "an offline fixture is never real inference");
  assert.equal(forwarded.gateway.type, "sub2api_standalone");
  assert.equal(forwarded.gateway.location, "loopback");
  assert.ok(!fs.readFileSync(ledger, "utf8").includes(SENTINEL_KEY));
  fs.rmSync(dir, { recursive: true, force: true });
});

test("the probe refuses any non-authorized origin and any missing credential", () => {
  for (const base of ["http://127.0.0.1:9090/v1", "http://localhost:8080/v1", "https://example.com/v1"]) {
    const result = spawnSync(process.execPath, [PROBE, "--base", base], { env: cleanEnv(), encoding: "utf8" });
    assert.equal(result.status, 2, `probe accepted ${base}`);
    assert.match(result.stderr, /only http:\/\/127\.0\.0\.1:8080\/v1 is authorized/);
  }
  const noKey = spawnSync(process.execPath, [PROBE], { env: cleanEnv(), encoding: "utf8" });
  assert.equal(noKey.status, 2);
  assert.match(noKey.stderr, /D4_SUB2API_API_KEY is not set/);
});
