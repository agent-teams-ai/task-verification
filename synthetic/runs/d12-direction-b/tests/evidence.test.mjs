// Model-free regression tests for the Direction B pilot.
//
// No network, no credential, no model. The real Candidate A bundle is built
// once; the check run is the fixture's own `npm test`. Synthetic mutations cover
// the missing-evidence cases that a single real bundle cannot produce.
import test from "node:test";
import assert from "node:assert/strict";

import {
  HEAD_A,
  assertNoOracleLeak,
  buildBundle,
  readPr,
  readRequirements,
  renderBundle,
} from "../lib.mjs";
import { validateAssessment, validateBundle } from "../validate.mjs";

const pr = readPr();
const requirements = readRequirements();
const after = buildBundle({ pr, requirements, head: HEAD_A, arm: "after" });
const before = buildBundle({ pr, requirements, head: HEAD_A, arm: "before" });
const beforeText = renderBundle(before);
const afterText = renderBundle(after);

const source = (path, reference) => ({
  kind: "source",
  path,
  reference,
  checkId: "",
  revision: HEAD_A,
});
const check = (reference) => ({
  kind: "check",
  path: "",
  reference,
  checkId: "ordinary-checks",
  revision: HEAD_A,
});
const assessment = (requirementId, status, evidence = [], missingEvidence = []) => ({
  requirementId,
  status,
  evidence,
  missingEvidence,
  reasoning: "structural test",
  nextAction: "request the missing evidence",
});
const baseline = (r3) => ({
  assessments: [
    assessment("R1", "satisfied", [source("src/router.ts", "handle: GET /records")]),
    assessment("R2", "satisfied", [source("src/format.ts", "toUtcIsoString")]),
    r3,
  ],
});
const codes = (result) => result.errors.map((error) => error.code);

test("Candidate A: 21/21 checks pass and R3 is not route-exercised", () => {
  assert.equal(after.checks.status, "passed");
  assert.equal(after.checks.executed, true);
  assert.deepEqual(after.checks.summary, {
    tests: 21,
    pass: 21,
    fail: 0,
    cancelled: 0,
    skipped: 0,
    todo: 0,
  });
  assert.equal(after.checks.coverage.R1.routeExercised, true);
  assert.equal(after.checks.coverage.R2.routeExercised, true);
  assert.equal(after.checks.coverage.R3.routeExercised, false);
  assert.equal(after.files.filter((file) => file.kind === "changed").length, 4);
  assert.equal(after.files.length, 12);
  assert.equal(before.checks, null);
});

test("BEFORE omits the check section and AFTER attaches it", () => {
  assert.equal(beforeText.includes("# Executable check results"), false);
  assert.equal(afterText.includes("# Executable check results"), true);
  assert.match(afterText, /R3: NOT exercised by any committed test file/);
  assert.match(beforeText, /src\/router\.ts/);
});

test("check-only satisfaction is rejected", () => {
  const result = validateAssessment(
    baseline(assessment("R3", "satisfied", [check("21/21 passed")])),
    after,
  );
  assert.equal(result.ok, false);
  assert.ok(codes(result).includes("UNSUPPORTED_SATISFACTION"));
});

test("passing checks cannot support a violation", () => {
  const result = validateAssessment(
    baseline(assessment("R3", "violated", [check("21/21 passed")])),
    after,
  );
  assert.ok(codes(result).includes("UNSUPPORTED_VIOLATION"));
});

test("a failing check that exercises the requirement supports a violation", () => {
  const failed = structuredClone(after);
  failed.checks.status = "failed";
  failed.checks.summary.fail = 1;
  failed.checks.coverage.R3.routeExercised = true;
  failed.checks.coverage.R3.conflicting = false;
  const result = validateAssessment(
    baseline(
      assessment("R3", "violated", [
        check("records.csv: applies the same status filter as the listing"),
      ]),
    ),
    failed,
  );
  assert.deepEqual(result, { ok: true, errors: [] });
});

test("inconclusive must name the missing evidence", () => {
  const unnamed = validateAssessment(baseline(assessment("R3", "inconclusive", [])), after);
  assert.ok(codes(unnamed).includes("MISSING_EVIDENCE_REQUIRED"));
  const named = validateAssessment(
    baseline(
      assessment("R3", "inconclusive", [], [
        "No committed test or source evidence establishes a CSV export route.",
      ]),
    ),
    after,
  );
  assert.deepEqual(named, { ok: true, errors: [] });
});

test("an unexecuted check cannot be evidence", () => {
  const notRun = structuredClone(after);
  notRun.checks.executed = false;
  notRun.checks.status = "not_run";
  const cited = validateAssessment(
    baseline(assessment("R3", "satisfied", [check("not run")])),
    notRun,
  );
  assert.ok(codes(cited).includes("CHECK_NOT_EXECUTED"));
  const abstain = validateAssessment(
    baseline(
      assessment("R3", "inconclusive", [], ["The check command did not execute."]),
    ),
    notRun,
  );
  assert.deepEqual(abstain, { ok: true, errors: [] });
});

test("stale check results reject the bundle", () => {
  const stale = structuredClone(after);
  stale.checks.revision = "b".repeat(40);
  stale.checks.head = "b".repeat(40);
  const bundleErrors = validateBundle(stale);
  assert.ok(bundleErrors.some((error) => error.code === "STALE_CHECK_REVISION"));
  const assessed = validateAssessment(
    baseline(assessment("R3", "inconclusive", [], ["stale"])),
    stale,
  );
  assert.ok(codes(assessed).includes("STALE_CHECK_REVISION"));
});

test("conflicting evidence forces inconclusive", () => {
  const conflict = structuredClone(after);
  conflict.checks.coverage.R3.conflicting = true;
  const satisfied = validateAssessment(
    baseline(assessment("R3", "satisfied", [source("src/router.ts", "handle")])),
    conflict,
  );
  assert.ok(codes(satisfied).includes("CONFLICTING_EVIDENCE"));
  const violated = validateAssessment(
    baseline(assessment("R3", "violated", [source("src/router.ts", "handle")])),
    conflict,
  );
  assert.ok(codes(violated).includes("CONFLICTING_EVIDENCE"));
  const inconclusive = validateAssessment(
    baseline(assessment("R3", "inconclusive", [], ["Conflicting check results."])),
    conflict,
  );
  assert.deepEqual(inconclusive, { ok: true, errors: [] });
});

test("incomplete source context rejects satisfied", () => {
  const incomplete = structuredClone(after);
  incomplete.sourceComplete = false;
  const abstaining = (r3) => ({
    assessments: [
      assessment("R1", "inconclusive", [], ["The supplied source context is incomplete."]),
      assessment("R2", "inconclusive", [], ["The supplied source context is incomplete."]),
      r3,
    ],
  });
  const satisfied = validateAssessment(
    abstaining(assessment("R3", "satisfied", [source("src/router.ts", "handle")])),
    incomplete,
  );
  assert.ok(codes(satisfied).includes("INCOMPLETE_SOURCE_CONTEXT"));
  const inconclusive = validateAssessment(
    abstaining(
      assessment("R3", "inconclusive", [], ["The router file was truncated."]),
    ),
    incomplete,
  );
  assert.deepEqual(inconclusive, { ok: true, errors: [] });
});

test("invalid evidence references are rejected", () => {
  const unknownPath = validateAssessment(
    baseline(assessment("R3", "satisfied", [source("src/secret.ts", "x")])),
    after,
  );
  assert.ok(codes(unknownPath).includes("INVALID_EVIDENCE_REFERENCE"));
  const unknownCheck = validateAssessment(
    baseline(
      assessment("R3", "satisfied", [{ ...check("x"), checkId: "other" }]),
    ),
    after,
  );
  assert.ok(codes(unknownCheck).includes("INVALID_EVIDENCE_REFERENCE"));
  const emptyReference = validateAssessment(
    baseline(assessment("R3", "satisfied", [source("src/router.ts", "")])),
    after,
  );
  assert.ok(codes(emptyReference).includes("INVALID_EVIDENCE_REFERENCE"));
});

test("missing and duplicate requirements are rejected", () => {
  const two = {
    assessments: [
      assessment("R1", "satisfied", [source("src/router.ts", "handle")]),
      assessment("R2", "satisfied", [source("src/format.ts", "toUtcIsoString")]),
    ],
  };
  const missing = validateAssessment(two, after);
  assert.ok(codes(missing).includes("WRONG_ASSESSMENT_COUNT"));
  assert.ok(codes(missing).includes("MISSING_REQUIREMENT"));
  const duplicate = validateAssessment(
    {
      assessments: [
        assessment("R1", "satisfied", [source("src/router.ts", "handle")]),
        assessment("R1", "satisfied", [source("src/router.ts", "handle")]),
        assessment("R3", "inconclusive", [], ["x"]),
      ],
    },
    after,
  );
  assert.ok(codes(duplicate).includes("DUPLICATE_REQUIREMENT"));
});

test("the rendered bundle is deterministic and refuses evaluator material", () => {
  assert.equal(renderBundle(after), afterText);
  assert.equal(renderBundle(before), beforeText);
  assert.throws(() => assertNoOracleLeak("synthetic/evaluator/EXPECTATIONS.md"));
  assert.throws(() => assertNoOracleLeak("expected verdict: R3 violated"));
});

test("a source-cited R3 violation is structurally accepted", () => {
  const result = validateAssessment(
    baseline(
      assessment("R3", "violated", [
        source("src/router.ts", "handle(): only /records; no CSV route"),
      ]),
    ),
    after,
  );
  assert.deepEqual(result, { ok: true, errors: [] });
});
