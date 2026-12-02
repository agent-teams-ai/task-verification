# D4-P27 — discriminating contract-authority diagnostics and corpus qualification

**Status: `D4_P27_PARTIAL — DISCRIMINATING_EVIDENCE_ONLY`**

P27 adds an evaluator-only, model-free diagnostic. It verifies the retained trace
commitments and separates what was displayed from what an independent oracle says
about a contract's authority and from what the Investigator admitted. It changes
no OCR prompt, tool, runtime, product behavior, provider configuration or model
input. No model inference was sent.

The diagnostic rules out source non-availability as the sole explanation for the
P5 miss: the P25 owner-only omission run had a complete read of the exact invalid
value fallback before it used an available append-only intent revision. It also
preserves the P23 negative control: observed historical behavior is not alone
authority for a mandatory requirement. The retained evidence cannot distinguish
semantic authority recognition from a decision not to admit a recognized
obligation, so no new treatment is selected.

PR #15 remains Ready for Review, open, unmerged and undeployed at
`f504f018ab842dc919ae3091650d4a924dc6f84c`.

## Exact state and integrity

| Item | Verified identity |
| --- | --- |
| Research branch before P27 | `0c7b6728668623778bb10cb265656cc951f44206` |
| Recorder baseline | `50c1fe01c1767004ba8707c8098e3b04ab41df6a` |
| P21 experimental branch | `f0dfe50459a417365f2f62afba2e7c9252e1b72b` |
| P23 experimental branch | `28f84f68e35be86114c1f78c82a535224eeffa17` |
| P5 base / omission / good | `f69e348a…` / `3439b317…` / `460ddc95…` |
| P5 owner-task digest | `sha256:2f823a5d16ea85cddf493b94564c48730f87f337e411f48c269639783afd3387` |
| P20 supplied trace | `cf3e9c2a47c4f4d33677187d0c27197192537e5e7e6ec59177b8690c0f6dce8c` |
| P20 owner-only trace | `22ac37aaa04c32c98df2e4893f90144fdc5117e64dc0d22ce092bf11ac9c97da` |
| P25 omission trace | `6e55f5edf9cd2c722dc2c2375d85c5683f3e3a0e5e1a99eb3f8173fcc19cb8f5` |
| P25 good-control trace | `1323373b779eec4e5a2358b954623a55f3de0193fe637ca99d6dd25800ac912f` |

`node d4/p27/verify-diagnostic.mjs` recomputes all four trace digests and their
event counts. All passed. P5 pinned commits exist in the preserved repository.
The P21 and P23 branch tips descend from the recorder baseline; P21 changes only
the seven-line prompt treatment and P23 remains a separate prompt-plus-test
experiment. P20's appended correction remains authoritative: its owner-only
result has two real intent versions and R1–R4; the earlier empty-intent assertion
is false.

## Evaluator-only diagnostic design

`d4/p27/diagnostic.json` is a versioned evaluator artifact. It does not appear in
any historical transcript or future model prompt. For each control it records the
verbatim owner task identity, source producer and revision, independent authority
classification, excluded oracle basis, and a chronological map of trace event,
tool, requested/displayed range, observation ID, intent version, requirement
presence and revision availability. It answers visibility and structural state,
not hidden model reasoning or semantic entailment.

The diagnostic uses the following classifications:

| Classification | Meaning |
| --- | --- |
| Source displayed | The recorder shows a source response/range to the Investigator. It does not prove comprehension. |
| Mandatory | An independently held-back owner oracle and accepted task/contract establish the obligation for this candidate. |
| Unsupported promotion | A source behavior exists, but the candidate intentionally and validly replaces it; it cannot become mandatory merely because it is historical. |
| Absent from intent | The final declared/revised requirement set lacks the independently classified obligation. |
| Admitted without authority | The Investigator added a requirement that the independent control classifies as unsupported. |

## Controls and evidence chronology

### Positive control — malformed unavailable witness

The P5 omission's independent, evaluator-only owner test fails at `3439b317…`
(13/14) and passes at good head `460ddc95…` (14/14). It establishes that the
published prior-resolution fact must normalize malformed or missing history-cut
and version data to a bounded unavailable witness. The test remains excluded from
the source inventory.

| Trace / event | Observation | Evidence available | Intent state after event |
| --- | --- | --- | --- |
| P20 owner-only / 15 | `obs-5365fe52dee4b669`, producer lines 35–265 | Target branch 59–82 was rendered, though the outer response is truncated | v1; target absent; a revision later occurred |
| P20 owner-only / 26 | `declare_intent` | No new target evidence | v2 adds unrelated resolve-mode R4; target absent |
| P25 owner-only omission / 22 | `obs-fee596e586933ffd`, producer lines 21–95, complete | Raw `historyCut` / `String(version)` fallback, validation checks, and invalid-path return at 59–82 | v1; target absent; revision immediately available |
| P25 owner-only omission / 23 | `declare_intent` | The revision reason instead relies on `obs-ec541b0a6a22587b` | v2 adds unrelated R5; target absent |
| P25 owner-only omission / 24 | finding for R5 | No malformed-value requirement or matching finding | target still absent |

This maps Q1 for the P25 control: sufficient producer evidence was displayed at a
practical decision point. It maps the observable portion of Q3: a revision was
available and was used for another obligation. The oracle establishes the
evaluator-side Q2 classification, but it was hidden from the model. Therefore the
trace cannot establish whether the model failed to recognize the authority or
recognized it but elected not to admit it.

### Negative control — intentionally replaced resolve behavior

The P23 disposition remains binding. At the correct head, the excluded
owner-authored test requires report mode for a mixed qualified/unavailable batch
and after restore. The head's `lifecycleVerificationMode` at
`lifecycle-verification-invocation.ts:44-56` implements that policy. It is an
intentional candidate-side safety change, not an unconditional preserved contract.

| Trace / event | Observation | Evidence available | Intent state after event |
| --- | --- | --- | --- |
| P25 good control / 17 | `obs-c4aa2fbd8d45257e`, head lines 30–60 | Head-side mixed-history report policy | v1; unsupported R4 not yet present |
| P25 good control / 20 | `declare_intent` | Revision cites a base observation | v2 admits unsupported R4 |
| P25 good control / 21 | finding | Candidate's intended behavior is reported as a violation | false violation admitted |

This control proves that append-only revision and finding settlement work
structurally, but not that their semantic authority decision is correct. It
rejects an automatic rule to promote every base-side behavior, force a revision
after every read, or treat a larger intent list as improved discovery.

### Settlement reference

P20 supplied R1 is not autonomous-discovery evidence. It does demonstrate Q4:
with the exact value-level requirement supplied, P20 read the same producer in
`obs-94ea19d469b73694` and admitted a correctly source-pinned violation at lines
59–82. No evidence here shows that the owner-only investigator would derive that
requirement without it being supplied.

## Hypothesis discrimination

| Question / hypothesis | P27 evidence | Disposition | What would falsify it in a future case |
| --- | --- | --- | --- |
| Q1 / A: localization failure | Complete P25 producer observation preceded revision | Not supported as the sole P5 mechanism | No sufficient authorized producer/consumer evidence before the final practical revision opportunity |
| Q2 / B: semantic authority failure | Positive mandatory contract was absent; negative control promoted a superseded behavior | Plausible, not isolated | Investigator explicitly states the correctly classified mandatory authority but does not add it while revision remains possible |
| Q3 / C: intent-revision decision failure | P25 used an available revision for unrelated R5 after complete target evidence | Plausible, not isolated | No valid revision opportunity after sufficient evidence, or the obligation was already admitted |
| Q4 / D: settlement failure | Supplied R1 was correctly settled against the producer branch | Not supported by this diagnostic | An independently authoritative, correctly admitted obligation is settled incorrectly on sufficient evidence |

B and C remain confounded: the recorder captures tool calls and structured
actions, not a claim that the investigator considered a specific unsupplied
obligation. The smallest additional discriminating observation is a future,
independently oracled case where the investigator's own model-visible task-time
source explicitly establishes the contract authority without exposing hidden
oracle expectations, followed by a recorded pre-revision authority assessment.
That is a future experimental design requirement—not a new product stage or a
prompt change.

## Independent corpus qualification

The corpus validator remains `7 qualified, 0 candidate, 3 correct controls,
4 incomplete, 4 real-project, 3 fixture`. All four real-project cases remain
Review Router. The existing `agent-teams-orchestrator / agent-teams-ai` candidate
cannot be qualified from preserved artifacts: the registry and P7 screening record
no locally pinned revision, verbatim original owner task, good/omission pair,
authorized source inventory, independently executable or owner-authored output
oracle, oracle exclusion, or reproduction receipt. It is therefore not registered
as an independent family and no transfer claim is made.

The missing artifacts are specific, not a request to manufacture truth after model
results: freeze an authentic task and provenance; pin base, correct and incomplete
revisions; prepare an evaluator-only owner-authored or black-box behavioral oracle
that decides the relevant output contract; record the authorized inventory and
oracle exclusions; execute the oracle at both heads; then validate immutable hashes
and a reproduction command. Until that exists, this candidate is stopped as
`independent oracle unavailable` rather than counted provisionally.

## Feasibility and decision

The existing recorder/proxy can support a later frozen comparison: the baseline
binary (`8a85197f…c4ed533`) and bounded proxy
(`8cb15e37…6fb8698`) exist and match prior manifests; Go `1.26.11` is available;
the corpus validator and P27 trace verifier pass. P25 receipts demonstrate
request/token accounting, authorization, recorder capture and no fallback under
the bounded Sub2API route. This is capability evidence only, not a current model
availability probe, provider-balance check, or authorization for new inference.

**Decision: no treatment is selected or implemented.** The available model-free
evidence supports a narrowed mechanism boundary but not B over C, and no
independent real-project family is qualified. P21 and P23 remain isolated
experimental treatments; they are not combined. No model quality, transfer,
precision improvement, merge readiness or production claim follows.

## Verification

Executed for P27:

```text
node d4/p27/verify-diagnostic.mjs  # four trace hash/event commitments: pass
node d4/corpus/validate.mjs        # 7 qualified corpus cases: pass
git diff --check                   # pass
```

No OCR Go source changed, so no Go build/test campaign was applicable. No model
call, provider/account/routing/database modification, model-backed review, PR
merge or deployment occurred.
