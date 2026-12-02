// V2 renderer/validator contract regressions. Model-free: no network, no
// credential and no new inference. The frozen V1 artifacts are read-only.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  CANONICAL_CHECK_ID,
  HEAD_A,
  SCHEMA,
  V1,
  buildV2Bundle,
  canonicalDigest,
  readFrozenCheckResult,
  readPr,
  readRequirements,
  renderBundleV2,
  sha256,
  verifyFrozenV1,
} from "../lib.mjs";
import { validateAssessmentV2, validateV2Bundle } from "../validate.mjs";
import { validateAssessment as validateV1Assessment } from "../../d12-direction-b/validate.mjs";

const pr = readPr();
const requirements = readRequirements();
const { checkResult, textSha256 } = readFrozenCheckResult();
const after = buildV2Bundle({ pr, requirements, arm: "after", checkResult, v1CheckTextSha256: textSha256 });
const before = buildV2Bundle({ pr, requirements, arm: "before", checkResult, v1CheckTextSha256: textSha256 });
const afterText = renderBundleV2(after);
const beforeText = renderBundleV2(before);
const frozenAfterRaw = JSON.parse(fs.readFileSync(V1.afterRawPath, "utf8"));
const frozenAfterResult = JSON.parse(fs.readFileSync(V1.afterResultPath, "utf8"));
const v1AfterBundle = JSON.parse(
  fs.readFileSync(path.join(V1.runDir, "bundles", "after.json"), "utf8"),
);

const source = (pathValue, reference) => ({
  kind: "source", path: pathValue, reference, checkId: "", revision: HEAD_A,
});
const check = (reference, id = CANONICAL_CHECK_ID) => ({
  kind: "check", path: "", reference, checkId: id, revision: HEAD_A,
});
const assessment = (requirementId, status, evidence = [], missingEvidence = []) => ({
  requirementId, status, evidence, missingEvidence,
  reasoning: "contract test", nextAction: "none",
});
const validShape = (r3) => ({
  assessments: [
    assessment("R1", "satisfied", [source("src/router.ts", "handle: GET /records"), check("21/21 passed")]),
    assessment("R2", "satisfied", [source("src/format.ts", "toUtcIsoString")]),
    r3,
  ],
});
const errors = (result) => (Array.isArray(result) ? result : result.errors);
const codes = (result) => errors(result).map((error) => error.code);
const occurrences = (text, needle) => text.split(needle).length - 1;

/** The frozen model reply with only its two check citations made canonical. */
function correctedAssessment() {
  const corrected = structuredClone(frozenAfterRaw);
  for (const entry of corrected.assessments.flatMap((item) => item.evidence)) {
    if (entry.kind === "check") entry.checkId = CANONICAL_CHECK_ID;
  }
  return corrected;
}

/** Mutate the first check-cited evidence entry of a corrected model reply. */
function mutateCheck(value, field, newValue) {
  const entry = value.assessments.flatMap((item) => item.evidence).find((candidate) => candidate.kind === "check");
  if (!entry) throw new Error("no check evidence to mutate");
  entry[field] = newValue;
  return value;
}

test("1. every admitted check id appears exactly once in rendered model input", () => {
  assert.equal(after.admittedCheckIds.length, 1);
  assert.equal(occurrences(afterText, `checkId: ${CANONICAL_CHECK_ID}`), 1);
  assert.match(afterText, /Only a listed checkId is an admitted check evidence identifier/);
  assert.equal(occurrences(beforeText, "checkId:"), 0);
});

test("2. the canonical id round-trips through the output schema and validator", () => {
  const evidenceSchema = SCHEMA.properties.assessments.items.properties.evidence.items.properties;
  assert.deepEqual(evidenceSchema.checkId, { type: "string" });
  assert.deepEqual(validateAssessmentV2(correctedAssessment(), after), { ok: true, errors: [] });
});

test("3. the command source remains distinct from the check id", () => {
  assert.equal(checkResult.id, CANONICAL_CHECK_ID);
  assert.equal(checkResult.source, "package.json#scripts.test");
  assert.notEqual(checkResult.id, checkResult.source);
  assert.match(afterText, /source: package\.json#scripts\.test/);
  assert.match(afterText, /command: node --experimental-strip-types/);
  assert.ok(codes(validateAssessmentV2(mutateCheck(correctedAssessment(), "checkId", checkResult.source), after)).includes("ALIAS_REJECTED"));
});

test("4. unknown ids are rejected", () => {
  assert.deepEqual(
    validateAssessmentV2(validShape(assessment("R3", "inconclusive", [], ["no CSV export"])), after),
    { ok: true, errors: [] },
  );
  assert.ok(codes(validateAssessmentV2(mutateCheck(correctedAssessment(), "checkId", "totally-unknown"), after)).includes("INVALID_EVIDENCE_REFERENCE"));
});

test("5. aliases are rejected unless explicitly defined and validated", () => {
  for (const alias of ["ORDINARY-CHECKS", " ordinary-checks", "ordinary-checks ", "ordinary_checks"]) {
    const codesSeen = codes(validateAssessmentV2(mutateCheck(correctedAssessment(), "checkId", alias), after));
    assert.ok(codesSeen.includes("INVALID_EVIDENCE_REFERENCE"), alias);
    assert.ok(!codesSeen.includes("MISSING_EVIDENCE_REQUIRED"), alias);
  }
  assert.deepEqual(after.checkAliases, {});
  assert.ok(codes(validateV2Bundle({ ...after, checkAliases: { "ordinary-checks": "ordinary-checks" } })).includes("UNDECLARED_ALIAS"));
});

test("6. wrong-revision citations are rejected", () => {
  assert.ok(codes(validateAssessmentV2(mutateCheck(correctedAssessment(), "revision", "b".repeat(40)), after)).includes("STALE_CHECK_REVISION"));
  const staleBundle = structuredClone(after);
  staleBundle.checkRegistry[0].revision = "b".repeat(40);
  assert.ok(codes(validateV2Bundle(staleBundle)).includes("STALE_CHECK_REVISION"));
});

test("7. foreign candidate ids are rejected", () => {
  const foreign = structuredClone(after);
  foreign.checkRegistry[0].id = "foreign-candidate-checks";
  foreign.checkRegistry[0].digestSha256 = canonicalDigest(foreign.checkRegistry[0]);
  assert.ok(codes(validateV2Bundle(foreign)).includes("FOREIGN_CHECK_ID"));
  assert.ok(codes(validateAssessmentV2(mutateCheck(correctedAssessment(), "checkId", "foreign-candidate-checks"), after)).includes("INVALID_EVIDENCE_REFERENCE"));
});

test("8. check digest mismatches are rejected", () => {
  const tampered = structuredClone(after);
  tampered.checkRegistry[0].limitations = ["tampered"];
  assert.ok(codes(validateV2Bundle(tampered)).includes("CHECK_DIGEST_MISMATCH"));
  const wrongDigest = structuredClone(after);
  wrongDigest.checkRegistry[0].digestSha256 = "0".repeat(64);
  assert.ok(codes(validateV2Bundle(wrongDigest)).includes("CHECK_DIGEST_MISMATCH"));
});

test("9. reordered checks retain stable identity", () => {
  const two = structuredClone(after);
  const second = { ...structuredClone(two.checkRegistry[0]), id: "auxiliary-checks" };
  second.digestSha256 = canonicalDigest(second);
  two.checkRegistry.push(second);
  two.admittedCheckIds = [second.id, CANONICAL_CHECK_ID];
  assert.deepEqual(validateV2Bundle(two), []);
  const byId = (bundle) => Object.fromEntries(bundle.checkRegistry.map((entry) => [entry.id, entry.source]));
  const reordered = structuredClone(two);
  reordered.checkRegistry.reverse();
  assert.deepEqual(byId(two), byId(reordered));
  const text = renderBundleV2(two);
  assert.equal(occurrences(text, `checkId: ${CANONICAL_CHECK_ID}`), 1);
  assert.equal(occurrences(text, "checkId: auxiliary-checks"), 1);
});

test("10. duplicate ids fail closed", () => {
  const duplicate = structuredClone(after);
  duplicate.checkRegistry.push(structuredClone(duplicate.checkRegistry[0]));
  duplicate.admittedCheckIds.push(CANONICAL_CHECK_ID);
  assert.ok(codes(validateV2Bundle(duplicate)).includes("DUPLICATE_CHECK_ID"));
  assert.ok(codes(validateV2Bundle(duplicate)).includes("INVALID_ADMITTED_CHECK_IDS"));
});

test("11. unavailable checks cannot support definitive satisfaction", () => {
  const notRun = structuredClone(after);
  notRun.checkRegistry[0].status = "not_run";
  notRun.checkRegistry[0].executed = false;
  assert.ok(codes(validateV2Bundle(notRun)).includes("UNAVAILABLE_CHECK_ADMITTED"));
  const bundle = structuredClone(after);
  bundle.checks.executed = false;
  bundle.checks.status = "not_run";
  assert.ok(codes(validateAssessmentV2(correctedAssessment(), bundle)).includes("CHECK_NOT_EXECUTED"));
  const abstain = {
    assessments: ["R1", "R2", "R3"].map((id) =>
      assessment(id, "inconclusive", [], ["no check result was executed"]),
    ),
  };
  assert.deepEqual(validateAssessmentV2(abstain, bundle), { ok: true, errors: [] });
});

test("12. the frozen original invalid AFTER result remains classified invalid", () => {
  assert.equal(verifyFrozenV1().verified, 5);
  assert.equal(frozenAfterResult.validation.ok, false);
  assert.deepEqual(
    frozenAfterResult.validation.errors.map((error) => error.code),
    ["INVALID_EVIDENCE_REFERENCE", "INVALID_EVIDENCE_REFERENCE"],
  );
  const revalidated = validateV1Assessment(frozenAfterRaw, v1AfterBundle);
  assert.equal(revalidated.ok, false);
  assert.ok(codes(revalidated).includes("INVALID_EVIDENCE_REFERENCE"));
  assert.equal(
    sha256(fs.readFileSync(V1.afterRawPath)),
    "4ee53a994d7136140e41cf34e487f0e4ca31b25a434306473119286d9a80ffc6",
  );
});
