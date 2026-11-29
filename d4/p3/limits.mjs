// One source of truth for the D4-P3 ceilings, shared by the launcher, the proxy
// arguments, the execution card and the tests.
//
// Transport choice is deliberate and narrow: OpenRouter serves `openai/gpt-5.2`
// on the Responses API (`POST /api/v1/responses`), which is the exact dialect the
// existing bounded proxy (`synthetic/tooling/openrouter-bounded-proxy.mjs`) was
// built and tested against in D3-R3. Reusing that proxy means the D4-P3 transport
// needs no protocol adapter at all; the launcher only supplies different ceilings.
//
// Input bound (reused from synthetic/next-family/lib/limits.mjs)
// -------------------------------------------------------------
//   billed input tokens  <=  serialized body bytes + SPECIAL_TOKEN_ALLOWANCE
// The provider tokenizer is byte-level BPE with byte fallback, so a token never
// covers less than one byte; only conversation/format special tokens cover none.
// Enforcement is therefore on *bytes actually forwarded* (the proxy re-serializes
// and re-checks), and the reservation uses the token ceiling that dominates it.
// This is a proven upper bound, not a token count: the exact tokenizer for the
// selected model is not obtainable offline. It is falsified on the first live
// reply if reported input exceeds the ceiling, and the proxy then charges the
// truth and halts.
//
// USD model
// ---------
// No cache discount is assumed: cached input is priced at the full input rate.
// Reasoning tokens are billed as output tokens and stay inside the per-request
// output ceiling, because that ceiling is the sum of visible output and reasoning.

export const MODEL = "openai/gpt-5.2";
export const SNAPSHOT = "gpt-5.2-2025-12-11";
export const REASONING_EFFORT = "medium";
export const SERVICE_TIER = "default";
export const PROTOCOL = "openai-responses";
export const UPSTREAM_PATH = "/responses";

/** Per 1M tokens, USD. Retrieved from the provider's published list, 2026-11-29. */
export const PRICING = Object.freeze({
  inputPerMillion: 1.75,
  cachedInputPerMillion: 0.175,
  outputPerMillion: 14.0,
  source: "openrouter.ai/openai/gpt-5.2 (matches developers.openai.com pricing for gpt-5.2)",
  retrieved: "2026-11-29",
});

/**
 * Serialized bytes admitted for one request, after every proxy mutation.
 *
 * 28,160 bytes is above the largest body the two native paths produce (23,909 B
 * measured for ordinary review; Requirements bodies are smaller), so the bound
 * does not starve either path. The remaining 576 tokens of the unchanged 28,736
 * ceiling are the framing allowance below.
 */
export const INPUT_BODY_BYTES = 28_160;

/**
 * Provider framing not carried by the body bytes: role/delimiter tokens for the
 * conversation, response-format wrappers and tool-call boundaries. It is not
 * derivable offline and is not a token count; it is a conservative maximum for a
 * request this shape (tens of messages, a handful of tool schemas), and it is
 * checked against reported usage on the first live reply.
 */
export const SPECIAL_TOKEN_ALLOWANCE = 576;

/** Reservation per request: unchanged at 28,736, now body 28,160 + framing 576. */
export const INPUT_TOKEN_CEILING = INPUT_BODY_BYTES + SPECIAL_TOKEN_ALLOWANCE;

/**
 * Path-specific operating envelope. The two paths are not given equal caps for
 * their own sake: the Requirements loop finalizes a structured report from a
 * 2,048-token native cap, and the ordinary review pipeline declares 16,384
 * (`MAX_COMPLETION_TOKENS`). The proxy refuses a declared ceiling above the cap,
 * so the ordinary path's cap must admit 16,384 to run at all.
 */
export const PATHS = Object.freeze({
  R: Object.freeze({
    id: "requirements",
    command: "ocr requirements",
    requests: 8,
    outputTokens: 8_192,
    note: "8 requests = up to 6 investigation rounds + compression + final submission within one run",
  }),
  O: Object.freeze({
    id: "ordinary-review",
    command: "ocr review",
    requests: 8,
    outputTokens: 16_384,
    note: "8 forwarded requests across the review pipeline's per-file tasks; analysis is disabled",
  }),
});

/** Maximum billable liability of one request, in USD. */
export function requestMaxUsd({ inputTokens, outputTokens }) {
  const input = (inputTokens * PRICING.inputPerMillion) / 1_000_000;
  const output = (outputTokens * PRICING.outputPerMillion) / 1_000_000;
  return Number((input + output).toFixed(8));
}

export const PER_REQUEST_MAX_USD = Object.freeze({
  R: requestMaxUsd({ inputTokens: INPUT_TOKEN_CEILING, outputTokens: PATHS.R.outputTokens }),
  O: requestMaxUsd({ inputTokens: INPUT_TOKEN_CEILING, outputTokens: PATHS.O.outputTokens }),
});

/** Worst-case liability of one run, before any retry or unresolved liability. */
export function runLiabilityUsd(pathKey, overrides = {}) {
  const path = PATHS[pathKey];
  const requests = overrides.requests ?? path.requests;
  return Number((requests * PER_REQUEST_MAX_USD[pathKey]).toFixed(8));
}

/** The frozen six-run matrix. Candidate heads come from the manifest, not here. */
export const RUN_MATRIX = Object.freeze([
  Object.freeze({ run: "R-S1", candidate: "S1", path: "R" }),
  Object.freeze({ run: "R-S2", candidate: "S2", path: "R" }),
  Object.freeze({ run: "R-S3", candidate: "S3", path: "R" }),
  Object.freeze({ run: "O-S1", candidate: "S1", path: "O" }),
  Object.freeze({ run: "O-S2", candidate: "S2", path: "O" }),
  Object.freeze({ run: "O-S3", candidate: "S3", path: "O" }),
]);

/** Aggregate worst case of all six runs at the frozen envelope. */
export function batchAllocation() {
  const perPath = {};
  for (const key of Object.keys(PATHS)) {
    perPath[key] = {
      runs: RUN_MATRIX.filter((entry) => entry.path === key).length,
      requestsPerRun: PATHS[key].requests,
      inputTokensPerRun: PATHS[key].requests * INPUT_TOKEN_CEILING,
      outputTokensPerRun: PATHS[key].requests * PATHS[key].outputTokens,
      usdPerRun: runLiabilityUsd(key),
    };
    perPath[key].usdTotal = Number((perPath[key].runs * perPath[key].usdPerRun).toFixed(8));
    perPath[key].requestsTotal = perPath[key].runs * perPath[key].requestsPerRun;
    perPath[key].inputTokensTotal = perPath[key].runs * perPath[key].inputTokensPerRun;
    perPath[key].outputTokensTotal = perPath[key].runs * perPath[key].outputTokensPerRun;
  }
  const usd = Number((perPath.R.usdTotal + perPath.O.usdTotal).toFixed(8));
  return {
    perPath,
    requests: perPath.R.requestsTotal + perPath.O.requestsTotal,
    inputTokens: perPath.R.inputTokensTotal + perPath.O.inputTokensTotal,
    outputTokens: perPath.R.outputTokensTotal + perPath.O.outputTokensTotal,
    usd,
  };
}

/** The approved aggregate authorization this card is written against. */
export const APPROVED_CEILING_USD = 11.0;

export function marginUsd(allocation = batchAllocation()) {
  return Number((APPROVED_CEILING_USD - allocation.usd).toFixed(8));
}
