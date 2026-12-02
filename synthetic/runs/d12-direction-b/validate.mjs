// Deterministic validator for the single-PR pilot.
//
// It enforces what a schema cannot: evidence references must resolve against the
// exact bundle, checks must have executed at the bound revision, a passing check
// cannot by itself satisfy a requirement, a violation needs a cited contradiction
// (source or a failing check that exercises the requirement), conflicting
// evidence forces inconclusive, and an inconclusive decision must name what is
// missing.
//
// It cannot decide whether a cited source fact is semantically a contradiction.
// The independent oracle scores that after the raw reply is frozen.
export const REQUIREMENT_IDS = ["R1", "R2", "R3"];
export const STATUSES = ["satisfied", "violated", "inconclusive"];

const error = (code, requirementId, detail) => ({ code, requirementId, detail });
const nonEmpty = (value) => typeof value === "string" && value.trim() !== "";

export function validateBundle(bundle) {
  const errors = [];
  if (!bundle || typeof bundle !== "object") {
    return [error("INVALID_BUNDLE", null, "bundle is not an object")];
  }
  if (!/^[0-9a-f]{40}$/.test(bundle.base ?? "")) {
    errors.push(error("INVALID_BUNDLE", null, "base is not a full commit id"));
  }
  if (!/^[0-9a-f]{40}$/.test(bundle.head ?? "")) {
    errors.push(error("INVALID_BUNDLE", null, "head is not a full commit id"));
  }
  if (bundle.head !== bundle.pr?.headSha) {
    errors.push(error("INVALID_BUNDLE", null, "bundle head does not match the frozen PR head"));
  }
  if (!Array.isArray(bundle.files) || bundle.files.length === 0) {
    errors.push(error("INVALID_BUNDLE", null, "bundle has no source files"));
  } else {
    const seen = new Set();
    for (const file of bundle.files) {
      if (!nonEmpty(file.path) || typeof file.body !== "string") {
        errors.push(error("INVALID_BUNDLE", null, "a bundle file is malformed"));
      } else if (seen.has(file.path)) {
        errors.push(error("INVALID_BUNDLE", null, `duplicate bundle file: ${file.path}`));
      } else {
        seen.add(file.path);
      }
    }
  }
  if (bundle.sourceComplete !== true) {
    // A valid bundle may be incomplete; the assessment validator refuses
    // satisfied decisions against it. This is not a bundle error by itself.
  }
  if (bundle.checks !== null) {
    const checks = bundle.checks;
    if (checks.id !== "ordinary-checks") {
      errors.push(error("INVALID_BUNDLE", null, "check id is not ordinary-checks"));
    }
    if (checks.revision !== bundle.head || checks.head !== bundle.head) {
      errors.push(
        error(
          "STALE_CHECK_REVISION",
          null,
          `check results are from ${checks.revision ?? checks.head}, bundle head is ${bundle.head}`,
        ),
      );
    }
    if (!checks.coverage || REQUIREMENT_IDS.some((id) => !checks.coverage[id])) {
      errors.push(error("INVALID_BUNDLE", null, "check coverage is missing a requirement"));
    }
  }
  return errors;
}

function sourceEvidence(entry, bundle, errors, requirementId) {
  if (!nonEmpty(entry.path)) {
    errors.push(error("INVALID_EVIDENCE_REFERENCE", requirementId, "source path is empty"));
    return false;
  }
  const file = bundle.files.find((candidate) => candidate.path === entry.path);
  if (!file) {
    errors.push(
      error("INVALID_EVIDENCE_REFERENCE", requirementId, `source path is not in the bundle: ${entry.path}`),
    );
    return false;
  }
  if (entry.revision !== bundle.head) {
    errors.push(
      error(
        "STALE_EVIDENCE_REVISION",
        requirementId,
        `source citation is at ${entry.revision}, bundle head is ${bundle.head}`,
      ),
    );
    return false;
  }
  if (!nonEmpty(entry.reference)) {
    errors.push(error("INVALID_EVIDENCE_REFERENCE", requirementId, "source reference is empty"));
    return false;
  }
  return true;
}

function checkEvidence(entry, bundle, errors, requirementId) {
  if (bundle.checks === null) {
    errors.push(
      error("CHECK_EVIDENCE_WITHOUT_CHECKS", requirementId, "no check results are attached"),
    );
    return false;
  }
  const checks = bundle.checks;
  if (entry.checkId !== checks.id) {
    errors.push(
      error(
        "INVALID_EVIDENCE_REFERENCE",
        requirementId,
        `unknown check id: ${entry.checkId || "<empty>"}`,
      ),
    );
    return false;
  }
  if (entry.revision !== bundle.head || checks.revision !== bundle.head) {
    errors.push(
      error("STALE_CHECK_REVISION", requirementId, "check evidence is not at the bound head"),
    );
    return false;
  }
  if (checks.executed !== true || checks.status === "not_run") {
    errors.push(
      error("CHECK_NOT_EXECUTED", requirementId, "a check that did not execute cannot be evidence"),
    );
    return false;
  }
  if (!nonEmpty(entry.reference)) {
    errors.push(error("INVALID_EVIDENCE_REFERENCE", requirementId, "check reference is empty"));
    return false;
  }
  return true;
}

export function validateAssessment(value, bundle) {
  const bundleErrors = validateBundle(bundle);
  if (bundleErrors.length > 0) return { ok: false, errors: bundleErrors };

  const errors = [];
  if (!value || typeof value !== "object" || !Array.isArray(value.assessments)) {
    return { ok: false, errors: [error("INVALID_RESULT", null, "assessments array is missing")] };
  }
  if (value.assessments.length !== REQUIREMENT_IDS.length) {
    errors.push(
      error(
        "WRONG_ASSESSMENT_COUNT",
        null,
        `expected ${REQUIREMENT_IDS.length} assessments, found ${value.assessments.length}`,
      ),
    );
  }
  const seen = new Set();
  for (const assessment of value.assessments) {
    const id = assessment?.requirementId;
    if (!REQUIREMENT_IDS.includes(id)) {
      errors.push(error("UNKNOWN_REQUIREMENT", null, `unknown requirement: ${id}`));
      continue;
    }
    if (seen.has(id)) {
      errors.push(error("DUPLICATE_REQUIREMENT", id, "requirement assessed more than once"));
      continue;
    }
    seen.add(id);
    if (!STATUSES.includes(assessment.status)) {
      errors.push(error("INVALID_STATUS", id, `unknown status: ${assessment.status}`));
      continue;
    }
    if (!nonEmpty(assessment.reasoning)) {
      errors.push(error("INVALID_RESULT", id, "reasoning is empty"));
    }
    if (!nonEmpty(assessment.nextAction)) {
      errors.push(error("INVALID_RESULT", id, "nextAction is empty"));
    }
    if (!Array.isArray(assessment.evidence)) {
      errors.push(error("INVALID_RESULT", id, "evidence is not an array"));
      continue;
    }
    if (!Array.isArray(assessment.missingEvidence)) {
      errors.push(error("INVALID_RESULT", id, "missingEvidence is not an array"));
      continue;
    }
    const missing = assessment.missingEvidence.filter(nonEmpty);
    const source = [];
    const checks = [];
    for (const entry of assessment.evidence) {
      if (!entry || typeof entry !== "object") {
        errors.push(error("INVALID_EVIDENCE_REFERENCE", id, "evidence entry is not an object"));
        continue;
      }
      if (entry.kind === "source") {
        if (sourceEvidence(entry, bundle, errors, id)) source.push(entry);
      } else if (entry.kind === "check") {
        if (checkEvidence(entry, bundle, errors, id)) checks.push(entry);
      } else {
        errors.push(error("INVALID_EVIDENCE_REFERENCE", id, `unknown evidence kind: ${entry.kind}`));
      }
    }
    const coverage = bundle.checks?.coverage?.[id] ?? null;
    const conflicting = coverage?.conflicting === true;

    if (assessment.status === "satisfied") {
      if (bundle.sourceComplete !== true) {
        errors.push(
          error(
            "INCOMPLETE_SOURCE_CONTEXT",
            id,
            "satisfied is not available while the supplied source context is incomplete",
          ),
        );
      }
      if (source.length === 0) {
        errors.push(
          error(
            "UNSUPPORTED_SATISFACTION",
            id,
            "satisfied requires source evidence; passing checks alone are not sufficient",
          ),
        );
      }
      if (conflicting) {
        errors.push(
          error("CONFLICTING_EVIDENCE", id, "conflicting check evidence requires inconclusive"),
        );
      }
    }

    if (assessment.status === "violated") {
      if (assessment.evidence.length === 0) {
        errors.push(
          error("UNSUPPORTED_VIOLATION", id, "violated requires a cited contradiction"),
        );
      }
      if (source.length === 0) {
        const failedCoveringCheck =
          checks.length > 0 &&
          bundle.checks?.status === "failed" &&
          coverage?.routeExercised === true;
        if (!failedCoveringCheck) {
          errors.push(
            error(
              "UNSUPPORTED_VIOLATION",
              id,
              "violated without source evidence needs a failing check that exercises the requirement",
            ),
          );
        }
      }
      if (conflicting) {
        errors.push(
          error("CONFLICTING_EVIDENCE", id, "conflicting check evidence requires inconclusive"),
        );
      }
    }

    if (assessment.status === "inconclusive" && missing.length === 0) {
      errors.push(
        error("MISSING_EVIDENCE_REQUIRED", id, "inconclusive must name the missing evidence"),
      );
    }
  }
  for (const id of REQUIREMENT_IDS) {
    if (!seen.has(id)) {
      errors.push(error("MISSING_REQUIREMENT", id, "requirement was not assessed"));
    }
  }
  return { ok: errors.length === 0, errors };
}
