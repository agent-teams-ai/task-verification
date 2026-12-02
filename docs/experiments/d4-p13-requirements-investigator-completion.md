# D4-P13 — Requirements Investigator completion and PR #15 review package

**Status: `D4_P13_REVIEW_READY — CRITICAL_GATES_PASS`**

This is a review-readiness conclusion, not merge or deployment authorization.
PR #15 remains Draft and open.

## Exact state

| Item | Value |
|---|---|
| OCR PR branch / head | `exp/d4-requirements-investigator` / `f504f018ab842dc919ae3091650d4a924dc6f84c` |
| PR #15 | Open, Draft, `verify` hosted check green (run `46473171543`) |
| D12 experimental branch | `exp/d12-b2-evidence-assisted` / `cdc8ca923f1bb54c00de25c45b951daf8a5b880f`, not merged |
| D12-B4 research | `1b27f3a387b9d6011e032c6a2ac94d828c3a6641` |
| D4 research worktree | `fb8517b187b0484fac4e4e5c7263fdcd6c5d6537` (P13 preparation history) |
| Current PR binary | SHA-256 `646faefd534a0c408f77a16a9949a2c9d1556ade4bbc11da093e6cc98b8d90a8` |

## Traceability matrix

| Owner/product need | Native implementation | Deterministic evidence | Live evidence / state |
|---|---|---|---|
| Short task → grounded obligations | `declare_intent`, provenance binding, intent versioning | derive/provenance tests | `P13-S1-short-intent`: completed, 7 requests; source-backed R2/R3/R4, broad R1 left ambiguous rather than overclaimed |
| Mandatory vs optional vs ambiguous | `freezeIntent`, `finalizeStatuses`, clause policy | semantics tests | S1/S2: R4 optional, R5 ambiguous, R6 insufficient |
| Changed + authorized unchanged source | pinned inventory, read/search/find/diff tools | scope/disclosure/P2B tests | S2 violation cites unchanged/authorized sources at bound head |
| Exact base/head and evidence provenance | `Identity`, observations, pinned commit/blob checks, finding applicability | provenance identity tests | all P13 findings retain pinned commit/revision; S1/S2 receipts retain candidate identities |
| Missing behavior despite green checks | source-based violation settlement | P2B S2 test, independent oracle | `P13-S2-incomplete`: R1/R1.1 confirmed violation; corpus says ordinary `go test ./...` green |
| Missing evidence is not violation | insufficiency / unassessed / partial statuses | uncertainty and P2B tests | S1/S2 retain R6 `insufficient_evidence`; no false violation |
| Bounded requests and final response reserve | `budgetClient`, typed request classification | budget/lifecycle/race tests | P13 S1 4 requests, S2 5, short task 7; all below 12 cap |
| Native result/artifact retention | atomic findings + `WriteResult` | artifact/concurrency tests | retained raw native result, proxy ledger, stdout/stderr and receipt per P13 run |

## False-satisfaction audit

The PR branch has **no CheckEvidence ingestion or check-only satisfaction path**. D12-B2/B3 is an experimental branch and is not merged. Therefore no D12 code is ported.

Current PR satisfaction requires an admitted source-backed finding. Structural admission verifies: requirement id, authorized path, observation identity/range, candidate digest, source blob revision, pinned side commit, run id, intent provenance and applicability. It does **not** claim to prove semantic sufficiency by itself. The model/system prompt requires a satisfaction claim only when observed source shows the requirement is met; clause aggregation keeps unresolved/violated children from being hidden by a supported sibling. The live short-task result is the relevant conservative behavior: broad R1 was `ambiguous`, not falsely supported.

## Direction B decision

D12-B4 repaired a research renderer/validator ID mismatch and produced a valid 3/3 BEFORE and 3/3 AFTER pair with zero measured accuracy gain and higher AFTER tokens/latency. It establishes protocol correctness only. Keep B3's rule—passing checks do not establish satisfaction alone—as a research safety principle, but do not merge the 2,260-line experimental CheckEvidence mode into PR #15. PR #15 has no vulnerable check-only path.

## PraisonAI review

The specified commit `b16e0b83…` resolves publicly, but its tree does not contain the requested `goal/loop.py`, `goal/engineer.py`, or `escalation/doom_loop.py` paths; the commit is a UI launcher change. No substitute revision was assumed. The intended ideas were compared at the design level: native D4 already has bounded request accounting, durable findings/results, intent versioning, observations and coverage. No reproducible loss justified a persistent GoalLoop runtime, generic DoomLoop threshold, or second goal-engineering subsystem. All are deferred.

## Current live E2E results (Sub2API only)

| Run | Outcome | Oracle / interpretation | Requests | Input / output tokens | Latency |
|---|---|---|---:|---:|---:|
| `P13-S1-control` | completed; R1/R1.1/R1.2/R1.3/R2/R3 supported; R4 optional, R5 ambiguous, R6 insufficient | correct control | 4 | 29,111 / 1,255 | not captured by this v1 receipt |
| `P13-S2-incomplete` | completed; R1 and R1.1 confirmed violation; R1.2/R1.3/R2/R3 supported; R4 optional, R5 ambiguous, R6 insufficient | correct green-test defect detection | 5 | 37,865 / 1,468 | not captured by this v1 receipt |
| `P13-S1-short-intent` | completed; native intent derived; R1 ambiguous, R2/R3/R4 supported | grounded short-task behavior; no broad false satisfaction | 7 | 86,608 / 1,306 | not captured by this v1 receipt |

All three used the loopback bounded proxy, observed `gpt-6.1-terra`, retained raw artifacts before interpretation, and had no provider-reported USD value. Sub2API usage/token accounting is authoritative; nominal provider cost is not asserted.

## Engineering evidence

- current PR targeted requirements race suite: pass;
- P2B fixture race subset: pass with correct candidate manifest; cross-component and held-out search cases are blocked locally by host Git 2.35.3 lacking `git grep --max-count`, recorded as environment limitation;
- corpus validator: `7 qualified, 0 candidate, 3 correct controls, 4 incomplete, 4 real-project, 3 fixture`;
- P13 native-v2 launcher fake test: three forwarded, fourth refused before forwarding;
- P13 native-v2 live repair: completed 3 requests, source-only R1/R2/R3 control; voluntary check citation remains unobserved, honestly;
- build succeeded at `f504f018`; hosted CI is historical PR evidence only—no new hosted CI was triggered in P13.

## Recommendation

Recommend Iliya review PR #15 for **Ready-for-Review**, not merge. Critical gates have current live E2E evidence and the safety architecture is fail-closed. Remaining limitations are not blockers: one model, small corpus, historical P3 model differs from current Sub2API model, native check citations not voluntarily exercised, and two fixture search cases require a newer Git host. Optional recovery/progress/PraisonAI mechanisms are deferred.
