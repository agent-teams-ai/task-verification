// Direction B V2 — rendered check-identity contract repair.
//
// This module is additive and model-free. It NEVER edits the frozen V1 harness
// or its raw outputs. It reuses V1 bundle construction, execution evidence and
// source rendering, and adds one intervention only: the canonical admitted
// check id is printed in the model-visible CheckEvidence block, distinctly from
// the command source string.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  BASE,
  EFFORT,
  HEAD_A,
  MODEL,
  RUN_DIR as V1_RUN_DIR,
  SERVICE_TIER,
  SYNTHETIC_ROOT,
  assertNoOracleLeak,
  buildBundle as buildV1Bundle,
  git,
  gitTree,
  proxyArgs,
  readJson,
  readPr,
  readRequirements,
  renderBundle as renderV1Bundle,
  renderChecks as renderV1Checks,
  sha256,
  writeJson,
  writeText,
} from "../d12-direction-b/lib.mjs";
import { INSTRUCTIONS, PROMPT_VERSION, SCHEMA } from "../d12-direction-b/prompt.mjs";

export const RUN_DIR = path.dirname(fileURLToPath(import.meta.url));
export const BUNDLES_DIR = path.join(RUN_DIR, "bundles");
export const CHECKS_DIR = path.join(RUN_DIR, "checks");
export const ORACLE_DIR = path.join(RUN_DIR, "oracle");
export const BUDGET_DIR = path.join(RUN_DIR, "budget");
export const ATTEMPTS_DIR = path.join(RUN_DIR, "attempts");
export const FREEZE_PATH = path.join(RUN_DIR, "FREEZE-V2.json");
export const PILOT_PATH = path.join(RUN_DIR, "pilot-v2.json");

// Read-only references to the immutable V1 experiment.
export const V1 = Object.freeze({
  runDir: V1_RUN_DIR,
  freezePath: path.join(V1_RUN_DIR, "FREEZE.json"),
  freezeB3Path: path.join(V1_RUN_DIR, "FREEZE-B3.json"),
  pilotPath: path.join(V1_RUN_DIR, "pilot.json"),
  checkResultPath: path.join(V1_RUN_DIR, "checks", "check-result.json"),
  oraclePath: path.join(V1_RUN_DIR, "oracle", "oracle.json"),
  afterResultPath: path.join(
    V1_RUN_DIR,
    "attempts",
    "att-d12b-after-20261202T132041444Z-71acd6",
    "result.json",
  ),
  afterRawPath: path.join(
    V1_RUN_DIR,
    "attempts",
    "att-d12b-after-20261202T132041444Z-71acd6",
    "raw",
    "response.txt",
  ),
});

export const CANONICAL_CHECK_ID = "ordinary-checks";
export const PROXY_PATH = path.join(SYNTHETIC_ROOT, "tooling", "openrouter-bounded-proxy.mjs");
export {
  BASE,
  EFFORT,
  HEAD_A,
  INSTRUCTIONS,
  MODEL,
  PROMPT_VERSION,
  SCHEMA,
  SERVICE_TIER,
  SYNTHETIC_ROOT,
  V1_RUN_DIR,
  assertNoOracleLeak,
  git,
  gitTree,
  proxyArgs,
  readJson,
  readPr,
  readRequirements,
  sha256,
  writeJson,
  writeText,
};

/** Deterministic, key-sorted digest of the admitted check identity and content. */
export function canonicalDigest(entry) {
  const stable = (value) => {
    if (Array.isArray(value)) return value.map(stable);
    if (value !== null && typeof value === "object") {
      return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stable(value[key])]));
    }
    return value;
  };
  return sha256(
    JSON.stringify(
      stable({
        id: entry.id,
        source: entry.source,
        command: entry.command,
        revision: entry.revision,
        head: entry.head,
        status: entry.status,
        executed: entry.executed,
        summary: entry.summary,
        scope: entry.scope,
        limitations: entry.limitations,
      }),
    ),
  );
}

/**
 * Project the frozen V1 check result into a canonical registry. The checked
 * command, revision, status, scope and limitations are copied verbatim; no new
 * check is executed and no alias is defined.
 */
export function buildRegistry(checkResult) {
  const entry = {
    id: checkResult.id,
    source: checkResult.source,
    command: checkResult.command,
    revision: checkResult.revision,
    head: checkResult.head,
    status: checkResult.status,
    executed: checkResult.executed,
    summary: checkResult.summary,
    scope: checkResult.coverage,
    limitations: checkResult.limitations,
    digestSha256: "",
  };
  entry.digestSha256 = canonicalDigest(entry);
  return [entry];
}

/** V2 bundle = the exact V1 bundle plus a canonical, digest-bound registry. */
export function projectV2Bundle(v1Bundle, checkResult, v1CheckTextSha256) {
  if (v1Bundle.checks === null) throw new Error("V2 AFTER requires a check result");
  if (checkResult.revision !== v1Bundle.head) throw new Error("frozen check revision is stale");
  const checkRegistry = buildRegistry(checkResult);
  return {
    ...v1Bundle,
    schema: "d12-direction-b-v2.bundle/v1",
    v1: {
      run: "synthetic/runs/d12-direction-b",
      checkResultSha256: v1CheckTextSha256,
      note: "V2 reuses the immutable V1 execution result; only rendering and identity binding changed",
    },
    checkRegistry,
    admittedCheckIds: checkRegistry.map((entry) => entry.id),
    checkAliases: {},
  };
}

export function buildV2Bundle({ pr, requirements, arm, checkResult, v1CheckTextSha256 }) {
  const v1Bundle = buildV1Bundle({
    pr,
    requirements,
    head: HEAD_A,
    arm,
    checkResult: arm === "after" ? checkResult : null,
  });
  return arm === "after"
    ? projectV2Bundle(v1Bundle, checkResult, v1CheckTextSha256)
    : {
        ...v1Bundle,
        schema: "d12-direction-b-v2.bundle/v1",
        checkRegistry: [],
        admittedCheckIds: [],
        checkAliases: {},
      };
}

/**
 * The only intervention: V1's exact rendered check block is retained, then a
 * canonical identity block names the admitted id, the source, the command, the
 * revision, the status, the scope, the limitations and the digest separately.
 */
export function renderChecksV2(bundle) {
  const legacy = renderV1Checks(bundle.checks);
  const lines = [legacy, "", "Admitted check identifiers (canonical):"];
  for (const entry of bundle.checkRegistry) {
    lines.push(`- checkId: ${entry.id}`);
    lines.push(`  source: ${entry.source}`);
    lines.push(`  command: ${entry.command}`);
    lines.push(`  revision: ${entry.revision}`);
    lines.push(`  status: ${entry.status}`);
    lines.push(`  executed: ${entry.executed}`);
    lines.push(`  scope: ${JSON.stringify(entry.scope)}`);
    lines.push(`  limitations: ${entry.limitations.join(" | ")}`);
    lines.push(`  digest: ${entry.digestSha256}`);
  }
  lines.push(
    "Only a listed checkId is an admitted check evidence identifier; " +
      "source and command are descriptive metadata, not identifiers.",
  );
  return lines.join("\n");
}

/**
 * BEFORE is byte-identical to the frozen V1 BEFORE input. AFTER adds only the
 * V1 check block plus the canonical identity block above.
 */
export function renderBundleV2(bundle) {
  const sourceOnly = renderV1Bundle({ ...bundle, checks: null });
  if (!Array.isArray(bundle.checkRegistry) || bundle.checkRegistry.length === 0) return sourceOnly;
  const section = `# Executable check results\n\n${renderChecksV2(bundle)}`;
  return `${sourceOnly}\n${section}\n`;
}

export function readFrozenCheckResult() {
  const text = fs.readFileSync(V1.checkResultPath, "utf8");
  const expected = JSON.parse(fs.readFileSync(V1.freezePath, "utf8")).check.sha256;
  if (sha256(text) !== expected) throw new Error("frozen V1 check result changed");
  return { checkResult: JSON.parse(text), textSha256: sha256(text) };
}

export function verifyFrozenV1() {
  const freeze = JSON.parse(fs.readFileSync(V1.freezePath, "utf8"));
  const b3 = JSON.parse(fs.readFileSync(V1.freezeB3Path, "utf8"));
  const checks = [
    [sha256(fs.readFileSync(V1.freezePath)), b3.frozenArtifacts.freezeSha256, "FREEZE.json"],
    [
      sha256(fs.readFileSync(V1.pilotPath)),
      b3.frozenArtifacts.pilotSha256,
      "pilot.json",
    ],
    [
      sha256(fs.readFileSync(path.join(V1_RUN_DIR, "bundles", "before.txt"))),
      b3.frozenArtifacts.beforeTextSha256,
      "bundles/before.txt",
    ],
    [
      sha256(fs.readFileSync(path.join(V1_RUN_DIR, "bundles", "after.txt"))),
      b3.frozenArtifacts.afterTextSha256,
      "bundles/after.txt",
    ],
    [
      sha256(fs.readFileSync(PROXY_PATH)),
      b3.proxy.sha256,
      "tooling/openrouter-bounded-proxy.mjs",
    ],
  ];
  const failures = checks.filter(([actual, expected]) => actual !== expected).map(([, , name]) => name);
  if (failures.length > 0) throw new Error(`frozen V1 artifacts changed: ${failures.join(", ")}`);
  return { freeze, b3, verified: checks.length };
}
