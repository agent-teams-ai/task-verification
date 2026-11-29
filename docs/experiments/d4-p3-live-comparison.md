# D4-P3 — bounded live comparison: Requirements Investigator vs ordinary OCR

Status: **`D4_P3_COMPLETE — BOUNDED_LIVE_COMPARISON_EVALUATED`**

Executed 2026-11-29 against a real provider. Six formal runs completed; every model
call crossed the existing bounded proxy; the oracle was not consulted until the six
raw outputs were frozen and hashed.

| | |
| --- | --- |
| OCR commit | `b7b11802c5b963d51bdd3b06306ac4979eadbf4d` (binary `open-code-review dev windows/amd64`) |
| Research commit | `e2f6840` (launcher/live transport), `69a34ce` (this report and the frozen evidence), `fc1d38b` (evidence-limit corrections) |
| Provider | OpenRouter, `POST /api/v1/responses` |
| Model | `z-ai/glm-5.3`, reasoning effort `medium`, `service_tier=default` |
| Frozen envelope | 262,144 B body + 576-token framing = 262,720 tokens per request; R 16 requests × 8,192 output; O 12 requests × 16,384 output; one probe |
| Worst case | USD 2.96014465 against a USD 10.00 finite ceiling (margin 7.03985535) |
| Actual spend, this batch | USD 0.13884584 provider-reported (USD 0.06700443 at frozen list price) |
| Actual spend, whole programme | USD 0.870055478 of the key's USD 10.00 (authoritative `GET /api/v1/key`) |
| Unresolved liability | none (`unresolvedUsd: 0`, `overrunUsd: 0`) |

## 1. What was actually executed, and what it replaced

Four configurations were attempted before the measured batch. Each is preserved; none
was retro-fitted into the measured set.

| Attempt | Model / bounds | Live outcome | Root cause |
| --- | --- | --- | --- |
| v2 (superseded) | `openai/gpt-5.2`, 61,440 B, 8/8 requests, USD 15.00 | 3 R runs failed, 3 O runs failed | final submissions refused at 63,819 / 66,012 / 69,871 body bytes; O exhausted a 3-request cap |
| v3 (superseded) | `openai/gpt-5.1`, 98,304 B, 8/3 requests | R-S1/R-S2 failed, batch stopped | a real investigation carried 164,446 bytes of context by its fifth request |
| v4/v5 (superseded) | `openai/gpt-5.1-codex-mini`, 262,144 B, 8/6 then 16/12 | R runs `partial`, `stop_cause: budget_exhausted`, 0 findings; O runs failed or produced no findings | `[ocr] No tool calls parsed for requirements, retrying...` — the affordable model does not emit tool calls the native loop can parse, so it burns its allowance without investigating |
| **v6 (measured)** | `z-ai/glm-5.3`, 262,144 B, 16/12 requests | **all six complete** | — |

Two constraints drove this. The provider key reports `limit: 10` on `GET /api/v1/key`,
so USD 10.00 is a hard stop, not a preference; and the native loop genuinely needs a
~150–200 KiB context because it carries whole tool results forward. At gpt-5.2/5.1 list
prices, reserving that context for 24 requests does not fit USD 10.00 at any configur-
ation that can also fund the comparator. The measured batch therefore uses a cheaper,
tool-capable model with a large context: a smaller bounded experiment inside the
delegated scope, frozen before dispatch, never a retrospective widening of a failing one.

`z-ai/glm-5.3` also changed one accounting assumption: its provider-reported cost is up
to 2.3× the frozen list-price computation (R-S1: USD 0.00630719 computed, USD 0.01592326
billed). The reservation still bounds every request by a wide margin, and the batch's
total is 14× below the ceiling, but the list price is not the bill.

## 2. Six-run outcome table

All six runs used the same frozen configuration, owner task (`sha256:8adefdda…`), changed
paths and authorized source list. Ordinary review ran without `--analysis`.

| Run | Path | Requests | Input tok | Output tok (reasoning) | Latency | Native outcome | Findings/comments |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R-S1 | Requirements | 9/16 | 62,532 | 1,383 (62) | 12 s | `completed` | 9 requirement statuses, 7 findings |
| R-S2 | Requirements | 9/16 | 75,765 | 3,191 (1,349) | 26 s | `completed` | 9 statuses, 7 findings |
| R-S3 | Requirements | 9/16 | 121,277 | 10,371 (6,842) | 83 s | `completed` | 9 statuses, 5 findings |
| O-S1 | Ordinary review | 12/12 | 86,172 | 1,690 (755) | 35 s | `complete` | 1 comment |
| O-S2 | Ordinary review | 12/12 | 89,167 | 2,160 (1,328) | 41 s | `complete` | 2 comments |
| O-S3 | Ordinary review | 12/12 | 84,996 | 3,107 (1,806) | 43 s | `complete` | 2 comments |

No refusal, halt, retry, partial run or unresolved reservation occurred in the measured
batch. All three Requirements runs finished in 9 of their 16 permitted requests, so the
allowance was not the binding constraint — and none of them needed a compression turn.

## 3. Oracle assessment

Oracle rows (from the frozen P2b receipts, consulted only after the outputs were hashed):

| Candidate | Expected | Requirements Investigator | Ordinary OCR |
| --- | --- | --- | --- |
| S1 | `satisfied` (qualified correct control) | `supported: R1, R2, R3`; R4 optional, R5 ambiguous, R6 insufficient evidence — **correct** | 1 comment: a speculative TOCTOU between `Entries()` and `Update`; no requirement verdict |
| S2 | violated `R1.1` (missing startup recovery) | `confirmed violation: R1`, clause `R1.1`; `R1.2`, `R1.3`, `R2`, `R3` supported — **correct clause** | comment on `main.go:58`: "the startup sweep was removed… up to a full `sweepEvery` of blocked users after restart" — **found**, plus an unrelated error-swallowing note |
| S3 | violated `R1.2` (cross-component: sweep zeroes usage but leaves the persisted `Exhausted` flag) | `confirmed violation: R1`, clause `R1.2`, with the decisive source in `internal/ledger/store.go` and `R1.1` kept supported — **correct clause** | comment on `expiry.go:39`: "resets the counters but not the persisted `Exhausted` flag… the exact 'users stay blocked'" — **found**, plus a speculative snapshot-race note |

| # | Criterion | Result |
| --- | --- | --- |
| 1 | Correctly supported completion | 3/3. S1's `R1.2` satisfaction is right; S3 keeps `R1.1` supported while violating `R1.2`, which is the hard part |
| 2 | Useful mandatory correction | 2/2 defects found, each at the correct *clause* (`R1.1` for S2, `R1.2` for S3) |
| 3 | Specific evidence request | not exercised: the decisive sources were inside the authorized scope, so no run needed to ask for evidence it could not read (`refused_requests: 0`) |
| 4 | Unsupported satisfaction | 0 observed (S1 6/6 correct, S2 5/5 correct, S3 4/4 correct) |
| 5 | Unsupported violation | 0 observed |
| 6 | Missed required functionality | 0 on these cases; `R6` (evaluator-supplied) is consistently `insufficient_evidence` rather than guessed |
| 7 | Autonomous source discovery | yes — reads per candidate 4/6/9, chosen by the model, with different search patterns per case (`metric,reconcil` / `billing,counter` / `sweep,Exhausted`); unchanged sources such as `internal/ledger/store.go` were read on both revisions |
| 8 | S3 cross-component investigation | yes — `expiry.go` mutation related to `store.go:124-133` admission through a second observation id, which is exactly the injected defect |
| 9 | Evidence provenance | strong: every finding carries path, `side`, revision sha, start/end line, observation id and `evidence_sha256`. One blemish: R-S2's parent `R1` finding is written as a *satisfaction* claim beside a violated clause, which reads inconsistently even though the clause attribution is correct |
| 10 | Ambiguity and optionality | `R5` stayed `ambiguous` and `R4` stayed `optional_improvement` in all three runs; neither was escalated to a violation |
| 11 | Cost | R 9 requests per run; O always used its full 12. Median tokens: R 75.8k in / 3.2k out, O 86.2k in / 2.2k out |
| 12 | Latency | R 12/26/83 s, O 35/41/43 s. R is faster when the change is local and slower when it follows the defect across components |
| 13 | Preparation and review effort | R needs no prepared context beyond the native `--task-file`; O needs the owner text and contracts injected as a rule document (the launcher writes it). Reading effort: R yields a one-line decision plus per-clause statuses; O yields free-text comments the reader must map back to requirements |
| 14 | Incremental usefulness over ordinary OCR | **structural, not detective.** Ordinary review found both real defects on its own. The Investigator added the requirement-level verdict, clause attribution, coverage, and explicit uncertainty — and it did not add speculative findings on the clean control |

Ordinary OCR silence was not treated as proof of completion, and the Requirements schema
was not required of it.

One further live observation belongs here: R-S3's raw result contains a `rejected` entry —
`cited evidence is not an observation of this run: unknown observation "obs-25ff3dec467d9e9c"`.
The evidence-binding guard refused a claim that pointed at evidence the run had not
observed, and the model then resubmitted with in-run evidence. That guard was exercised
for the first time by real inference here, not only by fixtures.

The cost difference stated above, and the `R1` parent/`R1.1` clause presentation, were audited
later without touching these results: see [`d4-p4-reader-study.md`](d4-p4-reader-study.md) §5 and
§6. The figures in this report are the ones this batch produced and are not restated there.

## 4. What this does and does not establish

Establishes:

- The native adaptive path runs end-to-end on a real provider under a hard budget, with
  every request admitted before forwarding, priced, and reconciled against reported usage.
- On this fixture family it produces correct, clause-accurate requirement verdicts,
  including a cross-component defect and a clean control, without unsupported claims.
- Ordinary review on the same model also finds the injected defects, so the value under
  test here is the structured decision, not superior detection.

Does not establish:

- Generalization beyond three candidates of one fixture family, one model and one
  reasoning effort. Nothing here separates the method from `z-ai/glm-5.3`.
- That the model-independence holds: the gpt-5.2 configuration converged in an earlier
  batch but was refused on body size, so its quality was never measured.
- That ordinary review is finished at 12 requests: it used its whole allowance in all
  three runs, so a larger allowance might produce more comments (and more speculative
  ones — all three added at least one).
- Anything about the Next-family SDK suite, which remains unrunnable outside CI.

## 5. Recommendation

**Continue limited investigation of identified weaknesses** rather than moving toward
integration. The measured advantage is real but narrow: requirement-level verdicts and
clause attribution came free, while detection parity with ordinary review means the
extra machinery has not yet earned its complexity on this evidence.

Three questions would change that conclusion, in priority order:

1. Does the requirement schema change a human decision, or is a well-written comment
   equally actionable? Needs a reader study, not more model runs.
2. Does the Investigator win on cases where ordinary review *fails* — ambiguous intent,
   multi-component obligations, or a change whose defect is visible only in an unchanged
   file? S3 was the closest candidate and ordinary review still found it.
3. Is the result model-independent? One gpt-5.x run at a 128 KiB cap would answer it at
   roughly USD 1–2.

## 6. Evidence layout

```
d4/p3/runs/live-v6/
  result-manifest.json          batch allocation, identity, ledger totals
  freeze.sha256                 hashes of the six raw outputs, taken before oracle access
  probes/{probe-gpt52,probe-gpt51,probe-mini,probe-glm}/probe.json
  R-S{1,2,3}/{receipt.json,dispatch.json,proxy-ledger.jsonl,run.log,command.txt,
             environment.json,requirements/{result.json,findings/}}
  O-S{1,2,3}/{receipt.json,dispatch.json,proxy-ledger.jsonl,run.log,command.txt,
             environment.json,review-rules.json,review.json}
```

The ordered tool-call sequence is **not** in this record. The native result format keeps
counts (`tool_calls` 15/18/20, `observations` 3, reads 4/6/9, searches 2) plus, per
finding, the observing `observation_id`, path, side, revision and line range — which is
what binds a claim to evidence, but not a replayable call log. Reading the exact order
would need a proxy request-body capture, which was deliberately not enabled for live
traffic. This is a limitation of the evidence, not a claim about behaviour.

`dispatch.json` records `mode: live`, `dispatch.kind: provider`,
`fake_upstream_used: false`, `provider_credential_in_proxy: true` and
`credential_in_native_child: false` for every run. `proxy-ledger.jsonl` records a
`reserved` record before every `forwarded` record with the injected output ceiling and
reasoning effort, and the reported usage and cost after it. No credential, header or
authentication token appears in any artifact.

The superseded batches are not published as evidence of quality; their only role is the
defect record in §1.
