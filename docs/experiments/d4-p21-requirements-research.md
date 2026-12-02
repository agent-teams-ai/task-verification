# D4-P21 — Evidence-grounded intent coverage and context envelope

**Status: `D4_P21_PARTIAL — CORRECTION_UNPROVEN`**

No P21 semantic result exists. The treatment and the matched comparison were
frozen, but the first admitted request reached Sub2API and returned HTTP 503
because no upstream account could serve `gpt-6.1-terra` (`pool=0`). The batch
stopped before any model response. There was no retry, no alternate model and no
OpenRouter fallback. This report therefore does not claim improvement,
regression, detection, abstention or transfer.

PR #15 remains Ready for Review, open, unmerged and undeployed at
`f504f018ab842dc919ae3091650d4a924dc6f84c`.

## 1. Source and evidence identity

| Item | Value |
|---|---|
| OCR recorder base | `50c1fe01c1767004ba8707c8098e3b04ab41df6a` |
| P21 treatment commit | `f0dfe50459a417365f2f62afba2e7c9252e1b72b` |
| Research P20 publication | `1f35cac4315609ebee20d0bd29dcb875c5b22790` |
| Research P21 freeze | `74df2d91a82b3eafe0323350a814fe19181ebb45` |
| PR #15 | `f504f018ab842dc919ae3091650d4a924dc6f84c` |
| `main` | `5da4f4f9f2ef08a3a9f0f77a09e7252ab3647a54` |

P20's two `FREEZE.sha256` files verified with `sha256sum -c` (10/10 files each).
The receipt and result hashes are **not** identical:

| Artifact | SHA-256 |
|---|---|
| Supplied receipt | `da586aa29856423ca3ae103caf324968d043e0790378e2ed3f0a0c1585c6ae6c` |
| Supplied result | `0afe519f64ded3e8c6a8acce2fe84a7b6e695c44d9dde2ac84709a4a65206548` |
| Owner-only receipt | `706b06aaaf89b0c1fb0e8b940db75f9ff464d8bfec9f5c3fb6d9ee77f15ada76` |
| Owner-only result | `968affd57cfed95923e9ba755303012bdd550c85535478bbc1b1f84e643fc7c9` |

The equal value in each receipt is its `resultSha256` field, which names
`requirements/result.json`; the receipt bytes hash separately. There is no
artifact-identity defect. The external summary that treated the receipt and
result as one hash conflated that field with the receipt hash. The original P20
records are retained, but **read the correction first**: the original
`d4/p20/EVIDENCE-VERIFICATION.json` contains the retracted `P20-F1` claim, and
`d4/p20/EVIDENCE-VERIFICATION-CORRECTION.json` supersedes it.

## 2. P20 verification

### Supplied-requirement diagnostic

Valid and completed: 6/24 requests, 69,681 input / 594 output tokens, 21,602 ms.
The explicitly supplied output-contract requirement was investigated against
authorized source. The admitted violation cites
`src/review-orchestration/infrastructure/lifecycle-verification-planning.ts` at
omission head `3439b317…`, blob `a2de6244…`, observation
`obs-94ea19d469b73694`, and matches the independent P5 oracle. The oracle test was
not in the 407-path authorized scope. Neither private trace contains `oracle`,
`D4-P20`, `expected violation`, `test/` or `.d4`; the supplied R1 is declared
evaluator input, not an oracle path leak. This proves detection given the
obligation; it does not measure autonomous discovery.

### Owner-only diagnostic

Non-verdict: 11 forwarded requests, native request 12 refused at 273,167 bytes
over the 262,144-byte cap; 341,225 input / 2,258 output tokens; 70,548 ms;
`execution_failed`; R1 ambiguous, R2–R4 unassessed; no finding. It is not scored
as successful or failed defect detection.

The trace shows:

1. Intent v1 (`9b22e054…`) contained R1 reporting, R2 presentation counts, R3
   occurrence identity, and no output-value/shape obligation.
2. The model received the planning-file diff, then read the omission producer at
   lines 35–258. Lines 59–65, the raw `activatedAt`/version fallbacks, were in the
   model-visible response despite the outer truncation flag.
3. `declare_intent` was called a second time (v2 `e6d65846…`), proving the
   append-only revision path was reachable, but the added R4 concerned preserving
   the configured resolve mode, not the visible output contract.
4. The run made 26 reads, one search, and 11 truncated results before the body cap
   refused request 12.

### Correction to the P20 evidence publication

The P20 publication claimed `P20-F1`: that the failed owner-only `result.json`
had an empty intent despite the trace. **That claim is false and is retracted.**
The raw result (`968affd57c…`, written at 19:32:31 local, before the evidence
file) contains the full derived intent: mandatory R1–R4, preserved R2–R4, four
requirement records, and intent versions v1 `9b22e054…` and v2 `e6d65846…` with
the R4 addition. The original “sha256 null, requirements []” observation does
not match the raw result; how that inspection produced it is not reconstructed.
The frozen P21 pre-registration
repeated that premise; a post-freeze note (`d4/p21/POST-FREEZE-CORRECTION.md`)
supersedes only that premise and changes no design element. The original P20
record is retained unchanged at `1f35cac`; the retraction and exact checked
fields are published in `d4/p20/EVIDENCE-VERIFICATION-CORRECTION.json` on the
P21 branch. This removes the supposed serialization blocker: the failed result
does preserve the interpretation it froze.

## 3. Root-cause boundary

| Layer | Evidence | Disposition |
|---|---|---|
| Initial intent incompleteness | v1 omitted output value/shape | observed |
| Source contract visibility | lines 59–65 model-visible | not the blocker |
| Semantic recognition | contract observed, unrelated R4 added | observed failure |
| Revision mechanism | `declare_intent` v2 accepted | reachable and used |
| Context growth | 26 reads, 11 truncations, 181,345 tool-response bytes | separate engineering failure |
| Final settlement | request 12 refused before dispatch | no verdict |

The claim is limited to observable actions. No hidden reasoning is asserted.
The failed result itself preserves the v1/v2 intent, so the missing obligation
is visible in the authoritative result, not only in the private trace.

## 4. Treatment

One prompt-only change in
`internal/requirementstask/prompts/requirements_intent.md`, after the existing
artifact-shape rule:

> After reading source that produces or validates an output artifact the task
> concerns, pause and check: does the current frozen intent include a mandatory
> obligation for that artifact's required shape, content or contract? If the
> observed evidence establishes a concrete output requirement that is not yet
> declared, call `declare_intent` again with `revises` set to the current intent
> digest and a `revision_reason` citing the observation. Do not add obligations
> the evidence does not ground; preserve uncertainty instead.

| Property | BEFORE | AFTER |
|---|---|---|
| Commit | `50c1fe0` | `f0dfe50` |
| Prompt SHA-256 | `ab6c14eb…` | `fabb38a5…` |
| Windows binary SHA-256 | `8a85197f…` | `6e7baab0…` |
| Recorder | opt-in P19 trace | identical |
| Product logic | none added | none added |

No second call, judge, runtime, checklist, retrieval, graph, case-specific name,
CheckEvidence import or Sub2API product integration was added.

## 5. Context-envelope diagnosis

The P20 owner-only body grew from 30,253 bytes at request 1 to 247,923 at request
11; request 12 was 273,167 bytes, 11,023 over the cap.

| Request | Body bytes | Delta |
|---:|---:|---:|
| 1 | 30,253 | +30,253 |
| 2 | 57,546 | +27,293 |
| 3 | 77,245 | +19,699 |
| 4 | 82,947 | +5,702 |
| 5 | 91,378 | +8,431 |
| 6 | 100,118 | +8,740 |
| 7 | 142,288 | +42,170 |
| 8 | 180,065 | +37,777 |
| 9 | 210,355 | +30,290 |
| 10 | 217,226 | +6,871 |
| 11 | 247,923 | +30,697 |
| 12 | 273,167 | +25,244 (refused) |

Contributors from the 34 retained recorder events:

| Contributor | Measure |
|---|---|
| Total model-visible tool responses | 181,345 bytes |
| `file_read` responses | 169,196 bytes |
| `file_read_diff` responses | 10,371 bytes |
| `declare_intent` responses | 1,507 bytes |
| `code_search` response | 271 bytes |
| Truncated responses | 11, 89,760 bytes retained |
| Reads / searches | 26 / 1 |
| Fixed first-request prompt and tools | 30,253 bytes |

The dominant contributor is retained tool history, not a hidden prompt expansion.
Several full-file reads overlap the same producer; unavailable diff attempts add
little. No summarization, arbitrary deletion or memory subsystem was introduced.
The frozen P21 envelope is 10 admitted requests with the same 262,144-byte body
cap, chosen because request 11 was already 247,923 bytes. This lowers the envelope;
it does not raise it. The mitigation was not live-tested because the provider was
unavailable.

## 6. Frozen comparison and actual execution

Six cases were frozen before dispatch, controls first:

| Case | Family | Role | Independence | Expected |
|---|---|---|---|---|
| `quota-s1` | quota-service | control | independent oracle, fixture | completed; no violation |
| `p5-good` | Review Router P5 | control | development | completed; no output violation |
| `span-good` | Review Router span | control | held-back but same project | completed; no span violation |
| `quota-s2` | quota-service | omission | independent oracle, fixture | startup re-arm violated |
| `p5-omit` | Review Router P5 | omission | known development | malformed history normalised |
| `span-omit` | Review Router span | omission | held-back but same project | span cause/summary violated |

Each arm was to run once. No retry was permitted. The full manifest, source
scopes, task digests, binary hashes and prompt hashes are in `d4/p21/manifest.json`
and `d4/p21/FREEZE.sha256`.

Only `quota-s1` BEFORE reached the transport. It sent a 7,906-byte request; the
gateway returned 503 before account selection. The proxy withheld the response,
reported `observedModel: null`, and halted. Native status was `partial`
(`intent_not_declared`) with no finding. The native CLI itself records HTTP 402
`proxy_halted` from the local proxy; the gateway's upstream response was 503.
Both are transport, not a semantic verdict.

The remaining 11 planned runs were not executed. No case has a valid BEFORE/AFTER
pair. The provider blocker is recorded in `d4/p21/blocked/provider-blocker.json`;
the raw blocked attempt is retained under
`d4/p21/blocked/provider-unavailable-quota-s1-before/`.

## 7. Provider blocker and accounting

| Item | Result |
|---|---|
| Gateway upstream | `http://127.0.0.1:8080/v1` |
| CLI proxy endpoint (frozen command) | `http://127.0.0.1:60667/v1` |
| Container | `sub2api`, healthy |
| Models endpoint | HTTP 200, 25 models, `gpt-6.1-terra` listed |
| Gateway responses request | HTTP 503 |
| Native CLI transport error | HTTP 402 `proxy_halted` after the gateway halt |
| Sub2API account selection | `no available OpenAI accounts supporting model: gpt-6.1-terra (pool=0)` |
| Direct minimal probe | HTTP 503, `Service temporarily unavailable` |
| Successful model responses | 0 |
| Observed model | null |
| Proxy charge | 262,720 input / 8,192 output reserved, `usagePresent=false` |
| Authoritative USD | none |
| Gateway admin/account/balance/DB change | none |
| Alternate model / OpenRouter fallback | none |

The proxy charged its per-request reservation even though no model was invoked.
That is an accounting fact, not measured usage. Listing a model in `/v1/models`
does not prove an upstream account can serve it.

## 8. Scoring and transfer status

No P21 semantic metrics are available: mandatory recall/precision, missing output
obligations, unsupported requirements, false satisfaction, false violation,
justified inconclusive and latency all remain unmeasured for the treatment. The
blocked run is not counted as detection, abstention or false satisfaction.

Corpus status is unchanged: seven qualified cases, 3 controls, 4 incomplete, 4
real-project cases (all Review Router), 3 fixtures. P5 is a known development
case. The span pair is held-back but not an independent project family. Quota
S1/S2 has an independent black-box oracle but is a purpose-built fixture. No
independently oracled non-Review-Router real-project family exists, so even a
successful P5 result could not establish general transfer.

## 9. Engineering qualification

The treatment changes one Markdown prompt file; no Go source changed. Focused
`go test ./internal/requirementstask ./cmd/opencodereview` passed before dispatch.
The full clean-clone suite passed: `go test ./... -count=1` at `f0dfe50` in a
fresh Linux container, exit 0, no `FAIL`, with the managed qualification package
completing in 432.7 s. `go vet ./...`, `gofmt -s -l`, `go mod tidy -diff`, the
scoped 400-line guard, license headers, proxy tests (20/20) and a secret scan
(1,766 text files, 0 hits) also passed. `make` is not installed in this Git Bash
environment, so the Makefile wrappers were unavailable and the underlying Go
commands were used instead.

No ordinary `ocr review` path was modified. No model-backed review was used as a
gate. The recorder trace is local-only and ignored; no private trace is committed.

## 10. Adoption decision and remaining blockers

**The correction remains experimental and unproven.** Do not adopt it, do not
merge it into PR #15 and do not claim a general improvement.

Remaining blockers, in order:

1. Sub2API must have at least one OpenAI account that can serve
   `gpt-6.1-terra`; only an operator can restore that pool.
2. The frozen six-case comparison must be rerun without changing caps, model or
   prompt after the provider is restored.
3. An independently oracled non-Review-Router real-project case remains absent;
   without it, a P5 success can only be a development-family result.
4. PR #15 remains at `f504f018…`, Ready for Review, open, unmerged and undeployed.

## Maintainer handoff

> P21 implemented and froze one general, prompt-only contract-coverage
> reassessment on top of the P19 recorder. No P21 model result exists: Sub2API
> returned 503 before account selection because its `gpt-6.1-terra` pool is
> empty. One reserved request was charged; there was no retry, fallback or
> gateway administration. P20 is verified, including that its receipt/result
> hashes are distinct. The earlier `P20-F1` empty-intent claim was a
> publication error and is retracted: the failed result contains v1/v2 intent and
> R1–R4. The clean-clone Go suite passed at the treatment commit; no semantic
> result exists. The correction is unproven and must stay out of PR #15 until the
> provider is restored and the frozen comparison, including independent cases,
> is rerun.
