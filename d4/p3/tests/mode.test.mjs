// The launcher's two modes must be separable by construction, not by a label. These
// tests pin the resolution rules and the launcher's refusal at the CLI boundary.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  ModeError,
  assertProxyTarget,
  proxyEnvironment,
  resolveMode,
  reviewRuleDocument,
} from "../mode.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAUNCHER = path.join(HERE, "..", "launcher.mjs");
const manifest = {
  model: { live_base_url: "https://openrouter.ai/api/v1" },
};

function code(fn) {
  try {
    fn();
  } catch (error) {
    assert.ok(error instanceof ModeError, `expected ModeError, got ${error}`);
    return error.code;
  }
  return null;
}

test("offline mode is fake-only and holds no credential", () => {
  const resolved = resolveMode({ live: false, authorizeLive: false, env: { OPENROUTER_API_KEY: "sk-real" }, manifest });
  assert.equal(resolved.mode, "offline");
  assert.equal(resolved.useFake, true);
  assert.equal(resolved.credential.present, false);
  assert.equal(resolved.dispatch.kind, "fake");
  const env = proxyEnvironment({ mode: "offline", env: { OPENROUTER_API_KEY: "sk-real", PATH: "/bin" }, home: "/tmp/h" });
  assert.notEqual(env.OPENROUTER_API_KEY, "sk-real", "offline proxy inherited a real credential");
  assert.equal(env.OPENROUTER_API_KEY, "offline-fake-upstream");
  assert.equal(env.PATH, "/bin");
});

test("offline qualification cannot be labelled live", () => {
  assert.equal(code(() => resolveMode({ live: false, authorizeLive: true, env: {}, manifest })), "mode_conflict");
});

test("live without explicit authorization is refused", () => {
  assert.equal(
    code(() => resolveMode({ live: true, authorizeLive: false, env: { OPENROUTER_API_KEY: "sk" }, manifest })),
    "live_not_authorized",
  );
});

test("live without a credential is refused before dispatch", () => {
  assert.equal(code(() => resolveMode({ live: true, authorizeLive: true, env: {}, manifest })), "live_credential_missing");
});

test("live cannot target a loopback or cleartext endpoint", () => {
  const loopback = { model: { live_base_url: "https://127.0.0.1:8443/api" } };
  const cleartext = { model: { live_base_url: "http://openrouter.ai/api/v1" } };
  assert.equal(
    code(() => resolveMode({ live: true, authorizeLive: true, env: { OPENROUTER_API_KEY: "sk" }, manifest: loopback })),
    "live_endpoint_is_loopback",
  );
  assert.equal(
    code(() => resolveMode({ live: true, authorizeLive: true, env: { OPENROUTER_API_KEY: "sk" }, manifest: cleartext })),
    "live_endpoint_not_https",
  );
});

test("live mode resolves the provider route and the single credential", () => {
  const resolved = resolveMode({ live: true, authorizeLive: true, env: { OPENROUTER_API_KEY: "sk" }, manifest });
  assert.equal(resolved.mode, "live");
  assert.equal(resolved.useFake, false);
  assert.equal(resolved.upstream, "https://openrouter.ai/api/v1");
  assert.equal(resolved.credential.source, "env:OPENROUTER_API_KEY");
  const env = proxyEnvironment({ mode: "live", env: { OPENROUTER_API_KEY: "sk", OPENAI_API_KEY: "other" }, home: "/tmp/h" });
  assert.equal(env.OPENROUTER_API_KEY, "sk");
  assert.equal(env.OPENAI_API_KEY, undefined, "a second provider credential leaked into the proxy");
});

test("the proxy target must agree with the resolved mode", () => {
  const offline = resolveMode({ live: false, authorizeLive: false, env: {}, manifest });
  const live = resolveMode({ live: true, authorizeLive: true, env: { OPENROUTER_API_KEY: "sk" }, manifest });
  assert.deepEqual(assertProxyTarget({ resolved: offline, upstream: "http://127.0.0.1:9999" }), undefined);
  assert.equal(code(() => assertProxyTarget({ resolved: offline, upstream: "https://openrouter.ai/api/v1" })), "offline_upstream_not_loopback");
  assert.deepEqual(assertProxyTarget({ resolved: live, upstream: "https://openrouter.ai/api/v1" }), undefined);
  assert.equal(code(() => assertProxyTarget({ resolved: live, upstream: "http://127.0.0.1:9999" })), "live_upstream_not_provider");
});

test("ordinary review receives the owner task through its native rule seam", () => {
  const rule = reviewRuleDocument({
    ownerText: "Roll the quota window over so users can keep working.",
    contracts: [{ requirement_id: "R2", provenance: "base refused a closed plan" }],
  });
  assert.equal(rule.rules.length, 1);
  assert.equal(rule.rules[0].path, "**");
  assert.match(rule.rules[0].rule, /Roll the quota window over/);
  assert.match(rule.rules[0].rule, /\[R2\] base refused a closed plan/);
  assert.doesNotMatch(rule.rules[0].rule, /requirement_id.*status.*submission/is, "review must not be forced into the requirements schema");
});

test("the launcher refuses a live run with no credential instead of guessing", async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "d4-mode-"));
  const env = { ...process.env };
  delete env.OPENROUTER_API_KEY;
  const result = await new Promise((resolve) => {
    const child = spawn(process.execPath, [LAUNCHER, "--live", "--authorize-live", "--out", out, "--dry-run"], {
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.on("exit", (status) => resolve({ status, stdout }));
  });
  assert.equal(result.status, 2, result.stdout);
  assert.match(result.stdout, /live_credential_missing/);
  assert.deepEqual(fs.readdirSync(out), [], "a refused live run must not create run artifacts");
  fs.rmSync(out, { recursive: true, force: true });
});
