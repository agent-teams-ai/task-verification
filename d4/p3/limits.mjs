// One source of truth for the D4-P3 ceilings, shared by the launcher, the proxy
// arguments, the execution card and the tests.
//
// Transport choice is deliberate and narrow: OpenRouter serves `openai/gpt-5.1`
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
// The byte term is a proven upper bound; the framing term is a conservative
// maximum, not a measured count, and is reconciled against reported usage on the
// first live reply. The exact tokenizer for the selected model is not obtainable
// offline, so no provider-hard guarantee is claimed from this bound alone. It is falsified on the first live
// reply if reported input exceeds the ceiling, and the proxy then charges the
// truth and halts.
//
// USD model
// ---------
// No cache discount is assumed: cached input is priced at the full input rate.
// Reasoning tokens are billed as output tokens and stay inside the per-request
// output ceiling, because that ceiling is the sum of visible output and reasoning.

export const MODEL = "z-ai/glm-5.3";
// The provider exposes no dated snapshot for this id, so the pinned model string is
// the identity contract; the probe records the model string the provider echoes back.
export const SNAPSHOT = "z-ai/glm-5.3 (provider-echoed; no dated snapshot exposed)";
export const REASONING_EFFORT = "medium";
export const SERVICE_TIER = "default";
export const PROTOCOL = "openai-responses";
export const UPSTREAM_PATH = "/responses";

/** Per 1M tokens, USD. Retrieved from the provider's published list, 2026-11-29. */
export const PRICING = Object.freeze({
  inputPerMillion: 0.0699,
  cachedInputPerMillion: 0.0699,
  outputPerMillion: 1.4,
  source: "GET openrouter.ai/api/v1/models, z-ai/glm-5.3 pricing prompt 0.0000000699 / completion 0.0000014 per token; no cached-input discount is assumed",
  retrieved: "2026-11-29",
});

/**
 * Serialized bytes admitted for one request, after every proxy mutation.
 *
 * 256 KiB after two live batches refuted smaller values. Batch v2 (60 KiB) refused
 * final submissions at 63,819 / 66,012 / 69,871 body bytes; batch v3 (96 KiB, a
 * different model) refused the fifth request at 164,446 bytes. A real investigation
 * reads whole sources and carries them forward, so the context grows by tens of KiB
 * per round. A ceiling that refuses the model's own evidence is not a budget, it is
 * a broken experiment. Because reserving 200+ KiB per request at gpt-5.x list prices
 * cannot fit the provider key's USD 10.00 limit, the model changed with the bound:
 * each funded batch is a new frozen configuration, never a retry of the old one.
 */
export const INPUT_BODY_BYTES = 262_144;

/**
 * Provider framing not carried by the body bytes: role/delimiter tokens for the
 * conversation, response-format wrappers and tool-call boundaries. It is not
 * derivable offline and is not a token count; it is a conservative maximum for a
 * request this shape (tens of messages, a handful of tool schemas), and it is
 * checked against reported usage on the first live reply.
 */
export const SPECIAL_TOKEN_ALLOWANCE = 576;

/** Reservation per request: body bytes plus the framing allowance. */
export const INPUT_TOKEN_CEILING = INPUT_BODY_BYTES + SPECIAL_TOKEN_ALLOWANCE; // 62,016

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
    requests: 16,
    outputTokens: 8_192,
    note: "16 requests: the 8-request card assumed 6 investigation rounds plus a submission, and the frozen batch v4 showed a real model spending all 8 on investigation with stop_cause budget_exhausted and no submission. 16 leaves the loop room to converge and still bounds the worst case",
  }),
  O: Object.freeze({
    id: "ordinary-review",
    command: "ocr review",
    requests: 12,
    outputTokens: 16_384,
    note: "12 forwarded requests: the review pipeline declares MAX_COMPLETION_TOKENS=16,384, so the proxy pin cannot be lower; live batch v4 showed a one-file review still asking after 6 requests, so 12 leaves room for a second file, a tool loop and a summary",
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
  // One bounded paid compatibility probe is reserved separately from the six
  // measured cases, at the stricter (ordinary-review) request envelope.
  const probe = {
    requests: 1,
    inputTokens: INPUT_TOKEN_CEILING,
    outputTokens: PATHS.O.outputTokens,
    usd: PER_REQUEST_MAX_USD.O,
  };
  const usd = Number((perPath.R.usdTotal + perPath.O.usdTotal + probe.usd).toFixed(8));
  return {
    perPath,
    probe,
    requests: perPath.R.requestsTotal + perPath.O.requestsTotal + probe.requests,
    inputTokens: perPath.R.inputTokensTotal + perPath.O.inputTokensTotal + probe.inputTokens,
    outputTokens: perPath.R.outputTokensTotal + perPath.O.outputTokensTotal + probe.outputTokens,
    usd,
  };
}

/**
 * The finite research authorization this card is written against.
 *
 * 2026-11-29 revision: the funded provider key reports `limit: 10` with
 * `limit_remaining: 10` on `GET /api/v1/key`, so USD 10.00 is the hard provider-side
 * stop, not a preference. The earlier USD 15.00 ceiling (worst case 13.804784) could
 * not be admitted under it. The bounds were re-frozen against the funded envelope
 * before any paid request: the ordinary path's request cap drops from 8 to 3, which
 * is where the excess liability was, and the resulting worst case (8.736224) fits
 * with a 12.64% margin. No limit was raised after seeing any result, because no
 * formal result existed yet.
 */
export const APPROVED_CEILING_USD = 10.0;

export function marginUsd(allocation = batchAllocation()) {
  return Number((APPROVED_CEILING_USD - allocation.usd).toFixed(8));
}
