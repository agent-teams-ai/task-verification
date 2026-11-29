# D4-P5 — autonomous task understanding and real-project qualification

Status: **`D4_P5_COMPLETE — AUTONOMOUS_AND_REAL_PROJECT_QUALIFIED; ONE_REPRODUCED_INTERPRETIVE_GAP; GENERALIZATION_UNQUALIFIED`**

P6 reconciliation: the two provider-terminated runs (`RR-omit-C` and the ordinary-review 24-request run) are environment failures, not successful evaluations. Only `RR-omit-B`'s false completion and the completed fixture controls count as completed real-project evidence.

Ten measured runs of one adaptive task: the native Requirements Investigator launched with only the
owner's sentence (no requirement inventory), the same investigator with the repository's own tests
authorized, and ordinary OCR Review on the same revisions and the same sentence. One small fixture
family and one real repository. No merge, no production integration, no human-reader claim.

Two runs are reported as failures of the *environment*, not of the method: the third real-project C
run was terminated mid-flight by the provider ("Workspace lifetime budget of $10.00 exceeded …
$10.02 of $10.00 used; does not reset"), and the ordinary review at 24 requests was never started
because the launcher then refused to reserve. Everything below is what survived.

| | |
| --- | --- |
| OCR branch | `exp/d4-requirements-investigator` @ `e9aff150b70743142d742060932d3c15460f5e01` |
| Research branch | `exp/d4-requirements-investigator` (parent `7b22f94`) |
| Draft PR | [#15](https://github.com/agent-teams-ai/open-code-review/pull/15) — open, draft, unmerged |
| Model | `z-ai/glm-5.3`, effort medium, tier default, OpenRouter |
| Budgets | fixture 16 requests / 8,192 output tokens; real project 24 / 8,192 (review 16 / 16,384) |
| Body cap | 262,144 bytes per request, byte-enforced by the proxy |
| Spend, this phase | **USD 0.95832911** (key usage `1.828384588 − 0.870055478`) |
| Spend, all receipts | USD 0.96832730; **USD 0.00999819 unexplained**, reported below, not assigned |
| Programme | key usage USD 1.828384588; the workspace budget (`$10.02 / $10.00`) is exhausted and does not reset |

## 1. The gap this phase had to close

P3 compared the methods with a requirement inventory supplied by the evaluator. The CLI refused a
task file without one, so "the owner writes one sentence" was untestable and every P3 result was an
investigation of someone else's interpretation.

The seam is now the same adaptive task: a task file may carry `owner_text` alone, and then the run
must call `declare_intent` before it may record a finding or submit. The declaration is validated
against the vocabulary the frozen results already use and frozen as the same `IntentRecord`, now
with `derived: true` and an append-only `versions[]`.

| Rule | Enforcement | Test |
| --- | --- | --- |
| No finding or submission before the interpretation | `intentGate` refuses both tools | `TestD1` |
| `owner_stated` quotes the owner verbatim | `basis` must appear in `owner_text` (whitespace/case normalised), ≥ 12 characters | `TestD2` |
| `preserved_contract` cites base behaviour | `evidence_id` must resolve to an observation with `side: old` | `TestD3` |
| `implied` cites why the goal needs it | `evidence_id` must resolve to an observation of this run | `TestD3` |
| A revision names what it replaces and why | `revises` = current digest, `revision_reason` non-empty | `TestD4` |
| A revision cannot drop or reword an assessed obligation, or add ambiguity after evidence | refused with the reason | `TestD4` |
| A supplied-intent run is unchanged | tool not offered; calling it is refused | `TestD5` |
| A run that never declares is not a budget stop | `stop_cause: intent_not_declared` | `TestD7` |

Engineering delta against `5ca4fa0`: **12 files, +919/−19** (`derive.go` 469, tests 311, prompt 33),
**zero lines** in `internal/llmloop`, `internal/behaviortask`, `internal/tool` and
`cmd/opencodereview/root.go`. `go build ./...`, `go vet`, `gofmt` and
`go test ./internal/requirementstask/ ./cmd/opencodereview/` pass.

## 2. What was measured

Fixture: the frozen `quota-service` (13 tracked files). **B** authorizes 9 source files; **C** all
13 including the project's tests. Real project: `review-router`, base `f69e348a`, the historical
merged fix `460ddc95`, and a controlled omission `3439b317`. 913 tracked files, 407 under `src/`,
39 test files authorized (the fix's own test is excluded because it is the oracle).

| run | method | access | status | req | USD | intent v | verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| RB-S1 | derived | source | completed | 7 | 0.01523812 | 1 | all supported — control clean |
| RB-S2 | derived | source | completed | 7 | 0.01275392 | 1 | R2 **violated** (startup re-arm deleted) |
| RB-S3 | derived | source | completed | 10 | 0.04840316 | 2 | R1.1 **violated** (Exhausted not cleared) |
| RC-S3 | derived | source+tests | completed | 9 | 0.00855923 | 1 | R1.3 **violated** (same defect, contract access) |
| OB-S2 | review | source | complete | 10 | 0.01501168 | – | 1 comment, correct |
| OB-S3 | review | source | complete | 12 | 0.03462999 | – | 2 comments: 1 correct, 1 speculative |
| RR-good-C | derived | src+tests | completed | 19 | 0.09258348 | 1 | R1, R2 (+2 clauses) supported — control clean |
| RR-omit-B | derived | src | completed | 12 | 0.05813096 | 1 | **all three supported — false completion** |
| RR-omit-C | derived | src+tests | **failed** | 21 | 0.06602757 | 1 | provider 403 mid-run; no verdict |
| RO-omit | review | src | partial | 16 | 0.02281143 | – | 1 comment, off-target |

### 2.1 Short-task interpretation (RQ1)

Every derived run that was allowed to finish produced a valid declaration on the first attempt; one
run revised once (RB-S3, adding the clause it had first left implicit). No declaration needed a
repair, and the mechanical checks never had to refuse a quote: the model did not paraphrase the
owner.

The interpretation was substantive rather than a restatement. From "Make quota rollover reliable
after a restart." the S-runs produced obligations about re-arming, resetting usage, clearing the
exhausted flag, persisting through `ledger.Update`, and keeping the startup sweep — each grounded in
a base-side observation. On the real project the same sentence-shape ("Report verified findings even
when there is no resolution history.") produced obligations about admission of `unavailable`
targets, report-only mode for unqualified witnesses, and preserving the existing skip branches.

Weakness, consistently: provenance is under-labelled. RB-S1 called its core obligation `implied` and
cited the base source when the sentence states it and `owner_stated` was available. The labelling is
mechanically honest (the quote rule was never violated) but it understates what the owner asked for.

### 2.2 Contract discovery and context (RQ2, RQ3)

Condition C changed almost nothing: same verdicts on the fixture (9 vs 10 requests) and on the real
omission the declared obligations were identical with and without the tests authorized. The contract
that mattered was read from `src/finding-revalidation/application/plan-revalidation.ts`, not from a
test. On these cases the repository's tests were not the discovery channel.

Navigation on the real project was real but shallow: 8–12 reads and 1–12 searches across 446
authorized files, and it found the three modules the fix touches. It never read the 14 lines where
the omission actually lives (`priorResolutionFact`'s fallback), because no obligation asked about the
values in the reported fact.

### 2.3 Completion judgment (RQ4)

| case | truth | derived verdict | correct? |
| --- | --- | --- | --- |
| S1 control | complete | all supported, no violation | yes |
| S2 missing startup re-arm | incomplete | `confirmed_violation` on the startup obligation, citing `main.go` | yes |
| S3 cross-component, unchanged file | incomplete | `confirmed_violation` on the exhausted-flag clause | yes |
| real good head (C, 19 req) | complete for the task | R1, R2, R2.1, R2.2 supported | yes, no false violation |
| real omission (B, 12 req) | **incomplete** | R1, R2, R3 all supported | **no — false completion** |
| real omission (C, 21 req) | — | provider 403, no verdict | not assessed |

The real omission is the result that matters. It is the historical fix with one hunk removed:
`priorResolutionFact` no longer normalises a malformed `historyCut`/`guardVersion`, so a verified
finding can be reported with an invalid resolution fact. The owner's own test proves the defect
(14/14 at the good head, 13/14 at the omission), and the repository's pre-existing checks do not
catch it — the same 11 environment-related failures occur at base and at the omission head, and the
omission adds none. This is the "passing checks" case the phase was built for, and **the
investigator judged it complete.**

At 16 requests the same omission produced a more cautious answer (R1 ambiguous, R2/R3 supported).
More budget made it more confidently wrong, which is the opposite of what extra investigation is
supposed to buy. The missed obligation is stable across both budgets: nothing in the declared set
asked what values the reported fact must carry.

### 2.4 Ordinary OCR on the same inputs (RQ6)

On the fixture, review reproduced P3: it found both real defects from the diff alone (`main.go`
losing the startup sweep; `expiry.go` resetting usage without clearing `Exhausted`), plus one
speculative race in S3, and produced no requirement-level verdict.

On the real omission it produced one comment about trusting `assignmentManifestCanonicalJson`
without re-verification — a plausible concern about code the omission did not change — and stopped
`partial`. Neither method found the omission's defect.

Fairness: same model, same revisions, same sentence (through the native `--rule` document for
review). On the fixture both paths had 16 requests. On the real omission the derived run had 12
(the B configuration stops when it stops) and review had 16; the 24-request review was never run
because the provider budget ended first. That asymmetry is disclosed rather than corrected: review
had *more* requests and still produced no verdict.

## 3. Deterministic assistance (RQ5)

One non-LLM mechanism was added and it is a gate, not a search aid: **an interpretation must exist,
with quotable provenance, before any finding is admissible**. Its evidence is the deterministic test
set (D1–D5) and the fact that every measured declaration passed while paraphrased quotes and
head-side "preserved" claims were refused in tests.

No further mechanism was implemented. The failure matrix says the decisive failures are
*interpretive* (the omission's obligation was never stated) and *budgetary* (the real control needed
19–21 requests), not source-discovery or evidence-validation failures. A navigation aid would not
have helped: the file was found and read; the question was missing. Building one would be
speculation, so the part-6 hypothesis work stops at this recorded decision.

## 4. Failure taxonomy

| run | earliest demonstrated failure | note |
| --- | --- | --- |
| RR-omit-B | `TASK_INTERPRETATION` | the set never covered the reported fact's values, so no read targeted them; `SOURCE_DISCOVERY` was not the cause — the right files were in scope and read |
| RR-good-C (first attempt, 16 req) | `BUDGET_OR_CONTEXT_LIMIT` | spent all 16 exploring and never declared (`intent_not_declared`); the 24-request rerun completed |
| RR-omit-C (24 req) | `MODEL_TRANSPORT` | provider 403, workspace budget exhausted; not a verdict on the method |
| RO-omit | `FINAL_DECISION` (after `EVIDENCE_GATHERING`) | review spent its budget on a different concern and stopped `partial` |
| OB-S3 | `EVIDENCE_GATHERING` (false positive) | speculative race claim beside the correct defect; review cannot separate them |
| RB-S1..S3, RC-S3 | none | verdicts matched the frozen oracle |

Root causes stay distinct from symptoms: the real-project miss is not a tool defect, and the
provider stop is not evidence about either method.

## 5. Cost, latency and complexity

| | R fixture | O fixture | R real | O real |
| --- | --- | --- | --- | --- |
| requests | 7–10 | 10–12 | 12–21 | 16 |
| wall time | 12–23 s | 21–27 s | 28–75 s | 41–56 s |
| USD | 0.0086–0.048 | 0.015–0.035 | 0.058–0.093 | 0.023 |

The real path costs 3–6× the fixture path, dominated by input tokens: the initial message lists 446
authorized paths and every request carries the growing conversation. That is the first quantified
cost of broad authorization.

**Accounting.** Key usage rose by USD 0.95832911 for this phase. The run receipts sum to USD
0.96832730 across every measured and discarded run, i.e. **USD 0.00999819 more than the provider
charged**. The likely cause is the run that the provider terminated with 403 after its requests were
ledgered, but that is a hypothesis: the difference is recorded as unexplained rather than assigned
to a run. No paid request was made to investigate it.

**The binding ceiling was not the one we expected.** The key reports `limit: 10`, usage 1.828 and
8.17 "remaining", and the launcher's own reservation was 2.97 USD at 24 requests — yet the request
that failed was refused by a *workspace* budget of USD 10.02/10.00 that "does not reset". A
key-level limit and a per-run dollar reservation are therefore not an enforceable ceiling; only a
provider-side budget is, and this one was already spent elsewhere. Any future paid phase must price
against the workspace budget, not the key, and must confirm the workspace allowance before dispatch.

Implementation complexity: +919 lines for the seam (311 tests), none shared. One task on the native
loop; no second engine, no pipeline, no index.

## 6. What this does and does not establish

Establishes:
- the native entry point interprets a one-sentence owner task and freezes a provenance-carrying
  obligation set before judging, instead of a supplied checklist;
- on three fixture candidates of increasing subtlety it reaches the oracle's verdict, including a
  clean completion on the control and a cross-component defect whose decisive file is unchanged;
- on a real repository it localises the changed modules, derives the right theme of the fix, and
  completes cleanly on the correct head — but **judges the incomplete implementation complete**;
- a same-model comparison where ordinary review found both fixture defects and neither method found
  the real omission's defect.

Does not establish:
- population accuracy: three fixture candidates and two real revisions are not a benchmark;
- stability across models, prompts or task shapes: one model, ten declarations;
- human-reader value: P4's questionnaire was declined and remains unmeasured;
- that ordinary review is worse: it needed no schema and found both fixture defects;
- that the dollar reservation bounds spend: it did not, and the workspace budget did.

## 7. Recommendation

**Continue a specific limited investigation — do not proceed to integration.** The mechanism now
does what P3 could not test, and it is correct and honest on every fixture case and on the real
correct head. The single blocking weakness is narrow, reproducible and now frozen:

> An obligation set derived from a task about *reporting a value* described what the plan must do
> and never what the reported fact must contain, so an implementation that omits the value's
> fallback is judged complete.

The follow-up worth one bounded experiment, once a paid allowance exists:

1. freeze the omission case as a discriminating case (it already is: `3439b317`, oracle 13/14);
2. test a deterministic rule in the intent phase — when the owner task is about a *reported artefact*
   (a value, message, receipt or fact), require the obligation to name the artefact's required
   shape, drawn from base contracts rather than from the candidate;
3. keep it only if the S1 control, the real good head and the omission all land correctly, and
   record the before/after on the same frozen inputs.

If that fails, the honest conclusion is that the structural advantage is real for behaviour-level
obligations but does not yet cover value-level ones, and the recommendation becomes simplification
rather than adoption.

**Prerequisite for any further paid work:** a provider-side budget check (workspace, not key), and a
reservation priced from the observed effective rate. The current workspace budget is exhausted and
does not reset, so nothing further can be dispatched until the owner changes that.

## 8. Evidence map

| Artifact | Location |
| --- | --- |
| Harness, manifest generator, launcher, evaluator | `d4/p5/` |
| Frozen short tasks | `d4/p5/tasks/quota-short.json`, `d4/p5/tasks/review-router-short.json` |
| Evaluator-only expected behaviour | `d4/p5/oracle/expected.json` |
| Real-project oracle (the owner's test) | `d4/p5/oracle/review-router/lifecycle-verification-invocation.test.ts` |
| Matrix and spend | `d4/p5/receipts/` |
| Full run receipts, ledgers, native outputs | `D:/Project/_d4p1/p5-runs/<run>/` (local) |
| Discarded batches | `p5-runs/trial-10req/`, `trial-12req-RO-omit/`, `trial-leaky-C/`, `trial-16req-real/` |
| Freeze | `d4/p5/freeze.sha256` |
| P3 evidence (unchanged) | `d4/p3/runs/live-v6/`, `d4-p3-live-comparison.md` |
| P4 study (unchanged) | `docs/experiments/d4-p4/`, `d4-p4-reader-study.md` |

Two discarded batches are part of the record rather than noise: `trial-10req` is why the fixture and
real budgets differ, and `trial-leaky-C` is the batch that authorized the fix's own test — found by
`tests/p5.test.mjs` and re-run with that path excluded.
