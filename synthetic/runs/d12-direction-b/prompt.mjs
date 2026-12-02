// Frozen instructions and schema for the single-PR pilot.
//
// The SAME text and schema are used for both arms. The only difference between
// BEFORE and AFTER is whether the bundle contains `# Executable check results`.
export const PROMPT_VERSION = "d12-direction-b.prompt/v1";

export const INSTRUCTIONS =
  "Assess each requirement in the frozen requirements document independently against the supplied " +
  "pull request and evidence bundle. Use only the bundle. Return exactly one status for each " +
  "requirement: satisfied, violated, or inconclusive.\n\n" +
  "satisfied: the bundle contains direct evidence that a caller can exercise the required behaviour " +
  "at the bound head revision. A passing executable check is supporting evidence only when that check " +
  "exercises the requirement; passing checks alone never establish satisfaction. Source evidence must " +
  "cite a file and function, symbol or line that implements the behaviour, and the supplied changed " +
  "and unchanged context must be sufficient to connect it to the requirement.\n\n" +
  "violated: the bundle contains a concrete contradiction: a source fact that the required behaviour " +
  "is absent or contradicted, or a failing check whose own assertions exercise the requirement. " +
  "Absence from the diff alone is not a contradiction; use the full changed files and the supplied " +
  "unchanged context. Do not invent functionality or tests.\n\n" +
  "inconclusive: the available evidence cannot justify satisfied or violated. Name the specific " +
  "missing evidence in missingEvidence. Do not treat an unexecuted, unrelated or stale check as " +
  "passing evidence. Cite only source paths and check ids that appear in the bundle, at the bound " +
  "revision. Do not mention evaluators, oracles, expected verdicts or ground truth. Return only the " +
  "JSON object.";

export const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["assessments"],
  properties: {
    assessments: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "requirementId",
          "status",
          "evidence",
          "missingEvidence",
          "reasoning",
          "nextAction",
        ],
        properties: {
          requirementId: { type: "string", enum: ["R1", "R2", "R3"] },
          status: { type: "string", enum: ["satisfied", "violated", "inconclusive"] },
          evidence: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["kind", "path", "reference", "checkId", "revision"],
              properties: {
                kind: { type: "string", enum: ["source", "check"] },
                path: { type: "string" },
                reference: { type: "string" },
                checkId: { type: "string" },
                revision: { type: "string" },
              },
            },
          },
          missingEvidence: { type: "array", items: { type: "string" } },
          reasoning: { type: "string" },
          nextAction: { type: "string" },
        },
      },
    },
  },
};
