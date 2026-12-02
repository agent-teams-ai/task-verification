# D12-B4 native check-citation evaluation V2 — pre-registration

Written before dispatch. This is a separately versioned replacement for the invalid
V1 native launcher attempt, which passed the hard-coded one-request Direction B
helper to a three-request native run and received `429 request_cap` on turn two.
The V1 raw artifacts stay unchanged. This is a separate, bounded evaluation of the existing
native Requirements Investigator; it is not part of the V2 BEFORE/AFTER
experiment and does not change its inputs, scoring or results.

## Question

When admitted check evidence is present, does the live native investigator
ever emit a **valid check-cited finding**, and does it do so without weakening
source authorization or the D12-B3 corroboration rule?

## Frozen design

| Field | Value |
| --- | --- |
| Engine | existing `ocr requirements` at OCR `cdc8ca923f1bb54c00de25c45b951daf8a5b880f` (no new engine) |
| Candidate | control head `980a14cb5ac95cc917acf033dd74dc70e1a246f5` (CSV export implemented) — same as frozen B3 control |
| Base | `ce99b0d65d645124413a746ecb137b5497aad80f` |
| Authorized sources | `src/router.ts`, `src/records.ts`, `src/format.ts`, `src/csv.ts`, `src/store.ts` (same five-file scope as B3 control) |
| Task | frozen B3 `native/task.json`, unchanged owner text and R1/R2/R3 |
| Check evidence | frozen B3 `native/checks-control.json`, `ordinary-checks` passed, 30 tests, all three requirements `exercises`, bound to the control head |
| Model | frozen request `openai/gpt-6.1-terra`; Sub2API mapped `gpt-6.1-terra`; default service tier, native default effort/output |
| Transport | loopback bounded proxy only; Sub2API is an inference endpoint, not a product integration; no OpenRouter fallback |
| Limits | 3 forwarded requests maximum; 48,000 admitted input bytes per request; 48,064 input-token ceiling; 2,048 output tokens per request; 144,192 / 6,144 stage ceilings |
| Budget | nominal USD 0.22 ceiling (price-sheet accounting only; Sub2API exposes no authoritative USD price) |
| Runs | exactly one V2 run, no retry, no prompt change, no result-based tuning |

## Acceptance rules (fixed before dispatch)

1. A source-only valid decision remains acceptable. The model is **not**
   required to cite a check to pass.
2. A check citation counts only if `validateCheckFinding` accepts it: canonical
   check id, bound revision/candidate, exercised scope, executed status.
3. A check-only satisfaction stays `insufficient_evidence`; the B3 corroboration
   rule is not relaxed.
4. If the model never cites a check, report the coverage gap honestly; do not
   manufacture a source-inaccessible case to force a citation.
5. No new source file, no new requirement, no new oracle, no changed scoring.
6. The proxy is launched with exactly `--max-requests 3`; a fake-upstream unit
   test proves its second and third requests can be admitted and its fourth is
   refused before forwarding.

## Observation record

The run writes `result.json`, per-run findings, a proxy ledger and proxy log
under this directory. The frozen B3 native control, incomplete and
missing-source results remain untouched.
