# D4-P10 — frozen experiment repair, reproducible binaries and the credential gate

**Status: `D4_P10_OFFLINE_READY — AWAITING_APPROVED_PROVIDER_ACCESS`**

The three experiment-readiness defects P9 found are closed and the bounded execution mechanism is
qualified for both arms. The controlled comparison was **not** executed, because no approved
OpenRouter credential is reachable in this environment, so no paid request was attempted and USD 0.00
was spent. The access verdict for Part E is exactly
`D4_P10_ACCESS_BLOCKED — APPROVED_PROVIDER_CREDENTIAL_MISSING`.

A finding that changes the science: the frozen v1 comparison could not have measured the prompt
even if it had run. The AFTER commit is a 27-file refactor plus four prompt lines, and v1 planned to
compare fresh AFTER runs against historical P5 BEFORE runs. P10 replaces that with a prompt-only
matched-pair design, and states that explicitly rather than quietly re-scoring the old numbers.

## 1. Checkpoints

| Repository | Commit | State |
| --- | --- | --- |
| `agent-teams-ai/open-code-review` | `f504f018ab842dc919ae3091650d4a924dc6f84c` | clean, branch `d4-p6` tracking `origin/exp/d4-requirements-investigator` |
| `agent-teams-ai/task-verification` | `a89b9e001dd963bfe33607e3d28c9d8cc8e048f1` (+ this phase's commit) | clean at start and end of the phase work |

Ancestry holds: `e9aff15` (BEFORE) and `54ba6ce` (AFTER) are both ancestors of OCR HEAD and all three
resolve as commits. PR #15 is still `OPEN`, `isDraft: true`, `MERGEABLE`, `mergedAt: null`, head
`f504f01`, CI run `46473171543` passing.

Freeze, corpus and integrity checks were all re-run and pass: P7 `7/7`, P8 `3/3`, P9 `2/2`, corpus
`7 qualified, 0 candidate, 3 correct controls, 4 incomplete, 4 real-project, 3 fixture`, P7 research
tests `9/9`.

**Correction to P9.** P9 recorded that the P5 proxy wrapper "is gone" and had to be rebuilt. It is
not gone. `synthetic/tooling/openrouter-bounded-proxy.mjs` (25,372 B), `proxy-audit.test.mjs`,
`proxy-selftest.mjs`, `d4/p3/{launcher,ledger,limits,mode,fake-upstream}.mjs` and the P5 launcher are
all present and unmodified; P9's search filter missed them. P10 re-qualified the existing mechanism
instead of writing a replacement, which is what the brief asked for and what P9 wrongly believed was
impossible.

## 2. Part A — the seven-versus-eight discrepancy

`d4/p7/design.json` has `budget.planned_runs: 8`, seven `primary_cases`, and
`budget.ceiling_basis: "8 runs x 24 requests x USD 0.0055"`.

The eighth run is **`RR-omit-C`**, the source+tests access repeat of the real omission. v1 names it
once, in `unavoidable_differences`: it hit a provider 403 at 21 requests, so BEFORE for that
configuration is "not executed", not a false completion. The ceiling arithmetic (`8 x 24`) confirms
it was budgeted as that repeat.

Classification: a **previously planned but omitted repeat of an existing case**, never added to the
run table. It is not an independent case, not a historical counting error, and not a compatibility
probe. It cannot be dispatched as a scientific case — it has no BEFORE verdict — so P10 neither
invents an eighth case nor counts a recorded non-verdict as a run. The source-versus-source+tests
comparison it would have supported is recorded as not executed. P9's conclusion ("do not dispatch
eight") stands; its premise ("no eighth run is named") was incomplete.

### The successor design

`d4/p10/design-v2.json` (`d4-p10.design/v2`) supersedes `d4/p7/design.json` by digest
(`sha256:079c7b53…`) without editing it. It keeps the hypothesis, the seven corpus cases, the owner
texts and the oracle truth, and changes only what neither v1 nor P9 had resolved:

* **Three arms.** `before` (`e9aff15`) is contextual; `after` (`54ba6ce`) is the treatment;
  `control` is `54ba6ce` with the four P6 guidance lines reverted to the `e9aff15` prompt text. Only
  `control` and `after` are causal, and they are identical except for those four lines.
* **Why.** `e9aff15..54ba6ce` is 27 files, +2593/−2144, including `runner.go` → 6 files and
  `tools.go` → 7 files. A BEFORE-versus-AFTER difference would confound the prompt with that
  refactor. This is recorded as `confounder` in the design rather than hidden.
* **Five matched cases, ten executions, not eight:**

| Case | Control | Treatment | Requests |
| --- | --- | --- | --- |
| `fixture-quota-s1-correct-control` | `P10-C-S1` | `P10-A-S1` | 16 |
| `review-router-good-head-460ddc95` | `P10-C-RG` | `P10-A-RG` | 24 |
| `review-router-good-head-755a6443` (held back) | `P10-C-HG` | `P10-A-HG` | 24 |
| `review-router-omit-span-coverage-06941586` (held back) | `P10-C-HO` | `P10-A-HO` | 24 |
| `review-router-omit-3439b317` | `P10-C-RO` | `P10-A-RO` | 24 |

  plus two historical reproducibility executions (`P10-B-RG`, `P10-B-RO`) that check whether the
  attested `e9aff15` build reproduces the P5 verdicts, and four **deferred** fixture runs (`S2`, `S3`,
  both arms) that need a separate frozen amendment.
* **Ordering.** Correct controls before omissions, control before treatment inside each pair, so a
  control regression or a budget stop is seen before the decisive omission is paid for.
* **Stop rules.** Halt before the omissions on any false violation on a correct control; halt on any
  overrun, unresolved liability, provider refusal, proxy fail-closed event or unattested binary; never
  rerun a case because its result is unfavourable.
* **Retention.** Every requested field per run (ID, candidate, arm, owner text and digest, revisions,
  access, model, allowance, caps, exclusions, scoring policy, artifact location, termination
  condition) is in each run entry, and `d4/p10/freeze-runs.mjs` hashes every retained artifact before
  scoring and refuses a run that changed afterwards.

Excluded, with reasons in the design: `S2` (no artifact obligation), `S3` (cross-component discovery
is a different variable), and `RR-omit-C` (no BEFORE verdict). Nothing was added to preserve the
number eight.

## 3. Part B — rebuilt and attested binaries

`d4/p10/attest.mjs` builds each arm in a detached clean worktree, twice, and requires the two
binaries to be byte-identical. Receipts are `d4/p10/binaries/{before,after,control}.json`, aggregate
`d4/p10/binaries/attestation.json`.

| Arm | Source commit | Tree | Binary SHA-256 | Reproducible | Package tests |
| --- | --- | --- | --- | --- | --- |
| before | `e9aff15` | `5f438d73` | `4c7f1ea78472c1234162e0d92a6858ed1f2dd341cbe8b225eb4b0c2a1cc3862c` | yes (2/2 identical) | pass |
| after | `54ba6ce` | `9e25774e` | `358400b895a56391ea2a80d2c9e1f6c5c47470b3ebdb9f82b0aff9ce474b26f3` | yes (2/2 identical) | pass |
| control | `54ba6ce` + local revert `6ec1d436` | `eb8d6686` | `1dfa44de6c747451b2740279ce21c5f00cdebc0281819eec59ae2fd4fdeea915` | yes (2/2 identical) | pass |

Recorded per receipt: commit, tree, clean git state, `go1.27.4 windows/amd64`, command
`go build -trimpath -buildvcs=true -o <bin> ./cmd/opencodereview`, flags, both build digests, binary
SHA-256, `--version` stamp (`open-code-review dev windows/amd64`), `go.mod`/`go.sum` digests, prompt
digest and the package test result. The control arm's revert is a reviewable patch,
`d4/p10/control/prompt-revert.patch`, committed locally and not pushed.

These digests differ from the P9 binaries (`b9cdf796…`, `632f74da…`) because P9 did not build with the
same flags; the attested builds supersede them. `ocr-p5.exe` remains evidence of its earlier
execution and is **not** used as a controlled BEFORE binary: its stamp is
`v0.0.0-20261129185129-5ca4fa044b44+dirty` and its content matches an uncommitted `e9aff15` tree, so
it has no authenticable clean identity.

### The isolated variable

Prompt digests: before `≠` after, control `=` before, control runtime `=` after. Embedded-binary
fingerprints agree: the P6 sentence `required shape or content` occurs **0** times in the before
binary, **0** in the control binary and **1** in the after binary; the shared control string
`preserved_contract` occurs in all three. The prompt file delta is exactly +4 lines and nothing else;
the refactor around it is the recorded confounder, which is why the causal pair is control/after.

## 4. Part C — restored and re-qualified bounded execution

Reused unchanged: `synthetic/tooling/openrouter-bounded-proxy.mjs` (sha256 in
`d4/p10/qualification.json`), `d4/p3/ledger.mjs`, `d4/p3/fake-upstream.mjs`. Added for P10:
`d4/p10/launcher.mjs` (arm-aware, verifies the attestation receipt before dispatch, and a
`--qualification` mode that points the unmodified proxy at the committed fake upstream),
`d4/p10/review-smoke.mjs`, `d4/p10/freeze-runs.mjs`, `d4/p10/record-qualification.mjs`.

| Suite | Result |
| --- | --- |
| `proxy-selftest.mjs` | 1/1 — `200,200,200,429`; 3 accepted, 1 refused before forwarding; output ceiling injected; credential absent from ledger; provider contacted: false |
| `proxy-audit.test.mjs` | 20/20 — byte-based input ceiling, 65,536 admitted vs 65,537 refused, usage above ceiling halts the run |
| `d4/p3/tests/{ledger,mode,proxy-restart}.test.mjs` | 37/37 — N admitted and N+1 refused before dispatch, restart replays the ledger and cannot reset the allowance, an in-flight reservation survives a kill, missing usage keeps the reservation, malformed JSON and oversized bodies refused before dispatch, corrupted ledger fails closed |

Three attested binaries were then driven through the proxy to the fake upstream:

| Arm | Run | Forwarded | Upstream receipts | Reserved before forward | No bypass |
| --- | --- | --- | --- | --- | --- |
| control | `P10-C-S1` | 16 | 16 | yes | yes |
| after | `P10-A-S1` | 16 | 16 | yes | yes |
| before | `P10-B-RO` | 24 | 24 | yes | yes |

The ordinary `review` entry point was also exercised (`d4/p10/runs/qual-review/smoke.json`): exit 0,
1 request forwarded, output written, child had no provider credential.

Negative controls, all refused: a non-https upstream without `--allow-insecure-upstream` ("refusing
to start"); a corrupt ledger with `--ledger-replay` (starts with allowance 0 and answers `402` — it
fails closed in effect, though it binds its port first, which is recorded as a limitation rather than
claimed as a startup refusal); live dispatch without `--authorize-live`; dispatch with a binary that
does not match its receipt; live dispatch with no credential. Credential scrubbing is asserted after
every run: the qualification sentinel appears in no `run.log`, ledger, `proxy.log` or `receipt.json`.

**Limitation.** These are scripted fake responses. They prove transport, admission, reservation and
refusal, and nothing about model quality. All three runs stop at `intent_not_declared` and consume
their full allowance because the committed fake script predates the intent gate; those scripted turns
are never scored and no semantic claim is made from Part C.

## 5. Part D — the enforceable boundary

Reservation is a bound at the enforced caps, priced at the frozen list rate — not an average, not a
P90, not a historical maximum:

* enforced per request: 262,144 input bytes, 262,720 input tokens, 8,192 output tokens;
* per-request reservation: `262720 × 6.99e-8 + 8192 × 1.4e-6 = 0.0298329`, rounded up to **USD 0.029833**;
* per run: fixture (16 requests) **USD 0.48**, real (24 requests) **USD 0.72**;
* principal (10 runs) **USD 6.72**, historical (2 runs) **USD 1.44**, total **USD 8.16**;
* **frozen batch ceiling: USD 8.20**; deferred fixture set (4 runs, USD 1.92) needs its own amendment;
* expected actual at the P5 observed mean (0.003173/request × 272 requests): **USD 0.86**.

The launcher reserves atomically before each run, refuses a run whose reservation the remaining
ceiling cannot cover, records actual charge separately, and halts on overrun or unresolved liability;
`d4/p10/tests/p10.test.mjs` holds the arithmetic to the design. v1's USD 1.50 / USD 0.15-per-run figure
is superseded: it was derived from one maximum run charge and cannot cover a matched-pair study.

## 6. Part E — approved credential

Checked the launcher's mechanism and the environment, without reading unrelated files:
`OPENROUTER_API_KEY`, `OPENROUTER_KEY` and `OPENROUTER_API` are all absent. No metadata call and no
inference were made, so the workspace state remains unknown rather than asserted.

Consequence: **`D4_P10_ACCESS_BLOCKED — APPROVED_PROVIDER_CREDENTIAL_MISSING`**. The safe mechanism is
the launcher environment only — `OPENROUTER_API_KEY` in the operator's shell or an untracked
environment file that the launcher reads and the child never inherits (the launcher deletes it from
`childEnv` and asserts the value never reaches a retained artifact). No credential belongs in a
committed file, a log, a receipt or this repository. Once supplied, the read-only check is: validate
the key, then read funding, workspace budget, spend, reset policy, model access and outstanding
liability; if the previously reported USD 10 workspace restriction is still active, stop with
`D4_P10_ACCESS_BLOCKED — PROVIDER_WORKSPACE_LIMIT` instead of switching key, account or provider.

## 7. Parts F and G — not executed

No matched pair ran, so there is no BEFORE/AFTER result, no `improved`/`regressed` classification and
no recommendation. `D4_P10_COMPLETE` is unavailable: it requires real, comparable model measurements,
and deterministic fake-provider traffic is not one. Every run is reported as **not executed**.

## 8. Part H — verification actually performed

* P10 design tests `10/10` (`node --test d4/p10/tests/p10.test.mjs`): pair completeness and identity,
  historical arm excluded from causality, oracle never authorized, task digests unchanged,
  reservation dominates the cap-priced charge, ceiling covers the batch, deferred runs excluded,
  v1 budget marked superseded.
* P7 corpus and freeze tests `9/9`; corpus validator `7 qualified, 0 candidate`; freeze manifests
  P7 `7/7`, P8 `3/3`, P9 `2/2`.
* Proxy suites: `1/1`, `20/20`, `37/37`; three-arm fake-upstream qualification; one `review` smoke.
* Five negative controls refused; credential scrub asserted after every run.
* Go build, reproducibility (2/2 identical per arm) and `go test ./internal/requirementstask/` in each
  arm's clean worktree: pass.
* No OCR source was changed in P10, so no new Go/CI run was needed; PR #15 stays Draft with its
  passing run `46473171543`.

## 9. Part I — evidence published

New: `d4/p10/{design-v2.json,candidates.json,launcher.mjs,attest.mjs,review-smoke.mjs,freeze-runs.mjs,record-qualification.mjs,update-plan.mjs,qualification.json,binaries/,control/}`, `d4/p10/tests/p10.test.mjs`, `d4/p10/evidence/` (each qualification run's receipt, ledger, command and result), this report. P7/P8/P9 documents and frozen manifests are unedited.

Run directories stay local: `d4/p10/runs/` is gitignored because a qualification run materializes a 132 MB candidate worktree. The distilled receipts and ledgers are committed under `d4/p10/evidence/`, and each local run root carries its own `freeze.sha256` (`freeze` then `verify` both re-passed: 40, 40 and 947 artifacts).

## 10. Deliverables

| # | Deliverable | Value |
| --- | --- | --- |
| 1 | SHAs | OCR `f504f018ab842dc919ae3091650d4a924dc6f84c`; research `a89b9e001dd963bfe33607e3d28c9d8cc8e048f1` + this commit |
| 2 | Design IDs | original `d4/p7/design.json` `sha256:079c7b53…`; successor `d4/p10/design-v2.json` (`d4-p10.design/v2`) |
| 3 | Run matrix | 5 matched cases × 2 arms = 10 principal, 2 historical, 4 deferred (§2) |
| 4 | Binary hashes | before `4c7f1ea7…`, after `358400b8…`, control `1dfa44de…` (§3) |
| 5 | Prompt fingerprints | delta exactly 4 lines; P6 sentence 0/0/1 in before/control/after; `preserved_contract` present in all |
| 6 | Proxy qualification | reused unchanged; suites 1/1, 20/20, 37/37; three arms through the proxy; 5 negatives refused |
| 7 | Provider access | `D4_P10_ACCESS_BLOCKED — APPROVED_PROVIDER_CREDENTIAL_MISSING`; workspace state unknown |
| 8 | Budget | USD 0.029833/request, 0.48/0.72 per run, ceiling **USD 8.20** for 12 planned runs |
| 9 | Model outcomes | none — not executed |
| 10 | Freeze and oracle | P7 7/7, P8 3/3, P9 2/2, corpus 7 qualified; qualification runs frozen and re-verified |
| 11 | BEFORE/AFTER analysis | not executed; design corrected so a future execution can measure the prompt alone |
| 12 | CI and tests | P10 10/10, P7 9/9, proxy 1/1 + 20/20 + 37/37, per-arm package tests pass; PR #15 CI `46473171543` |
| 13 | Limitations | no credential; one sample per pair would still be one sample; control arm is an author-derived revert; corrupt ledger binds before refusing; fake script predates the intent gate |
| 14 | Recommendation | keep PR #15 Draft; restore the credential and a workspace limit above USD 18.03 (already spent ≈ 10.03 + ceiling 8.20) before dispatching the 12 principal/historical runs |
| 15 | Message for Iliya | see below |

## 11. Message for Iliya

> P10 fixed the experiment instead of spending on it. The 8-versus-7 gap is the `RR-omit-C` repeat
> that never produced a verdict, so I did not invent an eighth case; the successor design uses five
> matched pairs — ten executions — with a prompt-only control, because the AFTER commit is also a
> 27-file refactor and comparing fresh AFTER runs to the historical P5 sample would have measured the
> refactor. Both arms and the control now build reproducibly from clean worktrees, with hashes,
> prompt fingerprints and package tests recorded per arm. The proxy P9 thought was lost is intact; I
> re-qualified it and drove all three binaries through it, plus 58 proxy tests and five refusals. The
> budget is now a real bound: USD 0.029833 per request at the enforced caps, USD 8.20 for the twelve
> planned runs, not the USD 1.50 figure. Nothing ran: there is still no `OPENROUTER_API_KEY` here, and
> the workspace was last seen at USD 10.03 of 10.00. To proceed I need the key set in the launcher
> environment and a workspace limit of at least USD 18.03; then the twelve runs can execute as frozen,
> and no result exists to report until they do.

## 12. Status

`D4_P10_OFFLINE_READY — AWAITING_APPROVED_PROVIDER_ACCESS`

Everything that can be established without a provider is established and attested. The controlled
comparison is not executed, and no claim about the P6 guidance is made from scripted traffic.
