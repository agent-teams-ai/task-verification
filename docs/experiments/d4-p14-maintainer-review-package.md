# D4-P14 — PR #15 maintainer review package

**Status: `D4_P14_COMPLETE — MAINTAINER_REVIEW_REQUESTED`**

This package asks for a maintainer architecture and acceptance decision. It does not authorize a merge, deployment, production integration, or a change from Draft status.

## Exact state reviewed

| Item | Verified state |
|---|---|
| OCR PR | [#15](https://github.com/agent-teams-ai/open-code-review/pull/15), open, Draft, no review decision |
| OCR head | `f504f018ab842dc919ae3091650d4a924dc6f84c` (`exp/d4-requirements-investigator`) |
| PR base | `5da4f4f9f2ef08a3a9f0f77a09e7252ab3647a54` (`main`) |
| Hosted check at head | `verify`, [run 46473171543](https://github.com/agent-teams-ai/open-code-review/actions/runs/46473171543), successful; it predates P13/P14 research documentation |
| P13/P14 research base | `a5fc6c69bb9ba83a274ae7577d86cc71104f622f` |
| D12 native-v2 research | `ff9aa09e5370b96500448eeba5163cfaf628016c` |
| D12 CheckEvidence experiment | OCR `exp/d12-b2-evidence-assisted` at `cdc8ca923f1bb54c00de25c45b951daf8a5b880f`; not merged |
| Current PR binary | SHA-256 `646faefd534a0c408f77a16a9949a2c9d1556ade4bbc11da093e6cc98b8d90a8` |

The branch is 33 commits ahead of its base and has no base commits missing at the reviewed refs. GitHub reports it mergeable, with `mergeable_state: blocked` because the PR remains Draft. No newer PR comment, review, or maintainer instruction was present at review time.

## What PR #15 delivers

PR #15 adds one experimental, hidden `ocr requirements` command. It reuses the native OCR loop, source tools, session history, finding persistence and request admission; it does not alter `ocr review`, managed-gateway behavior, or product provider routing. A user supplies a candidate repository, exact base/head, an explicit authorized file inventory, and either a structured task or a short owner task. The investigator retains a result plus source-backed findings and reports a per-requirement status:

`supported_satisfaction`, `confirmed_violation`, `insufficient_evidence`, `unassessed`, `ambiguous`, or `optional_improvement`.

The live path accepts only a loopback Responses endpoint. P13 used the existing bounded proxy with local Sub2API; Sub2API is an experiment-only inference route, not an OCR feature or fallback.

## P13 evidence independently rechecked

All raw P13 outputs were frozen before interpretation. The receipt result hashes recompute to the retained result files, and every receipt carries the expected binary identity, candidate base/head, completed stop cause and `gpt-6.1-terra` model observations.

| Run | Frozen identity and evidence | Verified outcome |
|---|---|---|
| `P13-S1-control` | task `11f3…84225b`; S1 `edca0d56…` → `805d737a…`; freeze `0ece…8f835`; result `20ac…396cb` | 4 requests; 29,111 input / 1,255 output tokens; completed. Mandatory R1/R1.1/R1.2/R1.3/R2/R3 supported; R4 optional, R5 ambiguous, R6 insufficient. |
| `P13-S2-incomplete` | same frozen task/scope; S2 `edca0d56…` → `408c7357…`; result `40de…a870f` | 5 requests; 37,865 / 1,468; completed. R1 and R1.1 `confirmed_violation` despite the fixture's green ordinary checks; R1.2/R1.3/R2/R3 supported; uncertainty states retained. |
| `P13-S1-short-intent` | short-task `533a…bf5a2`; S1 identity; result `7215…65941` | 7 requests; 86,608 / 1,306; completed. Native `declare_intent` froze an append-only intent. Broad owner-stated R1 remained ambiguous; source-backed R2/R3/R4 were supported. |

The short-task artifact records four mandatory obligations, 13 authorized/tracked files, 10 reads, no search truncation/refusals, and preserved-contract citations bound to the base commit and exact blobs. The current-run source findings cite the candidate head commit and expected blobs. Receipts, proxy ledgers, native result, stdout/stderr, pre-registration and freeze records are retained under `d4/p13/e2e-current/` and `d4/p13/e2e-short/`.

These are three real inference executions, not a population-accuracy estimate: one model and a seven-case qualified corpus do not establish general model reliability. Receipt schema v1 does not record elapsed milliseconds; latency is therefore not claimed. The route supplied token usage but no authoritative USD charge or quota measurement.

## Acceptance gates

| Gate | State | Evidence | Review blocker? | Merge/production blocker or smallest action |
|---|---|---|---|---|
| Native reuse and upstream isolation | PASS | `root.go` registration; no new dependency or second loop | No | Experimental hidden surface remains intentional |
| Short-task intent derivation | PASS | short-intent result and derive/provenance tests | No | — |
| Grounded intent provenance | PASS | frozen owner digest, immutable intent version, base-side citations | No | Semantic quality remains model-limited |
| Exact base/head and authorized scope | PASS | provenance identity tests; P13 receipt identities/scope | No | — |
| Changed and authorized unchanged source | PASS | native providers; S2 and source boundary tests | No | Two host-limited search cases need newer Git to re-run |
| Requirement-level/clause settlement | PASS | semantics tests and S1/S2 per-clause statuses | No | — |
| False-satisfaction protection | PASS, bounded | source-backed finding admission; conservative short R1 outcome | No | No general semantic proof is claimed |
| Correct violation detection | PASS | S2 oracle-backed R1/R1.1 violation | No | More independent cases needed before broader claims |
| Optional and ambiguous requirements | PASS | S1/S2 R4/R5 and semantics regressions | No | — |
| Insufficient evidence and tool failures | PASS | R6 result; typed unavailable/misattribution/execution paths | No | — |
| Request/token budget enforcement | PASS | race/budget tests; P13 4/5/7 under frozen 12-request cap | No | Receipts lack elapsed-time field |
| Evidence/result retention | PASS | result hashes, ledgers, findings and artifacts retained | No | Observation log is re-derivable rather than independently persisted |
| Deterministic regressions | PASS | targeted race suite, provenance/source/status/budget tests | No | Two `git grep --max-count` cases unexecuted on Git 2.35.3 |
| Real-model E2E | PASS, bounded | three independently rechecked P13 Sub2API runs | No | Small corpus/single model; no latency or USD measurement |
| CI and maintainability | PARTIAL | hosted check success at `f504f018`; local build/vet/race/gofmt pass | No for review | No P13/P14-triggered hosted CI; run current CI only if OCR source changes |
| Provider neutrality | PASS | loopback-only experimental client + provider-neutral bounded proxy | No | No managed-credit or production-provider compatibility claim |
| Known limitations understood | PASS | documented below | No | Maintainer decides whether any limits matter for merge |

**Interpretation:** the feature is **review-ready**: enough implementation and live evidence exists for maintainer assessment. It is not declared **merge-ready**: Iliya must decide acceptance, and repository policies must be met at the actual merge head. It is not **production-ready**: the command is hidden/experimental, has no stable public contract or managed integration, and has no operational qualification for production provider use.

## Focused false-satisfaction audit

The reviewed code path admits only a finding with an authorized requirement, authorized normalized path, an observation from this run, matching displayed range, matching source blob, candidate digest, run id, and the pinned base/head commit for the observation side. `verifyPinnedSource` additionally establishes that the revision is a commit, resolves the cited path in that commit, and proves the cited object is the corresponding blob. Missing source, misattribution and Git execution failure remain distinct outcomes.

Final settlement is per requirement and clause. Optional and ambiguous obligations cannot become violations; a child that is violated, ambiguous, unassessed or insufficient prevents an unsupported parent satisfaction. A final lack-of-evidence declaration overrides an earlier positive claim, while a proven violation is not erased. Tool failure is explicitly not a verdict.

This proves evidence existence, authorized applicability and revision identity. It does **not** prove that a structurally valid citation semantically establishes the whole behavior. The implementation relies on the model's source interpretation for that third property; P13's broad R1 ambiguity is positive evidence of conservative behavior, not proof against every semantic false satisfaction. Passing checks alone are not sufficient proof.

PR #15 has no `CheckEvidence` ingestion or check-only satisfaction path. D12's larger evidence-assisted mode therefore fixes no present PR #15 code path and is not adopted.

## Native developer workflow and documentation

The existing CLI supports the native workflow: provide `--repo`, `--base`, `--head`, repeat `--candidate` for the authorized scope, choose `--task-file` for structured requirements or a short owner task, choose exactly one offline/live transport, and use `--out` for retained findings and `result.json`. Its output names candidate identity, admitted request count, finding count, artifact location, status and owner view. The live mode requires a capability token, model and a loopback endpoint; direct routable endpoints are rejected.

The command and live flags are deliberately hidden and have no end-user documentation or stable contract. Repository research documentation describes the workflow and P13 launchers reproduce the evidence. That is accurate for an experimental PR, but is a merge/production follow-up only if Iliya intends to make the interface supported rather than research-only.

## Engineering, complexity and compatibility

P14 reran at OCR `f504f018`:

- targeted `internal/requirementstask` race suite: pass;
- `go build ./...`: pass; `go vet ./...`: pass;
- `gofmt -s -l internal/requirementstask`: clean;
- owned 400-line guard: 59 Go files, none over 400 lines;
- corpus validator: 7 qualified (3 correct controls, 4 incomplete; 4 real-project, 3 fixture); JavaScript launchers parse clean.

The PR diff from base is 82 files, 12,180 additions and 15 removals. Most is the Requirements-specific package, tests and research records. Shared architectural impact is intentionally narrow: root-command registration plus a focused `internal/tool/file_find` identity correction and its test; no `llmloop`, `behaviortask`, dependency or normal-review rewrite. No rebase was performed: the reviewed branch has no missing base commits and no demonstrated compatibility issue.

Hosted CI remains the successful `verify` run at the exact OCR head. P13/P14 add research evidence only and did not trigger a new hosted run. The two P2B source-search cases are not claimed passing locally because Windows Git 2.35.3 does not support `git grep --max-count`; this is a reproducible host-tool limitation, not an application result. A newer Git host is required to claim those cases re-run.

## Research decisions and deferred work

**D12:** the valid B4 comparison was 3/3 correct before and after. AFTER used more context and time; measured accuracy gain was zero. It repaired a research renderer/validator contract and `native-v2` separately repaired the one-request launcher profile (fake test: three forwarded, fourth refused; live source-only control: three requests). Neither finding justifies importing D12's roughly 2,260-line CheckEvidence mode into a PR with no check-only path.

**Deferred, not blockers:**

| Mechanism | Potential failure | Adoption gate |
|---|---|---|
| Persistent recovery | lost/stale state or reset budget after restart | Reproduce a material loss/stale reuse and show a small OCR-session correction prevents it |
| No-progress hint | repeated unproductive actions | Show normalized repeated actions without new evidence; measure fewer repeats without lost discoveries |
| `declare_intent` improvement | grounded obligation missed/overstated | Freeze a prompt/schema comparison and demonstrate benefit |
| Executable verification evidence | verified, applicable behavior not represented in source | Define an exact revision-bound need in the existing path; do not add generic hooks or check-only settlement |

The supplied PraisonAI SHA lacked the named goal/loop files. No substitute revision or Goal Engineering architecture was adopted. There is no second engine, GoalLoop, generic DoomLoop threshold, mandatory additional judge, `ds-harness-remote`, or Sub2API product integration.

## Maintainer decision requested

1. Does this bounded experimental feature satisfy the D4 Requirements Investigator deliverable as currently scoped?
2. Is there a blocking correctness, security, provenance, or architecture concern?
3. May PR #15 be changed from Draft to Ready for Review? (No automatic status change is requested or made.)
4. Which, if any, stated limitations must be resolved before merge rather than left as deferred research?

**Recommendation:** review PR #15 now. Keep it Draft, unmerged and undeployed until Iliya makes the above decision.