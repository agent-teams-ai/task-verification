// Verify the immutable V1 manifests and the frozen V2 manifest. Read-only.
import fs from "node:fs";
import path from "node:path";
import { FREEZE_PATH, RUN_DIR, SYNTHETIC_ROOT, V1, sha256, verifyFrozenV1 } from "./lib.mjs";

const checks = [];
const add = (name, actual, expected) => checks.push({ name, ok: actual === expected, actual, expected });
const v1 = verifyFrozenV1();
add("V1 FREEZE-B3 -> FREEZE.json", sha256(fs.readFileSync(V1.freezePath)), v1.b3.frozenArtifacts.freezeSha256);
add("V1 BEFORE bundle text", sha256(fs.readFileSync(path.join(V1.runDir, "bundles", "before.txt"))), v1.b3.frozenArtifacts.beforeTextSha256);
add("V1 AFTER bundle text", sha256(fs.readFileSync(path.join(V1.runDir, "bundles", "after.txt"))), v1.b3.frozenArtifacts.afterTextSha256);
add("V1 AFTER raw response", sha256(fs.readFileSync(V1.afterRawPath)), v1.b3.directionB.after.rawResponseSha256);
add("V1 BEFORE raw response", sha256(fs.readFileSync(path.join(V1.runDir, "attempts", "att-d12b-before-20261202T132027452Z-b0b057", "raw", "response.txt"))), v1.b3.directionB.before.rawResponseSha256);

const freeze = JSON.parse(fs.readFileSync(FREEZE_PATH, "utf8"));
for (const [file, expected] of Object.entries(freeze.implementation)) {
  add(`V2 ${file}`, sha256(fs.readFileSync(path.join(RUN_DIR, file))), expected);
}
add("V2 before text", sha256(fs.readFileSync(path.join(RUN_DIR, "bundles", "before.txt"))), freeze.bundles.before.textSha256);
add("V2 after text", sha256(fs.readFileSync(path.join(RUN_DIR, "bundles", "after.txt"))), freeze.bundles.after.textSha256);
add("V2 pilot", sha256(fs.readFileSync(path.join(RUN_DIR, "pilot-v2.json"))), freeze.pilot.sha256);
add("V2 proxy", sha256(fs.readFileSync(path.join(SYNTHETIC_ROOT, "tooling", "openrouter-bounded-proxy.mjs"))), freeze.proxy.sha256);
add("V2 oracle (V1)", sha256(fs.readFileSync(V1.oraclePath)), freeze.oracle.sha256);
add("V2 check result (V1)", sha256(fs.readFileSync(V1.checkResultPath)), freeze.check.sha256);
add("V2 registry", sha256(fs.readFileSync(path.join(RUN_DIR, "checks", "check-registry.json"))), freeze.check.registrySha256);
add("V2 measurements", sha256(fs.readFileSync(path.join(RUN_DIR, "measurements.json"))), freeze.measurementsSha256);

const failed = checks.filter((entry) => !entry.ok);
console.log(JSON.stringify({
  schema: "d12-direction-b-v2.freeze-verification/v1",
  checks: checks.length,
  passed: checks.length - failed.length,
  failed: failed.map((entry) => entry.name),
  v1Frozen: failed.length === 0,
}, null, 2));
process.exit(failed.length === 0 ? 0 : 1);
