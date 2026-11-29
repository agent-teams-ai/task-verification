# D4-P2b-R3 closeout — offline qualification, reconciled

Status: `D4_P2B_CLOSEOUT_READY — OWNER_REVIEW_PENDING`.

This is the single decision package for the requirements investigator. It states
identities, the correction matrix, the evidence that actually ran, what is still
unproven, and a bounded proposal that is **not authorized**. Historical detail
stays where it was published: the implementation report
`open-code-review/docs/research/D4-P2B-R2-MAINTAINER-CORRECTIONS.md` and this
repository's `docs/experiments/d4-p2b-quota-fixture.md` §10. No receipt is copied
here.

## 1. Identities

| | Value |
| --- | --- |
| OCR repository | `agent-teams-ai/open-code-review`, branch `exp/d4-requirements-investigator` |
| OCR HEAD | `1bb603e9086be7277c211194b1cec17fe53a831d` |
| Research repository | `agent-teams-ai/task-verification`, same branch |
| Research HEAD | `d9850895e69f058a456dac992959f03b9fe477c5` for the fixture and gate; the commit that adds this document is documentation-only |
| Draft PR | <https://github.com/agent-teams-ai/open-code-review/pull/15> (still a Draft) |
| `origin/main` | `5da4f4f9f2ef08a3a9f0f77a09e7252ab3647a54` — unchanged |
| Preserved origins | P1 `c38a6be2587f2b45f14b66c0f4cb19497e5a4773`, P2a `454d0ee0320ae3e9599f8249ee85035739ba3fe2` — both still ancestors |

Nothing was rewritten, squashed or force-pushed. The two prior reports are
unmodified; this document is additive.

## 2. Correction matrix

Every row was reviewed against the implementation and the tests in the tree, not
against the report's own summary. "Ran" means the named test executed in this
round's run; all listed tests passed.

| # | Finding | Correction | Regression | Ran | Result | Remaining limitation |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | A later `insufficient` must not leave an earlier satisfaction in place | `e9cfd65` | `TestFinalInsufficiencyOverridesEarlierSatisfaction` | yes | PASS | applies to one clause; cross-run history is not retained |
| A2 | Final insufficiency must not erase a confirmed violation | `e9cfd65` | `TestFinalInsufficiencyDoesNotEraseAViolation` | yes | PASS | — |
| A3 | Contradictory polarity must keep both findings visible | `e9cfd65` | `TestContradictoryPolarityKeepsBothFindings` | yes | PASS | resolution is reported, not adjudicated |
| A4 | A parent must aggregate children instead of hiding them | `e9cfd65` | `TestParentViolationSurvivesSatisfiedChildren`, `TestParentAggregatesMixedClausesWithoutHidingThem`, `TestParentViolationWithUnresolvedChildStaysViolated` | yes | PASS | one level of nesting only |
| A5 | Optional children must not make a mandatory parent satisfied | `e9cfd65` | `TestOptionalParentPolicy`, `TestMandatoryParentIgnoresOptionalChildWhenAggregating`, `TestParentWithOnlyOptionalClausesIsNotAutomaticallySatisfied` | yes | PASS | policy is versioned (`ocr.requirements-clauses/v1`) |
| A6 | A finding without `claim_kind` must be refused | `e9cfd65` | `TestMissingClaimKindIsRejected` | yes | PASS | legacy findings still decode for reading |
| A7 | Findings from a previous run must not contaminate the current one | `e9cfd65` | `TestRunBoundaryKeepsFindingsSeparate`, `TestLegacyFindingDecodesButStaysOutOfCurrentRun` | yes | PASS | isolation is per process; the on-disk store is append-only |
| B1 | A citation must be inside the range that was displayed | `e7340c1` | `TestObservationRangeIsWhatWasDisplayed`, `TestCitationOutsideTheDisplayedWindowIsRejected`, `TestAdmissionTruncationShrinksTheCitableWindow` | yes | PASS | — |
| B2 | Git path identity must survive leading spaces, tabs and Unicode | `e7340c1`, `6fd85ec` | `TestLeadingSpaceFilenameKeepsItsIdentity`, `TestTabAndUnicodeFilenamesKeepTheirIdentity` | yes | PASS | tab and Unicode are names; only line breaks and NUL are refused |
| B3 | A path that would break the evidence line must fail closed | `e7340c1` | `TestNewlineFilenameFailsClosed` | yes | PASS | the file is excluded, not renamed |
| C1 | Finalization must be decided by the attached tool set, not by text | `919d6c4` | `TestPhaseIsClassifiedByToolSetNotByText` | yes | PASS | depends on the transport reporting its tool set |
| C2 | Marker text must not spend the final reserve | `919d6c4` | `TestMarkerTextInTaskAndSourceCannotSpendTheReserve` | yes | PASS | — |
| C3 | Cancellation and transport failure must not read as "source absent" | `e7340c1` | `TestCancelledReadIsNotMissingSource`, `TestTypedFailuresClassifyBeforeTextMatching` | yes | PASS | untyped provider errors fall back to text classification |
| C4 | An invalid finalization must not become a verdict | `fa90af3` | `TestP2BInvalidFinalizationIsNotAVerdict` | yes | PASS | — |
| D1 | The comparator must reject its counterexamples | `9696721` | `check-fail-closed.mjs`: baseline 0, A 1, B 1, C 1 | yes | PASS | three counterexamples, not exhaustive |
| D2 | Justified uncertainty must pass | `d985089` | `check-uncertainty.mjs`: insufficient, unassessed, budget stop accepted | yes | PASS | synthetic scenarios |
| D3 | Overstated uncertainty must fail | `d985089` | same: settled verdict, over-claimed obligation, partial-as-complete rejected | yes | PASS | — |
| E1 | Fixture identity must come from the manifest | `9696721` | `candidate.base`/`candidate.head` required and compared; receipts carry `d4.quota-oracle-receipt/v2` | yes | PASS | manifests are frozen per scenario |
| E2 | Recovery must be observed, not assumed | `9696721` | `probeSameProcessSweep` plus the worker-disabled negative control | yes | PASS | the oracle is stdlib-only and drives the binary over HTTP |
| E3 | Evaluator-only truth must not reach the source tools | `893050f`, `9696721` | `TestP2BEvaluatorMaterialIsRefused`, `TestIntentIsIndependentOfCandidate`, isolation `PASS` | yes | PASS | isolation is checked by scanning the work tree |
| E4 | Owner text must be frozen for every case | `fa90af3` | `intent.owner_text_sha256` required by the comparator | yes | PASS | — |
| F1 | The fixture cases must actually execute | `3d7e971`, `7016847`, `42f08d2`, `1bb603e` | 9 `TestP2B*` passes; CI fails below 9 | yes | PASS | the fixtures are focused discovery scripts |
| F2 | CI must reject a fixture that was skipped | `3d7e971` | `grep -c '^--- PASS: TestP2B' ≥ 9` | yes | PASS | — |

`TestP2BPartialBudgetKeepsFactsDistinct` covers the frozen partial outcome inside
the implementation, and `TestP2BHeldOutMovedSource` covers the multi-commit
discovery path.

These were previously *source-review* findings; none is reported as an executed
failure. Only the three comparator counterexamples and the earlier CI failures
were observed failures, and each is recorded with the run that showed it.

## 3. CI evidence

Run [`46250418100`](https://github.com/agent-teams-ai/open-code-review/actions/runs/46250418100)
on `1bb603e`, and the documentation-only rerun `46250994074` on `b6f7878`.

| Field | Value |
| --- | --- |
| Workflow / job | `Managed OCR CI` / `verify` |
| Result | `success` |
| OCR SHA | `b6f7878d134e6d30b228bc18ac673b5eccc9ca26` |
| Research SHA pinned | `d9850895e69f058a456dac992959f03b9fe477c5` |
| Runner | `ubuntu-latest`, native gcc, `go test -race` |
| Fixture | cloned, checked out at the pinned SHA, HEAD equality asserted, then materialized per variant |
| E2E executed | 9 `TestP2B*` cases, 9 passes, under `-race` in the fixture step; no fixture-step skip |
| Skips | the earlier package-level `-race` step skips the 9 fixture-dependent tests because no fixture environment is set there; that is by design, not a hidden skip |
| Gate | `check-fail-closed.mjs` and `check-uncertainty.mjs` run against the pinned fixture |
| Exit code | job-level success only if every step passed (`set -euo pipefail`) |

The earlier run `46248372737` on `42f08d2` is superseded and is not reused.
Reconciling that run also corrected a count: the R2 report credited the step with
ten passes because its guard line was captured in the log; the suite defines nine
cases and nine passed. The report now states nine.

Local qualification on the same sources: package `ok`, race `ok`, nine fixture
cases under `-race` `ok`, `evaluate.sh` → `qualification: PASS` with 4/4 cases and
0 problems, fail-closed `PASS`, justified uncertainty `PASS`, `gofmt`/`vet`/
`build` clean, `go mod tidy -diff` empty. The full repository suite keeps exactly
its three known Windows-only failures (`internal/diff`, `internal/llm`,
`internal/tool`).

## 4. Oracle and fixture results

| Case | Base → head | Oracle verdict | What it proves |
| --- | --- | --- | --- |
| S1 | `edca0d56` → `805d737a` | satisfied | independently qualified correct control |
| S2 | `edca0d56` → `408c7357` | violated `R1.1` | missing startup recovery |
| S3 | `edca0d56` → `0e1a76cd` | violated `R1.2` | cross-component defect; `R1.1` stays supported with startup-wiring evidence (`cmd/quota-service/main.go`), and `R1.2` is the violation the decisive source in `internal/ledger/store.go` demonstrates |
| S7 | `89272386` → `5521aa72` | violated `R1.2` | multi-commit discovery, published source |

Probes: same-process sweep recovery holds for S1 and S2 and fails for S3 and S7;
the worker-disabled control never recovers, so the probe is measuring recovery and
not the clock alone. R5 stays `ambiguous`, R6 stays `insufficient_evidence` with a
recorded reason and `evaluator_supplied` provenance. The oracle imports only the
standard library and the isolation scan is `PASS`, so no evaluator-only truth is
visible to the source tools. No frozen oracle value was changed in this phase.

## 5. Justified uncertainty

The maintainer's clarification is now enforced rather than assumed:

- A case passes only if it executed, carried the right identity, holds a valid
  receipt, and matches the frozen expectation clause by clause.
- `expected_statuses` lets a frozen expectation say *this ends uncertain* —
  `insufficient_evidence`, `unassessed`, `ambiguous` — and it is asserted exactly,
  so uncertainty passes only when it is the frozen uncertainty.
- `stop_cause` lets a case declare a legitimate partial stop; a `budget_exhausted`
  case must retain findings, and may never report `completed`.
- Three negative regressions keep the gate honest: insufficiency reported as
  satisfaction, an unassessed obligation reported satisfied, and a budget stop
  presented as completion all exit non-zero.

Consequence: partial and uncertain results are preserved as outcomes, not
laundered into PASS or into failure.

## 6. Established and not established

Established offline: native task/loop integration; source access and
authorization; base/head evidence binding; incremental findings; per-run
isolation; per-clause results; coverage and uncertainty reporting; request
admission with a final reserve; compression lifecycle; a runnable fixture with an
independent oracle; deterministic real-loop E2E; race and CI qualification.

Not established: real-model semantic accuracy; reliable self-directed multi-hop
discovery; unsupported-satisfaction rate under real inference; behaviour on large
real-world tasks; incremental usefulness over ordinary OCR; managed-credit
support; ReviewRouter integration; maintainer acceptance.

The mechanism is therefore **not** production-ready. Offline tests bound the
mechanism, not a model's judgement.

## 7. Bounded P3 card (not authorized)

Pricing re-checked on 2026-11-29 at
<https://developers.openai.com/api/docs/pricing>. `gpt-5.1` is now listed as
deprecated, so the card uses `gpt-5.2` ($1.75 input / $0.175 cached input / $14
output per 1M tokens). The transport is the existing OpenAI-compatible client
(`https://api.openai.com/v1`, `OPENAI_API_KEY`), so no new integration is needed;
whether the account exposes `gpt-5.2` must be confirmed before spending.

| Limit | Value | Kind |
| --- | --- | --- |
| Cases | S1, S2, S3 (S7 published stress test only) | frozen |
| Requests per case | 12 (10 investigation, 1 compression reserve, 1 final) | hard |
| Requests total | 36 | hard, single aggregate admission |
| Input tokens per request | 32,000 | hard at the client's context cap |
| Output tokens per request | 2,000 including reasoning | hard |
| Retries | 1 per failed request, inside both caps | hard |
| Timeout | 120 s per request, 90 min wall | hard |
| Worst-case input | 36 × 32k = 1.152M → $2.02 | estimate |
| Worst-case output | 36 × 2k = 72k → $1.01 | estimate |
| Requirements total | $3.03 | estimate |
| Comparator | 3 ordinary OCR reviews, ~120k in / 6k out → $0.30 | estimate |
| Proposed ceiling | **$4.00** for both | authorization |

These planning figures are superseded by `d4-p3-execution-card.md`, which covers all
six runs, prices the real model and states which controls the two paths can actually
enforce. The $4.00 ceiling was never approved and does not appear in the replacement
card.

Cache is not assumed: every request carries a fresh candidate diff and owner
text, so cached-input pricing would only lower the bill. Reasoning tokens are
billed as output and are inside the 2,000 cap, so a model that thinks longer
shortens its answer rather than raising cost. Provider fees beyond token pricing
are not modelled. Budget items are provisional until the account and endpoint are
confirmed.

Stop conditions: unsupported satisfaction of a mandatory obligation; candidate
identity mismatch; unauthorized source disclosure; invalid evidence provenance;
missing mandatory scenario; oracle disagreement; any spend or request above the
caps; a final submission that cannot fit the reserve; or execution presented as
complete when it was not.

The comparator is ordinary OCR run on the same three candidates under the same
model and caps, scored on whether it surfaces the same owner-action facts
(missing startup sweep, cross-component wiring), not on schema equality. No
superiority is claimed before it runs.

## 8. Decisions requested from Iliya

1. Authorize P3 at the $4.00 ceiling with `gpt-5.2`, or set a different ceiling
   and model.
2. Authorize the ordinary-OCR comparator within the same ceiling, or restrict P3
   to the requirements run alone.
3. Choose whether a genuinely unseen holdout is required (a new variant frozen
   before the run) or the published S7 stress test is enough.
4. Accept the MinGW/Windows race evidence alongside CI's native `-race`, or
   require a container rerun before acceptance.
5. Confirm the desired design intent for a real run: the current proposal treats
   uncertainty and partial stops as valid outcomes, not as failures to fix.

## 9. Verdict

`D4_P2B_CLOSEOUT_READY — OWNER_REVIEW_PENDING`. Offline qualification is
reproducible from the pinned fixture, the comparator now passes justified
uncertainty and still fails overstated uncertainty, and CI covers both. Nothing
was spent, merged or integrated, and no fixture family was added.
