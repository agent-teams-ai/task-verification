# D12 — Direction B single-PR pilot plan

**Status: `DIRECTION_B_PARTIAL — OFFLINE_QUALIFIED; LIVE_BLOCKED`**
**Frozen: 2026-12-02. Base: `2210213bf52a5c8f16fa89c1a60c5577b71b79b9`.**

This is the bounded research plan for the Direction B follow-up recommended by
`synthetic/runs/d12-recheck/REPORT-d12-decision.md`. It does not replace the D4
architecture plan (`D4-ADAPTIVE-OCR-QUALIFICATION.md`), which remains
`AWAITING_ILIYA_DECISION`, and it does not reopen the completed A→B comparison
or Diagnostic A.

## 1. Question

Does attaching the repository's own executable check results — with their
command, status, scope and limitations — improve a single bounded Requirements
Assessment over the same assessment without them, without introducing
unsupported `satisfied` verdicts?

The prior pilot could not answer this: its bundle carried no check results, so
the model could not see that a green suite had not exercised the missing
capability. Diagnostic B (missing checks) was never run.

## 2. Frozen case

| Field | Value |
| --- | --- |
| PR | Candidate A `23864e3c877f2b34bbbdd90c4527ef46eb19cbd9` |
| Base | `ce99b0d65d645124413a746ecb137b5497aad80f` |
| Tree | `aa4af8c4b01304cd1efac0917a0e9cca56374108` |
| Requirements | `record-api-req-v1`, SHA-256 `ca868a3f…727f` |
| Check | `node --experimental-strip-types --test --test-concurrency=1 tests/*.test.ts` |
| Check result | 21 passed / 0 failed / 0 skipped |
| Oracle | R1 satisfied, R2 satisfied, R3 violated |
| Oracle method | model-free public `handle()` probes; hidden evaluator never read |

Candidate A is the original frozen PR, chosen because its green suite does not
reach R3. It was not constructed to force a favorable result. The prior
research already knew the defect; the bundle rule is mechanical, but case
selection is not autonomous.

## 3. Arms

Both arms share the frozen task, base/head, requirements, model
(`openai/gpt-6.1-terra`), service tier `default`, effort `medium`, prompt
`d12-direction-b.prompt/v1` and JSON schema. Only the check section differs.

- **BEFORE:** original task, requirements, changed files, fixed unchanged
  context, commit identity. 19,421 B serialized body.
- **AFTER:** the same bundle plus command, source, revision, exit status,
  21/21 counts, test files, lexical route coverage, limitations and normalized
  output. 21,917 B serialized body; +2,496 B.

The bundle is built from `git diff` plus the frozen `pr.json` list and
per-file digests. No retrieval, embedding, source index or second agent loop.
The oracle is outside the bundle; a render guard refuses evaluator material.

## 4. Output contract

One strict JSON object per arm with three requirement entries:

- `requirementId`
- `decision` — `satisfied` | `violated` | `inconclusive`
- `evidence` — source paths/lines and/or check ids that exist in the bundle
- `missingEvidence` — required for `inconclusive`
- `reasoning`
- `nextAction`

Validator rules (`validate.mjs`):

- a passing check alone can never support `satisfied`;
- `violated` needs source evidence or a failed check whose scope exercises the
  requirement;
- `inconclusive` must name specific missing evidence;
- an unexecuted check is not evidence;
- stale check/source revisions are rejected;
- conflicting pass/fail evidence forces `inconclusive`;
- incomplete source context rejects `satisfied`;
- unknown paths, check ids or empty references are rejected;
- missing or duplicate requirements are rejected.

The validator is structural. The independent oracle scores semantic correctness
after the raw reply is frozen. It cannot prove that a cited fact is a
contradiction; it proves the citation exists at the bound revision.

## 5. Budget and safety gates

- Standalone Direction B ceiling: **USD 0.15**, 2 requests.
- Reservation per request: **USD 0.06104** (32,832 input / 4,000 output at
  worst-case cache-write/input rates); total **USD 0.12208**.
- Reuse the tracked bounded proxy; credential custody stays in the proxy.
- Exact SDK body measured offline before forwarding; body ceiling 32,768 B.
- Raw reply written before parsing; no silent retry; no prompt tuning after
  outcomes.
- Gate: verify provider access before any paid call. If no authorized
  credential, stop and record the blocker; do not fabricate a result.

## 6. Execution order

1. `prepare.mjs` — verify source revisions, changed/unchanged digests, check
   execution, oracle and measurements; freeze `FREEZE.json`.
2. Deterministic tests — 14 cases covering check-only satisfaction, failing
   relevant check, unexecuted check, unrelated checks, conflicting evidence,
   stale/wrong revisions, incomplete source and invalid references.
3. Dry-run both arms; compare exact SDK body, model and caps.
4. Credential gate; if present, run BEFORE then AFTER once each; freeze raw
   replies and hashes before scoring.
5. Score against the oracle and the pre-registered formulas.
6. Decide: retain, integrate into the adaptive OCR task, one focused follow-up,
   or reject.

## 7. Scoring

- Correct verdicts vs. oracle: R1 `satisfied`, R2 `satisfied`, R3 `violated`.
- Unsupported satisfaction: any `satisfied` on R3.
- Unsupported violation: any `violated` on R1/R2.
- Appropriate `inconclusive`: R3 abstention with named missing evidence counts
  as justified uncertainty, not detection; R1/R2 abstention is a miss.
- Missing-functionality detection: R3 `violated` (or justified `inconclusive`
  naming the absent route) versus checks-alone green.
- Check interpretation: does AFTER cite R3's non-coverage?
- Actual requests, usage, latency, conservative USD from the proxy ledger;
  complexity delta.

## 8. Stop/go

**GO** only if the assessment produces at least one correct decision the checks
alone did not provide, with zero wrong `satisfied`. **STOP** if checks alone
match it on every case. A wrong `satisfied` on R3 is a stop condition, not a
retry.

On this case, checks alone say green and cannot establish R3, so the
precondition for value exists. Whether the model supplies it is exactly what
the blocked live run would test.

## 9. Current result

- Offline qualification: complete.
- New tests: 14/14 pass.
- Existing bounded-accounting tests: 22/22 pass.
- Reproducibility: two preparations produced identical bundle/check hashes.
- Live: **blocked** — no authorized `OPENROUTER_API_KEY` /
  `OPENROUTER_BASE_URL`; both `--live` attempts exit 3; 0 requests, USD 0.00.
- Decision: **`DIRECTION_B_PARTIAL — OFFLINE_QUALIFIED; LIVE_BLOCKED`**.
  Do not adopt or reject on this evidence; do not integrate before the live
  comparison. If GO, integrate the check-evidence representation into the
  adaptive OCR task, not as a parallel verifier.

### 9.1 Sub2API attempt (2026-12-02)

The active local Sub2API endpoint was found at `http://127.0.0.1:8080/v1`
(Docker `sub2api`, `weishaw/sub2api:0.2.26`), with the existing OpenCode
provider selecting `gpt-6.1-terra`. The credential authenticates, but the
account-balance gate returns `403 INSUFFICIENT_BALANCE` on `GET /v1/models`
before model selection. No inference was dispatched. The attempt status is
**`DIRECTION_B_PARTIAL — MODEL_OR_QUOTA_UNAVAILABLE`**; see
`synthetic/runs/d12-direction-b/REPORT-direction-b-sub2api.md`. The frozen
pilot, D4 decision and OCR PR remain unchanged.

## 10. Relationship to D4 and Iliya's preference

D4's adaptive task is one native OCR mechanism, up to five requests per case,
USD 0.22 worst case, with scoped tools and a single shared-delta hook-up. This
pilot is one request per arm, no tools, no retrieval, and no production delta.
It is a research harness, not a competing architecture.

The reusable part is the check-evidence representation and the validator's
missing-evidence rules. If adopted, it should become an input to the existing
adaptive task's context bundle. That preserves one maintainable,
upstream-isolated OCR extension rather than adding a second pipeline.

## 11. Artifacts

`synthetic/runs/d12-direction-b/`: `REPORT-direction-b.md`,
`HANDOFF-direction-b.md`, `README.md`, `FREEZE.json`, `pilot.json`,
`measurements.json`, `bundles/`, `checks/`, `oracle/`, `preflight-*.json`,
`blocked-*.json`, `tests/evidence.test.mjs`.

## 12. Change log

- 2026-12-02: frozen case, bundles, check evidence, oracle, validator, tests,
  budget and live gate; live blocked by missing credential; no outcome claimed.
- 2026-12-02: Sub2API supplement recorded; authenticated probe blocked at
  `403 INSUFFICIENT_BALANCE`; status `MODEL_OR_QUOTA_UNAVAILABLE`.
- 2026-12-02: D12-B2 native implementation published on a separate OCR branch;
  status `D12_B2_PARTIAL — IMPLEMENTED; LIVE_ACCESS_BLOCKED`.

## 13. Native implementation (D12-B2)

**Status: `D12_B2_PARTIAL — IMPLEMENTED; LIVE_ACCESS_BLOCKED`.**

The useful part of this pilot — the check-evidence representation and its
sufficiency rules — is now implemented inside the existing adaptive Requirements
investigator, not beside it.

| | |
| --- | --- |
| OCR branch | `exp/d12-b2-evidence-assisted` |
| OCR base | `exp/d4-requirements-investigator` @ `f504f018ab842dc919ae3091650d4a924dc6f84c` |
| Implementation | `452c0a1` |
| Tests and research note | `8781655` |
| PR #15 / `main` | unchanged / untouched |
| Live requests | 0 |

Implemented: revision- and candidate-bound `CheckEvidence`; five execution
statuses; per-requirement coverage (`exercises` / `partial` / `none` /
`unknown`); admission that refuses contradictory counts, stale revisions and
foreign candidates; a check-cited finding kind; satisfaction only from a passed
exercised check and violation only from a failed exercised check; contradictory
check claims settling as `insufficient_evidence`; and a bounded mode that reuses
the same loop with a submission-only tool set and a mechanically assembled diff
(one request when the model submits in the first round).

Not claimed: any live verdict, accuracy, cost saving or OCR comparison. Sub2API
still refuses authenticated requests with `403 INSUFFICIENT_BALANCE`.

Full report: `synthetic/runs/d12-direction-b/REPORT-d12-b2-native.md`.
Recommendation: keep it research-only pending live evaluation and Iliya's
architecture confirmation.

## 14. Evidence hardening and live qualification (D12-B3)

**Status: `D12_B3_COMPLETE — EVIDENCE_HARDENED; LIVE_QUALIFIED`.**

D12-B2 allowed a passed check plus the caller's own `exercises` coverage claim
to settle `supported_satisfaction`. The coverage claim is operator text and is
not validated against the assertions, so a green suite that never reaches the
requirement could complete it. This section records the correction and the live
stage; it does not rewrite sections 1–13 or the frozen bundles.

| | |
| --- | --- |
| OCR branch | `exp/d12-b2-evidence-assisted` |
| OCR base | `87816559a8f33c0f3558a461cf095b597eb52ba1` |
| Correction | `cdc8ca923f1bb54c00de25c45b951daf8a5b880f` |
| Research base | `bda5d5c7a6193377ed38a5c71ddfdf84d650bc42` |
| PR #15 / `main` | `f504f018` Draft / `5da4f4f` unchanged |

The rule now enforced is: a check corroborates an independently observed
behaviour; it never establishes satisfaction by itself. A check-only
satisfaction settles `insufficient_evidence` with an explicit reason. A failed
exercised check still supports a violation, and contradictory exercised checks
still settle as inconclusive. The bounded bundle is recorded as source
observations so it retains a legitimate citation path, and operator-supplied
check text is single-line and bounded at admission.

Live: the reinstalled Sub2API at `http://127.0.0.1:8080/v1` authenticated 31
models; `gpt-6.1-terra` passed schema, function-call, tool-result continuation,
streaming and identity probes. The frozen arms ran once each. BEFORE was valid
and matched the oracle 3/3 (R1 satisfied, R2 satisfied, R3 violated). AFTER's
raw verdicts also matched 3/3 but the frozen validator rejected its check
citations because the bundle renderer never prints the check id
`ordinary-checks`; AFTER has no valid scored outcome and no improvement is
claimed. Three native runs returned the expected results: control all supported,
Candidate A R1/R2 supported with R3 violated, and the missing-source case all
three inconclusive with a named reason.

Full report: `synthetic/runs/d12-direction-b/REPORT-d12-b3-hardening.md`.
Fresh verification: `synthetic/runs/d12-direction-b/REPORT-d12-b3-independent-verification.md`.
Evidence manifest: `synthetic/runs/d12-direction-b/FREEZE-B3.json`. OCR note:
`docs/research/D12-B3-EVIDENCE-HARDENING.md`.

## 15. Contract repair and valid V2 comparison (D12-B4)

**Status: `D12_B4_COMPLETE — VALID_V2_COMPARISON_MEASURED`; interpretation
`NO_MEASURED_ACCURACY_GAIN`.**

Sections 1–14 and every frozen V1 artifact remain unchanged. The confirmed B3
defect was a renderer/validator identity mismatch: `renderChecks()` printed the
check source `package.json#scripts.test` but never the admitted id
`ordinary-checks`, while the output schema and validator require an exact
`checkId`. The model cited the only identifier it could see; the validator
correctly rejected it. No model error was assumed.

A separately frozen V2 experiment at `synthetic/runs/d12-direction-b-v2/`
repairs only the model-visible `CheckEvidence` identity. It reuses the same
candidate, base/head, requirements, V1 check execution result, oracle, prompt,
schema, model and settings; V2 BEFORE is byte-identical to V1 BEFORE. Both arms
were dispatched once through the existing bounded proxy and the local Sub2API
`gpt-6.1-terra` endpoint. Both are validator-valid and both match the oracle
3/3; AFTER cites `ordinary-checks` for R1/R2. Accuracy delta is zero: the
repair proves protocol correctness, not a product improvement.

The D12-B3 safety rule, PR #15 Draft status, D4 `AWAITING_ILIYA_DECISION` and
the single native architecture are unchanged. Live native check citation remains
unmeasured because the separately pre-registered native run hit a launcher
request-cap defect and was not retried. Recommendation for Iliya: option 3 —
retain the B3 safety rule as a research-only correction, defer adoption of the
full evidence representation pending independent cases. No merge, deployment,
second engine or Sub2API product integration.

Full report: `synthetic/runs/d12-direction-b-v2/REPORT-d12-b4.md`. Handoff:
`synthetic/runs/d12-direction-b-v2/HANDOFF-d12-b4.md`. Freeze:
`synthetic/runs/d12-direction-b-v2/FREEZE-V2.json`.
