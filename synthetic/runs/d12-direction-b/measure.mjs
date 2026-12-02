// Offline measurement of the exact request body the SDK would forward.
//
// It reuses the existing `offlineControl` and `capturingExecution` ports, so the
// measurement is of the real SDK encoding, not a hand-built approximation. The
// fake execution port throws after capturing the body; nothing leaves the
// machine and no credential is read.
import { pathToFileURL } from "node:url";

import { SDK_LLM_DIST } from "../../next-family/lib/paths.mjs";
import { offlineControl, capturingExecution } from "../../next-family/lib/measure.mjs";
import { EFFORT, MODEL, SERVICE_TIER, sha256 } from "./lib.mjs";
import { INSTRUCTIONS, SCHEMA } from "./prompt.mjs";

export function buildTask({ arm, input, maxOutputTokens = 4000 }) {
  return {
    taskId: `d12-direction-b-${arm}`,
    attempt: 1,
    profileId: "synthetic-d12-direction-b",
    model: MODEL,
    accountRefs: ["openrouter-primary"],
    policy: { subjectRef: "synthetic-pilot", policyRevision: 1, bindingRevision: 1 },
    instructions: INSTRUCTIONS,
    input,
    output: { mode: "json_schema", schema: SCHEMA, strict: true },
    effort: EFFORT,
    maxOutputTokens,
    deadline: new Date(Date.now() + 240_000),
    decode: (value) => value,
  };
}

export async function measureTask({ arm, input, maxOutputTokens = 4000 }) {
  const task = buildTask({ arm, input, maxOutputTokens });
  const { createLlmClient } = await import(pathToFileURL(SDK_LLM_DIST).href);
  const captured = [];
  let admissionRequestBytes = null;
  const control = offlineControl();
  const originalRunAccess = control.runAccess;
  control.runAccess = async (intent) => {
    admissionRequestBytes = intent.limits?.requestBytes ?? null;
    return originalRunAccess(intent);
  };
  const client = createLlmClient({
    control,
    connectExecution: capturingExecution((body) => captured.push(body)),
  });
  let sdkResult;
  try {
    sdkResult = await client.generate(task);
  } catch (error) {
    sdkResult = { ok: false, code: "offline_capture", error: String(error?.message ?? error) };
  }
  if (captured.length !== 1) {
    throw new Error(`expected exactly one serialized body, captured ${captured.length}`);
  }
  const body = captured[0];
  const parsed = JSON.parse(Buffer.from(body).toString("utf8"));
  const inputText = parsed.input?.[0]?.content?.[0]?.text ?? "";
  return {
    schema: "d12-direction-b.measurement/v1",
    arm,
    bodyBytes: Buffer.byteLength(body, "utf8"),
    bodySha256: sha256(body),
    inputBytes: Buffer.byteLength(input, "utf8"),
    inputSha256: sha256(input),
    inputTextMatchesBundle: inputText === input,
    instructionsMatch: parsed.instructions === INSTRUCTIONS,
    schemaMatches: JSON.stringify(parsed.text?.format?.schema) === JSON.stringify(SCHEMA),
    addressed: {
      model: parsed.model,
      service_tier: parsed.service_tier,
      effort: parsed.reasoning?.effort ?? null,
      max_output_tokens: parsed.max_output_tokens,
      stream: parsed.stream,
      store: parsed.store,
      outputMode: parsed.text?.format?.type ?? null,
      strict: parsed.text?.format?.strict ?? null,
    },
    admissionRequestBytes,
    sdkResult: {
      ok: sdkResult?.ok === true,
      code: sdkResult?.code ?? null,
    },
    captureOnly: true,
  };
}

export const PROFILE = Object.freeze({
  model: MODEL,
  serviceTier: SERVICE_TIER,
  effort: EFFORT,
  instructionsSha256: sha256(INSTRUCTIONS),
  schemaSha256: sha256(JSON.stringify(SCHEMA)),
});
