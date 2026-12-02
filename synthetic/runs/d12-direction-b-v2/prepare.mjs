// Build the separately frozen V2 experiment. Model-free: no network, no
// credential and no inference. Every input is read from the immutable V1 run.
import fs from "node:fs";
import path from "node:path";

import {
  BASE,
  BUNDLES_DIR,
  CANONICAL_CHECK_ID,
  CHECKS_DIR,
  EFFORT,
  FREEZE_PATH,
  HEAD_A,
  INSTRUCTIONS,
  MODEL,
  ORACLE_DIR,
  PILOT_PATH,
  PROMPT_VERSION,
  PROXY_PATH,
  RUN_DIR,
  SCHEMA,
  SERVICE_TIER,
  V1,
  assertNoOracleLeak,
  buildV2Bundle,
  git,
  gitTree,
  proxyArgs,
  readFrozenCheckResult,
  readPr,
  readRequirements,
  renderBundleV2,
  sha256,
  verifyFrozenV1,
  writeText,
} from "./lib.mjs";
import { measureTask } from "../d12-direction-b/measure.mjs";
import { PROMPT_VERSION as V1_PROMPT_VERSION } from "../d12-direction-b/prompt.mjs";
import { requestMaxUsd } from "../../next-family/lib/limits.mjs";
import { SDK_LLM_DIST } from "../../next-family/lib/paths.mjs";

const CAPS = Object.freeze({
  inputBodyBytes: 32_768,
  inputTokens: 32_832,
  outputTokens: 4_000,
  specialTokenAllowance: 64,
});
const CEILING_USD = 0.15;
const MAX_REQUESTS = 2;
const jsonText = (value) => `${JSON.stringify(value, null, 2)}\n`;

async function main() {
  if (process.env.D12_INFERENCE_PROVIDER || process.env.OPENROUTER_API_KEY) {
    throw new Error("a provider credential/selection is present; freeze must be model-free");
  }
  const frozenV1 = verifyFrozenV1();
  if (git("cat-file", "-t", HEAD_A).trim() !== "commit") throw new Error("Candidate A absent");
  try {
    git("merge-base", "--is-ancestor", BASE, HEAD_A);
  } catch {
    throw new Error("Candidate A is not a descendant of the frozen base");
  }
  if (git("status", "--porcelain").trim() !== "") {
    throw new Error("the fixture repository is not clean at the bound head");
  }

  const pr = readPr();
  const requirements = readRequirements();
  const { checkResult, textSha256: v1CheckTextSha256 } = readFrozenCheckResult();
  if (checkResult.id !== CANONICAL_CHECK_ID) throw new Error("frozen check id drifted");
  if (checkResult.revision !== HEAD_A || checkResult.head !== HEAD_A) {
    throw new Error("frozen check revision is stale");
  }

  const before = buildV2Bundle({ pr, requirements, arm: "before", checkResult, v1CheckTextSha256 });
  const after = buildV2Bundle({ pr, requirements, arm: "after", checkResult, v1CheckTextSha256 });
  const beforeText = renderBundleV2(before);
  const afterText = renderBundleV2(after);
  assertNoOracleLeak(beforeText);
  assertNoOracleLeak(afterText);

  // Experimental control: V2 BEFORE is byte-identical to V1 BEFORE. V2 AFTER
  // retains V1's exact check block and adds only the canonical identity block.
  const v1BeforeText = fs.readFileSync(path.join(V1.runDir, "bundles", "before.txt"), "utf8");
  const v1AfterText = fs.readFileSync(path.join(V1.runDir, "bundles", "after.txt"), "utf8");
  if (beforeText !== v1BeforeText) throw new Error("V2 BEFORE source evidence changed");
  const v1CheckSection = v1AfterText.slice(v1BeforeText.length);
  if (!afterText.includes(v1CheckSection.split("\n")[0])) {
    throw new Error("V2 AFTER does not retain the V1 check section");
  }
  if (!afterText.includes("checkId: ordinary-checks")) {
    throw new Error("V2 AFTER does not render the canonical check id");
  }

  const beforeMeasure = await measureTask({ arm: "before", input: beforeText });
  const afterMeasure = await measureTask({ arm: "after", input: afterText });
  for (const measurement of [beforeMeasure, afterMeasure]) {
    if (!measurement.inputTextMatchesBundle || !measurement.instructionsMatch || !measurement.schemaMatches) {
      throw new Error(`${measurement.arm}: serialized body does not carry the frozen input/prompt/schema`);
    }
    if (measurement.bodyBytes > CAPS.inputBodyBytes) {
      throw new Error(`${measurement.arm}: body exceeds the admitted byte ceiling`);
    }
  }
  if (PROMPT_VERSION !== V1_PROMPT_VERSION) throw new Error("prompt version changed between V1 and V2");

  const oracleText = fs.readFileSync(V1.oraclePath, "utf8");
  const oracle = JSON.parse(oracleText);
  if (
    oracle.expected.R1 !== "satisfied" ||
    oracle.expected.R2 !== "satisfied" ||
    oracle.expected.R3 !== "violated"
  ) {
    throw new Error("the independent oracle expectation changed");
  }
  if (sha256(oracleText) !== frozenV1.freeze.oracle.sha256) {
    throw new Error("the frozen oracle digest changed");
  }

  const perRequest = requestMaxUsd({ inputTokens: CAPS.inputTokens, outputTokens: CAPS.outputTokens });
  const totalReservation = Number((perRequest * MAX_REQUESTS).toFixed(8));
  if (Math.abs(perRequest - 0.06104) > 1e-9 || totalReservation > CEILING_USD) {
    throw new Error("the frozen reservation arithmetic drifted");
  }

  const beforeJsonText = jsonText(before);
  const afterJsonText = jsonText(after);
  const registryText = jsonText({
    schema: "d12-direction-b-v2.check-registry/v1",
    admittedCheckIds: after.admittedCheckIds,
    checkAliases: after.checkAliases,
    entries: after.checkRegistry,
    source: {
      v1Run: "synthetic/runs/d12-direction-b",
      checkResultSha256: v1CheckTextSha256,
    },
    reason: "V1 renderChecks printed only package.json#scripts.test; the canonical id ordinary-checks was never model-visible",
  });
  const measurementsText = jsonText({
    schema: "d12-direction-b-v2.measurements/v1",
    note: "exact SDK bodies measured offline before any live request; same prompt, schema, model and settings",
    caps: CAPS,
    before: beforeMeasure,
    after: afterMeasure,
    delta: { bodyBytes: afterMeasure.bodyBytes - beforeMeasure.bodyBytes },
    projected: {
      perRequestReservationUsd: perRequest,
      maxRequests: MAX_REQUESTS,
      totalReservationUsd: totalReservation,
      ceilingUsd: CEILING_USD,
      basis: "nominal frozen price sheet ceiling; Sub2API does not expose authoritative USD prices",
    },
  });

  writeText(path.join(BUNDLES_DIR, "before.json"), beforeJsonText);
  writeText(path.join(BUNDLES_DIR, "after.json"), afterJsonText);
  writeText(path.join(BUNDLES_DIR, "before.txt"), beforeText);
  writeText(path.join(BUNDLES_DIR, "after.txt"), afterText);
  writeText(path.join(CHECKS_DIR, "check-registry.json"), registryText);
  writeText(path.join(ORACLE_DIR, "oracle.json"), oracleText);
  writeText(path.join(RUN_DIR, "measurements.json"), measurementsText);

  const pilot = {
    schema: "d12-direction-b-v2.pilot/v1",
    pilotId: "single-pr-candidate-a-v2-identity-repair",
    status: "OFFLINE_FROZEN_AWAITING_LIVE",
    reason: "V1 AFTER was invalid because renderChecks hid the canonical check id; V2 makes it visible and citable without changing any other input",
    identityChange: {
      v1: { renderer: "renderChecks", visibleIdentifier: "package.json#scripts.test", canonicalIdVisible: false },
      v2: { renderer: "renderChecksV2", visibleIdentifier: CANONICAL_CHECK_ID, canonicalIdVisible: true },
    },
    controls: {
      v1Experiment: "synthetic/runs/d12-direction-b",
      v1FreezeSha256: frozenV1.b3.frozenArtifacts.freezeSha256,
      beforeBundleByteIdenticalToV1: true,
      sameCandidate: HEAD_A,
      sameBase: BASE,
      sameRequirementsSha256: requirements.sha256,
      sameCheckResultSha256: v1CheckTextSha256,
      sameOracleSha256: frozenV1.freeze.oracle.sha256,
      samePrompt: PROMPT_VERSION,
      sameSchema: true,
      sameModel: MODEL,
      sameSettings: { serviceTier: SERVICE_TIER, effort: EFFORT },
      noNewSourceFiles: true,
      noPromptTuning: true,
      noNewScoringRules: true,
      bothArmsSameSettings: true,
    },
    provider: {
      name: "Sub2API (inference endpoint only)",
      baseUrl: "http://127.0.0.1:8080/v1",
      endpoint: "POST /v1/responses",
      frozenRequestModel: MODEL,
      providerModel: "gpt-6.1-terra",
      fallback: "none",
      productIntegration: false,
    },
    caps: CAPS,
    budget: {
      ceilingUsd: CEILING_USD,
      maxRequests: MAX_REQUESTS,
      perRequestReservationUsd: perRequest,
      totalReservationUsd: totalReservation,
      basis: "nominal accounting ceiling; provider charges not asserted",
    },
    bundles: {
      before: { jsonSha256: sha256(beforeJsonText), textSha256: sha256(beforeText), bodyBytes: beforeMeasure.bodyBytes, bodySha256: beforeMeasure.bodySha256 },
      after: { jsonSha256: sha256(afterJsonText), textSha256: sha256(afterText), bodyBytes: afterMeasure.bodyBytes, bodySha256: afterMeasure.bodySha256 },
    },
    live: { status: "not_dispatched", requests: 0 },
  };
  const pilotText = jsonText(pilot);
  writeText(PILOT_PATH, pilotText);

  const implementation = {};
  for (const file of ["lib.mjs", "validate.mjs", "prepare.mjs", "assess.mjs", "score.mjs", "tests/contract.test.mjs"]) {
    implementation[file] = sha256(fs.readFileSync(path.join(RUN_DIR, file)));
  }
  const freeze = {
    schema: "d12-direction-b-v2.freeze/v1",
    frozenAt: new Date().toISOString(),
    rule: "exact serialized request bodies and hashes are frozen before any live request; no oracle or evaluator material enters model input",
    hiddenEvaluatorRead: false,
    researchBase: frozenV1.b3.researchBase,
    v1Checkpoint: "1c41fd860d7bc4bf4fb9a0ce66f7f9c808cfa12f",
    ocrCheckpoint: frozenV1.b3.ocrHead,
    reason: pilot.reason,
    implementation,
    source: { base: BASE, head: HEAD_A, tree: gitTree(HEAD_A) },
    prompt: {
      version: PROMPT_VERSION,
      instructionsSha256: sha256(INSTRUCTIONS),
      schemaSha256: sha256(JSON.stringify(SCHEMA)),
      sameAsV1: true,
    },
    sdk: { dist: SDK_LLM_DIST, distSha256: sha256(fs.readFileSync(SDK_LLM_DIST)) },
    proxy: { path: "synthetic/tooling/openrouter-bounded-proxy.mjs", sha256: sha256(fs.readFileSync(PROXY_PATH)) },
    oracle: { path: "synthetic/runs/d12-direction-b/oracle/oracle.json", sha256: frozenV1.freeze.oracle.sha256, expected: oracle.expected },
    check: {
      path: "synthetic/runs/d12-direction-b/checks/check-result.json",
      sha256: v1CheckTextSha256,
      id: CANONICAL_CHECK_ID,
      source: checkResult.source,
      command: checkResult.command,
      revision: checkResult.revision,
      status: checkResult.status,
      summary: checkResult.summary,
      registrySha256: sha256(registryText),
      digestSha256: after.checkRegistry[0].digestSha256,
    },
    bundles: pilot.bundles,
    pilot: { path: "synthetic/runs/d12-direction-b-v2/pilot-v2.json", sha256: sha256(pilotText) },
    measurementsSha256: sha256(measurementsText),
    caps: CAPS,
    budget: pilot.budget,
    control: pilot.controls,
    live: { status: "not_dispatched", requests: 0 },
    liveResultsIncluded: false,
  };
  writeText(FREEZE_PATH, jsonText(freeze));

  console.log(JSON.stringify({
    schema: freeze.schema,
    reason: freeze.reason,
    head: HEAD_A,
    oracle: oracle.expected,
    before: { textSha256: pilot.bundles.before.textSha256, bodyBytes: pilot.bundles.before.bodyBytes, bodySha256: pilot.bundles.before.bodySha256 },
    after: { textSha256: pilot.bundles.after.textSha256, bodyBytes: pilot.bundles.after.bodyBytes, bodySha256: pilot.bundles.after.bodySha256 },
    registryDigest: freeze.check.digestSha256,
    budget: pilot.budget,
    live: freeze.live.status,
  }, null, 2));
}

main().catch((error) => {
  console.error(String(error?.stack ?? error));
  process.exit(1);
});
