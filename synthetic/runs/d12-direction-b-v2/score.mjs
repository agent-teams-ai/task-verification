// Freeze raw V2 replies first, then score only against the independent oracle.
// This script performs no inference and never changes the frozen request.
import fs from "node:fs";
import path from "node:path";

import {
  ATTEMPTS_DIR,
  FREEZE_PATH,
  RUN_DIR,
  sha256,
  writeJson,
} from "./lib.mjs";
import { REQUIREMENT_IDS, validateAssessmentV2 } from "./validate.mjs";

const freeze = JSON.parse(fs.readFileSync(FREEZE_PATH, "utf8"));
const expected = freeze.oracle.expected;
const attempts = fs.readdirSync(ATTEMPTS_DIR).filter((name) => name.startsWith("att-d12b-v2-")).sort();

function loadArm(arm) {
  const dirs = attempts.filter((name) => name.includes(`-${arm}-`));
  if (dirs.length !== 1) throw new Error(`expected one ${arm} attempt, found ${dirs.length}`);
  const dir = path.join(ATTEMPTS_DIR, dirs[0]);
  const result = JSON.parse(fs.readFileSync(path.join(dir, "result.json"), "utf8"));
  const rawPath = path.join(dir, "raw", "response.txt");
  if (!fs.existsSync(rawPath)) throw new Error(`${arm}: no frozen raw response`);
  const rawText = fs.readFileSync(rawPath, "utf8");
  const raw = JSON.parse(rawText);
  const bundle = JSON.parse(fs.readFileSync(path.join(RUN_DIR, "bundles", `${arm}.json`), "utf8"));
  const validation = validateAssessmentV2(raw, bundle);
  const byId = Object.fromEntries(raw.assessments.map((item) => [item.requirementId, item]));
  const coverage = bundle.checks?.coverage ?? null;
  const requirements = {};
  for (const id of REQUIREMENT_IDS) {
    const item = byId[id] ?? null;
    const checkEntries = (item?.evidence ?? []).filter((entry) => entry.kind === "check");
    const sourceEntries = (item?.evidence ?? []).filter((entry) => entry.kind === "source");
    const validSource = sourceEntries.every(
      (entry) => bundle.files.some((file) => file.path === entry.path) && entry.revision === bundle.head,
    );
    const rawVerdict = item?.status ?? null;
    const validatedVerdict = validation.ok ? rawVerdict : null;
    requirements[id] = {
      rawVerdict,
      validatedVerdict,
      oracleVerdict: expected[id],
      correct: validatedVerdict === expected[id],
      evidenceIds: checkEntries.map((entry) => entry.checkId),
      evidenceScope: coverage ? coverage[id] : null,
      sourceCitationValid: sourceEntries.length > 0 && validSource,
      unsupportedSatisfaction: validatedVerdict === "satisfied" && expected[id] === "violated",
      unsupportedViolation: validatedVerdict === "violated" && expected[id] === "satisfied",
      appropriateInconclusive: validatedVerdict === "inconclusive" && expected[id] === "violated",
    };
  }
  const exec = result.execution ?? {};
  return {
    attemptId: result.attemptId,
    outcome: result.outcome,
    elapsedMs: result.elapsedMs,
    rawResponseSha256: sha256(rawText),
    resultSha256: sha256(fs.readFileSync(path.join(dir, "result.json"))),
    validator: {
      outcome: validation.ok ? "valid" : "invalid",
      errors: validation.errors,
      codeFromLauncher: result.validation?.ok === validation.ok,
    },
    requirements,
    accounting: {
      forwardedRequests: exec.forwardedRequests,
      inputTokens: exec.charged?.inputTokens ?? 0,
      outputTokens: exec.charged?.outputTokens ?? 0,
      nominalUsd: exec.nominalSettlement?.nominalUsd ?? null,
      priceBasis: exec.nominalSettlement?.basis ?? null,
      observedModel: exec.observed?.[0]?.model ?? null,
      observedProvider: exec.observed?.[0]?.provider ?? null,
    },
  };
}

const before = loadArm("before");
const after = loadArm("after");
const summary = {
  schema: "d12-direction-b-v2.scoring/v1",
  oracle: expected,
  oracleSource: "synthetic/runs/d12-direction-b/oracle/oracle.json (frozen, model-free)",
  arms: { before, after },
  comparison: {
    beforeValid: before.validator.outcome === "valid",
    afterValid: after.validator.outcome === "valid",
    beforeCorrect: REQUIREMENT_IDS.filter((id) => before.requirements[id].correct).length,
    afterCorrect: REQUIREMENT_IDS.filter((id) => after.requirements[id].correct).length,
    accuracyDelta: REQUIREMENT_IDS.filter((id) => after.requirements[id].correct).length - REQUIREMENT_IDS.filter((id) => before.requirements[id].correct).length,
    interpretation: null,
  },
  note: "V1 BEFORE was already correct 3/3; a correct V2 pair does not demonstrate an accuracy gain from checks.",
};
const { beforeCorrect, afterCorrect } = summary.comparison;
if (before.validator.outcome !== "valid" || after.validator.outcome !== "valid") {
  summary.comparison.interpretation = "INVALID_ARM";
} else if (beforeCorrect === 3 && afterCorrect === 3) {
  summary.comparison.interpretation = "NO_MEASURED_ACCURACY_GAIN";
} else if (beforeCorrect < 3 && afterCorrect === 3) {
  summary.comparison.interpretation = "EXPLORATORY_POSITIVE_SINGLE_PAIR";
} else if (afterCorrect < beforeCorrect) {
  summary.comparison.interpretation = "NEGATIVE_RESULT_PRESERVED";
} else {
  summary.comparison.interpretation = "INCONCLUSIVE";
}

const outPath = path.join(RUN_DIR, "SCORING.json");
writeJson(outPath, summary);
console.log(JSON.stringify({
  scoringPath: "synthetic/runs/d12-direction-b-v2/SCORING.json",
  interpretation: summary.comparison.interpretation,
  before: { valid: before.validator.outcome, correct: beforeCorrect, tokens: before.accounting, rawSha256: before.rawResponseSha256 },
  after: { valid: after.validator.outcome, correct: afterCorrect, tokens: after.accounting, rawSha256: after.rawResponseSha256 },
}, null, 2));
