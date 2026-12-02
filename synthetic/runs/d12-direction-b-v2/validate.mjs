// Direction B V2 validator.
//
// The V1 fail-closed assessment rules are reused verbatim; V2 adds a narrow
// registry contract so the canonical check id is the ONLY citable identifier.
// No allowlist is widened: the source string, the command, case variants and
// every alias are rejected unless explicitly declared and validated (V2
// declares zero aliases).
import {
  REQUIREMENT_IDS,
  validateAssessment as validateV1Assessment,
  validateBundle as validateV1Bundle,
} from "../d12-direction-b/validate.mjs";
import { canonicalDigest } from "./lib.mjs";

const error = (code, requirementId, detail) => ({ code, requirementId, detail });
const ID_RE = /^[a-z][a-z0-9-]{0,63}$/;

export { REQUIREMENT_IDS };

/** Fail-closed checks on the V2 bundle's canonical identity registry. */
export function validateV2Bundle(bundle) {
  const errors = validateV1Bundle(bundle);
  if (!bundle || typeof bundle !== "object") return errors;

  const registry = bundle.checkRegistry;
  if (bundle.checks === null) {
    if (registry !== undefined && (!Array.isArray(registry) || registry.length !== 0)) {
      errors.push(error("CHECK_REGISTRY_WITHOUT_CHECKS", null, "BEFORE cannot admit checks"));
    }
    return errors;
  }
  if (!Array.isArray(registry) || registry.length === 0) {
    errors.push(error("CHECK_REGISTRY_MISSING", null, "no canonical check registry was admitted"));
    return errors;
  }

  const seen = new Set();
  for (const entry of registry) {
    if (!entry || typeof entry !== "object") {
      errors.push(error("INVALID_CHECK_ID", null, "registry entry is not an object"));
      continue;
    }
    if (typeof entry.id !== "string" || !ID_RE.test(entry.id)) {
      errors.push(error("INVALID_CHECK_ID", null, `check id is not canonical: ${String(entry.id)}`));
    } else if (seen.has(entry.id)) {
      errors.push(error("DUPLICATE_CHECK_ID", null, `duplicate check id: ${entry.id}`));
    } else {
      seen.add(entry.id);
    }
    if (typeof entry.source === "string" && entry.id === entry.source) {
      errors.push(error("CHECK_ID_CONFLATED_WITH_SOURCE", null, "check id equals the source string"));
    }
    if (typeof entry.command === "string" && entry.id === entry.command) {
      errors.push(error("CHECK_ID_CONFLATED_WITH_COMMAND", null, "check id equals the command"));
    }
    if (entry.revision !== bundle.head || entry.head !== bundle.head) {
      errors.push(error("STALE_CHECK_REVISION", null, "registry entry is not at the bundle head"));
    }
    const digest = canonicalDigest(entry);
    if (typeof entry.digestSha256 !== "string" || entry.digestSha256 !== digest) {
      errors.push(error("CHECK_DIGEST_MISMATCH", null, "registry digest does not match the admitted content"));
    }
    if (entry.executed !== true || entry.status === "not_run") {
      errors.push(error("UNAVAILABLE_CHECK_ADMITTED", null, "an unavailable check cannot be admitted as evidence"));
    }
  }

  const admitted = bundle.admittedCheckIds;
  if (
    !Array.isArray(admitted) ||
    admitted.length !== registry.length ||
    new Set(admitted).size !== admitted.length ||
    admitted.some((id) => typeof id !== "string" || !ID_RE.test(id))
  ) {
    errors.push(error("INVALID_ADMITTED_CHECK_IDS", null, "admitted check ids are malformed or duplicated"));
  } else {
    for (const id of admitted) {
      if (!seen.has(id)) errors.push(error("FOREIGN_CHECK_ID", null, `admitted id is not in the registry: ${id}`));
    }
    for (const id of seen) {
      if (!admitted.includes(id)) errors.push(error("FOREIGN_CHECK_ID", null, `registry id is not admitted: ${id}`));
    }
  }

  const aliases = bundle.checkAliases;
  if (
    aliases === undefined ||
    aliases === null ||
    typeof aliases !== "object" ||
    Array.isArray(aliases) ||
    Object.keys(aliases).length !== 0
  ) {
    errors.push(error("UNDECLARED_ALIAS", null, "V2 defines no check-id aliases"));
  }
  return errors;
}

/** Full V2 assessment validation: V1 semantics plus the identity contract. */
export function validateAssessmentV2(value, bundle) {
  const errors = validateV2Bundle(bundle);
  if (errors.length > 0) return { ok: false, errors };

  const v1 = validateV1Assessment(value, bundle);
  errors.push(...v1.errors);

  if (value && Array.isArray(value.assessments)) {
    const canonicalIds = new Set(bundle.checkRegistry.map((entry) => entry.id));
    const descriptors = new Set(
      bundle.checkRegistry.flatMap((entry) => [entry.source, entry.command].filter(Boolean)),
    );
    for (const assessment of value.assessments) {
      if (!assessment || !Array.isArray(assessment.evidence)) continue;
      for (const entry of assessment.evidence) {
        if (!entry || entry.kind !== "check") continue;
        if (!canonicalIds.has(entry.checkId)) {
          errors.push(
            error(
              "INVALID_EVIDENCE_REFERENCE",
              assessment.requirementId,
              `unknown check id: ${entry.checkId || "<empty>"}`,
            ),
          );
        }
        if (descriptors.has(entry.checkId)) {
          errors.push(
            error(
              "ALIAS_REJECTED",
              assessment.requirementId,
              "source and command strings are not evidence identifiers",
            ),
          );
        }
      }
    }
  }
  return { ok: errors.length === 0, errors };
}
