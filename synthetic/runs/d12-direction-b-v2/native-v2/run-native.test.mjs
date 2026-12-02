// Model-free admission proof for the corrected native-v2 proxy profile.
import assert from "node:assert/strict";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import test from "node:test";

import { EFFORT, MODEL, SERVICE_TIER, SYNTHETIC_ROOT } from "../lib.mjs";

const proxyPath = path.join(SYNTHETIC_ROOT, "tooling", "openrouter-bounded-proxy.mjs");

const freePort = async () => {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
};

test("native-v2 admits three requests and refuses a fourth before forwarding", async () => {
  const port = await freePort();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "d12-b4-native-v2-"));
  const ledger = path.join(dir, "ledger.jsonl");
  const proxy = spawn(process.execPath, [
    proxyPath,
    "--offline",
    "--port", String(port),
    "--stage", "d12-b4-native-citation-v2-test",
    "--max-requests", "3",
    "--max-input-tokens", "144192",
    "--max-output-tokens", "6144",
    "--request-input-bytes", "48000",
    "--request-input-tokens", "48064",
    "--request-output-tokens", "2048",
    "--input-special-token-allowance", "64",
    "--model", MODEL,
    "--service-tier", SERVICE_TIER,
    "--effort", EFFORT,
    "--ledger", ledger,
  ], { env: { PATH: process.env.PATH, OPENROUTER_API_KEY: "native-v2-test-sentinel" }, stdio: "ignore" });
  try {
    await new Promise((resolve) => setTimeout(resolve, 150));
    const request = (n) => fetch(`http://127.0.0.1:${port}/v1/responses`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, service_tier: SERVICE_TIER, reasoning: { effort: EFFORT }, input: `native-v2 ${n}` }),
    });
    const statuses = [];
    for (let i = 1; i <= 4; i += 1) statuses.push((await request(i)).status);
    assert.deepEqual(statuses, [200, 200, 200, 429]);
    const records = fs.readFileSync(ledger, "utf8").trim().split("\n").map(JSON.parse);
    assert.equal(records.filter((record) => record.decision === "forwarded").length, 3);
    assert.equal(records.filter((record) => record.decision === "refused" && record.code === "request_cap").length, 1);
  } finally {
    proxy.kill("SIGKILL");
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
