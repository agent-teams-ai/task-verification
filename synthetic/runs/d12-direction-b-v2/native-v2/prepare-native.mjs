// Pre-register the bounded native evaluation version 2: freeze input hashes before the
// single native request. No inference and no credential is read here.
import fs from "node:fs";
import path from "node:path";

import { RUN_DIR, SYNTHETIC_ROOT, V1, sha256, writeJson } from "../lib.mjs";

const NATIVE = path.join(RUN_DIR, "native-v2");
const binary = (process.env.D12_B4_NATIVE_BINARY ?? "").trim();
if (!binary || !fs.existsSync(binary)) {
  console.error("D12_B4_NATIVE_BINARY must point to the built OCR binary");
  process.exit(2);
}
if (process.env.D12_INFERENCE_PROVIDER || process.env.OPENROUTER_API_KEY) {
  console.error("preparation must be model-free");
  process.exit(2);
}

const taskFile = path.join(V1.runDir, "native", "task.json");
const checksFile = path.join(V1.runDir, "native", "checks-control.json");
const proxyPath = path.join(SYNTHETIC_ROOT, "tooling", "openrouter-bounded-proxy.mjs");
const frozen = JSON.parse(fs.readFileSync(path.join(RUN_DIR, "FREEZE-V2.json"), "utf8"));
const freeze = {
  schema: "d12-direction-b-v2.native-freeze/v2",
  createdAt: new Date().toISOString(),
  preRegistration: "native-v2/PRE-REGISTRATION.md",
  note: "separate from V2 BEFORE/AFTER and from the invalid native v1 attempt; the proxy cap is explicitly bound to maxRequests",
  ocrCheckpoint: frozen.ocrCheckpoint,
  binarySha256: sha256(fs.readFileSync(binary)),
  proxyPath,
  proxySha256: sha256(fs.readFileSync(proxyPath)),
  repo: path.join(SYNTHETIC_ROOT, "repo"),
  head: "980a14cb5ac95cc917acf033dd74dc70e1a246f5",
  taskFile,
  taskSha256: sha256(fs.readFileSync(taskFile)),
  checksFile,
  checksSha256: sha256(fs.readFileSync(checksFile)),
  authorizedFiles: ["src/router.ts", "src/records.ts", "src/format.ts", "src/csv.ts", "src/store.ts"],
  maxRequests: 3,
  caps: {
    inputBodyBytes: 48_000,
    inputTokens: 48_064,
    outputTokens: 2_048,
    specialTokenAllowance: 64,
  },
  budget: { ceilingUsd: 0.22, maxRequests: 3, basis: "nominal price-sheet accounting; Sub2API exposes no USD price" },
  implementation: {
    "run-native.mjs": sha256(fs.readFileSync(path.join(NATIVE, "run-native.mjs"))),
    "prepare-native.mjs": sha256(fs.readFileSync(path.join(NATIVE, "prepare-native.mjs"))),
    "run-native.test.mjs": sha256(fs.readFileSync(path.join(NATIVE, "run-native.test.mjs"))),
  },
};
writeJson(path.join(NATIVE, "FREEZE-NATIVE-V2.json"), freeze);
console.log(JSON.stringify({
  schema: freeze.schema,
  ocrCheckpoint: freeze.ocrCheckpoint,
  binarySha256: freeze.binarySha256,
  taskSha256: freeze.taskSha256,
  checksSha256: freeze.checksSha256,
  proxySha256: freeze.proxySha256,
  maxRequests: freeze.maxRequests,
  budget: freeze.budget,
}, null, 2));
