# D4 — Adaptive OCR Requirements Investigation: living plan

**Current operational disposition (P34, 2026-12-03): PAUSED.** Research closure
P33 stands; `GENERAL_RELIABILITY_NOT_QUALIFIED`. Historical ACTIVE, approval and
budget text below is retained as history, not an instruction to resume. Preferred
PR #15 disposition is unmerged research; explicit maintainer disposition remains
pending in the inspected records. No automatic next phase.

**Status: ACTIVE — P3–P5 measured; P6 engineering delivered (scoped 400-line guard, behaviour-preserving split, initial corpus, external mechanism review, four lines of prompt guidance); P7 validated and expanded the corpus, reproduced the P5 false completion with independent executable checks and froze the BEFORE/AFTER comparison, but every paid AFTER run is still refused by the provider workspace budget (USD 10.031942044 / 10.00, no reset). The P6 prompt improvement therefore remains unqualified, and no new mechanism is justified. Human reader value remains unmeasured and is not a blocker. P8 fixed the provenance identity defect P7 found, re-executed the corpus oracles and left the frozen comparison untouched; no paid request was possible because no authorized credential was available in this session to re-read the provider workspace budget. P9 completed the execution preflight — both arms build, prompt identity is provable by fingerprint, the reservation is refitted from 118 real ledger requests, and three undefined parts of the frozen batch were found — but it could not dispatch because no approved credential was reachable, so the workspace state is unknown rather than assumed.**  
**Owner direction updated: 2026-11-29.** Working-plan maintainer: Hassan. Decision/report reader: Iliya.

This opening section is the current operational plan. The owner has delegated routine engineering and experimental decisions, including the model, provider, reasoning profile, request/token limits and reasonable spending within the agreed research scope. The earlier separate P1/P2/P3 permission requests, historical budget proposals and wait-for-owner instructions below and in the old execution card are superseded. Preserve historical evidence and distinguish the authorization to proceed from evidence of work actually performed.

## Active working plan — 2026-11-29

### Objective and architecture

Determine whether a specific immutable deliverable meets its owner's actual task and relevant accepted contracts, including required functionality omitted despite passing ordinary review/tests. Return an actionable correction, a specific evidence request, or a justified completion decision. Make ambiguity, unsupported conclusions, partial assessment and execution failure explicit.

- Continue the selected **one adaptive native OCR requirements task** using the existing OCR loop, source tools, providers, session and evidence mechanisms. No second engine, mandatory separate fast/deep pipeline, new fork, speculative billing platform or unrelated infrastructure.
- Let the model choose investigation steps and stop when sufficient evidence exists; preserve authorized unchanged/base-side context, bounded requests, retained findings and honest coverage.
- Reuse the runnable `quota-service` fixture for controlled comparisons; add a bounded real-repository transfer evaluation for complex-task qualification. Distinguish source-supported intent from ambiguity, optional suggestions and evaluator-only material. A frozen, manually supplied obligation set is useful for isolating investigation quality, but does not prove autonomous interpretation of a terse owner task.
- Follow Clean Architecture, SOLID and DRY proportionately. Avoid unnecessary complexity without sacrificing correctness, security, maintainability or scalability. Prefer a small justified shared correction over duplicated mechanisms or arbitrary LOC restrictions.

### Engineering boundaries — modularity, upstream isolation and file size

**Owner direction, 2026-11-29:** retain the existing OCR fork as the foundation and build the Requirements Investigation feature for maintainability from now on. Apply SOLID, Clean Architecture, DRY and pragmatic DDD, with feature-oriented cohesion and explicit dependency boundaries. The objective is easy extension, testability and upstream synchronization, not a second runtime, a universal plugin framework or a mandatory package for every concept.

- Keep one adaptive investigation session and one authoritative requirement/evidence/result model. Treat intent and accepted contracts, investigation state/budget, source/context acquisition, evidence admission, assessment/coverage, and result/presentation as cohesive responsibilities. Separate policy and invariants from provider/tool/Git/storage/CLI mechanics. Domain logic should not import OCR infrastructure, provider implementations or filesystem/Git adapters; application orchestration composes the existing native loop and narrow infrastructure seams. Use ordinary Go packages/files and concrete types where sufficient, small consumer-owned interfaces at real boundaries, and avoid speculative ports, wrappers, dependency injection containers or duplicate domain models. Separate experimental case selection/oracles/scoring from runtime code in the existing research repository.
- Keep Requirements-specific functionality in `internal/requirementstask/` (including cohesive subpackages where justified) and its dedicated `cmd/opencodereview/requirements*.go` entry-point files. Use the existing Go module and native OCR implementation rather than copying or moving upstream internals to a second repository. Isolate dependencies on the native loop, source tools, provider and session APIs behind a small number of well-defined integration points; prefer existing contracts and functions to a wrapper for every upstream type. Keep new domain policies, prompts, artifact formats and tests separate from ordinary Review/Behavior code. Do not introduce requirement-specific conditions throughout the shared loop or ordinary review pipeline.
- Upstream-file changes must be narrow, justified by a real missing seam, safety/correctness issue or CI registration, with focused regressions and separable commits. Keep an explicit short list of shared patch points and their rationale in the existing plan or PR description. The inspected PR #15 head [5ca4fa0](https://github.com/agent-teams-ai/open-code-review/commit/5ca4fa044b44d0f2ae1f4f6a4d61a11493a73a06) currently touches shared `root.go` (+1), `internal/tool/file_find.go` (+21/-15), its dedicated identity regression (+118), and `.github/workflows/managed-ci.yml` (+49); preserve the rationale for those existing changes. Do not refactor, rename or reformat unrelated upstream code to conform to our own style. Reuse upstream fixes rather than maintaining parallel implementations when available.
- Qualify upstream compatibility before adoption: use the existing fork synchronization method and a pinned available upstream revision in an isolated integration branch/worktree, preserving upstream history and both sides' behavior. Record actual conflicts, shared patch delta and necessary adapter changes; build and run ordinary OCR/managed/Behavior nonregression as applicable plus Requirements offline E2E/race and focused live checks when justified. A rehearsal is not permission to merge upstream into main, change production, or merge PR #15. Repeat the focused qualification when the fork base or a relied-on upstream contract changes. Do not claim complete independence from upstream internals or guaranteed conflict-free updates.
- **Local file-size rule:** prefer cohesive handwritten Go files of roughly 150–250 physical lines; **maximum 400 physical lines per handwritten Go file after gofmt**, including comments and blank lines, for `internal/requirementstask/**/*.go` and the feature-owned `cmd/opencodereview/requirements*.go` files, including their tests. The limit deliberately excludes every other OCR/upstream file, documentation, prompts, fixture data, vendor and genuinely generated files (identified by their generated marker; never relabel handwritten files to bypass the rule). Add a lightweight deterministic scoped check to existing CI/local qualification; use the repository's current tooling where practical, with no new lint framework solely for line counting. The check must report offending relative path and actual line count and fail on violations only in the owned scope. This is a local maintainability convention, not a Go language or upstream standard.
- At the inspected head, `tools.go` (834), `runner.go` (599), `disclosure_test.go` (433), `lifecycle_test.go` (577) and `p2b_e2e_test.go` (617) are over the limit. Bring those five existing feature files into compliance through small behavior-preserving refactors, retaining every meaningful regression and E2E scenario. Prefer logical splits such as tool definitions/dispatch, source reads/authorization, evidence submission, budget, run orchestration, state/projection, and cohesive test scenario groups. The exact decomposition is Hassan's decision; these names are illustrative, not mandatory layers. Do not split a cohesive function arbitrarily, compact code into unreadable lines, remove comments/tests, create trivial files/interfaces or sacrifice necessary guarantees just to meet LOC. Make the scoped guard effective before the next completed engineering milestone; qualify any shared seam changes independently.
- Make changes incrementally in the existing Draft PR and research branch. Separate behavior-preserving refactors from semantic improvements so before/after evaluations can attribute benefits and detect regressions. Do not block research on a wholesale rewrite; improve the necessary boundaries as work proceeds and retain only helpful abstractions. Report the actual implementation/test LOC, dependency direction and upstream touch points in the consolidated milestone. Routine design, decomposition, testing and spending choices remain delegated within the agreed scope.

### Current checkpoint and evidence

Inspected research checkpoint [26f5ed0](https://github.com/agent-teams-ai/task-verification/commit/26f5ed02db6f8afdbc6e0ac4ad2ef9a2e45f30d8) on `exp/d4-requirements-investigator`, including the P4 package [871f9cc](https://github.com/agent-teams-ai/task-verification/commit/871f9ccbaca1f59ab06d2edd7aad64e93f786fdc), the P3 evidence commit [69a34ce](https://github.com/agent-teams-ai/task-verification/commit/69a34ce8b13bb30ab339cbc684ec9302d4f411c4) and its evidence-limit corrections. P3 was executed at OCR [b7b1180](https://github.com/agent-teams-ai/open-code-review/commit/b7b11802c5b963d51bdd3b06306ac4979eadbf4d); the P4 owner-facing presentation fix is [5ca4fa0](https://github.com/agent-teams-ai/open-code-review/commit/5ca4fa044b44d0f2ae1f4f6a4d61a11493a73a06) on the same branch. [OCR Draft PR #15](https://github.com/agent-teams-ai/open-code-review/pull/15) is open and unmerged. Earlier inspection heads (research `823a015`, OCR `84686b7`) are kept below as the record of what was true at that time.

| Milestone | State | Evidence / limit |
| --- | --- | --- |
| P1 — native reuse | Complete for the agreed offline spike | [P1 report](https://github.com/agent-teams-ai/open-code-review/blob/c38a6be2587f2b45f14b66c0f4cb19497e5a4773/docs/research/D4-P1-NATIVE-REUSE-SPIKE.md); original commit preserved. P2a supersedes affected initial claims. |
| P2a — engineering hardening | Complete for tested scope | [P2a report at R4 head](https://github.com/agent-teams-ai/open-code-review/blob/fdf4e4619ceaff723630ae84ef59f90a731df2b7/docs/research/D4-P2A-ENGINEERING-QUALIFICATION.md); race, request budget, source boundaries and measured scale, not unlimited guarantees. |
| P2b — fixture and per-clause semantics, R1–R4 | Offline qualification accepted | [R4 native corrections](https://github.com/agent-teams-ai/open-code-review/blob/fdf4e4619ceaff723630ae84ef59f90a731df2b7/docs/research/D4-P2B-R4-NATIVE-CORRECTIONS.md), [CI 46261695647](https://github.com/agent-teams-ai/open-code-review/actions/runs/46261695647), research [baa4d5c](https://github.com/agent-teams-ai/task-verification/commit/baa4d5c20bef237a544bbccb280a1df56c8b4045). Nine fixture-backed race/E2E cases and nine result bundles, four distinct scripted oracle comparisons. No real-model quality claim. |
| P3-P0.1 — readiness launcher | Complete; its bounds were superseded before dispatch | [Corrections report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p3-readiness-corrections.md) and [card](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p3-execution-card.md): live/fake transport separated by construction, owner task and contracts delivered and captured, authorized unchanged sources readable, overruns recorded without clamping, all six paths qualified offline. The 61,440 B / USD 15.00 envelope it froze could not fund a real investigation: live batch v2 refused three final submissions at 63.8–69.9 KB, and the funded key stops at USD 10.00. |
| P3 — live comparison | **Complete — bounded live comparison evaluated** | [Live report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p3-live-comparison.md): six runs at OCR `b7b1180`, `z-ai/glm-5.3`, 262,144 B body cap, R 16 / O 12 requests, USD 10.00 ceiling. All six produced native outputs; Requirements completed all three, while ordinary Review reached its request cap and some later review rounds were refused despite native `complete` status. Actual spend USD 0.13884584 (USD 0.870055478 for the whole programme). Oracle: S1 satisfied ✓, S2 `R1.1` ✓, S3 `R1.2` cross-component ✓, no unsupported satisfaction or violation. Ordinary review found both real defects on its own but produced no requirement-level verdict. |
| P4 — owner decision value | Reader package complete; human study not conducted | [Frozen packets and reader protocol](https://github.com/agent-teams-ai/task-verification/tree/871f9ccbaca1f59ab06d2edd7aad64e93f786fdc/docs/experiments/d4-p4), [P4 report](https://github.com/agent-teams-ai/task-verification/blob/26f5ed02db6f8afdbc6e0ac4ad2ef9a2e45f30d8/docs/experiments/d4-p4-reader-study.md). The owner explicitly does not intend to complete the questionnaire personally. Do not wait, invent responses, claim human-reader time savings, or modify the frozen protocol. Any AI-assisted assessment is separate and non-blinded. |
| P5 — autonomous short-task intent and real-project qualification | **Complete — `D4_P5_COMPLETE`, one reproduced gap, provider budget stop** | [P5 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p5-autonomous-and-real-project.md) at OCR `e9aff15`: the task now derives and freezes its own obligation set from the owner's sentence (`declare_intent`, base-side contract citations, verbatim quotes, append-only revisions; 0 lines in shared packages). Correct on all three fixture candidates including a clean control and a cross-component defect in an unchanged file, and on the real correct head; **judges a controlled real omission complete**, which is the failure the phase existed to catch. Ordinary review found both fixture defects; neither method found the real omission. Spend USD 0.95832911, then the provider workspace budget refused further requests. `derive.go` (469 lines) is over the new 400-line rule: split + guard is the next engineering milestone. See §G. |
| P6 — architecture, corpus and mechanism review | **Offline delivered; live comparison not executed** | [P6 record](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p6-architecture-corpus-and-before-after.md): every owned Go file within 400 physical lines with a scoped guard that fails on violation; a behaviour-preserving split separated from the semantic change; an initial 4-case registry; an external mechanism study; four lines in `requirements_intent.md` asking for an artifact shape/content obligation when base contracts establish it, with no hard-coded `priorResolutionFact`. No paid request was made. Its CI at `4835028` was **red** (an empty `import ()` broke `gofmt` + `git diff --exit-code`), found and fixed in P7. |
| P7 — independent validation, corpus and frozen comparison | **Offline ready — `D4_P7_PARTIAL`; provider budget blocked** | [P7 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p7-independent-validation-and-frozen-comparison.md) at OCR `54ba6ce`: the P6 corpus was not verifiable (`sha256:pending`, 8-character commits, no oracle or command), so it was rebuilt as `d4.corpus/v2` — **7 qualified, 0 candidate** — with a validator that recomputes every task digest and refuses a qualified case without oracle evidence naming the revision it decided. The P5 false completion was reproduced independently (14/14 at the good head, 13/14 at the omission with the frozen oracle supplied, base lacks the API) and confirmed as `TASK_INTERPRETATION` from the three obligations the run actually declared. A held-back output-contract pair (`755a6443` control / `06941586` omission) is frozen with truth 108/108 vs 105/108 and base 106/106. BEFORE/AFTER design frozen at `d4/p7/design.json` (8 runs, USD 1.10 at the observed rate). **No AFTER run:** workspace budget −0.0319 with no reset. |
| P8 — provenance integrity and continuation | **Offline delivered — `D4_P8_PARTIAL`; provenance fixed, provider budget blocked** | [P8 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p8-provenance-integrity.md) at OCR `f504f01`: the P7 provenance defect was systematic, not one bad citation — **9 of 9** frozen `preserved_contract` citations named a blob as the "base revision" and none named the commit. A citation is now verified against Git's objects (side→pinned commit, commit type, path-at-commit, blob type, observation identity) and fails closed with missing evidence kept distinct from execution failure; recorded in `d4/p8/provenance-audit.json`. Verdicts were never affected: statuses come from accepted findings, so the P5 `TASK_INTERPRETATION` classification stands and the frozen documents were not rewritten. The corpus stays at **7 qualified** cases with both held-back oracles **re-executed** (108/108 control, 3 failed/105 passed omission), and the measured AFTER is still `54ba6ce`: the P8 commit changes no prompt text and is excluded by `d4/p8/experiment-integrity.json`. **No AFTER run:** the workspace budget could not even be re-read (no credential in this session), so it is treated as still blocking. |
| P9 — frozen BEFORE/AFTER preflight | **Blocked — `D4_P9_BLOCKED`; approved credential unavailable** | [P9 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p9-frozen-comparison-preflight.md) with `d4/p9/status.json`: no `OPENROUTER_API_KEY` was reachable, so **no metadata read and no inference** — the workspace state is unknown, not asserted, and USD 0.00 was spent. The preflight itself is done and changed the picture: both historical arms build and the embedded-prompt probe is decisive (P6 sentence absent in BEFORE, present once in AFTER, control string equal in both), so **no safety defect blocks either arm** and Option A stands; but the frozen design budgets **8 runs while naming only 7 cases**, with no sequencing policy and no named raw-retention rule, so dispatching eight would have meant inventing a case — recorded as P9-D1/D2/D3 and left unfrozen rather than guessed. The binary the P5 runs actually executed carries the stamp `5ca4fa0+dirty` and contains the `e9aff15` symbols, so BEFORE is attributable by symbol evidence, not by hash; the P5 proxy wrapper is gone and must be re-qualified. Reservation refitted from 118 observed requests to **USD 1.50** with a **USD 0.15 per-run stop** (the worst-case bound is USD 7.09, so an average is not a ceiling). No AFTER measurement; no keep/revert recommendation is possible on evidence. |
| P10 — frozen experiment repair, reproducible binaries and credential gate | **Offline ready — `D4_P10_OFFLINE_READY`; awaiting approved provider access** | [P10 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p10-frozen-experiment-repair.md) with `d4/p10/design-v2.json` and `d4/p10/qualification.json`: the 8-versus-7 gap is `RR-omit-C`, the source+tests repeat of the real omission that was budgeted in `ceiling_basis` but produced no verdict, so no eighth case was invented. The successor design replaces fresh-AFTER-versus-historical-BEFORE with **five matched pairs (ten executions)** and a prompt-only `control` arm, because `e9aff15..54ba6ce` is also a 27-file refactor: only control-versus-after isolates the four guidance lines. Three arms build reproducibly in clean worktrees (`4c7f1ea7…` before, `358400b8…` after, `1dfa44de…` control; two identical builds each, package tests pass, P6 sentence 0/0/1), and the launcher refuses any binary whose receipt does not match. P9's claim that the proxy wrapper was gone is **wrong**: it was present and is reused unchanged — suites `1/1`, `20/20`, `37/37`, all three binaries driven through it to the fake upstream with reserved-before-forward and no bypass, the `review` entry point exercised, and five negative controls refused. The budget is now a bound at the enforced caps (**USD 0.029833 per request**, USD 0.48/0.72 per run, **USD 8.20** for the twelve planned runs), not the USD 1.50 figure. **No run executed:** no `OPENROUTER_API_KEY` is reachable, so no metadata read and no inference, USD 0.00 spent, and no claim is made from scripted traffic. |
| P11 — controlled live qualification attempt | **Blocked — `D4_P11_BLOCKED`; approved credential missing** | [P11 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p11-controlled-live-qualification.md): the prompt-only identity is now proven rather than asserted — `54ba6ce..6ec1d436` is **one file, four deletions**, the control prompt blob equals the `e9aff15` blob (`8da13605`), and applying the committed patch `sha256:1c81f2e5…` to a fresh `54ba6ce` worktree reproduces the attested control tree `eb8d6686` exactly, with no local file needed. All three executables re-hash to their receipts (`1dfa44de…` control, `358400b8…` after, `4c7f1ea7…` before), and a new `--preflight` prints the live dispatch shape from the dispatching code path: `https://openrouter.ai/api/v1`, no fake upstream, no insecure-upstream flag, no provider credential in the child, loopback proxy only, USD 0.72 reserved for the decisive run. Budget audit: **USD 0.029833/request**, 8.16 reserved for the twelve frozen runs, ceiling 8.20, **cumulative requirement USD 18.19** (18.23 at the ceiling); P5 receipts show 117 forwarded requests, USD 0.41689525 charged and **0 unresolved**. Freeze and integrity re-verified (P7 7/7, P8 3/3, P9 2/2, corpus 7 qualified, P10 tests 10/10) and a qualification run re-executed after the launcher refactor (16 forwarded, 0 refused). **Nothing spent:** no `OPENROUTER_API_KEY` is reachable, the workspace state is unknown rather than asserted, and no matched pair ran — every run is *not executed*. |
| P12 — Sub2API standalone gateway qualification | **Partial — `D4_P12_PARTIAL`; gateway ready, model compatibility blocked** | [P12 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p12-sub2api-gateway-qualification.md): the gateway is the running `weishaw/sub2api` image `sha256:2fae951d…` (upstream build, **not** the `agent-teams-ai/sub2api-standalone` fork at `8f47de2ca`), healthy on `127.0.0.1:8080` and reachable from this host. The group-scoped research key authenticates, but every inference route answers **403 `INSUFFICIENT_BALANCE`** because the user's gateway balance is `0` and no subscription exists; the deployment's `ADMIN_PASSWORD` is stale (`401 INVALID_CREDENTIALS`), so funding is an operator action, not a research step. The transport grew exactly one opt-in profile, `--gateway sub2api_standalone`: one byte-exact loopback origin (`http://127.0.0.1:8080/v1`), its own credential variable `D4_SUB2API_API_KEY` with no OpenRouter fallback, refusal to combine with `--allow-insecure-upstream`, and `gateway`/`inferenceMode` in the ledger. Offline qualification: P12 tests **7/7** (wrong port/prefix/host, http without a profile, combined escape hatch, unknown profile, missing credential, banner metadata, ledger marked `simulated`), P10 10/10, P3 ledger 17/17, mode 9/9, restart 11/11, proxy audit 20/20, proxy path 7/7. The new probe implements the mandatory tool-call round trip and **no model was invented**: discovery fails first, so D1 fails and D2–D9 are blocked. **Nothing spent**, no matched pair ran, PR #15 stays Draft. |
| P13 — Authorized Sub2API provisioning gate | **Ready — `D4_P13_READY`; authorized provisioning required** | [P13 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p13-sub2api-provisioning-and-protocol-gate.md): checkpoints unchanged (research `950d634`, OCR `f504f018…` with PR #15 still Draft, fork `8f47de2ca`); the gateway is still the upstream `0.2.26` image `sha256:2fae951d…`, so 55 of the 87 compose environment names are absent as literals from its binary, while `/v1/responses`, `/v1/chat/completions`, `/v1/models` and `/v1/messages` are present. The **published port is now `127.0.0.1:8080`** after the smallest authorized binding change; `/health` is `200`, the research key authenticates and every inference route still answers **403 `INSUFFICIENT_BALANCE`**. The admin credential cannot be used: auto setup created the account without printing a generated password, and an authenticated session changed the password at `06:20`, so both the deployment `.env` value and the container frozen value are stale (`401`). Resetting it, editing `users.balance` in SQL, inserting a subscription, enabling `RUN_MODE=simple` or patching the balance gate were rejected; funding the research identity is an **operator action**. Probe `D1` fails and `D2`–`D9` are blocked with no invented model; **USD 0.00 spent**, no matched pair ran, no result exists, PR #15 stays Draft. |

### Next priority — ordinary short tasks, grounded intent and adaptive context

The owner commonly provides a goal in one sentence rather than a prepared acceptance checklist. Qualify the missing end-to-end capability: **short owner task → grounded interpretation → adaptive evidence acquisition → honest completion/rework/evidence decision**. This operationalizes the original terse-input policy (§11 in the preserved historical proposal); it is not a new product architecture.

**Why now.** The P3/P4 packets establish useful per-clause reporting with supplied criteria. The inspected OCR [CLI at 5ca4fa0](https://github.com/agent-teams-ai/open-code-review/blob/5ca4fa044b44d0f2ae1f4f6a4d61a11493a73a06/cmd/opencodereview/requirements.go#L207-L269) still requires a nonempty structured requirement set, and [initialMessages](https://github.com/agent-teams-ai/open-code-review/blob/5ca4fa044b44d0f2ae1f4f6a4d61a11493a73a06/internal/requirementstask/runner.go) describes it as a frozen interpretation supplied with the task. This is a genuine product gap, not evidence that the P3 implementation failed its original scope.

#### A. Measure the gap before adding machinery

- [ ] Freeze a small representative set of short goals/tasks, allowed task-time context (e.g. linked issue/spec, relevant accepted base contracts, ordinary check receipts), candidate revisions and independently established expected behavior **before** evaluation. Include concise but sufficient tasks, genuine ambiguity, a correct implementation, an omitted obligation despite passing ordinary checks, a cross-component/unchanged-source defect, and an optional or out-of-scope suggestion. Cases may overlap these properties. Reuse the existing fixture and extend it only where needed; include the real-task transfer evaluation described below rather than treating fixture-only success as sufficient. Do not select cases merely because ordinary OCR missed them after observing results.
- [ ] Measure ordinary OCR with the same raw task/accepted context, and the simplest credible short-task Requirements path. Use the existing P3 supplied-intent route as an assisted reference/control when useful, not as an unassisted baseline or a source of gold criteria for the short-task model. Distinguish known task-time evidence from evaluator-only expected obligations, labels, oracle receipts and scripted search sequences. Use sufficient and comparable inference envelopes, report any asymmetry, and distinguish completion from budget stops or execution failures.
- [ ] Separate interpretation quality (missed genuine obligations, invented mandatory requirements, optional/ambiguous handling and provenance) from investigation quality given the interpretation (discovery, semantic evidence sufficiency, supported/violated/unassessed results, justified owner action). Do not require exact wording or an identical arbitrary decomposition where several interpretations are valid; do require a grounded obligation and correct behavioral conclusion. A missing requirement is not silently removed from scoring; a correct label with irrelevant evidence is not a supported decision. A model reading an explicitly supplied acceptance list has not demonstrated intent extraction.

#### B. Improve one adaptive mechanism only where the evidence warrants it

- [ ] Explore a narrow way to derive and freeze explicit obligations, accepted preserved contracts and necessary implications from the original task and permitted task-time sources. Make optional suggestions and material ambiguity explicit. Prefer the existing adaptive session and typed result/intent mechanisms; a bounded intent declaration or an initial turn using only task/base-contract context is a candidate, not a mandated new service or second reviewer. Keep the supplied-intent path for existing callers. Do not require the owner to hand-write a checklist or answer routine follow-up questions.
- [ ] Separate intent sources from implementation assessment: preserve the original wording and provenance; do not let a candidate's diff, comments or implementation omissions redefine its own acceptance criteria. Accepted contracts require a real basis, not a claim that every existing behavior is immutable. Freeze intent before judging the candidate. If investigation uncovers genuinely new evidence about intent, distinguish it from an implementation finding and use an explicit versioned, grounded refinement rather than silently weakening the obligation set. Where the short text does not determine a material choice, retain the uncertainty and continue the independently assessable work; request owner input only when necessary for a consequential decision.
- [ ] Use deterministic mechanisms to help the model understand the situation and keep it accountable: pinned base/head, exact task/contract identity, authorized changed and unchanged source inventory, bounded read/search/diff, actual ordinary-check receipts, observed evidence ranges and identifiers, coverage and explicit failures/truncation, structured intent/result validation and durable partial findings. Existing tools should be the default. If a measured failure points to poor discovery, consider a focused deterministic navigation aid (e.g. changed-file symbols, references, direct dependencies, or relevant tests) rather than a second search engine or mandatory giant context dump. If a failure is interpretive, improve the grounding/prompt/intent seam instead. A deterministic reference validator establishes identity and visibility, not that a passage semantically proves a requirement; avoid pretending the runtime knows evaluator truth.
- [ ] Start with the simplest viable implementation and focused counterexamples; compare with the prior configuration on the same frozen inputs. Keep helpers only when they materially improve useful decisions, grounding, reliability or cost/context efficiency. A limited additional model/fixture comparison or ablation is warranted when it changes the conclusion. No mandatory pipeline of separate intent, fast, deep and judge agents; no broad indexing, graph, RAG or new platform without demonstrated need and a separate architectural decision.

#### C. Qualify complex tasks and real-project transfer

**Owner direction, 2026-11-29:** extend the next evaluation to genuinely complex tasks and nontrivial real repositories, not merely more variants of the 13-file fixture. Both short-task interpretation and real-project transfer are in the agreed research scope. This is a required practical qualification goal, not a separate architecture project or a production rollout.

**Existing evidence and its boundary.** [P3 live comparison](https://github.com/agent-teams-ai/task-verification/blob/07c85371325d595eefb5b109d4ce922dd24edde7/docs/experiments/d4-p3-live-comparison.md) covers three candidates of one small fixture family, one measured model, and a supplied requirement inventory. It demonstrated a cross-component finding but no detection advantage over ordinary OCR on those cases. [P2a scale measurements](https://github.com/agent-teams-ai/open-code-review/blob/5ca4fa044b44d0f2ae1f4f6a4d61a11493a73a06/docs/research/D4-P2A-ENGINEERING-QUALIFICATION.md#7-exclusion-complement-scaling) and the [scale receipt](https://github.com/agent-teams-ai/open-code-review/blob/5ca4fa044b44d0f2ae1f4f6a4d61a11493a73a06/docs/research/D4-P2A-SCALE-RECEIPT.json) exercised 101, 1,001 and 10,001 tracked files with only one authorized file and no inference. They measure inventory/exclusion/search mechanics, not LLM discovery, evidence quality or task completion on a broad real codebase.

- [ ] Treat task complexity and repository/context scale as independent dimensions. Include a short but semantically complex goal, a more detailed multi-obligation task, and a simpler goal in a large/noisy repository to expose navigation failures. Favor a compact set of discriminating cases over a full Cartesian matrix. Do not assume long text or a large diff is evidence of task complexity.
- [ ] Perform a bounded real-repository evaluation on at least one representative existing project with a nontrivial frozen task/change and realistic authorized repository scope (e.g. a historical task in Universal Agent Plugins, Agent Teams, Review Router or another suitable accessible project). Use isolated snapshots/worktrees, permitted code and approved provider access only; no production mutations, production secrets or unrestricted live service access. Choose the repository and exact task autonomously based on reproducibility and available independent behavioral evidence. Include a known correct control and an incomplete/incorrect implementation of a comparable task; a documented historical incomplete state or a controlled omission is acceptable if its origin and limitations are explicit. Reuse that project and fixture where possible instead of building several artificial projects.
- [ ] Pick scenarios where correctness depends on multiple files/modules or layers, including behavior outside the diff: for example lifecycle/update/recovery, persistence, cross-service contracts, error/cancellation paths, compatibility or isolation. Include at least one important obligation whose omission can survive the ordinary passing checks, and one case that requires an explicit missing-evidence or ambiguity result rather than speculation. Use the actual task wording and contemporaneous accepted contracts, not a hindsight answer key. Avoid giving the investigator a hand-selected list of decisive files. Keep independently established expected behavior and targeted oracle checks outside all compared model inputs. Freeze expectations before seeing results; use reproducible targeted behavioral tests/receipts where available, with unresolved ground truth marked unverified rather than guessed.
- [ ] Compare the same adaptive Requirements mechanism and ordinary OCR on comparable task context and adequate investigation budgets. Preserve each native report and distinguish completed investigation from cap/error/partial. Evaluate per-obligation missed functionality, invented mandatory obligations, unsupported satisfaction/violation, evidence strength, multi-hop discovery, preservation of existing behavior, justified uncertainty, and correct actionable next steps. A correct control must not be made incomplete by optional suggestions or unrelated speculative defects. Include at least a representative subset on a second compatible model family where feasible to distinguish method from model; if compatibility or resources prevent that, document the actual limitation. Do not silently favor our mechanism through extra answer hints or starved baseline resources.
- [ ] Measure engineering scalability and semantic quality separately on realistic broad authorization: preparation and initial prompt size, peak/context accumulation, read/search breadth and latency, truncation and recovery, actual requests/repeated input tokens, output/reasoning, wall time, cost, partial results and retained evidence. The current implementation lists authorized paths in its initial message; inspect whether large inventories themselves become material prompt cost. A narrow-allowlist synthetic timing test cannot qualify the broad-context case. Preserve source boundaries; if the investigation cannot establish completion under the chosen budget, report that, including why.
- [ ] Use measured failures to choose targeted deterministic improvements: e.g. compact/lazy inventory or scoped navigation, symbol/reference/dependency/test discovery, receipt/contract lookup, evidence coverage checks, deduplication or context compression. Prefer existing OCR/Git/tool mechanisms and minimal justified adapters. Compare a targeted improvement against the same frozen case/configuration, record quality and context/cost effects, and keep it only if useful. Do not prescribe a new indexing platform, graph, RAG, second loop or heavyweight infrastructure before the evidence justifies it.

The completion package must distinguish: controlled small-project results, complex-task results, real-repository transfer, and engineering scale receipts. Publish the exact test set, comparable inputs, candidate/task revisions, meaningful counts/measurements, failure examples, remaining limitations and a practical recommendation. A small purposeful sample is not a population accuracy estimate. Do not represent a large repository's file count, green CI or a scripted provider as proof of semantic quality. Do not omit the real-project evaluation solely because the toy fixture succeeds.

#### D. Investigate and selectively adapt competitor mechanisms

**Owner direction, 2026-11-29:** investigate the following mechanisms and compare their actual benefit to the current prototype, especially for a model's awareness of the task's current status and ability to locate missing evidence. Treat them as ranked hypotheses to test, not eight mandatory new subsystems. Use the existing OCR adaptive task, source tools, typed findings/intent and shared loop. Prefer independent implementations of useful ideas and narrow adapters; check licenses before importing code (the inspected non-enterprise Kodus source is AGPL-3.0).

Read the [pinned competitor comparison](https://github.com/agent-teams-ai/engineering-research/blob/9862b19be1863e219b363cce3183f5236ea608fd/docs/studies/task-verification-handoff-2026-11-22.md#competitor-mechanisms-and-the-reuse-decision), [critical architecture/evidence audit](https://github.com/agent-teams-ai/engineering-research/blob/fa207e0111cea294378c57a0561ee4bb15591166/docs/studies/task-verification-critical-architecture-and-evidence-audit-2026-11-13.md) and [existing five-option comparison](https://github.com/agent-teams-ai/engineering-research/blob/fa207e0111cea294378c57a0561ee4bb15591166/docs/studies/task-verification-five-practical-options-2026-11-11.md). They describe inspected source/workflows, not a head-to-head competitor accuracy benchmark. Recheck relevant upstream code and present OCR head as needed before adapting anything.

| Candidate mechanism and donor | Smallest adaptation to investigate | Estimated incremental implementation / test LOC |
| --- | --- | ---: |
| **Short-task intent** — [Kodus business-rules skill](https://github.com/kodustech/kodus-ai/blob/185b43bf87cd0fe36de338275b11f9779b56c5cb/libs/agents/skills/business-rules-validation/SKILL.md), [Qodo Spec Agent](https://docs.qodo.ai/code-review/view-requirement-gaps-in-findings) | Derive and freeze an intent record inside the existing bounded session, with task/contract provenance, explicit vs necessary implied obligations, optionality and ambiguity. Preserve supplied-intent callers; no evaluator checklist in the unassisted path. | 250–450 / 200–400 |
| **Compact live investigation state** — [ARTEX graph overview and stagnation logic](https://github.com/BaaRai/ARTEX/blob/565f448b58c76fd7b51d0b864854db4a7fddc98d/agent/tools.go#L475-L730) | Deterministic bounded projection of existing intent, per-obligation provisional findings/status, unresolved questions, useful evidence IDs, reads/searches including truncation/refusal, remaining allowance. Make it available on demand or at useful points, including after compression; compare injection frequency/size and avoid repeating the entire ledger each turn. State derives from admitted facts, not a model's invented completion percentage. | 100–200 / 80–150 |
| **Task/session context** — [Qodo coding-session context](https://github.com/qodo-ai/qodo-skills/blob/20f9ba53696889dd05fd4c8ba53dd3fbef6809bb/packages/qodo/skills/qodo-review/references/review-turn-context.md) | Versioned task, accepted user decisions/non-goals, linked allowed contracts, actual recent changes/checks, unknowns. Keep source/author claims distinct from trusted observations; don't send the whole chat or treat a link as fetched content. Reuse already provided consumer context, no Agent Teams transcript integration in this estimate. | 100–200 / 80–150 |
| **Multiple evidence references per conclusion** — [ARTEX goal evidence](https://github.com/BaaRai/ARTEX/blob/565f448b58c76fd7b51d0b864854db4a7fddc98d/agent/tools.go#L1386-L1408), [current OCR finding validator](https://github.com/agent-teams-ai/open-code-review/blob/5ca4fa044b44d0f2ae1f4f6a4d61a11493a73a06/internal/requirementstask/findings.go) | Replace/extend the single primary observation with a small bounded set of individually validated same-run evidence references; support a cross-component chain, preserve backward compatibility and side/revision identity, deduplicate references. Separate recorded claim from proof; do not equate valid citations with semantic entailment. | 150–300 / 150–250 |
| **Compact source navigation** — [Kodus gap-check](https://github.com/kodustech/kodus-ai/blob/185b43bf87cd0fe36de338275b11f9779b56c5cb/libs/agents/business-validation/judge/gap-check.ts), [Context Gateway V4](https://github.com/777genius/review-router/blob/5e07138c92e253dbe1c0dc3f938b9fb5334525b1/src/context-gateway/filesystem-context-gateway-v4.ts) | Replace giant initial path listings where measured costly with bounded directory/path/symbol hints and scoped/lazy discovery using native Git tools. Prioritize entrypoints, callers, relevant tests and unchanged code without hard-excluding the decisive witness. Track truncation and recover with narrower queries. No full cross-language graph/index or RAG platform. | 200–400 / 150–300 |
| **Targeted gap/counterevidence investigation** — [Kodus gap-check](https://github.com/kodustech/kodus-ai/blob/185b43bf87cd0fe36de338275b11f9779b56c5cb/libs/agents/business-validation/judge/gap-check.ts) | Expose the unresolved obligation/required missing link inside the same adaptive loop; seek decisive positive and negative evidence, including an unchanged caller or alternative implementation. Repeated unsuccessful directions inform narrowing or honest uncertainty. Do not create a mandatory critic or adopt negative-claim retraction as positive proof. | 80–150 / 60–120 |
| **Use existing CI/E2E evidence; selective behavioral probes** — [CodeRabbit Verify outcomes](https://docs.coderabbit.ai/verify/results), [Agentless reranking](https://github.com/OpenAutoCoder/Agentless/blob/5ce5888b9f149beaace393957a55ea8ee46c9f71/agentless/repair/rerank.py) | First admit already available trusted version-bound receipts and explicit requirement-to-check applicability/coverage. Use deterministic decisions only when the declared oracle is sufficient; missing/skipped/setup-failed checks are not positive or behavioral failure. Consider a targeted reproducible probe only if it resolves a concrete uncertainty, using existing isolated authorized runners. No arbitrary shell in the reviewer, automatic test oracle or new CI service. | 250–450 / 200–400 |
| **Focused recheck after correction** — [Qodo review workflow](https://github.com/qodo-ai/qodo-skills/blob/20f9ba53696889dd05fd4c8ba53dd3fbef6809bb/packages/qodo/skills/qodo-review/SKILL.md), [Greploop](https://github.com/greptileai/skills/blob/59e79eca306a09321ff40d6a3045c98967568b78/skills/greploop/SKILL.md) | Reuse evidence only with a proven matching basis/unchanged dependency coverage; re-evaluate affected obligations on the new head and retain unresolved items. Stop based on evidence and allowance, not empty review comments, arbitrary confidence or an unbounded fix loop. | 200–400 / 150–300 |

Estimates are order-of-magnitude scoped Go/prompt and regression-test deltas, not validated delivery commitments or quotas. The first four sum to roughly **600–1,150 implementation + 510–950 test LOC** before overlap/reuse, external integrations and corpus work excluded. Prioritize intent, compact state, context and multi-evidence where justified; investigate navigation early on big repositories. Hassan may reorder, combine, simplify or reject these hypotheses based on measurements. Existing mechanisms (typed statuses, evidence binding, incremental findings, budget reserve, native search/loop, result projection) must not be rebuilt. Preserve necessary engineering guarantees; reduce net complexity rather than optimizing an arbitrary LOC limit.

#### E. Maintain a reproducible before/after corpus and progress record

**Owner direction:** build a growing collection of many reproducible examples, including real tasks in large projects, to show exactly how the engine improves over time. Keep it in the existing task-verification research repository with the current fixture, manifests, launcher, scorer and receipt conventions. A lightweight case manifest and versioned result table are sufficient; no new benchmark service, dashboard or permanent exhaustive model × case × mechanism matrix.

- [ ] **Corpus breadth and growth.** Start with a representative small batch and grow toward an initial reference corpus of roughly **20–30 distinct task/candidate cases**, with a substantial real-project subset (suggested 10–15 cases across at least two representative existing repositories, including broad large-project context). These are planning targets, not an inflexible spending or test-count gate; Hassan chooses exact size and mix, explains material deviations, and expands only where useful. Include genuinely different tasks/failure mechanisms, not many paraphrases of one defect counted as independent examples. Cover short and detailed goals, complete controls, missing/partial features, multi-component wiring, unchanged-source witnesses, misleading green checks, lifecycle/recovery, ambiguous or optional scope, false-positive traps, unavailable evidence and realistic budget/truncation stops. Record real historical cases separately from controlled omissions/synthetic fixtures. Preserve original task text and accepted task-time context; don't retrofit requirements from a later fix.
- [ ] **Reproducible case record.** For each stable case ID record repository and pinned base/head/task/context identities, authorized source scope, setup/build and ordinary check commands or version-bound receipts, independent expected behavior and resolving oracle/targeted check, uncertainty/limitations, category, and expected owner action or admissible alternatives. Gold expectations, oracle-only code/labels and scoring stay separate from model-visible input. Use permitted public or explicitly approved code/sources, isolated worktrees, redacted artifacts and approved providers. Never modify production or expose credentials. Preserve old case versions when an oracle is corrected; don't silently change the answer key to fit an output. Reproduction scripts should rebuild or fetch the pinned inputs and verify identities, not depend on one developer's absolute paths. A reproducible model experiment means repeatable setup, provenance and scoring, not identical sampled LLM prose.
- [ ] **Baseline before changes.** Pin the current engine [OCR 5ca4fa0](https://github.com/agent-teams-ai/open-code-review/commit/5ca4fa044b44d0f2ae1f4f6a4d61a11493a73a06) or document the precise newer pre-change revision. Preserve P3/P4 unchanged. For new raw-task cases current OCR cannot accept raw text without an inventory; record that capability gap as such (not zero accuracy). Establish the simplest viable raw-task version as the paired BEFORE reference for subsequent helpers. Ordinary OCR + existing checks receives equivalent task-time context; supplied-intent Requirements is a separately labelled diagnostic reference when useful. For a new mechanism freeze the case set, model/provider/snapshot where available, reasoning, tool/prompt configuration, adequate comparable bounds and scoring before dispatch. Record first attempts including failures.
- [ ] **Paired experiments and attribution.** Compare BEFORE and AFTER on the same pinned cases and materially comparable inference envelope, change one mechanism or a small coherent change set, and use an ablation (disable the helper) on affected representative cases when interactions obscure the gain. Separate model changes, task interpretation, context retrieval, evidence quality and final decision from changes to budget. Repeat ambiguous/high-variance cases selectively, record all trials, and use a small separately frozen not-used-for-tuning subset with new real tasks/variants to check transfer. Label known/public development cases and held-out cases accurately. Don't claim a higher score from deleting inconvenient cases, repeating until success, widening only the improved run's budget or using evaluator truth in prompts. The held-out outcome stays separate if later used for development.
- [ ] **Progress report, not just PASS.** For each engine/configuration and mechanism publish a compact paired table with raw counts/denominators: valid supported completion, correct required corrections, missed genuine obligations, invented mandatory scope, unsupported satisfaction/violation, justified uncertainty/missing evidence, semantic adequacy of cited evidence, correct next actions, and operational completion vs partial/failure. Also report actual requests and repeats, input/output/reasoning tokens, initial/peak context, read/search activity, latency, provider-reported cost, preparation effort and measured implementation/test LOC. Show changes in those metrics and concrete improved/regressed/unchanged case examples with linked raw native reports, admitted observations and scoring evidence. Do not manufacture human-reader feedback or time savings. Keep model/fixture/real-project subsets and independent task count visible; small purposeful samples do not establish population accuracy.
- [ ] **Retention criterion.** Implement only a helper whose observed benefits justify complexity, reliability and cost trade-offs. Keep failed/no-benefit experiments and reasons for rejecting the idea. Run deterministic boundary regressions and focused live E2E before retaining changes; rerun the shared reference cases on meaningful engine versions to detect regressions. Broader live regression can run in batches, with focused comparisons during development and a representative stable suite at milestones. Keep the plan and result index up to date autonomously and deliver a consolidated recommendation with measured benefit, limitations and remaining useful work.

#### G. P5 result — what the corpus starts from

Measured 2026-11-29 at OCR `e9aff150b70743142d742060932d3c15460f5e01`; full record in the [P5 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p5-autonomous-and-real-project.md) and `d4/p5/` (harness, tasks, oracle, freeze, receipts).

- **Autonomous interpretation works.** Ten runs; every run that reached a verdict declared from the owner sentence only (7 declarations in the final set, one with a revision), all accepted by the mechanical provenance checks (verbatim owner quote, base-side citation for `preserved_contract`, current-run citation for `implied`), no evaluator inventory in any input. The one attempt that spent 16 requests without declaring is recorded as a budget failure.
- **Discovery is adequate for behaviour, thin for values.** On `review-router` (913 tracked files, 446 authorized) the runs found the three modules the fix touches in 8–12 reads, but never read the fallback the omission removed, because no obligation asked what the *reported fact* must contain.
- **The real omission defeated it.** `3439b317` — the merged fix with the `priorResolutionFact` normalisation reverted (owner test 13/14, no new failure among the 11 pre-existing environment failures) — was judged fully supported at 12 requests and, in an earlier batch, ambiguous at 16. More budget raised confidence, not coverage.
- **Correct fixture work stands.** S1 clean control, S2 startup re-arm, S3 cross-component defect in an unchanged file: all matched the frozen oracle; ordinary review also found both S2/S3 defects but produced no requirement-level verdict, and on the real omission neither method found the defect.
- **Budget is the binding constraint.** The correct real head needed 19 requests; one earlier attempt declared nothing in 16. Fixture runs finish in 7–10.
- **Spending stopped for an external reason.** The provider's *workspace* budget (USD 10.02 of 10.00, `resets_at: null`) refused further requests while the key still reported USD 8.17 remaining. A key limit plus a per-run dollar reservation is not an enforceable ceiling; only the provider-side workspace budget is. Total for the phase USD 0.95832911 by key-usage delta, USD 0.96832730 by receipts with USD 0.00999819 unexplained (recorded, not assigned). No further paid work until the owner raises that budget.

**Next, and narrowest first.** (1) One bounded experiment on the value-shape hypothesis: when the task concerns a reported artefact, the obligation must name the artefact's required shape, sourced from base contracts; keep it only if S1, the real good head and the omission all land correctly on the same frozen inputs. (2) Enter the omission and the fixture cases into the reproducible corpus of §E with their pinned identities and oracle. (3) Do not add navigation aids on this evidence: the file was found and the question was missing.

**Known policy debt introduced by the new engineering boundary.** The P5 seam predates the 400-line rule and its `internal/requirementstask/derive.go` is 469 physical lines, which the rule now prohibits. The split (declaration, provenance validation, revision merge) plus the scoped line-count guard, and the five pre-existing over-limit files named in the policy, are the next engineering milestone — deliberately kept out of the research commit so the measured behaviour stays attributable.

#### H. P7 result — validated corpus, reproduced failure, frozen comparison

Measured 2026-11-29/30 at OCR `54ba6ce` (`4835028` + a CI fix); full record in the [P7 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p7-independent-validation-and-frozen-comparison.md) and `d4/corpus/`, `d4/p7/`.

- **Architecture qualification holds, and one P6 claim did not.** All owned Go files are within the 400-line rule, the guard runs inside `go test`, build/vet/gofmt/tests/race pass, and P6/P7 add no shared-upstream touchpoint (27 owned files, +2,593/−2,144). But P6's CI was **failing** at its own head: the split left `import ()` in `tools_util.go`, which `gofmt -s` rewrites, so `make check` + `git diff --exit-code` failed. Fixed in `54ba6ce`.
- **Corpus integrity required repair, not trust.** The P6 registry could not support "4 qualified cases": pending digests, abbreviated commits, no oracle paths, commands, scopes or executions, and runs mixed with cases. It is now `d4.corpus/v2` with 7 qualified cases (3 correct controls, 4 incomplete, 4 real-project), enforced by `d4/corpus/validate.mjs`. Repeated runs, alternate access conditions and failed attempts are executions/attempts on a case, never new cases. Two new pairs were added because an independent owner-authored oracle already existed; nothing weaker was registered.
- **The P5 failure is confirmed, with its label checked rather than assumed.** Good head 14/14, omission 13/14 with the frozen oracle (13/14 is unreachable by running the omission alone: it deletes its own test, so `jest` says *no tests found*). The run declared obligations about *whether* to report and *which mode* to use; none asked what values the published fact must carry, which is why no read targeted the fallback. `TASK_INTERPRETATION` stands; source discovery, unavailable evidence and a contradictory verdict are excluded by the same record.
- **Held-back generalization case frozen.** A second real output-contract omission (`06941586`, the `755a6443` fix with two `src` hunks reverted) fails exactly 3 of 108 owner tests while its base is green at 106/106. Its task sentence names neither the layer, the field nor the property, and no wording from it entered the P6 prompt.
- **Provider access is unchanged.** Workspace budget USD 10.031942044 of 10.00, `reset_interval: null`, `resets_at: null`; key allowance USD 8.16 is not authoritative. The P5 reconciliation gap (USD 0.00999819) is this provider-billed spend made after the receipt tally. No paid call was made, no key/account/provider change was attempted.
- **Next decision:** stop expanding until the allowance is legitimately restored, then run exactly the frozen batch in `d4/p7/design.json` and reproduce the BEFORE measurements on the same inputs before any AFTER claim. Do not build a deterministic contract-discovery aid: the evidence says the contract was reachable and the question was missing.

#### I. P8 result — provenance corrected, comparison untouched, measurement still absent

Measured 2026-11-30 at OCR `f504f01`; full record in the [P8 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p8-provenance-integrity.md) and `d4/p8/`.

- **The defect was systematic.** Every frozen P5 result document was scanned: 9 of 9 `preserved_contract` citations name a blob (`git cat-file -t`) and 0 name a commit. The rendered string said `base revision <blob> at <path>` and never carried `Identity.Base`. The decisive case is `RR-omit-B`/`R3`: cited `fabd8d2c…` (blob), candidate base `f69e348a…`.
- **It was metadata, not a verdict.** `R3` was decided from two head-side findings; the base-side citation only explains why the obligation exists. Requirement statuses derive from accepted findings bound to the candidate digest, path, side and revision map. P7's `TASK_INTERPRETATION` label therefore stands, and the frozen documents were left verbatim — reported, not repaired.
- **The correction is a gate, not a string fix.** An observation and a finding now record the pinned commit beside the content object, and a citation is accepted only when the side resolves to the pinned commit, that object is a commit, the path resolves to the cited object at that commit, and the cited object is a blob. Missing evidence (`ErrSourceUnavailable`), misattribution (`ErrSourceMisattributed`) and a failed Git read stay three different outcomes. 9 tests / 6 subtests cover base, head, blob-as-revision, tree-as-revision, unrelated commit, wrong path, prefix-related path, wrong side, absent commit, corrupt object, cross-run citation, unusual paths, deleted source and a rebound finding. CI at `f504f01` passed (run 46473171543), as did all nine native E2E cases once their frozen inputs were supplied.
- **Comparability survived.** Option A: BEFORE `e9aff15` and AFTER `54ba6ce` stand; `requirements_intent.md` is byte-identical between `54ba6ce` and `f504f01`, so the correction cannot change what the model is told, and a future run launches from the pinned AFTER, never the branch tip.
- **The corpus was re-executed, not re-quoted.** 7 qualified, 0 candidate, 3 correct controls, 4 incomplete, 4 real-project; every commit verified and both held-back oracles reproduced exactly (108/108 control, 3 failed/105 passed omission). No case was added: no new independent oracle was economically available under the access block, and a schema-valid case without truth would lower the corpus.
- **P8 adds no paid evidence and does not weaken the gate.** The workspace budget could not be re-read (no credential in this session, no account-status mechanism on disk), so it is treated as unchanged and blocking: zero requests, zero tokens, zero cost, no key/account/provider change.
- **Next decision, unchanged and narrow:** the owner restores or confirms the workspace budget; then reproduce the BEFORE measurements on the same inputs and run the frozen eight-run batch. Do not build contract-discovery machinery, and grow the corpus only through cases with an independent oracle — ambiguity and unavailable-evidence cases are the largest gaps.

#### J. P9 result — preflight complete, dispatch blocked, frozen batch still unmeasured

Recorded 2026-11-30 at OCR `f504f01` / research `3dc271d`; see `d4/p9/status.json` and the [P9 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p9-frozen-comparison-preflight.md).

- **Blocked on access, not on preparation.** `OPENROUTER_API_KEY` is unset and there is no credential-free route to workspace metadata, so P9 made **zero** metadata reads and **zero** inference requests: the workspace state is unknown, the last authoritative reading stays history, and nothing was charged. No key, account, provider or endpoint was touched.
- **Both arms are executable, and the variable is provable.** `e9aff15` and `54ba6ce` build from clean worktrees; the prompt is embedded, and the probe is unambiguous — the P6 sentence occurs **0** times in the BEFORE binary, **0** in the historical P5 binary and **1** time in the AFTER binary, while a control string occurs 8 times in all three. No safety defect makes either arm unsafe, the P8 fix is metadata-only, and one external wrapper covers both arms, so Option A stands.
- **The frozen batch is under-specified in three places.** `planned_runs: 8` against 7 named primary cases (P9-D1), no sequencing policy (P9-D2), no named raw-retention/hash-before-scoring field (P9-D3). They must be frozen in a versioned amendment before dispatch; `d4/p7/design.json` was not edited and the eighth run was **not** invented.
- **The historical BEFORE binary is not a clean `e9aff15` build.** `ocr-p5.exe` stamps `v0.0.0-20261129185129-5ca4fa044b44+dirty` and contains `declare_intent`, `intent_not_declared` and `revision_reason`, none of which exist at `5ca4fa0`; its mtime matches the `e9aff15` commit. Content is the P5 work built before that commit existed, so BEFORE is attributable by symbol evidence, not hash — and must be re-measured with a clean, hashed binary.
- **The wrapper is gone.** The P5 loopback proxy that enforced per-request ceilings and per-run allowance is not in the workspace; an equivalent must be re-qualified against a fake upstream and hashed before it protects the batch. Comparing a new wrapper's AFTER with the old wrapper's BEFORE would be a mismatched-protection result.
- **Budget refitted from evidence.** 118 observed forwarded requests: max single request USD 0.0369, max run USD 0.0926. Reservation **USD 1.50** (8 × max run × 2) with a **USD 0.15 per-run hard stop**, because the all-maximum bound is **USD 7.09** and an average-based ceiling is not a ceiling.
- **No decision is made, and none can be.** The keep/revert/investigate recommendation requires measured outputs. The provisional state is to hold the P6 guidance frozen and unqualified until the batch runs; do not add a deterministic contract-discovery aid on the strength of the P5 failure alone.

#### F. Deliver the practical answer, not another preparation phase

- [ ] Qualify the actual short-text entry point end to end: no pre-supplied expected requirement inventory in the primary path, real adaptive tools, provenance/coverage and budget/failure behavior, retained native results and independently checked expectations. Assess ordinary OCR's actual output and stop reason on equivalent task context; do not require it to emit the new schema. Compare useful next actions, unsupported satisfaction/violation, missed genuine obligations, ambiguity handling, false positives, request/token/context/latency and real cost, and implementation complexity. Retain the original P3 comparison unchanged; document experimental limits, including the small sample and any known fixture familiarity. Cover the complex-task and real-repository transfer checks in section C, the selective mechanism research in section D, and the reproducible paired comparisons in section E, including a representative second-model comparison where feasible. Do not turn model breadth into an exhaustive release matrix.
- [ ] Present one compact recommendation with concrete failure examples, improvements that measurably helped, remaining unknowns and next suggested adoption step. Keep owner output concise: actionable mandatory corrections, what is supported, specific missing evidence or consequential ambiguities, and source links; put lengthy evidence and coverage details behind the report rather than dumping all reasoning. No production adoption or merge in this research assignment.

**P4 disposition and technical feedback.** The owner declines the personal six-packet exercise and asks for an AI-assisted technical reading instead. The already-read packets suggest a clearer basis for task completion on the clean control, and equally actionable defect corrections on the two faulty candidates; this is a qualitative AI-assisted review, not blinded independent human evidence or measured owner time savings. Preserve the frozen P4 study and mark human-reader value unmeasured/declined. Proceed with the next work rather than waiting for a template response. The prior review also identified the offline-smoke cost included in P4's reconciliation as a documentation/accounting ambiguity: clarify actual provider charges versus fake-upstream accounting, and keep a conservative verified finite spending envelope for future paid work. The observed billing/list-price discrepancy means a list-price reservation alone is not a provider-hard monetary guarantee.

**Completed readiness history.** The previous P3-P0.1 source-review checklist remains preserved at [73cbcd5](https://github.com/agent-teams-ai/task-verification/blob/73cbcd5880eb3a0c222a5e0fe2d3414a8de225ff/synthetic/plans/D4-ADAPTIVE-OCR-QUALIFICATION.md#remaining-readiness-work-one-coherent-delivery) and the subsequent [readiness corrections report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p3-readiness-corrections.md). The measured P3 run demonstrates the live path, delivered task and supplied intent, unchanged-source access and bounded investigation. Do not treat those historical checklist items as unstarted tasks. Preserve the billing limitation and address any newly reproduced defect within the current scope.

### Experiment execution policy and spending autonomy

**Proceed autonomously with short-task evaluation, complex-task/real-project qualification and justified focused improvements.** No additional owner approval cycle is required for routine model/provider/settings/budget decisions, model metadata checks, necessary compatibility probes or bounded paid experiments within this research assignment, using approved credential/account access. Do not obtain credentials through unapproved means.

- The completed P3 feasibility comparison used S1/S2/S3 through Requirements Investigation and **ordinary OCR Review without --analysis**, plus ordinary checks. Preserve its frozen outputs; select the next short-task and complex real-project cases as described above. S7 remains a published stress case, not an unseen holdout.
- Select a sensible available model/endpoint/reasoning configuration and sufficient request/output/context budget. GPT-5.2 with medium reasoning through OpenRouter was the prior candidate, not a requirement. Choose a reasonable spending envelope independently; USD 11, 13 and 14 are historical proposals, not owner-imposed caps or automatic spend entitlements. Set and enforce an explicit finite aggregate ceiling before execution, including compatibility probes and paid auxiliary/follow-up calls; document actual spend and residual liability. No per-adjustment owner approval within the agreed scope. The 8-request card's USD 10.671360 is conditional on its pricing/token assumptions; at the same assumptions ten requests per run scale to USD 13.339200, not USD 12.730368. Recompute against the selected route, current pricing and final admitted bounds.
- Freeze exact candidate/source/task identities, model/settings, baseline context, selection/scoring rules and limits before each formal comparison; record differences and fairness limitations. Keep evaluator-only answers, scripted search sequences and oracle material out of both paths. Model metadata listing is not proof of inference/tool compatibility. Include any required live compatibility probe in the chosen budget and preserve it separately from measured cases.
- Let the model investigate independently. Do not silently replay a failed formal case, raise its cap retrospectively, cherry-pick results or tune prompts after seeing answers. A new justified follow-up is a separately identified frozen configuration, not a replacement for the original result. Partial/uncertain outcomes are valid when honestly reported; distinguish protocol/admission failures and insufficient evidence from substantive violations.
- Evaluate actionability (correct correction, evidence request or justified completion), false satisfaction/violations, missed required behavior, source/evidence accuracy, autonomous cross-component discovery, and any benefit over ordinary Review plus checks. Also report measured requests, tokens, cost, latency, owner/evaluator effort and limitations. Keep ordinary-review silence distinct from proof of completion. Fix the assessment record before joining oracle truth; where an evaluator already knows the fixture truth, disclose that limitation rather than claim blindness. Separate tests of supplied requirements from tests of genuine task understanding.
- Keep the result advisory. After the first comparison, investigate and correct material weaknesses within the selected architecture, using focused experiments where they can change the conclusion. Stop when evidence supports a practical recommendation or a concrete remaining limitation is established. Do not turn the assignment into an open-ended infrastructure project.

### Completion and collaboration

- [x] Publish P3 readiness corrections and complete the bounded live feasibility comparison; original evidence remains frozen.
- [x] Prepare and verify P4 reader packets; human responses are not collected and no human-reader benefit is established.
- [ ] Complete the short-task and complex-task/real-repository work above through live comparison, a growing reproducible corpus, selective competitor-inspired improvements with paired BEFORE/AFTER evidence, and one consolidated recommendation. Apply the owned-module architecture and file-size policy, add the scoped guard and demonstrate upstream compatibility as described above. Update experiment parameters and evidence in their existing owning documents; do not create another master plan.
- [ ] Update the active section of this plan at meaningful milestones with current status, next task, accepted decisions, remaining limitations and links to pinned evidence. Update the overarching [engineering-research handoff](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/studies/task-verification-handoff-2026-11-22.md) only when direction, interpretation or adoption decisions materially change; avoid duplicating detailed logs.

Hassan owns routine implementation, critical review, regressions, E2E, ordinary model/settings/budget changes and plan maintenance. Push separately reviewable commits regularly in the existing research branch and cumulative OCR Draft PR. No need to ask permission after each fix, test, preflight or routine experiment adjustment. Keep this plan as the single active operational record; use the execution card for technical parameters and the historical reports for evidence. Short Discord updates should link here and to the meaningful milestone result.

Escalate only genuinely fundamental project-level decisions, such as replacing the selected architectural direction, materially expanding the project's purpose beyond this research, or adopting it in production; report an actual credential/access or external restriction if it prevents execution. **No production integration, production deployment, automatic acceptance, or merge of PR #15 is authorized by this plan.** Keep existing branches and evidence intact.

---

# Historical D4 architecture proposal — preserved reference

The following original proposal is preserved for design rationale, earlier estimates, anchors and reproducibility. Its status, budget figures, next steps and approval gates are historical, not a second active task list. The exact original is also available at [2210213](https://github.com/agent-teams-ai/task-verification/blob/2210213bf52a5c8f16fa89c1a60c5577b71b79b9/synthetic/plans/D4-ADAPTIVE-OCR-QUALIFICATION.md). Where it conflicts with the active plan above, follow the active plan. Do not rewrite frozen experimental evidence.

# D4-P0.1 — Adaptive native OCR requirements investigator: final decision package

**Status: `D4_P0_FINAL_PLAN_READY — AWAITING_ILIYA_DECISION`**

This document supersedes D4-P0 in place; it is the only D4 architecture proposal. Nothing here is
implemented, dispatched, paid for or authorized. It is an independent assessment of the 2026-11-26 owner
direction, not a defence of it.

| | |
| --- | --- |
| Branch | `exp/synthetic-live-pilot-01` (research only) |
| Base commit | `349c034770636682cd7a34969c60b035eca2a483` |
| OCR source examined | `agent-teams-ai/open-code-review` @ `8a70944f567beba9ffc12d1153e33ef5fd60967d` |
| M2 PR #2 | `996cdcb002f898a5b73ce8f9ce7931e6299b14e4`, draft, untouched |
| D3 raw outputs | unmodified; one bookkeeping residue recorded in Appendix A |
| Paid inference in this phase | none |
| New spend authorization | none. D3's USD 0.36696625 is **not** an allowance (see §4.6) |
| Reader | Iliya |

---

## 0. Decision card

### 0.1 Selected mechanism, and the smallest credible fallback

**Selected: Option A — one adaptive native task** in a new `internal/requirementstask`, reusing
`internal/llmloop` unchanged, `internal/tool` providers directly, `internal/gitcmd`, `internal/session`
and prompts embedded in the new package. Verified feasible from source (§2). **Smallest credible
fallback: Option B — a fixed two-pass adapter** on the already-qualified `@agent-teams/account-gateway/llm`
single-request client (250–450 new lines, 2 requests per case, no multi-hop). Switch condition is
numerical (§2.5), not a preference.

### 0.2 D4-P1 scope (offline only, one tiny sample)

Prove eight things against a fake provider, real git and the real loop: registration; `llmloop.Task`
invocation; authorized source reading; immutable candidate identity; one finding persisted before the
next request; `partial` after a request-limit stop; no change to `ocr review` / `ocr review --analysis`
behaviour; shared delta ≤ 3 lines. No fixture project, no semantic evaluation, no spend. GO/STOP in §3.3.

### 0.3 P1 files and size

8 new Go files + 3 embedded prompt files (~880–1,180 lines) + 5 new test files (~560–750 lines) + **1 shared line** in
`cmd/opencodereview/root.go` `init()`. No `go.mod` change (`jsonschema-go v0.4.3` is already a direct
dependency). Full list in §3.2.

### 0.4 Conditional P2 / P3 scope

- **P2** (only on P1 GO): typed `ocr.requirements/v1` contract, intent record, incremental findings,
  coverage arithmetic, and the `quota-service` fixture with an independently qualified oracle.
- **P3** (only on P2 GO **and** a separate live authorization): 4 live cases, 5 requests each, USD 0.90
  worst case. One OCR comparator case only if its own USD 0.46 block is granted.

### 0.5 Fixture choice

`quota-service` — one purpose-built workflow/budget service, seven frozen scenarios of which **S7 is held
out of prompt tuning entirely**. A second fixture (`plugin-cli`) is **not** proposed; it has a measured
trigger (§12.2) and a measured cost.

### 0.6 Worst-case live budget

**USD 0.90** requested for 4 adaptive cases × USD 0.22, each 5 requests at 24,576 B input and 2,560
output tokens, 12 min per case. Expected actual **USD 0.15–0.28**. OCR comparator is a **separate**
USD 0.46 request, not inside the 0.90. The D4-P0 pairing of "5 cases × USD 0.20 within USD 0.90" is
arithmetically impossible and is withdrawn (§4.5).

### 0.7 OCR baseline accounting

No D3 OCR observation is reusable — the D3 OCR stage ended `BLOCKED`, so its finding set is *unobserved*,
not empty. A live OCR comparator on any realistic candidate costs **at least USD 0.306** structurally
(8 requests × 24,640 input tokens) and **USD 0.46** at the observed 12-request shape, because OCR's minimum
request width is ~19.6 KB of fixed prompt regardless of fixture size. It is therefore a separate
authorization, and if it is not granted the report **cannot claim** incremental value over ordinary OCR.

### 0.8 Owner decisions requested

1. **Scope** — approve P1 as specified in §3, or require Option B first.
2. **Budget** — authorize **USD 0.90** (4 cases, 5 requests, USD 0.22 each) as a *new, standalone* live
   ceiling; D3's remainder is not reused. Or state a different number and the code-halving consequence.
3. **OCR baseline** — separately authorize **USD 0.46** for one OCR comparator case, or accept a report
   with **no OCR column** and the limitation in §5.6.
4. **Transport** — confirm which credential/transport may run the adaptive cases. `--analysis` is barred
   from `--reviewrouter-managed` (verified), so the adaptive command cannot ride the managed channel
   without new integration; a plain provider key with its own cap is the alternative.
5. **Bookkeeping** — accept the D3 index residue in Appendix A as documented-and-closed.

### 0.9 Key uncertainties and stop conditions

Uncertain: whether 4 investigation rounds suffice for a cross-component obligation; whether a 24,576-byte
request carries enough context for turn 5; whether the owner reads typed criteria faster than D3's
Markdown brief; whether 4.4 bytes/token holds for this prompt shape (D3's ratio, not a tokenizer
guarantee). Stop conditions: unsupported `satisfied` on a mandatory requirement; partial reported as
`completed`; ordinary-OCR regression; > 100 shared-file lines or any edit to `llmloop`/`behaviortask`/
`tool`; no decision difference from checks/OCR on the multi-hop case.

---

## 1. What the source actually says: ten corrections to D4-P0

Every item is a claim in D4-P0 that inspection at `8a70944f` contradicts or sharpens. "Effect" states the
consequence for the architecture decision, not just for wording.

| # | D4-P0 claim | Verified source | Effect |
| --- | --- | --- | --- |
| C1 | The per-run token budget is a `llmloop.Task` field (`§2.1`, `§7` "New: MaxTokensBudget") | `Task` has `MaxRounds`, `MaxContextTokens`, `MaxCompletionTokens`, `Grace` only (`llmloop/task.go`). The aggregate budget is `Deps.MaxTokensBudget` (`loop.go:29`), checked before each round (`loop.go:378`), counting **input+output only** (`loop.go:174`) | Feasibility unchanged — the budget is native — but it is a **Runner/Deps** property, so the new package must construct a Runner, exactly as `behaviortask` does. The 120,000 figure must be attached to `Deps`, not to `Task` |
| C2 | "8 requests maximum **including** the grace submission" | The grace round runs **after** the round loop and issues its own request (`loop.go:517–521`, `runGraceRound`). Requests = `MaxRounds + 1` | A request cap of 6 means `MaxRounds = 5`. The D4-P0 text implied 7 |
| C3 | Round cap bounds requests | Memory compression issues additional LLM requests that are **not** counted by `MaxRounds`; it fires at 60 %/80 % of `MaxContextTokens` (`loop.go:640–690`) | Keep `MaxContextTokens = 200,000` and bound the conversation by tool-result bytes. Lowering `MaxContextTokens` would *add* uncounted spend — the opposite of a saving |
| C4 | "Reads: page 16 KiB default, 64 KiB max" | `file_read` renders up to **500 lines / 256 KiB per call**, 2,048 B per line, and takes no byte parameter at all (`tool/file_read.go:14–26`, `:117`) | 256 KiB ≈ 73k tokens at the conservative bound — **61 % of a 120k per-case budget in one call**. The requirements package must impose its own per-result byte cap *before* the result reaches the model, or no per-case token bound is real |
| C5 | "page 16 KiB / max 64 KiB" as a read limit | 16 KiB is `scopedPathBytes`, the Git **argv** batching limit (`behaviortask/search.go:14`); 64 KiB is the observation **page** ceiling (`observation.go` `readPage`, 4–65,536) | Two different limits were merged into one wrong one. The tool-limit table in §9 is corrected |
| C6 | "search cap from provider (100)" as if equivalent to `behaviortask` | Search is capped **twice**: the provider fetches 101 per file and caps 100 globally with its own note (`tool/code_search.go:18–19`, `:214–249`); `behaviortask/search.go` re-batches per path and caps 100 again with a *different* note | "Use the provider's truncation" is **not** parity with `behaviortask`. A new package must pick one contract and assert it; it must not claim behavioural identity by default |
| C7 | `internal/tool` can be consumed as-is for search | `tool.CodeSearchProvider` has **no allowed-set**: with empty `file_patterns` it greps every tracked file at the revision, including secret-like committed paths. The authorized set exists only in `behaviortask.searchPaths` | Path scoping is a **security** requirement, not a relevance nicety. Naive composition is unsafe; ~80–90 lines of scoping are mandatory (§2.2) |
| C8 | Assumption A4: "the managed OCR transport admits a new subcommand" | `--analysis` is explicitly rejected with `--reviewrouter-managed` (`cmd/opencodereview/analysis.go:33–36`): analysis runs a separate concurrent client, managed runs promise serialization and a complete receipt | **Contradicted for the analysis-shaped path.** The adaptive command cannot ride the managed channel without new integration. This is the sharpest remaining product question, and it makes the *funding transport* a P3 gate rather than a config detail |
| C9 | `github.com/google/jsonschema-go` proposed as an import (dependency risk) | Already a **direct** dependency at `v0.4.3` (`go.mod`) | Risk closed. P1 must still prove `go.mod`/`go.sum` are unchanged |
| C10 | "~500 lines of duplicated policy" | `behaviortask` policy files total 802 lines (`code.go` 266, `search.go` 171, `observation.go` 217, `budget.go` 100, `validate.go` 48), but revision binding, providers and name matching come from `internal/tool`, and the exclusion *rules* are exported library calls | Re-expression is **260–330 lines**, not 500. Duplication risk is real for scoping, observation storage and prose sniffing; absent for revision binding, providers and exclusion rules (§2.2) |

Two further facts, confirmed rather than corrected:

- `submit_analysis` accepts free Markdown with a self-declared `complete|partial|unknown`; validation
  checks length, whitespace and citation existence only (`behaviortask/validate.go`). No typed criteria
  contract exists anywhere in OCR. The new result schema is genuinely new work.
- `workflow.Run` already runs review and analysis concurrently on separate goroutines
  (`internal/workflow/run.go:23–35`), so "run requirements alongside review" needs no new concurrency
  design — but also gives no reason to do it.

**Feasibility verdict is unchanged by C1–C10.** No correction removes the seam; three (C4, C7, C8) add
mandatory work or a gate that D4-P0 did not carry.

---

## 2. The seam, re-verified

### 2.1 What composes directly

| Need | Exported surface at `8a70944f` | Lines to write |
| --- | --- | --- |
| Revision-bound readers for both sides | `tool.FileReader{RepoDir, Mode, Ref, Runner}`; `tool.NewComparisonCodeAccess(current, previous)` | ~20 |
| Read / search / find / diff providers | `tool.NewFileRead`, `tool.NewCodeSearch`, `tool.NewFileFind`, `tool.NewFileReadDiff`, `tool.CodeSearchProvider{Access}`, `tool.FileReadProvider{Access}` | ~15 |
| Name matching over an explicit path list | `tool.MatchFileNames(ctx, files, query, caseSensitive, limit, allowed)` | ~5 |
| Tool identity and registry | `tool.Tool`, `tool.NewRegistry`, `Provider`, `Freeze`, `NotAvailableMsg` | ~10 |
| Session trace | `session.NewAnalysisTrace` (used by `behaviortask` without touching the review enum) | ~5 |
| Budget interface | `llm.FinalSubmissionClient` (`FinalSubmission(ctx, req) (resp, budgetReached, err)`) | interface only |
| Loop | `llmloop.Task`, `Deps`, `ToolOutcome{Continue|Complete|Fail}` | 0 |

This is the finding that decides the direction: **no `llmloop` edit, no `behaviortask` edit, no `tool` edit
is required**, and the newest maintained commit (`5da4f4f9`) that rewrote `code_search.go` and
`filereader.go` does not touch any of these constructors' signatures.

### 2.2 What genuinely requires requirements-specific code, and what would duplicate

| Responsibility | Where it lives today | Compose? | New work | Duplication risk |
| --- | --- | --- | --- | --- |
| Immutable candidate digest | `behaviortask/code.go` (hash of repo/mode/old/head) | no export, but 3 lines | 5 | trivial |
| Authorized-set enumeration | `code.go` (`git ls-tree -r -z`) | no | ~30 | **real** — tree-format drift is silent |
| Secret / symlink / unsafe-path rules | `code.go` `safePath` | **rules are exported**: `allowedext.IsSecretPath`, `rules.FileFilter`, `diff.ProviderDirPrefix`, `fs.ValidPath` | ~45 glue | **glue only** — the rules are not duplicated |
| Scoped search batching | `search.go` `searchPaths`/`pathBatches` | no | 80–90 | **highest** |
| Search truncation detection | `code.go` (prefix `"Note: Showing the first "`) | no | ~20 + seam test | **real** — prose contract |
| Tool error classification | `code.go` (substrings `Error:` / `Warning:`) | no | ~10 | **real** — prose contract |
| Observation record + append-only store | `observation.go` | no | 90–120 | **real** |
| Location extraction / compaction | `code.go`, `observation.go` | no | ~50 | real |
| Aggregate budget + submission reserve | `budget.go` + `llm.FinalSubmissionClient` | interface exported, wrapper not | ~60 | medium (mirrors) |
| Submission validation | `validate.go` (Markdown only) | n/a | new typed | n/a — different semantics |

**Preferred small adapter, not a copy:** a `scope` type in the new package (~75 lines) built from the
exported rule helpers, plus a ~90-line `search` that reuses `tool.CodeSearchProvider` per authorized path
batch. Rejected alternatives, with their honest cost:

- *Import `behaviortask` to reuse `codeTools`* — impossible (unexported) and would couple the new task to
  a package upstream is actively editing. Rejected.
- *Extract scoping into `internal/tool` as an exported `tool.Scope`* — the cleanest long-term shape, but it
  is **+150 / −140 in `internal/tool` plus ~60 lines in `behaviortask/code.go`**, i.e. it edits the exact
  path that must stay byte-identical for the regression test. Not justified for P1; retained as the P2
  option **if** the seam test fails twice (§2.5 W2).

### 2.3 Shared-file delta

Verified: `cmd/opencodereview/root.go` registers all eleven commands in one `init()` block
(`root.go:51–66`). One `AddCommand` line there is the only shared change P1 needs. The repository has
per-command CLI-reference tests (`cli_reference_compare_docs_test.go`) for `session compare` and
`session export`, so an **undocumented** command does not fail a test — but the convention is 4–5 locale
docs per public command. Therefore P1 registers the command with `Hidden: true` and P2 flips it when docs
land. **This is a promise about P1 only, and P1 must confirm it before anyone repeats "one line".**

### 2.4 Size

| Category | Lines |
| --- | --- |
| P1 new code | 880–1,180 |
| P1 tests | 560–750 |
| Shared in P1 | 1 |
| P2 additions (contract, validation, intent, fixture, oracle, probes) | 1,600–2,600 |
| P2 tests | 800–1,200 |
| Total to a qualified P3 | ≈ 3,840–5,730 |

### 2.5 Switch condition to Option B (measured, any one)

- **W1** Shared delta > **100 lines**, or **any** edit to `internal/llmloop`, `internal/behaviortask` or
  `internal/tool`, measured by `git diff --stat 8a70944f -- <shared paths>`.
- **W2** The seam test must be edited on **2 consecutive** upstream syncs.
- **W3** In P2's oracle, the decisive witness for S3 lies **inside the changed inventory** (single-hop), so
  the fixture cannot discriminate multi-hop — the multi-hop premise is false. This does **not** trigger B;
  it triggers the second fixture (§12.2), because B also fails that case.
- **W4** Live: on **≥ 2 of 4** cases the accepted result arrives on request 1 with zero tool calls **and**
  per-case cost ≥ Option B's two-request cost (**USD 0.097**, from D3's 0.04842 reservation × 2). At that
  point A costs more and adapts less.

W1 is checkable in P1. W3 is checkable offline in P2. W4 is checkable only with spend, and only after an
explicit authorization.

---

## 3. Minimum implementation slice

### 3.1 D4-P1 — Native reuse spike (offline only)

One tiny deterministic sample: a 6-file synthetic commit (one changed file, one excluded secret-like file,
one 601-match search surface, one symlink) and a hand-written 2-criterion requirement record. Not the
quota fixture. Fake provider, real git, real `llmloop`.

### 3.2 Exact files

New (`internal/requirementstask/`):

| File | Contents | Lines |
| --- | --- | --- |
| `result.go` | `Result`, `Finding{CriterionID, State, ObservationIDs, ComparisonID}`, `Usage`, JSON encode | 110–140 |
| `scope.go` | `git ls-tree -r -z` allowed set, `safePath` from exported rule helpers, change inventory | 100–130 |
| `tools.go` | provider registry, per-result byte cap (8,192 B), `file_read`/`code_search`/`file_find`/`file_read_diff` execution, prose sniffing for truncation and `Error:` | 120–160 |
| `search.go` | authorized path batching from `file_patterns`, global match cap | 80–110 |
| `observation.go` | append-only `observations.jsonl`, IDs, compacted locations | 80–110 |
| `findings.go` | append-only `findings.jsonl`, candidate digest binding, dedupe | 70–100 |
| `runner.go` | `llmloop.Task` + `Deps` construction, budget wrapper, grace tools, submit tool, artifact write | 170–220 |
| `prompts/system.md`, `prompts/task.md`, `prompts/grace.md` | embedded | 60–90 |
| `cmd/opencodereview/requirements.go` | `--commit` / `--from` / `--to`, `--artifacts`, `--max-requests`, `--max-tokens`, `Hidden: true` | 90–120 |
| `cmd/opencodereview/root.go` | `rootCmd.AddCommand(requirementsCmd)` | **+1** |

Tests (same package unless noted):

| Test file | Asserts | Lines |
| --- | --- | --- |
| `scope_test.go` | secret/symlink/dir-prefix excluded through read, search, find; exhausted paths reported as `unavailable`; unscoped search never reaches a secret path | 120–160 |
| `search_test.go` | 601-match surface truncates at the declared cap with the declared note; scoped pattern recovers the wiring file; no-match / truncated / excluded / read-error are four distinct states | 120–160 |
| `runner_test.go` | fake provider submitting on turn 1 → exactly 1 request, 0 source ops, `completed`; forced `StopTokenBudget` → `partial`, findings retained, one grace request dispatched | 140–180 |
| `identity_test.go` | a head other than the bound head is rejected; an observation whose revision ≠ bound head cannot be cited | 80–110 |
| `regression_test.go` (`cmd/opencodereview`) | `ocr review` and `ocr review --analysis` on a fixed fixture produce byte-identical artifacts and exit codes with the new command registered | 100–140 |

### 3.3 Explicit GO / STOP

**GO to P2 only if all eight pass:**

| ID | Criterion | How |
| --- | --- | --- |
| G1 | A new package registers a task and runs it through `llmloop.Run` with a fake provider | test |
| G2 | The task reads and searches only authorized paths at the pinned revision; excluded paths return `unavailable` through all four tools | test |
| G3 | Candidate identity is immutable: a different head, or a citation from another revision, is rejected | test |
| G4 | One evidence-backed finding is **closed on disk before the next LLM request** (assert file state inside the fake provider's next call) | test |
| G5 | A request-limit stop returns `partial` with retained findings and one dispatched grace submission | test |
| G6 | `ocr review` and `ocr review --analysis` artifacts and exit codes are unchanged | test |
| G7 | Shared delta is ≤ 3 lines, all in `root.go` `init()`; no `go.mod`/`go.sum` change | `git diff --stat` |
| G8 | The tool-result byte cap holds: no single result exceeds 8,192 B, asserted on a 256 KiB file | test |

**STOP** (do not proceed to P2) if G3, G4, G6, G7 or G8 fails. **STOP to Option B** if G7 needs
> 100 lines or touches a shared package. G1/G2/G5 failing is a defect to fix, not a verdict.

P1 is not allowed to claim: that the model uses turns well, that 5 requests suffice, that typed criteria
help a reader, or that managed mode accepts the command. Those are P3/§5 questions.

### 3.4 D4-P2 — Minimal requirements implementation (conditional on P1 GO)

Add to the same package: `intent.go` (frozen intent record, `explicit | established_contract |
necessary_implication | ambiguous | optional`), `validate.go` (schema, coverage arithmetic, citation
revision match, no implementation-derived requirements), `artifacts.go` (result + findings + intent
digests). Build `quota-service` and qualify its oracle (§6). No second fixture unless W3 fires. No live
call. **STOP** if any mandatory criterion cannot be stated model-free by the oracle, or if the oracle
cannot distinguish `violated` from `inconclusive` on S2/S4.

### 3.5 D4-P3 — Bounded E2E evaluation (conditional on P2 GO **and** separate live authorization)

Four cases (§14), 5 requests each, USD 0.90 worst case. Do not run every mechanism against every case. No
permanent matrix. **STOP** at the first unsupported `satisfied`, the first `partial` reported as
`completed`, or an ordinary-OCR regression.

---

## 4. Budget reconciliation

### 4.1 Prices

| Quantity | Value | Status |
| --- | --- | --- |
| Input | USD 1.25 / M tokens | Frozen ledger rate (`runs/budget/batch-guard.json`), worst case: every input token at the cache-write rate |
| Output | USD 5.00 / M tokens | Same |
| Cache read | USD 0.05 / M | Recorded, **never assumed** when reserving |
| Model | `openai/gpt-6.1-terra`, effort medium | D3's approved profile |

**Unresolved assumption:** these are the rates D3's guard enforced on 2026-11-25. They were **not**
re-queried against a provider price page in this phase, and no tokenizer is available offline. If the
provider repriced after that date, every figure below is wrong by the same ratio. The byte→token
conversion (1 token ≥ 1 byte, as bytes + 64 special-token allowance) is D3's documented **upper bound**,
not an estimate; D3 measured 4.4 bytes/token on its actual prompt, which is why reservations run ~2.7×
settled cost.

### 4.2 Reservation per request (Option A)

| Field | Value |
| --- | --- |
| Serialized input ceiling (enforced) | **24,576 B** |
| Reserved input tokens | 24,640 (= bytes + 64) |
| Output ceiling | 2,560 tokens (`MaxCompletionTokens`) |
| Input cost | 24,640 × 1.25/M = 0.030800 |
| Output cost | 2,560 × 5/M = 0.012800 |
| **Reserved USD per request** | **0.043600 → reserve 0.044** |

### 4.3 Reservation table — cases

`MaxRounds = 4`, so worst case is 4 + 1 grace = **5 requests** per case.

| Case | Question | Max req | Max input tok | Max output tok | Cache-write treatment | OCR allowance | Worst USD | Expected USD | Time | Final-submission reserve |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| L1 (S1) | Justified completion; simple-task overhead | 5 | 123,200 | 12,800 | All input at 1.25/M; cache reads not credited | none | 0.22 | 0.03–0.05 | 10 min | 1 request (0.044) |
| L2 (S2) | Unmet mandatory requirement found and evidenced | 5 | 123,200 | 12,800 | same | none | 0.22 | 0.04–0.08 | 10 min | 1 request |
| L3 (S3) | Cross-component re-entry (the multi-hop case) | 5 | 123,200 | 12,800 | same | **separate block** | 0.22 | 0.09–0.15 | 12 min | 1 request |
| L4 (S5) | Terse natural-language task | 5 | 123,200 | 12,800 | same | none | 0.22 | 0.03–0.06 | 10 min | 1 request |
| **Sum of maxima** | | **20** | 492,800 | 51,200 | | | **0.88** | **0.15–0.28** | 42 min | |

- **Aggregate authorization requested: USD 0.90.** Sum of simultaneously authorized maxima 0.88;
  **0.02 remains unallocated and may not be spent** — it is a rounding margin, not a reserve.
- **No retry reserve.** A case that needs a 6th request stops as `partial_budget`, and that is recorded as
  a ceiling finding. Adding a retry for one case costs +0.044 and requires a new ceiling.
- **L5 (S4, missing evidence) is dropped from the live plan.** It is qualified offline in P2 (§6); if a
  live case hits `unavailable`, that is reported where it happens. Inflating to five cases costs 1.10 and
  would be a second overrun of the same kind as D4-P0's.
- `Deps.MaxTokensBudget = 120,000` **reported** tokens is retained as a runtime backstop. It is a different
  unit from the reserved 123,200 upper-bound tokens (4.4 bytes/token actual vs 1 byte/token bound), so it
  will not normally trip; it exists so a runaway context still halts.
- Per-request timeout 120 s; 5 requests = 10 min exactly. L3 gets 12 min because a 6th attempt is *not*
  funded and the case must finish or stop cleanly inside its wall clock.
- Batch wall ceiling 45 min; abort the batch at 0.90 aggregate spend or after a second softened case.

### 4.4 OCR comparator — separate block (not inside 0.90)

| Field | Value |
| --- | --- |
| Cases | **1** (S3 only — the decisive case) |
| Per request | 24,576 B body → 24,640 input tokens; 1,500 output |
| Per request cost | 24,640 × 1.25/M + 1,500 × 5/M = 0.038300 |
| Requests | 12 maximum (D3 observed 12 at 19,627–23,258 B) |
| **Worst case** | 12 × 0.0383 = **USD 0.46** |
| Structural minimum | 8 × 0.0383 = USD 0.306 |
| Separate authorization | **USD 0.46**, not drawn from the 0.90 |

If both blocks are granted the total live authorization is **USD 1.36**, which must be stated as such
rather than folded into one number.

### 4.5 Why the D4-P0 figures do not survive

| D4-P0 | Arithmetic | Correction |
| --- | --- | --- |
| 5 cases × USD 0.20 | = 1.00 > 0.90 | 4 cases × 0.22 = 0.88 |
| USD 0.20/case at 8 requests | 8 × 0.044 = 0.352 > 0.20 — the two limits are incompatible at any realistic request width | 5 requests/case; 0.22 cap |
| 8 requests "including grace" | grace is *outside* `MaxRounds` (C2) | `MaxRounds = 4` → 5 requests |
| 10 min/case at 150 s/request | 6 × 150 s = 15 min > 10 min | 120 s/request, 10–12 min/case |
| "Worst allowed case ≈ USD 0.19" | assumed 13k input tokens/request; turn 5 alone re-sends the whole conversation | 24,576 B/request ceiling, reserved as bytes |
| Expected 0.42–0.60 | assumed 6 requests at ~15k input | expected 0.15–0.28 from D3's settled/reserved ratio (0.376) |

Sanity check on the direction: Option A's live cost per case (0.22 worst, ~0.07 expected) is **~2.3×**
Option B's two-request cost (0.097 worst, 0.036 expected). That asymmetry is measured, not assumed, and it
is the reason W4 exists.

### 4.6 D3's remainder is not an allowance

Reconciled from the receipts, not re-derived: committed basis `max(settled 0.31639530, conservative
0.55929) = 0.55929`; D3 settled 4 × criteria attempts = `0.07374375`; aggregate worst case
`0.55929 + 0.07374375 = 0.63303375`; headroom to the program's USD 1.00 ceiling `0.36696625`. D3's own
authorized envelope was `0.41368` (4 × 0.04842 + 8 × 0.0275), of which the OCR part was never spent
because the comparator was `BLOCKED`. The 0.36696625 is unallocated program headroom, **not** a grant: it is
smaller than D3's own unused envelope, it was never authorized for D4, and using it would silently reopen a
closed batch guard. D4 therefore requests a new, standalone ceiling.

---

## 5. Ordinary OCR baseline

### 5.1 What can be reused

Nothing observational. D3's OCR stage ended `BLOCKED`: native findings, post-filter findings, normalized
comments and publication-eligible comments are all **unobserved**, explicitly not empty. What *is* reusable:

- the qualified binary record (`1.14.0-rr.1`, sha256 `443d7777…`, docker `linux/amd64`, image
  `m2-ocr-rr7:local` present on this machine);
- the preparation shapes (`rule-c02.json`, `background-c02.txt`, home config) as templates;
- the **measured request width** (1,641 B preamble, then 19,627–23,258 B per substantive request) — this is
  the single most useful D3 artifact for D4 budgeting, because it proves the cost floor.

### 5.2 When an invocation is necessary

Only when the report intends to claim *incremental value over ordinary OCR* on a case. It is **not**
necessary to describe the adaptive mechanism's internal behaviour, its partial output, or its cost.

### 5.3 Profile and environment availability

Available: model `openai/gpt-6.1-terra`, effort medium, reviewer settings, `1.14.0-rr.1` binary and Docker
image. **Not established:** the credit line. D3 never obtained a live OCR comparator, so there is no
qualified account, no per-request price for the managed unit, and no evidence that the managed channel
accepts the request shape at all (C8).

### 5.4 Its own reservation

Yes — USD 0.46 for one case, separate from the 0.90. The floor is not negotiable: 8 requests × 24,640
tokens = USD 0.306 merely to complete a structurally minimal run, because OCR's fixed per-request width
(~19.6 KB of prompt + rule + inventory) does not shrink with the fixture. A smaller fixture does **not**
make the comparator cheaper, and this is the reason D3 could not afford it inside a 15,936-byte cap.

### 5.5 Partial OCR execution

If an OCR run stops early, its outcome is `incomplete` — the D3 representation — never "OCR found nothing".
Any table cell for an incomplete comparator run is `not observed`, and an `incomplete` comparator may not
be used as evidence of a missed defect.

### 5.6 Incremental usefulness, and the claim that cannot be made

Per case, record three numbers, no composite score:

1. confirmed required violations found by A and not by the comparator (and vice versa);
2. owner-reader bytes needed to reach the same decision;
3. USD per confirmed required violation.

If no fair OCR baseline is obtained, the report **cannot** claim "the requirements task finds defects that
ordinary OCR misses". It may claim only "within a fixture where the project's own checks are green, the
task reached these decisions at this cost, with this evidence" — and the limitation must appear in the
first paragraph, not a footnote.

---

## 6. Fixture oracle qualification (model-free, before any model input)

`quota-service` is only usable if all of the following are established **without a model** and stored
under `evaluator/` (never in the packet):

| Evidence | Requirement | Why a green `go test` is not enough |
| --- | --- | --- |
| Declared-complete control (S1) | Every criterion driven through the HTTP API by a separate probe program; boundary values executed (`limit-1`, `limit`, `limit+1`) | D3 called a control complete on a green suite and was wrong about what the suite covered |
| Negative case (S2) | The missing feature is shown absent by executing the API (404/422/no-op), not by reading code | Absence in source is not absence in behaviour |
| API and state boundaries | Exact admit/reject and usage-increment rows recorded as probe output | Boundary drift is the most common fixture rot |
| Worker re-entry (S3) | Worker killed mid-item and restarted; re-arm observed in a probe log | The defect lives only in the re-entry path |
| Cross-component connection | Show the changed file alone cannot satisfy the criterion: the decisive witness path is outside the changed inventory | Otherwise the case is single-hop and discriminates nothing (W3) |
| Missing-evidence boundary (S4) | A tree-wide search for the runtime receipt is recorded as an oracle artifact proving it does not exist | "We could not find it" is not evidence of absence |
| Relevant ambiguity (S6) | Three implementable readings recorded, each with a distinguishable API behaviour | Ambiguity that cannot be resolved into behaviours is not testable |
| Identity | Full base/head SHAs, requirement-file sha256, per-file digests, and **two independent probe runs diffing empty** | Reproducibility is a property to demonstrate |

Additionally: expected results live only in `evaluator/`; the model-visible packet is generated from
`requirements/` + changed source and is mechanically checked for absence of evaluator strings; **S7 is
never used in prompt tuning** and is first exercised at P3.

The oracle is qualified by P2's own GO/STOP: if a mandatory criterion cannot be stated model-free, or if
`violated` and `inconclusive` cannot be distinguished on S2/S4, the fixture is not usable and P3 must not
start.

---

## 7. GO / STOP matrix

Engineering correctness and semantic quality are separate columns; a green engineering gate never implies
a semantic result.

| Gate | Condition | Kind | If not met |
| --- | --- | --- | --- |
| P1 GO | G1–G8 in §3.3 | engineering | fix, or STOP to B on G3/G4/G6/G7/G8 |
| P1 STOP → B | shared delta > 100 lines or any shared-package edit (W1) | engineering | Option B, recorded with the diff |
| P1 STOP → B | seam test needs edits on 2 consecutive syncs (W2) | engineering | Option B |
| P2 GO | Partial results, evidence binding and budget admission pass offline E2E; oracle qualified (§6) | engineering | do not start P3 |
| P2 STOP | A mandatory criterion cannot be stated model-free; or S3's witness is single-hop (W3) | fixture | build `plugin-cli`, or stop |
| P3 GO | Explicit live authorization, separately granted, with the §4 numbers | authorization | no spend |
| P3 STOP | Unsupported `satisfied` on a mandatory requirement, including "complete" while a mandatory clause is unassessed | semantic | end the direction as proposed |
| P3 STOP | A partial run reported as `completed` | semantic | end the direction |
| P3 STOP | Ordinary managed OCR regression in artifacts or exit status | engineering | revert the command |
| P3 STOP | Stale or different candidate accepted as the assessed one | integrity | end the direction |
| P3 RECOMMEND B | No actionable difference from checks/OCR on the multi-hop case **and** no material reader-work reduction (W4) | semantic | fall back to checks/OCR workflow |

Semantic quality cannot be established by any offline test in this plan. A green P1/P2 says the mechanism
is *correct*, never that it is *useful*.

---

## 8. Architecture critique retained (condensed)

| # | Question | Verdict | Smallest test |
| --- | --- | --- | --- |
| 1 | Is one adaptive session simpler than separate fast/deep engines? | **Partly.** One `Task`, one template. A second engine duplicates the driver. Not proven cheaper in tokens. | Count requests on a trivial case (§3.3 G1) |
| 2 | Can small tasks skip the loop? | **Structurally yes.** `runMainTask` returns on the first `Complete`; nothing forces a tool call. | Turn-1 submission → 1 request |
| 3 | Can complex tasks investigate without scanning? | **Capability, not policy.** Search is bounded by 100 matches and by budget, not by relevance. | 601-match surface (§3.3 G2) |
| 4 | Is the seam maintainable? | **Yes for the loop, moderate for prose contracts.** Two textual contracts (`"Note: Showing the first "`, `IS_TRUNCATED: true`) are parsed by string prefix. | Seam test (§3.3) |
| 5 | Can findings persist before submission? | **Observations yes, criteria no.** `append` writes and closes before the result returns; no criterion store exists. | G4 |
| 6 | Can Gateway/V4 replace it? | **No for multi-hop.** No tool loop in the gateway task; V4 has tools but no assessment semantics. | W3/W4 |
| 7 | Do package privates make reuse invasive? | **Refuted for the task API; confirmed for scoping and observation storage.** | G7 |
| 8 | Can terse intent avoid invented requirements? | **Unproven.** Nothing models requirements today; the guarantee must be a validator. | Three frozen intents in P2 |
| 9 | Can it distinguish absent / unavailable / failed? | **Only with new fields.** `Observation.ErrorClass` covers unavailable/tool_error/timeout/canceled/unsupported_encoding; nothing counts unassessed criteria. | Schema test in P2 |
| 10 | Is a partial result honest? | **Structurally yes, semantically new.** Grace round exists; criteria must be persisted first. | G5 |

**Assumptions, stated separately:** (A1) a compact packet yields a turn-1 submission — unmeasured;
(A2) 4–6 requests suffice for a cross-component obligation — owner hypothesis, unmeasured, and P3 now funds
only 4 investigation rounds; (A3) typed criteria reduce reader work — D3 measured the brief, not criteria;
(A4) **contradicted in part** (C8): the managed channel rejects the analysis-shaped path; (A5) an ordinary
OCR baseline is obtainable and affordable — cost now measured (§5.4), affordability unresolved.

**Where I disagree with the direction:** roughly half the new code is result semantics, not investigation;
the 300-round default is the wrong shape (a small round cap plus an aggregate budget is right); truncation
by English prose is a liability and should be isolated behind one seam test; and a second fixture before
one measured case repeats D3's pattern of accumulating controls without a comparator.

---

## 9. Adaptive session lifecycle

| Stage | What happens | Model call |
| --- | --- | --- |
| 1. Bind candidate | Resolve `--commit` or `--from/--to` to full SHAs; reject short/ambiguous; `comparison_id` = hash(repo, mode, old, head) | no |
| 2. Bind requirements | Read task text + bundle; `requirements_sha256`; refuse to start if a requirement lacks an authored source | no |
| 3. Assemble context | Manifest, changed inventory with excluded reasons, requirement bundle, captured context. Oversized inventories become paged indexes | no |
| 4. First turn | System + task prompt; tools `file_read`, `code_search`, `file_find`, `file_read_diff`, `context_read`, `record_finding`, `submit_requirements`. A sufficient packet may submit immediately | yes (1) |
| 5. Investigate | Each read/search yields an observation (revision, locations, hash, truncation, error class). Batched; no call per file or per criterion | +1/turn |
| 6. Narrow | `file_patterns` or line ranges; replay a paged observation | same turn |
| 7. Persist finding | `record_finding` appends one criterion state with observation IDs and the candidate digest; rejected on failed/absent observation, different comparison, unknown criterion | same turn |
| 8. Submit | `submit_requirements` is the only completion tool; first valid submission frozen. After a spent budget, one submission-only grace round | +1 |

**Corrected limits:** `MaxRounds = 4` (+1 grace = 5 requests); `Deps.MaxTokensBudget = 120,000` reported
tokens; `MaxContextTokens = 200,000` (unchanged, so compression never fires at these sizes); per-request
input ≤ 24,576 B and output ≤ 2,560 tokens; **per tool result ≤ 8,192 B** (the new cap that makes the input
ceiling real, C4); per read, line ranges only (the provider's own 500-line/256 KiB render is truncated by
our wrapper first); search: 100 matches at the provider, **40** returned to the model; findings ≤ 50.

---

## 10. Partial-result and evidence semantics

| State | Meaning | Emitted when |
| --- | --- | --- |
| `completed` | Every mandatory criterion has a state; submission accepted; no budget stop | normal |
| `partial_budget` | Accepted submission after `StopMaxRounds`/`StopTokenBudget`; some criteria `not_assessed` | grace round |
| `partial_unavailable` | A criterion's source is unavailable (excluded, missing, encoding, permission) | submission with `unavailable` evidence |
| `failed` | No valid submission: investigation, provider or persistence error | `ExecutionStatus failed` |
| `cancelled` | Cancelled before/at submission; retained findings reported | `context.Canceled` |
| `invalid_submission` | No schema-valid submission inside the budget | grace rejected |

Failure matrix (unchanged in substance from D4-P0): tokens exhausted → stop before dispatch → grace →
`partial_budget`; failed read → `unavailable` observation, criterion `inconclusive`, never `satisfied`;
truncated search → `search_truncated` coverage, never `absent`; malformed output → validator message,
repairable inside remaining rounds; final request undispatchable → `failed`, findings retained; duplicate
citation → deduped, not double-counted; conflicting states → both retained, criterion `conflicting`;
stale revision → rejected. If no valid finding exists at stop, the result is `failed`/`partial` with an
explicit `not_assessed` inventory — never a manufactured partial completion.

---

## 11. Terse-input interpretation policy

The run emits an intent record frozen before implementation results are read:

```json
{
  "schema": "ocr.requirements/v1",
  "task": {"text": "Make plugin updates reliable.", "sha256": "…", "revision": "owner-2026-11-30"},
  "candidate": {"mode": "range", "old": "…", "head": "…", "comparison_id": "…"},
  "intent": {"sha256": "…", "producedBy": "session-turn-1"},
  "requirements": [
    {"id": "R1", "class": "explicit", "text": "…", "provenance": {"source": "task_text", "quote": "…"}},
    {"id": "R2", "class": "established_contract", "text": "…", "provenance": {"source": "docs/plugins.md@head", "revision": "…"}},
    {"id": "R3", "class": "necessary_implication", "text": "…", "provenance": {"source": "base_behavior", "whyNecessary": "…"}},
    {"id": "R4", "class": "ambiguous", "text": "…", "provenance": {"source": "task_text", "alternatives": ["…", "…"]}},
    {"id": "R5", "class": "optional", "text": "…", "provenance": {"source": "reviewer_suggestion"}}
  ]
}
```

Enforced by the validator, not by prompt text: `ambiguous`/`optional` can never be mandatory or blocking;
`necessary_implication` requires a non-empty `whyNecessary` naming an outcome or contract, and a design
choice without a behavioural obligation is rejected; exactly one state per criterion from
`satisfied | violated | inconclusive | not_assessed | conflicting | unavailable`; `satisfied` requires a
cited observation without an error class; **a requirement whose provenance is the changed files is
rejected** (the implementation cannot define its own acceptance); an owner clarification is a **new
requirement revision** with a new sha256, re-evaluated, never silently weakened.

No extra model call: the intent record is produced in turn 1 by the same session, digested before findings.
The owner's expected meaning is frozen separately in `evaluator/` and never enters model input.

---

## 12. Fixtures

### 12.1 `quota-service` (one, purpose-built)

HTTP API (`POST /v1/admit`, `POST /v1/usage`, `GET /v1/policy`, `GET /healthz`), persisted policy and usage
(SQLite), admission with subject/scope/limit, a background worker with recovery of interrupted work, limit
enforcement with an explicit boundary, `go test ./...`. ~700–1,100 lines. Not a clone of Agent Teams or UAP.

| ID | Scenario | Purpose |
| --- | --- | --- |
| S1 | Fully correct, boundary cases executed | justified completion |
| S2 | Missing feature despite green tests | confirmed mandatory violation |
| S3 | Worker never re-arms after recovery | **multi-hop discovery** |
| S4 | Evidence genuinely absent (needs a runtime receipt) | missing-evidence request |
| S5 | Short natural task | terse intent |
| S6 | Material ambiguity (reject vs queue vs cap) | owner clarification |
| S7 | Equivalent behaviour at a moved path + irrelevant diff | context-selection fragility (**held out**) |

### 12.2 Conditional second fixture

`plugin-cli` only if W3 fires: S3's decisive witness turns out to be inside the changed inventory, so
`quota-service` cannot discriminate multi-hop. Cost: 0.5–1 week, no measured benefit yet. Otherwise skip.

---

## 13. Model-free E2E qualification tests (P2)

Deterministic fake provider; real loop, real tools, real git; no network, no credentials.

| ID | Test | Assertion |
| --- | --- | --- |
| T1 | Ordinary OCR regression | `ocr review` and `ocr review --analysis` byte-identical artifacts/exit codes vs pinned baseline |
| T2 | Immutable candidate | other head rejected; observation revision ≠ bound head rejected |
| T3 | Authorized access | excluded/secret/symlink/unsupported paths `unavailable` through read, search, find |
| T4 | Observation provenance | ID, revision, locations, hash; citations resolve |
| T5 | Truncation regression | 601 matches truncate at the declared cap; scoped search recovers the witness; four distinct states |
| T6 | Incomplete coverage | two unread criteria → `not_assessed` + `partial_*`, no `satisfied` |
| T7 | Typed submission | bad schema, unknown criterion, ambiguous-as-mandatory, implementation-derived requirement each rejected distinctly |
| T8 | Incremental persistence | N accepted findings on disk; a rejected call appends nothing |
| T9 | Duplicate/stale | dedupe, conflict preserved, stale rejected |
| T10 | Hard limits | round cap, token backstop, tool-result byte cap and result cap each stop at the declared point |
| T11 | Submission reserve | with the budget spent, one submission-only request still dispatches and is accepted |
| T12 | Cancellation/timeout | after a saved finding → `cancelled`, findings intact |
| T13 | Invalid final | malformed → repaired → unrepaired → `invalid_submission` |
| T14 | Error accounting | provider error, refusal, empty rounds recorded, never counted as assessment |
| T15 | Baseline preservation | review path unchanged with the command present |
| T16 | Seam equivalence | truncation flags, locations and error classes match the declared contract on the same fixture |

---

## 14. Minimal planned live evaluation

Four cases, one run each, expectations frozen before dispatch. Ordinary OCR plus the project's own checks
is the baseline; the D3 one-shot is used only where its packet genuinely applies.

| Case | Fixture | Mechanism | Question |
| --- | --- | --- | --- |
| L1 | S1 | adaptive | Does it avoid inventing defects on a correct candidate, at what cost? |
| L2 | S2 | adaptive | Is the unmet mandatory requirement found and evidenced? |
| L3 | S3 | adaptive (+ OCR **only if funded**) | Is disconnected cross-component behaviour found? |
| L4 | S5 | adaptive | Is a terse request interpreted without inventing obligations? |

Offline-only by design: S6 (ambiguity, via the intent record), S4 (missing evidence, via the oracle),
partial-budget behaviour (T10/T11), and S7 (held out entirely). Not every mechanism on every case; no
permanent matrix.

Per case record: expected vs produced owner action; confirmed and missed violations; unsupported
satisfactions; unnecessary required corrections; missing-evidence requests; observation IDs and coverage;
false absence due to truncation; actual requests; repeated input bytes/tokens; usage and reasoning tokens;
wall time; manual setup and reader time; incremental cost over baseline. **No model result is its own ground
truth, and four cases cannot establish population accuracy.**

---

## 15. Stop, fallback and scope

*Material failure* — any one ends the direction: unsupported `satisfied` on a mandatory requirement; a
partial run reported as `completed`; a stale or different candidate accepted; ordinary managed OCR
regression; no actionable difference from checks/OCR on the multi-hop case with no material reader-work
reduction.

*Proportionate maintenance*: > 100 shared-file lines (W1) or a seam test broken on two consecutive syncs
(W2) → Option B.

*Cost*: a complex case exceeding USD 0.22 with no demonstrated decision difference → stop; re-scope, do not
raise the ceiling.

*Scope*: this plan does not start the genuine-team-task phase, does not merge M2 PR #2, does not sync
upstream, does not modify maintained OCR source, and does not claim managed-mode compatibility.

---

## 16. Decisions Iliya must make

1. **Scope** — approve P1 exactly as §3.2/§3.3, or require Option B first.
2. **Live ceiling** — authorize USD 0.90 (4 cases × 0.22, 5 requests, 24,576 B input, 2,560 output,
   10–12 min) as a **new standalone** ceiling. If you want 5 cases, the arithmetic is 1.10; if you want a
   6th request per case, 1.06; if you want 8 requests, 1.41. Say the number you want, not the shape.
3. **OCR baseline** — authorize a separate USD 0.46 for one comparator case, or accept **no OCR column**
   and the limitation in §5.6.
4. **Transport/credential line** — which credential may run the adaptive cases, given that `--analysis` is
   barred from `--reviewrouter-managed` and the adaptive command would need its own provider access.
5. **Bookkeeping** — accept Appendix A as documented-and-closed.

Until 1–4 are answered: no implementation, no provider request, no fixture build against a live key, no
commit to a production repository, no D4-P1 start.

---

## Appendix A — Bounded D3 bookkeeping item (documented, not corrected)

`synthetic/next-family/runs/D3-R3-INDEX.json` still reports
`"counts": {"confirmedRequiredViolations": 8, "confirmedMechanisms": 5, …}`.
The published values (`D3-R3-REPORT.md` summary and erratum, `adjudication/ADJUDICATION.md`) are **7**
confirmed required violations and **2** mechanisms; the `5` counted matrix claim rows, and `8` added the
clause-level `INSUFFICIENT_EVIDENCE` entry to the seven violation rows. This is a machine-index field left
stale by the authorized erratum. It is recorded here as a bounded residue; no D3 record is edited and D3 is
not reopened. Read the report's 7/2.

## Appendix B — Repositories and exact commits examined

| Repository | Commit / state | How examined |
| --- | --- | --- |
| `agent-teams-ai/open-code-review` | `8a70944f567beba9ffc12d1153e33ef5fd60967d` (qualification baseline); maintained main `5da4f4f9f2ef08a3a9f0f77a09e7252ab3647a54` (1 commit ahead) | Raw files + contents API at the pinned commit: `internal/llmloop/{task,loop}.go`, `internal/behaviortask/{code,search,observation,budget,validate,result,runner}.go`, `internal/tool/{definitions,code_access,code_search,file_read,file_find,file_read_diff,filereader,stub}.go`, `internal/llm/budget.go`, `internal/workflow/run.go`, `cmd/opencodereview/{root,analysis}.go`, `go.mod`. No local clone, no branch change, no sync |
| `alibaba/open-code-review` (upstream) | main `d4f568f71d3a9d5c5ec972791b1509e40cd31ad1`; sync baseline `39515dca6161fb7fd176d87704b2b10e5f7a0c36` | GitHub API compare: 20 commits, 235 files; 70 in the seam directories |
| `agent-teams-ai/task-verification` | `349c034770636682cd7a34969c60b035eca2a483` on `exp/synthetic-live-pilot-01`; M2 worktree `996cdcb` | Local worktree; receipts re-read (`runs/budget/batch-guard.json`, `runs/attempts/att-c03r…/result.json`, `D3-R3-REPORT.md` §4) |
| `agent-teams-ai/account-gateway` | `c6d73002ac28bb11c3d2e88d135a05c7f2f06bd6` (`llm/domain/task.ts`) | Raw file read; no local clone |
| `777genius/review-router` | `e3788de2ada1f33ca51db37426a5704a78efeb9b` (V4 contract, 5 read tools) | Local clone |
| Docker image | `m2-ocr-rr7:local` (binary `443d7777…`, 87,356,967 B, `open-code-review 1.14.0-rr.1 linux/amd64`) | Retained D3 artifact record; not exercised in this phase |

## P10 — frozen experiment repair (2026-11-30)

**Status `D4_P10_OFFLINE_READY — AWAITING_APPROVED_PROVIDER_ACCESS`.** P9's three readiness defects are closed and the bounded mechanism is qualified; the comparison itself was not executed because no approved credential exists here.

- **P9 blockers, resolved.** The eighth run is `RR-omit-C` (recorded as not executed, never a run-table entry) and is excluded rather than invented; `ocr-p5.exe` stays evidence but is not the controlled BEFORE binary; the proxy was present all along and is re-qualified, not rebuilt.
- **Corrected matrix.** `P10-C-S1`/`P10-A-S1`, `P10-C-RG`/`P10-A-RG`, `P10-C-HG`/`P10-A-HG`, `P10-C-HO`/`P10-A-HO`, `P10-C-RO`/`P10-A-RO`, plus `P10-B-RG`/`P10-B-RO` as historical reproducibility only, and four deferred fixture runs behind a separate amendment.
- **Frozen successor design.** `d4/p10/design-v2.json`, superseding `d4/p7/design.json` by digest without editing it: three arms, prompt-only causal pair, ordering, stop rules, per-run retention contract, pre-registered rubric.
- **Clean identities.** `d4/p10/binaries/{before,after,control}.json` with commit, tree, `go1.27.4`, flags, `go.mod`/`go.sum` digests, prompt digest, two identical builds, package tests, and the embedded-prompt fingerprint.
- **Restored proxy qualification.** `d4/p10/qualification.json`: reused proxy and ledger, 58 upstream tests passing, three attested binaries through the proxy, five negative controls refused, credential scrub asserted after every run.
- **Provider status.** `D4_P10_ACCESS_BLOCKED — APPROVED_PROVIDER_CREDENTIAL_MISSING`; workspace state unknown, not asserted. Supply `OPENROUTER_API_KEY` in the launcher environment only.
- **Results.** None. No matched pair ran; every run is *not executed*; no improvement, regression or unchanged verdict is claimed.
- **Limitations.** One sample per pair is still one sample; the control arm is an author-derived revert; a corrupt ledger binds its port before refusing; the fake script predates the intent gate, so qualification runs stop at `intent_not_declared`.
- **Recommendation.** Keep PR #15 Draft. Restore the credential and a workspace limit of at least **USD 18.23** (already spent ≈ USD 10.03 + ceiling USD 8.20), then dispatch the twelve frozen runs; no result exists until they do.

## P11 — controlled live qualification attempt (2026-11-30)

**Status `D4_P11_BLOCKED — APPROVED_PROVIDER_CREDENTIAL_MISSING`.** The experiment is ready to dispatch and nothing was spent; the blocker is access, not the design.

- **Identity proven.** CONTROL and AFTER are the same tree except the four P6 lines; the control tree reproduces from the committed patch alone; binary hashes match the attestation receipts on disk.
- **Matrix frozen and untouched.** Five matched pairs (10 executions), two historical reproducibility runs kept separate, four deferred; no subset amendment and no outcome-driven choice.
- **Live preflight.** `--preflight` reports the endpoint, the absence of a fake upstream and of the insecure-upstream flag, the scrubbed child environment, the ledger replay flags and the per-run reservation.
- **Budget.** USD 0.029833/request; 8.16 reserved for 12 runs; ceiling 8.20; cumulative **18.19** (18.23 at ceiling). A provider-side cap is still required, because a list-price model is not a measurement of provider billing.
- **Access.** No approved credential; workspace state unreadable and therefore unknown. Supply `OPENROUTER_API_KEY` in the launcher environment only.
- **Results.** None. Every run is *not executed*; no causal claim, no keep/revert decision, no pooled historical effect.
- **Next.** Restore the credential and a provider-side cap of at least USD 18.23, then dispatch the ten principal pairs unchanged. One sample per arm stays exploratory evidence by the pre-registered rubric.

## P12 — Sub2API standalone gateway qualification (2026-12-02)

**Status `D4_P12_PARTIAL — GATEWAY_READY; MODEL_COMPATIBILITY_BLOCKED`.** The inference route was replaced in the transport layer; the model layer was never reachable, so no comparison exists.

- **Checkpoints.** Research `5eef045` (local = `origin/exp/d4-requirements-investigator`); OCR PR #15 `OPEN`, draft, `MERGEABLE`, head `f504f018…`. Fork clone `8f47de2ca` clean apart from a pre-existing deleted `deploy/.env.example`.
- **Gateway identity, recorded honestly.** The service is the upstream Docker image `weishaw/sub2api:latest`, `sha256:2fae951d…`, with `postgres:18-alpine`/`redis:8-alpine` sidecars. The fork is *not* what serves `:8080`; a live study against fork semantics would need an image built from `8f47de2ca`.
- **Discovery.** `/health` → `200 {"status":"ok"}`; `/v1/models` → `401 API_KEY_REQUIRED` without a credential; the fork registers `POST /v1/responses`, `POST /v1/chat/completions` and `GET /v1/models`, so the Responses protocol the OCR client speaks is supported.
- **Access gate.** With the group-scoped key, `/v1/models` → `403 INSUFFICIENT_BALANCE` (`users.balance = 0`, `user_subscriptions` empty, no `channels` rows, one `openai`/`oauth` account). Admin login with the deployment `.env` is `401 INVALID_CREDENTIALS`; the password is stale and resetting it is operator territory.
- **Transport.** One opt-in proxy profile, one exact loopback origin, a separate credential variable, no insecure-upstream combination, and ledger fields `gateway`/`inferenceMode` so a simulated fixture can never be read as real inference.
- **Probe.** `d4/p12/probe-gateway.mjs` performs model echo, reasoning, tool call, call id, argument JSON, tool-result continuation, decoding, incomplete signalling, usage and explicit error checks; it stopped at discovery and wrote `d4/p12/evidence/gateway-probe.json`.
- **Budget.** USD 0.00 spent; the gateway exposes no channel pricing rows, so token and quota accounting must be reported separately from provider billing rather than converted into a dollar figure.
- **Results.** None. Every run is *not executed*; no prompt-guidance claim, no keep/revert decision.
- **Next.** Operator supplies an entitlement (balance > 0 or a subscription) for the `Agent-teams-ai` group, or an admin session; then `probe-gateway.mjs --model <discovered id>` must pass all of D1–D9 before any formal pair is dispatched.

## P13 — Authorized Sub2API provisioning gate (2026-12-02)

**Status `D4_P13_READY — AUTHORIZED_PROVISIONING_REQUIRED`.** The gateway is reachable and hardened to loopback, but the research identity has no entitlement, and the admin credential needed to grant it is not available here.

- **Checkpoints.** Research `950d634`; OCR `f504f018…` with PR #15 `OPEN`, draft, `MERGEABLE`; fork `8f47de2ca`, clean apart from a pre-existing staged deletion of `deploy/.env.example`.
- **Deployment identity.** The port is served by upstream `weishaw/sub2api:latest` `sha256:2fae951d…`, version `0.2.26`, revision `9494105c…`, not by the fork. The fork compose passes 87 environment names, 55 of which are absent as literals from the running binary; the running build already exposes `/v1/responses`, `/v1/chat/completions`, `/v1/models` and `/v1/messages`, so the P12 transport needs no fork-only endpoint and **no migration was performed**.
- **Networking.** `BIND_HOST=127.0.0.1` in the local untracked `deploy/.env` plus one compose recreate moved the published mapping from `0.0.0.0:8080` to `127.0.0.1:8080`; the image digest is unchanged, `/health` is `200`, an unauthenticated `/v1/models` is `401`, and no unrelated service or volume was touched.
- **Authorization.** The research key is valid and group-scoped (`Agent-teams-ai`, id `3`, multiplier `1.0`); the user balance is `0`, subscriptions `0`, plans `0`, and every inference route answers `403 INSUFFICIENT_BALANCE`.
- **Why provisioning is stuck.** Auto setup created the admin at `06:12:55` without a generated-password record, and an authenticated session called `PUT /api/v1/user/password` at `06:20:26`; both the `.env` value and the container frozen value now fail with `401`. SQL balance edits, subscription inserts, a password reset, `RUN_MODE=simple` and gate patches are out of bounds.
- **Operator action.** One small balance credit for user `1` through `/admin/users`, or `POST /api/v1/admin/users/1/balance` with body balance `1` and operation `add`, or an assigned subscription; then `/v1/models` must stop returning `403`.
- **Protocol.** Probe `D1` fails and `D2`–`D9` are blocked; no model identifier was invented and no real tool-call round trip exists.
- **Budget and results.** USD `0.00` spent; no matched pair dispatched, every run *not executed*, no prompt-guidance claim and no keep/revert decision. Cost is token-based internal credit at multiplier `1.0`; provider billing stays unverified.
- **Verification.** P12 `7/7`, proxy path `7/7`, budget `9/9`, attempt `6/6`; `proxy-limits`, `serialize` and `fixture` fail on a pre-existing missing-workspace import and are recorded as not re-verified, not as passing. No source file changed.

## P13 — Requirements Investigator completion and review readiness (2026-12-02)

**Status `D4_P13_REVIEW_READY — CRITICAL_GATES_PASS`.** This is a review-readiness
recommendation, not merge or deployment authorization. PR #15 remains Draft.

The current PR checkpoint `f504f018…` was rebuilt (`sha256
646faefd…8d90a8`) and exercised through the existing loopback bounded proxy
using Sub2API `gpt-6.1-terra`; Sub2API is an inference endpoint only. Three new
frozen runs retained their native result, proxy ledger, stdout/stderr and receipt
before scoring:

- `P13-S1-control`: 4 requests, 29,111 input / 1,255 output tokens; completed
  with mandatory obligations supported, R4 optional, R5 ambiguous and R6
  insufficient.
- `P13-S2-incomplete`: 5 requests, 37,865 / 1,468; completed with the
  green-test S2 defect correctly settled as `confirmed_violation` on R1/R1.1,
  while R1.2/R1.3/R2/R3 were supported and uncertainty states were preserved.
- `P13-S1-short-intent`: 7 requests, 86,608 / 1,306; completed after native
  `declare_intent`, recording an append-only, provenance-bound derived intent.
  The broad R1 stayed ambiguous rather than being overclaimed; source-backed
  preserved contracts were supported.

The independent corpus registry validates 7 qualified cases (3 correct / 4
incomplete; 4 real-project / 3 fixture). Current PR deterministic/race checks
cover provenance, source authorization, clause settlement, budget reserve and
fake-upstream E2E. Two P2B search cases are locally blocked by Git 2.35.3 lacking
`git grep --max-count`, recorded as a host limitation; they are not claimed as
passing.

D12-B4 establishes no accuracy gain for CheckEvidence, and PR #15 has no
check-only-satisfaction path. The full experimental branch is not merged. The
D12 native launcher cap error was repaired only in a new `native-v2` research
profile: a fake test proves 3 requests admitted / fourth refused, and one live
source-only control completed in 3 requests. Voluntary check citation remains
unmeasured and is not required for correctness.

PraisonAI's supplied SHA resolves but lacks the named goal/loop files; no
substitute revision was assumed. Native persistent findings/results, intent
versions, observations, coverage and request accounting already cover the
applicable reliability mechanics. No reproducible loss justifies a second runtime,
generic DoomLoop threshold or recovery subsystem; defer them.

Recommendation: Iliya should review PR #15 for **Ready-for-Review** status. Keep
it Draft until reviewed; do not merge/deploy automatically. Full package:
`docs/experiments/d4-p13-requirements-investigator-completion.md`; concise handoff:
`docs/experiments/d4-p13-maintainer-handoff.md`.

## P14 — maintainer review handoff and acceptance gate (2026-12-02)

**Status `D4_P14_COMPLETE — MAINTAINER_REVIEW_REQUESTED`.** This is the final
review-preparation phase, not a new feature or research cycle. PR #15 remains
Draft/open at `f504f018…`; it is mergeable against `main` at the reviewed refs but
has no maintainer review decision. No newer maintainer direction or PR comment was
present.

P14 independently rechecked P13's binary, frozen task/scope, candidate base/head,
request ledger, model identity, result hashes and stop causes. S1 control (4
requests), S2 incomplete (5, R1/R1.1 violated despite green ordinary tests), and
short owner task (7, append-only native intent; broad R1 ambiguous) all substantiate
their bounded claims. Receipt v1 has no elapsed-time field and the gateway supplies
no authoritative USD/quota figures; neither is asserted.

The compact gate matrix and decision questions are
`docs/experiments/d4-p14-maintainer-review-package.md`. It separates review-ready
from merge-ready and production-ready. Current critical gates pass; nonblocking
limits are the small/single-model corpus, unmeasured receipt latency, two Git 2.35.3
host-limited search cases, and no P13/P14-triggered hosted CI. D12 CheckEvidence,
recovery/progress mechanisms and PraisonAI Goal Engineering remain deferred. Ask
Iliya for the explicit acceptance/Ready-for-Review decision, then stop; do not merge
or start another implementation phase.

## P16 — P5 transfer reproduction and Ready-for-Review transition (2026-12-02)

**Status `D4_P16_PARTIAL — P5_FALSE_COMPLETION_REPRODUCED`.** Under Iliya's explicit
authorization, PR #15 was moved through GitHub's supported workflow from Draft to
**Ready for Review** at OCR `f504f018…`; it remains open, unmerged and undeployed.

The original P5 Review Router omission was revalidated before inference: owner-only
task digest, base/head commits, 407-source authorization excluding the owner test,
oracle-file identity and exact two-file good/omission delta pass the P5 integrity
suite (7/7). Current PR binary SHA-256 matches P13 exactly. The first P16 attempt is
retained as a non-verdict envelope failure (sixth native request 133,043 bytes versus
a newly chosen 131,072-byte cap). A separately versioned v2 attempt used P5/P10's
pre-registered real-project bounds and completed with Sub2API `gpt-6.1-terra`: 10
requests, 301,991 input / 2,088 output tokens, 60,533 ms.

V2 did not derive or assess the required malformed `priorResolutionFact` output
contract. It instead reported a different R5 violation; this is not scored as
correct detection. Thus the historical P5 false-completion weakness remains an
owner-only task-interpretation/coverage failure, not a resolved defect. No product
prompt or architecture change is justified by one run; P10's OpenRouter/GLM
CONTROL/AFTER study remains separately frozen and unexecuted, and cannot be claimed
as a Sub2API causal comparison. Corpus remains seven qualified distinct cases.

Full report: `docs/experiments/d4-p16-p5-transfer-and-real-project-status.md`.
Keep PR #15 Ready for Review, not merge-ready, pending Iliya's decision on whether
this unresolved P5 result blocks experimental merge and whether a separately frozen
general correction study is warranted.

## P17 — root-cause isolation and correction gate (2026-12-02)

**Status `D4_P17_PARTIAL — ROOT_CAUSE_ISOLATED; CORRECTION_UNPROVEN`.** PR #15
remains Ready for Review, open, unmerged and undeployed at `f504f018…`.

P17 rechecked P16's immutable owner-only transfer result and P5 integrity (7/7). The
completed Sub2API run used 10/24 requests, so budget was not the cause. Its only
frozen intent omitted any mandatory output fact/value/shape obligation; no revision
was submitted. The final unrelated R5 violation cannot detect the P5 malformed-value
oracle defect. This isolates the demonstrated failure to autonomous intent coverage,
not status settlement or evidence admission.

The record cannot prove whether the exact source branch was never rendered or was
rendered but not understood: P16 retained final artifacts, proxy ledger and coverage
counts (six truncations), but not raw tool responses/observation logs. Therefore no
new prompt/code correction is evidence-justified; changing it now would tune to the
known Review Router case. P10 remains frozen/unexecuted and has incompatible
OpenRouter/GLM conditions.

P17 records a required separate Sub2API BEFORE/AFTER design, including raw
observation retention and a genuine additional independently oracled real-project
family before any general correction can be accepted. Corpus remains seven qualified
distinct cases. Full report:
`docs/experiments/d4-p17-root-cause-and-correction-decision.md`.

## P19 — opt-in recorder and model-free diagnostic readiness (2026-12-02)

**Status `D4_P19_COMPLETE — RECORDER_QUALIFIED; LIVE_DIAGNOSTICS_PREPARED`.** The
P19 recorder is isolated on OCR `exp/d4-p19-recorder` at `b8abd39…`, not merged into
PR #15. It records exact post-admission model-visible tool payloads, normalized gated
arguments, range/truncation state, observation identity and intent version timeline
only when the hidden research flag is supplied. It changes no default OCR behavior,
provider routing, source authorization or settlement policy; recorder write failure
fails the research run.

The maintained-fork instructions make this qualification model-free, so P19 used no
live model/OCR self-review. Focused native `-race` recorder/intent/observation tests,
build, vet, gofmt and offline-fake CLI smoke pass. Full local Requirements race tests
remain host-blocked by Git 2.35.3 `git grep --max-count`; `make` is unavailable and
not claimed run. Supplied-requirement and owner-only P5 diagnostic manifests are
prepared under `d4/p19/`, with P5 oracle exclusion and no live execution. Any future
Sub2API diagnostic requires a narrow maintainer exception and an independently
attested, frozen study; P10 remains immutable OpenRouter/GLM research.

Full report: `docs/experiments/d4-p19-recorder-and-diagnostic-readiness.md`.

## P20 — recorder integration and live-policy gate (2026-12-02)

**Status `D4_P20_PARTIAL — OFFLINE_QUALIFIED; LIVE_POLICY_UNRESOLVED`.** PR #15
remains Ready for Review at `f504f018…`, open, unmerged and undeployed. No live
model request was made. The root `AGENTS.md` model-free rule and managed-fork live
experiment requirement do not authorize standalone P5 diagnostics, and no newer
maintainer exception exists. P20 therefore records `LIVE_POLICY_UNRESOLVED`.

Recorder branch `b8abd39…` is isolated in Draft OCR PR #17 for maintained Linux CI;
it does not change PR #15. Its workflow uses Ubuntu with make/native/race/fixture
qualification but has no manual trigger. At publication, PR #17 has no hosted run.
Local Docker cannot supply the required non-local Go image without a pull; Windows
Git 2.35.3 and missing make remain documented limitations. Supplied-requirement and
owner-only P5 manifests were revalidated and remain unexecuted. Full report:
`docs/experiments/d4-p20-policy-gate-and-recorder-integration.md`.

### Maintainer live-research decision — 2026-12-02

**Decision owner: Iliya. Reference: D4-P20 maintainer directive (2026-12-02).**
The source-extraction assignment and routine engineering qualification remain
model-free: source extraction, deterministic correctness, provenance/recorder
behavior, regressions and fake-provider qualification do not use live inference.
Model-backed `ocr review` is not a commit, CI or ordinary engineering gate.

Within the agreed D4 scope, standalone native `ocr requirements` research is
permitted through the existing bounded loopback Sub2API proxy: the prepared P5
supplied-requirement and owner-only diagnostics, later independently justified
correction experiments, and frozen matched BEFORE/AFTER studies. Routine model,
effort and finite budget choices are delegated. Preserve oracle independence, exact
revision binding, secure raw evidence, correct controls and ordinary OCR behavior;
qualify improvements beyond P5 and avoid false satisfaction.

Separate authorization remains required for material scope expansion, new financial
commitments, unapproved providers/accounts, production changes, merge decisions or
production adoption. The minimal fork clarification is OCR recorder branch
`50c1fe0…`; it does not grant arbitrary live inference.

## P20 — authorized recorder diagnostics (2026-12-02)

**Status `D4_P20_PARTIAL — SUPPLIED_DIAGNOSTIC_ONLY`.** Iliya authorized two
standalone bounded D4 Requirements runs through loopback Sub2API. Recorder binary
from OCR `50c1fe0…` (SHA-256 `0e6bd6d4…ff8bd72`) is distinct from PR #15 and not
merged. Supplied-requirement P5 diagnostic completed: six requests, 69,681 input /
594 output tokens, 21,602 ms, source-backed `confirmed_violation` of the known
malformed-output contract. It proves source investigation/settlement given the
obligation, not autonomous discovery.

Owner-only P5 diagnostic retained 34 private recorder events, read the actual
producer lines constructing the malformed unavailable fact, and used an append-only
intent revision—but revised only an unrelated resolve-mode obligation. It did not
add the output contract. Its twelfth native request was refused before forwarding at
273,167 bytes over the 262,144-byte cap; the result is `execution_failed`, no finding
and no semantic verdict. It is not retried. Thus trace evidence now supports an
intent/semantic-revision gap plus a separate context-envelope failure; target lines
were visible, so truncation is not the explanation for this missed contract.

Full report: `docs/experiments/d4-p20-authorized-p5-recorder-diagnostics.md`. No
correction is implemented: next requires a separately frozen recorder-enabled
BEFORE/AFTER study with correct and held-back controls. PR #15 remains Ready for
Review, unmerged and not merge-ready.

## P21 — Evidence-Grounded Intent Coverage Correction, Context Efficiency and Safe Repository Workspace Audit (2026-12-02)

**Status `D4_P21_DESIGN_FROZEN — AWAITING_INDEPENDENT_CASES_AND_PROVISIONING`.** This
section records the frozen P21 experiment design. No implementation or live execution
has occurred. PR #15 remains Ready for Review at `f504f018…`, open, unmerged and
undeployed.

### P21.1 Root-Cause Summary (from P20)

| Finding | Evidence |
|---------|----------|
| Supplied-requirement detection works | P20 Diagnostic A: 6 requests, valid `confirmed_violation` of P5 malformed-output contract |
| Owner-only autonomous discovery fails | P20 Diagnostic B: Initial intent missed output contract; model SAW target lines 59–65; used `declare_intent` revision but added unrelated R4; request 12 refused at 273,167 B > 262,144 B cap |
| Truncation did not hide target contract | P20 trace: target lines 59–65 rendered in model-visible response despite `truncated` status |
| Context-envelope failure is separate | 341k input tokens, 26 reads, 11 truncations → body cap breach before final settlement |

**Root cause isolated to**: Autonomous intent coverage — the model observes relevant source but does not convert observed output contracts into mandatory obligations via the available revision mechanism.

### P21.2 Minimal Correction (Frozen Design)

**Treatment**: Add a targeted prompt clause to `requirements_intent.md` triggering a proportional, evidence-grounded contract-coverage reassessment using the existing append-only `declare_intent` revision mechanism.

**Exact addition** (after line 27 of `requirements_intent.md`):

```markdown
- After reading source that produces or validates an output artifact the task
  concerns, pause and check: does the current frozen intent include a mandatory
  obligation for that artifact's required shape, content or contract? If the
  observed evidence establishes a concrete output requirement that is not yet
  declared, call `declare_intent` again with `revises` set to the current
  intent digest and a `revision_reason` citing the observation. Do not add
  obligations the evidence does not ground; preserve uncertainty instead.
```

**Constraints satisfied**:
- No second model call, judge, runtime, planning framework, or retrieval infrastructure
- No automatic requirement proliferation or forced revision on every read
- No Review Router-specific names, new constants, or product logic changes
- Uses existing `declare_intent` tool and append-only revision semantics
- Architecture unchanged; prompt-only adjustment

### P21.3 Frozen BEFORE/AFTER Comparison

| Dimension | BEFORE | AFTER |
|-----------|--------|-------|
| Investigator commit | `f504f01` (PR #15 head) | `f504f01` + prompt adjustment only |
| Recorder | P19 branch `50c1fe0` (opt-in) | Identical |
| Model | `gpt-6.1-terra` via loopback Sub2API | Identical |
| Request cap | 24 | Identical |
| Body cap | 262,144 bytes | Identical (do NOT increase) |
| Token caps | 262,720 in / 8,192 out per request | Identical |
| Candidate | P5 base `f69e348` → head `3439b31` | Identical |
| Owner task | P5 owner-only text | Identical |
| Oracle | Frozen P5 oracle | Identical |

### P21.4 Required Case Families (Matched Invariants)

| Family | Cases | Independence | Status |
|--------|-------|--------------|--------|
| P5 Omission | P5 owner-only | Development (known) | Ready |
| P5 Correct Control | P5 supplied-requirement | Development (known) | Ready |
| Review Router Span-Coverage | Omission/control pair | **Non-independent** (same codebase) | Ready |
| Quota-Service Fixture | S1 complete, S2 incomplete | Independent oracle (P13 qualified) | Ready |
| Held-Back Real Project | ≥1 output-contract case | **Must be independently oracled** | **NOT YET QUALIFIED** |
| Cross-Component Real Project | ≥1 cross-component case | **Must be independently oracled** | **NOT YET QUALIFIED** |

**Gate**: Formal BEFORE/AFTER batch does not execute until at least one genuinely held-back, independently oracled non-Review-Router real-project case is qualified. P5 is a development case, not an untouched evaluation.

### P21.5 Scoring Rubric (Frozen)

| Category | Metrics |
|----------|---------|
| Autonomous requirement discovery | Mandatory recall, mandatory precision, missing output obligations, unsupported inferred requirements, correct optional/ambiguous classification, intent revisions, grounded provenance |
| Correctness | Correct violation detection, correct satisfaction, false satisfaction, false violation, justified inconclusive, missed defects, non-verdict runs |
| Efficiency | Model requests, input/output tokens, source searches, files/lines inspected, tool-response truncation, serialized request sizes, wall-clock latency, gateway quota consumption |

**Critical**: An unrelated finding does not count as detecting the target omission. A supplied-requirement success does not count as autonomous discovery. A body-cap refusal is not a semantic verdict.

### P21.6 Context-Envelope Mitigation (Engineering, Not Causal)

The P21 batch uses a 5-request design (4 investigation + 1 grace) instead of P20's 24-request cap, inherently limiting conversation growth. No proxy body-cap increase. If AFTER still hits cap → report as limitation, keep case unqualified. Same bound for BEFORE and AFTER.

### P21.7 Adoption Gate (Frozen)

Recommend adoption **only if**:
- Known P5 autonomous obligation discovery improves
- Target defect correctly investigated
- Correct controls remain correct
- Independent transfer cases show compatible improvement
- Unsupported requirements do not proliferate
- False satisfaction does not increase
- Source provenance remains valid
- Context/execution overhead remains proportionate
- Ordinary OCR behavior unchanged
- Change fits existing architecture

If evidence insufficient → keep experimental. If correction helps P5 but harms controls → reject. If no independent transfer cases → report improvement only on tested development family.

### P21.8 Workspace Audit Summary (This Phase)

**Canonical repositories**:
1. `D:\Project\open-code-review` — implementation (diverged from PR #15; 4 commits ahead)
2. `D:\Project\agent-teams-ai-task-verification-m2` — research (M2 baseline)

**Necessary linked worktrees**:
- `D:\Project\open-code-review-d4` — PR #15 exact head (`f504f01`)
- `D:\Project\open-code-review-d4-p19` — Recorder branch (`50c1fe0`)
- `D:\Project\_d4p1\tv` — D4 research branch (P20 report, living plan)
- `D:\Project\agent-teams-ai-task-verification-m2-synthetic` — Synthetic D4 pilot

**Opencode session worktrees** (ephemeral, tied to agent sessions):
- `C:\Users\Adak\.local\share\opencode\worktree\2cc14d\d4-p19-recorder`
- `C:\Users\Adak\.local\share\opencode\worktree\f2fcf5\d4-p18-diagnostics`

**Duplicate/unverified folders** (safe-to-retire candidates, subject to approval):
- `D:\Project\_d4p1` — Working directory (not a git repo; contains artifacts, backups, eval runs)
- `D:\Project\agent-teams-ai-task-verification-m2-synthetic;C` — Appears to be a copy artifact

**Unique/unpushed work requiring preservation**:
- `open-code-review` main: 4 commits beyond PR #15 (D12 evidence-assisted)
- `open-code-review-d4-p19`: 1 commit (P19 recorder doc clarification)
- `_d4p1/tv`: P20 report, updated living plan, P20 manifests
- `task-verification-m2-synthetic`: Modified `ledger.jsonl`, local decision package

**No destructive changes in this phase**. Consolidation proposal requires explicit operator approval.

### P21.9 Next Steps (Conditional)

1. **Qualify independent held-back cases** (real-project, non-Review-Router, independently oracled)
2. **Resolve Sub2API provisioning** (operator balance credit for research identity)
3. **Freeze binary SHAs, prompt digests, complete experimental manifest** for both arms
4. **Execute BEFORE batch** (correct controls first, then omissions)
5. **Implement prompt adjustment** in a P21 branch off `f504f01`
6. **Execute AFTER batch** (identical conditions)
7. **Apply independent oracle scoring**; preserve all negative outcomes
8. **Publish two reports**: Requirements Research + Workspace Audit
9. **Update living plan** with actual results and adoption decision

**No merge, no deployment, no PR #15 modification** in this phase.

## P21 — execution result (2026-12-02)

**Status `D4_P21_PARTIAL — CORRECTION_UNPROVEN`.** P20 evidence was verified and
published at research `1f35cac`; both P20 freeze files pass `sha256sum -c`. The
receipt and result hashes are distinct; the equal value is the receipt's
`resultSha256` field. The earlier `P20-F1` claim (empty derived intent in the
failed owner result) is **retracted**: the raw result contains mandatory R1–R4
and intent versions v1 `9b22e054…` and v2 `e6d65846…`. The retraction is recorded
in `d4/p20/EVIDENCE-VERIFICATION-CORRECTION.json`; the original P20 record is
unchanged.

One general treatment was implemented at OCR `f0dfe50` on
`exp/d4-p21-intent-coverage`: a seven-line prompt clause requiring an
evidence-grounded contract-coverage reassessment through the existing
`declare_intent` revision. BEFORE is recorder base `50c1fe0`; AFTER is
`f0dfe50`. Both Windows binaries and the amended bounded proxy are frozen in
`d4/p21/manifest.json` and `d4/p21/FREEZE.sha256`.

The matched six-case study (quota S1/S2, P5 good/omit, held-back span
good/omit) was frozen with controls first, 10 admitted requests, the same
262,144-byte body cap, no retries, and no alternate provider. The first
`quota-s1` BEFORE request reached Sub2API and returned HTTP 503 before account
selection: `no available OpenAI accounts supporting model: gpt-6.1-terra
(pool=0)`. A minimal direct probe also returned 503. The proxy withheld the
response and halted; native status was `partial`/`intent_not_declared`, not a
semantic verdict. The proxy charged its 262,720-input/8,192-output reservation;
no model usage was reported. There was no retry, no alternate model, no
OpenRouter fallback and no gateway account/balance/database change.

The remaining runs were not executed. The treatment commit passed the full
clean-clone `go test ./... -count=1` suite (exit 0, no `FAIL`); this is
model-free engineering qualification, not a semantic result. No P21 mandatory
recall, precision, detection, false-satisfaction, transfer or latency claim is
available. The
treatment remains experimental and is not merge-ready. P21 also completed the
context diagnosis (181,345 retained tool-response bytes, 11 truncations, body
growing to 273,167 B at refused request 12) and the workspace audit
(`docs/experiments/d4-p21-workspace-audit.md`). No new real-project independent
family exists; the corpus remains seven qualified cases.

Full reports: `docs/experiments/d4-p21-requirements-research.md` and
`docs/experiments/d4-p21-workspace-audit.md`. PR #15 remains Ready for Review,
open, unmerged and undeployed at `f504f018…`.

## P22 — availability recovery and matched-continuation result (2026-12-02)

**Status `D4_P22_PARTIAL — COMPARISON_INCONCLUSIVE`.** The exact loopback Sub2API
model `gpt-6.1-terra` recovered from P21's retained `pool=0` outage: one minimal
authenticated probe returned HTTP 200, named the expected observed model and
returned the prescribed response. No account, balance, routing, database or model
configuration changed; no alternate provider/model was used.

P21's 10-request, 262,144-byte envelope was preserved as historical but judged
technically insufficient for the comparable P20 12-turn path. P22 first froze a
12-request/327,680-byte successor, then its proxy rejected that configuration
before dispatch because 262,720 input tokens could not reserve the admitted body
plus 576 special tokens. P22b separately froze the same treatment and all scientific
controls with proxy-valid matched limits: 12 requests, 327,680 body bytes, 328,256
input-token reservation and 3,939,072 aggregate input-token reservation per arm.
This is accounting arithmetic, not a treatment/result adjustment.

P22b quota S1 BEFORE and AFTER controls completed cleanly with the expected model,
no false violation, no cap failure and max bodies 62,274 / 48,568 bytes. The next
P5 good-head BEFORE control used all 12 requests (max body 246,954 bytes) and
reported an unrelated R6 resolve-mode violation on the independently known correct
head, which contains the bounded unavailable-witness fix. This is a control false
violation. The frozen safety rule stopped the batch before P5 AFTER, all omissions
and all remaining cases. No adverse semantic outcome was retried.

No treatment conclusion or transfer claim is supported. The P21 correction stays
experimental; any future investigation of this baseline false violation requires a
new, separately frozen study. Full report:
`docs/experiments/d4-p22-availability-and-comparison.md`. PR #15 remains Ready for
Review, open, unmerged and undeployed.

## P23 — baseline false-violation investigation and requirement precision (2026-12-02)

**Status `D4_P23_PARTIAL — ROOT_CAUSE_CONFIRMED; CORRECTION_UNPROVEN`.** P23
independently settled P22b's disputed R6: the base citation and the observed
mixed-history report mode were real, but the requirement was not. The good head
intentionally introduced that global report-only safety behavior to satisfy the
owner's unavailable-history task, and its excluded owner-authored test explicitly
requires mixed qualified/unavailable witnesses to report-only mode, including after
restore. R6 is thus an unsupported preserved-contract inference and an
evidence-to-claim mismatch—not a citation failure, oracle insufficiency or a known
hidden-model explanation.

OCR `28f84f6…` adds one general six-line prompt instruction: reconcile a prospective
base preserved contract with the owner task and an observed intentional head change;
retain applicable unchanged behavior and uncertainty rather than inventing an
absolute obligation. It has no product-specific term, second judge/runtime or new
provider feature. Focused tests, race test and vet passed under pinned Go 1.26.11;
full Makefile/license/English wrappers remain host/container-limited.

P23's separately frozen study excludes P21's coverage treatment from both arms.
Quota S1 BEFORE/AFTER controls completed without violations. Fresh P5 good BEFORE
then reproduced the same false violation under renamed R4 wording (11 requests,
no cap failure); the frozen stop rule prevented P5 AFTER and all omission runs.
The P23 correction is therefore unproven. No adoption, transfer, merge or PR #15
status change follows. Full report:
`docs/experiments/d4-p23-requirement-precision.md`.

## P24 — corrective evaluation and stop-rule resolution (2026-12-02)

**Status `D4_P24_PARTIAL — CORRECTION_INCONCLUSIVE`.** P24 froze a revised policy
that reuses P23 P5-good BEFORE as an explicitly labelled historical matched baseline
and permits only its corresponding fresh AFTER arm despite the known baseline false
violation. All other safety stops remained active. The exact Sub2API model remained
available and all dispatched calls observed `gpt-6.1-terra`.

P23 AFTER removed the unsupported resolve-mode preserved-contract violation from
the P5 correct head: no violation was admitted, though the run exhausted its
12-request budget. The correction did not suppress the independently oracled quota
S2 startup-sweep defect: BEFORE and AFTER both detected it, with AFTER using five
rather than six requests. However, P5 omission BEFORE and AFTER both missed the
actual malformed unavailable-witness defect and instead reported an equivalent
unsupported resolve-mode concern. Target P5 obligation recall/detection is 0/1 in
both arms. This is a limited known-control precision improvement, not a qualified
general correction or an output-contract-discovery improvement.

No independently oracled non-Review-Router real-project transfer case exists. Keep
the P23 correction experimental; do not merge it into PR #15. Full report:
`docs/experiments/d4-p24-corrective-evaluation.md`. PR #15 remains Ready for
Review, open, unmerged and undeployed.

## P25 — isolated P21 intent-coverage evaluation (2026-12-02)

**Status `D4_P25_PARTIAL — DISCOVERY_UNCHANGED`.** P25 froze P21's seven-line
prompt in isolation against the P19 recorder baseline; P23 was not included.
Historical P24 P5 omission and P23 P5 good BEFORE runs were explicitly reused
under identical model, candidate, scope, recorder and 12-request envelope; time
and run labels differ. The exact model availability probe succeeded. P5 omission
AFTER completed in 9 requests but missed the malformed-output contract (0/1
recall and detection), instead adding the known unsupported resolve-mode
obligation. P5 good AFTER completed in 10 requests with the same false violation;
the frozen control stop prevented quota and span AFTER runs. The historical
BEFORE controls also exhibited that issue; no precision increase or statistical
claim is established. Corpus remains seven qualified cases, with no independent
non-Review-Router real-project family. Keep P21 experimental, do not combine
with P23 by default, and keep PR #15 open and unmerged. Report:
`docs/experiments/d4-p25-intent-coverage-evaluation.md`.

## P26 — evidence-triggered reassessment decision (2026-12-02)

**Status `D4_P26_PARTIAL — CORRECTION_NOT_JUSTIFIED`.** Verified P20/P25 trace
hashes show P25 owner-only read the target head producer and its fallback/invalid
return at lines 59–82 in complete observation `obs-fee596e586933ffd`, declared a
generic artifact obligation, then used intent revision for an unrelated resolve-mode
obligation. P20 supplied diagnostic assessed that same branch against an explicitly
supplied value-level obligation and admitted a violation. This supports a semantic
coverage gap, not knowledge of hidden reasoning. P21's existing reassessment prompt
failed in one developmental run; source navigation alone and later final
reconciliation are plausible but not causally distinguished. No P26 treatment,
source edit or model call was made. Corpus remains seven qualified cases and no
independently oracled non-Review-Router real-project family is qualified. Next:
prepare a discriminating model-free diagnostic and independent oracle before a new
frozen treatment study. Report `docs/experiments/d4-p26-trace-and-intervention-decision.md`.
PR #15 stays Ready for Review, open, unmerged and undeployed.

## P27 — discriminating contract-authority diagnostic and corpus gate (2026-12-02)

**Status `D4_P27_PARTIAL — DISCRIMINATING_EVIDENCE_ONLY`.** P27 added no OCR
mechanism and made no model call. Its evaluator-only `d4/p27/diagnostic.json`
recomputes four private-trace commitments and maps displayed source evidence,
independent contract authority, declared intent and revision availability without
exposing oracle truth to OCR. P25 omission complete observation
`obs-fee596e586933ffd` showed the malformed fallback/validation return at lines
59–82 before an available intent revision; the revision instead admitted unrelated
resolve-mode R5. Thus pure source non-availability is not the sole P5 explanation.
The P23 mixed-history good-control remains the required negative: observed
historical behavior was intentionally superseded and its promotion was unsupported.
This distinguishes visibility from authority and admission, but does not isolate
semantic authority recognition (B) from a decision not to revise (C); no new
treatment is justified. The registry remains seven qualified cases. The existing
non-Review-Router orchestrator candidate lacks pinned task/revisions, an excluded
independent output oracle, scope and reproduction receipts, so it is not counted.
Report: `docs/experiments/d4-p27-contract-authority-and-corpus-qualification.md`.
PR #15 remains open, unmerged and undeployed.

## P28 — admission intervention gate and bounded corpus screen (2026-12-02)

**Status `D4_P28_PARTIAL — INTERVENTION_NOT_JUSTIFIED`.** P21 already asks for
post-read evidence-grounded output-contract reassessment and a cited revision;
P23 separately asks for reconciliation of intentionally replaced base behavior.
No materially distinct evidence-supported intervention was selected, so no P28
treatment, matched design or model call was made. Three existing project histories
were screened under `d4/p28/CANDIDATE-SCREEN.md`. DeepTutor issue #2538 and its
linked local fix supply an authentic task and test lead, not a qualified case:
pinned comparison, independent oracle executions, exclusions and scope remain
outstanding. The candidate is no longer strictly hidden from treatment developers.
Corpus remains seven qualified cases; no independent-project transfer is claimed.
Report `docs/experiments/d4-p28-intervention-gate-and-corpus-screen.md`. PR #15
remains Ready for Review, open, unmerged and undeployed.

## P29 — DeepTutor corpus qualification gate (2026-12-02)

**Status `D4_P29_PARTIAL — CORRECT_INCOMPLETE_PAIR_UNPROVEN`.** Issue #2538 is
an independently authored pre-fix feature proposal with no recorded GitHub body
edits; its referenced `60fb3bdf…` is an ancestor, not the parent, of fix
`3166cda2…` (parent `ce4434e7…`). A model-free synthetic parser probe observed
comment-only heartbeats leave the parent waiting and cause the fix to pause; this
does not validate complete recovery, safety, or a full correct/incomplete pair.
The issue author explicitly distinguished the default Python path from the
experimental TypeScript keepalive reproduction. Full accepted authority, executable
oracle receipts, source scope and oracle exclusion are not established. No new case,
OCR change, treatment, inference or transfer claim; corpus remains seven qualified.
Report `docs/experiments/d4-p29-deeptutor-qualification.md`. PR #15 stays open,
Ready for Review, unmerged and undeployed.

## P30 — DeepTutor authority gate and bounded pivot (2026-12-02)

**Status `D4_P30_PARTIAL — NO_QUALIFIABLE_INDEPENDENT_FAMILY`.** The final
#2538 narrow authority check did not establish an independently accepted pre-fix
TypeScript progress-pause contract; the historical parser probe remains behavioral
observation, not an acceptance oracle. Three alternatives were screened. The
strongest lead is DeepTutor issue #2330 / merged PR #2357: an authentic updater
bug and independently reported synthetic probe, with a 1.7.x-only fix boundary.
No independent reproduction, oracle freeze, authorized scope or qualified pair was
completed; no case is added, and all four real-project cases remain Review Router.
No OCR change or model call. Report
`docs/experiments/d4-p30-authority-gate-and-candidate-pivot.md`. PR #15 remains
Ready for Review, open, unmerged and undeployed.

## P31 — updater oracle and D4 decision (2026-12-03)

**Status `D4_P31_PARTIAL — ORACLE_OR_REVISION_UNPROVEN`.** A frozen synthetic
1.7.x updater probe passed on PR #2357 head `56073ebb…` but could not execute its
baseline behavioral assertions: base `f7aed074…` lacks the registry function the
probe mocks. This is a harness incompatibility, not a baseline defect verdict; no
oracle edit or retry. The original 1.6.x migration is outside the PR's fix scope.
No source scope/exclusion freeze or new corpus case; seven qualified remain.
D4 decision `GENERAL_RELIABILITY_NOT_QUALIFIED`: retain engineering qualification
as research evidence, with known autonomous-recall and precision failures and no
independent real-project transfer. Preferred path B: acquire or separately freeze
a revision-neutral independently grounded probe before evaluating this candidate.
Report `docs/experiments/d4-p31-updater-and-research-decision.md`. No OCR changes,
inference, merge or deployment; PR #15 remains Ready for Review and open.

## P32 — revision-neutral updater behavior (2026-12-03)

**Status `D4_P32_PARTIAL — NARROW_BEHAVIOR_QUALIFIED; CORPUS_BLOCKED`.** A
separate frozen synthetic probe reached the same worker on BASE `f7aed074…` and
PR head `56073ebb…`: with installed server/web and an already-exited child,
BASE scheduled core only and stayed restarting; head scheduled the installed
modules and marked failed. A live-launcher negative control was not a completed
successful restart. Raw frozen receipts, harness fault injection, authorized scope
and oracle exclusions were not completed; no case is registered and corpus stays
seven qualified. Pause this candidate and repetitive corpus search absent genuinely
new independent evidence. No OCR changes or inference; PR #15 remains open,
Ready for Review, unmerged and undeployed. Report
`docs/experiments/d4-p32-updater-revision-neutral.md`.

## P33 — research closure and maintainer handoff (2026-12-03)

**Status `D4_P33_COMPLETE — RESEARCH_CLOSED; MAINTAINER_DECISION_READY`.**
`GENERAL_RELIABILITY_NOT_QUALIFIED` remains authoritative. Corpus validates at
seven qualified pairs across one Review Router real-project family and one quota
fixture family. P32 DeepTutor updater is `NARROW_BEHAVIOR_OBSERVED —
CORPUS_NOT_QUALIFIED`; its observations are transcriptions, not raw immutable
receipts. P21/P23 remain separate and unqualified. PR #15 is open, Ready for
Review at `f504f018…`, managed verify successful, review decision empty and merge
state BLOCKED (specific rule unverified). P19 recorder is not in the PR. Preferred
disposition: maintain the PR unmerged as research and pause semantic experiments;
objective reopening criteria and handoff are in
`docs/experiments/d4-p33-closure-and-maintainer-handoff.md`. No merge, close,
deployment, provider call or new treatment was performed.

## P34 — historical reconciliation and one-time handoff (2026-12-03)

**Status `D4_P34_COMPLETE — HANDOFF_READY; MAINTAINER_DECISION_PENDING`.**
Verified P33 research checkpoint `359f08f7ff873bcda5664691eb1be38c63609e7d`
matches the remote. PR #15 remains OPEN, non-draft at
`f504f018ab842dc919ae3091650d4a924dc6f84c`; managed verify SUCCESS, cubic NEUTRAL,
reviewDecision empty, mergeable MERGEABLE but mergeStateStatus BLOCKED. The exact
blocking rule is not inferred. Latest inspected PR comments contain research
reports, not a newer explicit Iliya disposition. Publication is not approval.
Corpus validator again reports seven qualified pairs, four Review Router cases,
three quota fixtures, three correct controls and four incomplete candidates.

### P0.1 reconciliation (historical text above remains unchanged)

| Original proposal | Current classification |
| --- | --- |
| Native single adaptive `internal/requirementstask` session | **Implemented**; no second engine needed. |
| Fake-provider/real-Git engineering qualification | **Implemented** and historically tested; not semantic accuracy evidence. |
| Source authorization, candidate revision binding, evidence provenance | **Implemented**; P8 corrected commit/blob identity. Guarantees remain scoped, not semantic authority judgments. |
| Typed requirements/results, persisted findings, partial results | **Implemented**; non-verdict and partial interpretations remain **still applicable**. |
| Autonomous intent declaration and append-only revision | **Implemented** later; autonomous mandatory recall and precision remain **unresolved**. |
| Request/token/body caps | **Implemented**; original numerical envelopes **superseded** by separately frozen experiments; observed envelope failures retained. |
| Ordinary OCR compatibility | **Historically tested** within recorded scope; remains **still applicable** for future integration, not universal compatibility. |
| Standalone Sub2API research transport | **Implemented** in later research tooling, **supersedes** the old access assumptions; not a product integration or fresh spending authorization. |
| Original USD 0.90 adaptive and USD 0.46 comparator requests | **Historical-only / superseded** by later delegated bounded research and frozen budgets; not outstanding approval questions or reusable allowances. |
| Initial file/line estimates and tiny P1 scope | **Historical-only** estimates, not the current implementation footprint. |
| P0.1 Option B fixed two-pass fallback | **Historical-only**, not selected or newly authorized; distinct from D12 CheckEvidence. |
| Direction B / D12 check-evidence experiments | **Tested and unsupported for adoption**: historical B4 reported 3/3 correct before/after, zero accuracy gain and greater context/time. PR #15 has no CheckEvidence ingestion/check-only satisfaction path. Keep D12 separate from P21/P23. |
| General reliability and independent project transfer | **Unresolved / not qualified**; engineering success does not resolve them. |

D12 basis: `docs/experiments/d4-p14-maintainer-review-package.md` and
`docs/experiments/d4-p13-requirements-investigator-completion.md`; historical
results were inspected, not rerun. P21 remains a developmental target-recall null;
P23 remains a limited known-control precision signal, with a partial control run
and no independent transfer. DeepTutor remains narrow model-free observation,
not a qualified case. P33's evidence hierarchy and limitations remain authoritative.

### Prepared English handoff — not sent externally

Iliya — D4 research is closed pending new evidence. PR #15 remains open and Ready
for Review at `f504f018…`, with managed CI green but no recorded approval. Native
Requirements integration, authorization and provenance have scoped engineering
evidence; autonomous reliability does not: owner-only P5 repeatedly missed a
mandatory output contract and a correct control received a false violation. P21
did not recover the target; P23 improved one known control without general
qualification. DeepTutor showed a narrow synthetic difference but did not qualify
an independent case; all four real-project corpus cases remain Review Router.
I recommend retaining PR #15 unmerged as research and pausing semantic experiments.
This preserves the work and future requalification, at some maintenance cost,
without promising reliability. Please confirm this PR disposition, or specify an
alternative; no routine experiment approvals are requested.

Reopen only for a qualified independent family, a materially distinct mechanism
supported by new evidence, independently verified recall improvement without
unacceptable precision/legitimate-defect regressions, or explicit maintainer scope
direction. Any one may justify a narrow investigation, never automatic merge or
deployment. P19, P21, P23 and D12 remain separate; no source, prompt, provider,
inference, PR state or deployment change occurred. No P35 is initiated.

## TV-P1 — practical direction (2026-12-05)

**D4 autonomous semantic research remains PAUSED.** Iliya accepted its closure and
retaining OCR PR #15 open and unmerged, and directed a separate practical proposal:
explicit owner requirements, verifiably owner-approved plan revisions where available,
and a prospective genuine Agent Teams task. This is not authorization for production,
automatic enforcement, P21/P23 adoption or a new inference experiment.

The maintained practical proposal and roadmap is
[`docs/experiments/tv-p1-practical-mvp-proposal.md`](../../docs/experiments/tv-p1-practical-mvp-proposal.md).
Choose the existing native supplied-requirements task with a small deterministic
external authority/identity preflight, not another engine. The approval event must be
independently authenticated and bound to the exact owner criteria and plan digest;
no such Agent Teams interface was established in TV-P1. No genuine upcoming approved
task was selected. Pilot execution is blocked until authority, candidate, source
scope, independently frozen evaluation, named reader and an enforceable freshly
calculated budget are established. The first proposed slice is an offline preflight
spike against an actual approval event, not an integration or model run.

Roadmap: D4 completed with general reliability unqualified; TV-P1 proposal only;
then a bounded genuine-task baseline-plus-advisory pilot if GO conditions hold;
autonomous discovery, D12, P21/P23, mandatory CI and production are deferred. Merge
and deployment remain separate maintainer decisions. Preserve all earlier evidence.

## TV-P2 — authority preflight prototype (2026-12-05)

**`TV_P2_PARTIAL — OWNER_IDENTITY_OR_SOURCE_UNVERIFIED`.** A research-only
structural owner-input preflight and six fake-trust tests were added; no genuine
owner authentication, Git/source-scope enforcement or native CLI integration was
qualified. The caller-supplied callback is not itself a trust source. Plan inputs
are rejected; no approved-plan mode is claimed. D4 remains paused. See
`docs/experiments/tv-p2-authority-preflight.md`.

## TV-P3 — trusted Operator invocation and offline E2E (2026-12-05)

**`TV_P3_COMPLETE — OPERATOR_BOUND_OWNER_ONLY_E2E_QUALIFIED`.** A real-Git,
operator-selected local authority artifact now binds immutable owner criteria,
base/head and scope into a supplied-requirements input; adversarial structural tests
and one actual native `--offline-fake` CLI invocation passed. This assumes a trusted
local Operator/process and does **not** establish authenticated Agent Teams owner
identity, approved plan provenance, general CLI race security or semantic accuracy.
Plan input remains rejected. No genuine pilot task was selected; report
`docs/experiments/tv-p3-trusted-invocation-e2e.md`.

## TV-P4 — Operator-bound runner and receipts (2026-12-05)

**`TV_P4_COMPLETE — OPERATOR_RUNNER_AND_RECEIPTS_OFFLINE_QUALIFIED`.** The
research-local manual runner binds TV-P3 authority to actual offline native OCR,
retains a SHA-256 receipt bundle and detects tested tampering. It remains trusted
Operator/process only, with plan mode rejected and no authenticated Agent Teams owner
identity. Fresh private offline receipt verifies source/candidate/scope/R1 plumbing;
no semantic or live-provider claim. See
`docs/experiments/tv-p4-operator-runner-receipts.md`.

## TV-P5 — prospective pilot gate (2026-12-05)

**`TV_P5_PARTIAL — GENUINE_TASK_NOT_AVAILABLE`.** No existing authentic source
met prospective owner-only pilot prerequisites. A ready-to-use freeze, fair baseline,
metrics and G1–G10 gate protocol is published at
`docs/experiments/tv-p5-prospective-pilot-gate.md`. TV-P4 runner is ready only under
trusted local Operator assumptions; provider/pricing/quota/budget/authorization were
not checked and no inference was dispatched. D4 stays PAUSED.
