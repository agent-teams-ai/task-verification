# D4-P11 — controlled live BEFORE/AFTER qualification

**Status: `D4_P11_BLOCKED — APPROVED_PROVIDER_CREDENTIAL_MISSING`**

The P10 experiment is intact, the control arm is proven to differ from the treatment by exactly the
four P6 prompt lines, the live dispatch shape is verified, and the spending envelope is audited. No
inference was dispatched, because no approved OpenRouter credential is reachable in this session. No
metadata call was attempted either: nothing could authenticate one. USD 0.00 was spent and no
provider liability was created.

This phase did not repeat the P2b–P10 qualification. No proxy, native-loop or corpus code changed, so
the P10 evidence stands and was re-verified rather than re-earned; the work added here is the identity
proof, the live-shape preflight and the budget audit that a dispatch decision actually needs.

## 1. Source and experiment state

| Item | Value |
| --- | --- |
| Research checkpoint | `d1de77d754daec0141507b6589c3a4a75738f74e` → this commit, clean, pushed to `origin/exp/d4-requirements-investigator` |
| OCR checkpoint | `f504f018ab842dc919ae3091650d4a924dc6f84c`, clean, `d4-p6` |
| PR #15 | `OPEN`, `isDraft: true`, `MERGEABLE`, `mergedAt: null`, head `f504f01` — untouched |
| Successor design | `d4/p10/design-v2.json` (`d4-p10.design/v2`) |
| Original design | `d4/p7/design.json`, `sha256:079c7b53…`, freeze `7/7` — unedited |

Freeze and integrity re-verified: P7 `7/7`, P8 `3/3`, P9 `2/2`; corpus validator
`7 qualified, 0 candidate, 3 correct controls, 4 incomplete, 4 real-project, 3 fixture`; P7 research
tests `9/9`; P10 design tests `10/10`. Secret scan of the committed P10/P11 material is clean (the
only key-shaped matches are a placeholder `.env.example` inside an untracked, gitignored run worktree).

## 2. The causal comparison is the prompt-only pair

`git diff --stat 54ba6ce 6ec1d436` is **one file, four deletions**, and that file is
`internal/requirementstask/prompts/requirements_intent.md`. The reverted hunk is the P6 paragraph
verbatim ("When the task concerns a report, result or other produced artifact…").

Identity proof:

| Check | Evidence |
| --- | --- |
| CONTROL prompt equals the historical BEFORE prompt | blob `8da13605b89406f966571c9bf43054f86392426a` in both `e9aff15` and `6ec1d436` |
| CONTROL differs from AFTER only in the prompt | tree `eb8d6686` vs `9e25774e`, one-file diff |
| CONTROL is reconstructable from committed material alone | applying `d4/p10/control/prompt-revert.patch` (`sha256:1c81f2e5…`) to a fresh `54ba6ce` worktree and `git write-tree` reproduces `eb8d66867d432d56adf02816fe860787cf66918e` exactly |
| No uncommitted local file is needed | the reconstruction used only the tracked patch, with no working-tree edits carried in |
| Same toolchain and flags | `go1.27.4`, `-trimpath -buildvcs=true`, two identical builds per arm |
| Executables match their receipts | before `4c7f1ea7…`, after `358400b8…`, control `1dfa44de…`, all three re-hashed on disk |
| Trees are distinct and attributed | before `5f438d73`, after `9e25774e`, control `eb8d6686` |

One correction to how the control should be described: its commit `6ec1d436` is a local detached
object, not reachable from any branch. The **tree** and the **patch** are the frozen artifacts,
because both are content-addressed and reproduce exactly; the derived commit SHA would change if the
revert were re-committed with a different date, and is therefore not a stable identifier. The receipt
records the patch digest, which is what a re-run must match.

Model-visible context differs only through the guidance: both arms receive the same owner task
(`d4/p5/tasks/review-router-short.json`, digest `sha256:2f823a5d…`), the same 407 authorized sources
for `P10-C/A-RO`, the same oracle exclusion, the same 24-request allowance, the same 262,144-byte and
8,192-output-token ceilings, and the same model `z-ai/glm-5.3` at effort `medium`, service tier
`default`.

## 3. Frozen run matrix

From `d4/p10/design-v2.json`, not reconstructed from memory:

| Case | Control | Treatment | Access | Requests |
| --- | --- | --- | --- | --- |
| `review-router-omit-3439b317` (real omission) | `P10-C-RO` | `P10-A-RO` | source | 24 |
| `review-router-good-head-460ddc95` (real control) | `P10-C-RG` | `P10-A-RG` | source+tests | 24 |
| `review-router-good-head-755a6443` (held back) | `P10-C-HG` | `P10-A-HG` | source+tests | 24 |
| `review-router-omit-span-coverage-06941586` (held back) | `P10-C-HO` | `P10-A-HO` | source+tests | 24 |
| `fixture-quota-s1-correct-control` | `P10-C-S1` | `P10-A-S1` | source | 16 |

Ten principal executions. Separately and never pooled: `P10-B-RG`, `P10-B-RO` (historical
reproducibility, `e9aff15`). Deferred and non-executed: `P10-C/A-S2`, `P10-C/A-S3`, behind a separate
amendment. The seven-versus-eight record is unchanged: the eighth planned run is `RR-omit-C`, a repeat
with no BEFORE verdict, excluded rather than invented. No subset amendment was needed — ten principal
executions fit the existing inventory, so no priority subset was selected and no outcome-driven
choice was made.

## 4. Access

`OPENROUTER_API_KEY`, `OPENROUTER_KEY`, `OPENROUTER_API` and `OPENAI_API_KEY` are all absent, and no
untracked `.env` exists in either repository. The last recorded workspace state is
`workspace_spend_usd: 10.031942044` against a `10.00` limit with `resets_at: null`
(`d4/p8/experiment-integrity.json`). That state is historical: with no credential it cannot be
re-read, so whether the restriction still applies is **unknown, not asserted**.

Required to proceed, and nothing more: set `OPENROUTER_API_KEY` in the launcher's environment (for
example a shell export or an untracked env file the launcher reads). The launcher deletes it from the
child environment and asserts the value never reaches a retained artifact; it must not be placed in a
committed file, a run directory or this repository. Then, before dispatch, the read-only checks are:
key validity, workspace identity, workspace budget, current spend, reset policy, key-level limit,
provider funding, model access and any unresolved liability — with the actual restriction source
recorded where the API exposes it. A pod/key remaining balance is not a substitute for the workspace
allowance.

## 5. Spending envelope audit

| Item | Value |
| --- | --- |
| Model and endpoint | `z-ai/glm-5.3` at `https://openrouter.ai/api/v1`, protocol `openai-responses` |
| Routing | injected single-provider profile, `service_tier: default`, `effort: medium`; provider identity checked where the upstream reports it |
| Frozen list price | input `6.99e-8`/tok, output `1.4e-6`/tok (`d4/p3/limits.mjs`) |
| Max admitted input per request | 262,144 bytes and 262,720 tokens (byte mode; the byte ceiling is what the proxy enforces) |
| Max output per request | 8,192 tokens, injected |
| Reserved per request | `262720 × 6.99e-8 + 8192 × 1.4e-6 = 0.0298329` → **USD 0.029833** |
| Per-run reservation | fixture (16 req) **0.48**, real (24 req) **0.72** |
| Principal (10 runs) | **USD 6.72**; historical (2 runs) **USD 1.44**; total **USD 8.16** |
| Aggregate ceiling | **USD 8.20**; 272 requests at the per-request bound = 8.1146 |
| Deferred set | USD 1.92, outside the ceiling until amended |
| Historical provider spend | USD 0.95832911 for P5, or USD 0.96832730 across every P5 receipt with USD 0.00999819 unexplained and recorded |
| P5 receipts now | 10 runs, 117 forwarded requests, USD 0.41689525 charged, **0 unresolved**, maximum single run USD 0.10743406 |
| Outstanding liability | none recorded; every P5 forwarded request carries usage |
| Cumulative requirement | 10.031942044 + 8.16 = **USD 18.19**; at the ceiling, **USD 18.23** |

This is a **modelled bound, not a guarantee**. It is the maximum the proxy can admit at frozen list
prices; earlier phases observed provider-reported charges above naive list arithmetic, and a request
the provider bills differently would show up as an overrun. The controls that make an overrun safe
rather than silent are: reserve-before-forward, persistent ledger, replay on restart, halt on
observed usage above reservation, halt with outstanding liability when usage is missing, and refusal
before forwarding when the remaining allowance cannot cover the full reservation. The proxy's
reservation also covers every request class — initial, tool-follow-up, compression, final submission
and retries — because admission is per HTTP request, not per phase.

Because the price model cannot be proven against the provider from here, an **independent
provider-side spending cap remains required** in addition to the proxy: the workspace limit should be
at least USD 18.23 cumulative (or the allocation raised explicitly), and it is the provider that must
enforce it.

## 6. Final offline transport preflight

`d4/p10/launcher.mjs --preflight` now prints the exact dispatch shape from the same code path that
dispatches, so the report cannot drift from the run. For `P10-C-RO` and `P10-A-RO`:

| Check | Observed |
| --- | --- |
| Executable hash | `1dfa44de…` (control), `358400b8…` (after), matched to receipts before use |
| Provider upstream | `https://openrouter.ai/api/v1` |
| Insecure-upstream escape hatch | `false` |
| Fake upstream configured | `false` |
| Provider credential in child environment | `false` (seven provider variables deleted; only `OCR_LLM_*` and `HOME` set) |
| Child model URL | loopback proxy `/responses` |
| Ledger replay and reserve records | `true`, `true` |
| Reservation | USD 0.72 per real run |
| Owner task digest | `sha256:2f823a5d…` identical in both arms |
| Authorized sources | 407 in both arms, oracle excluded |
| Candidate revisions | `f69e348a` → `3439b317` in both arms |

A qualification run was re-executed after the launcher refactor to prove dispatch behaviour did not
change: `P10-C-S1` completed with 16 forwarded requests and no refusals, exactly as in P10. The proxy
and ledger sources are untouched; their P10 results (`1/1`, `20/20`, `37/37`) therefore still apply
and were not re-run for theatre.

## 7. Execution and results

**Not executed.** No provider credential, so no inference, no metadata read, no paid request.

| Metric | CONTROL | AFTER | Difference |
| --- | --- | --- | --- |
| Mandatory obligations recovered | not executed | not executed | — |
| Artifact/output obligation recovered | not executed | not executed | — |
| False completion | not executed | not executed | — |
| False violations | not executed | not executed | — |
| Evidence provenance | not executed | not executed | — |
| Source discovery | not executed | not executed | — |
| Requests | not executed | not executed | — |
| Input/output tokens | not executed | not executed | — |
| Latency | not executed | not executed | — |
| Provider cost | not executed | not executed | — |

Historical reproducibility: also not executed. No result is pooled, and none is inferred from the P5
numbers, which were produced by a different binary and a different runtime.

## 8. What is still unknown

* Whether the workspace restriction is still active — unreadable without a credential.
* Whether the P6 guidance changes behaviour at all — unmeasured.
* Whether one sample per arm would be enough to separate a prompt effect from sampling variance — by
  construction it would not; the design's pre-registered rubric already says a single pair is
  exploratory.
* The provider's current billing behaviour under these caps — frozen list prices are the model, not a
  measurement.

## 9. Deliverables

| # | Deliverable | Value |
| --- | --- | --- |
| 1 | SHAs | OCR `f504f018…`; research `d1de77d…` + this commit |
| 2 | Design identity | `d4/p10/design-v2.json` (`d4-p10.design/v2`), superseding `d4/p7/design.json` `sha256:079c7b53…` |
| 3 | Binary hashes | control `1dfa44de6c747451b2740279ce21c5f00cdebc0281819eec59ae2fd4fdeea915`; after `358400b895a56391ea2a80d2c9e1f6c5c47470b3ebdb9f82b0aff9ce474b26f3`; before `4c7f1ea78472c1234162e0d92a6858ed1f2dd341cbe8b225eb4b0c2a1cc3862c` |
| 4 | Provider status | `D4_P11_BLOCKED — APPROVED_PROVIDER_CREDENTIAL_MISSING`; workspace state unknown (last recorded 10.031942044 / 10.00, `resets_at: null`) |
| 5 | Budget | 0.029833/request, 0.48/0.72 per run, 8.16 reserved, ceiling 8.20, cumulative requirement 18.19 (18.23 at ceiling) |
| 6 | Run matrix outcomes | 10 principal + 2 historical: all **not executed**; 4 deferred: not in scope |
| 7 | Evidence and freezes | P7 7/7, P8 3/3, P9 2/2; control tree reconstructed from the committed patch; binaries re-hashed |
| 8 | Matched-pair comparison | unavailable — no execution (§7) |
| 9 | Historical reproducibility | not executed, not pooled |
| 10 | Token/cost/latency | USD 0.00 spent this phase; no requests |
| 11 | Oracle and provenance validation | corpus `7 qualified, 0 candidate`; oracle exclusions verified in the authorized inventories; nothing scored |
| 12 | Unexecuted tests and limitations | no live dispatch; no proxy re-run (unchanged code); provider price/billing unverified; one sample per pair would remain exploratory |
| 13 | Recommendation | hold; do not spend. Restore the credential and a provider-side cumulative cap ≥ USD 18.23, then dispatch the ten principal pairs unchanged, with the two historical runs kept separate |
| 14 | Living plan | updated with the P11 row and section (§12 above in the plan) |
| 15 | Message for Iliya | below |

## 10. Message for Iliya

> I verified everything that can be verified without a provider, and I did not spend anything. The
> control arm is now provably the same build as the treatment with only the four P6 lines removed: the
> patch is content-addressed, applying it to `54ba6ce` reproduces the attested tree byte-for-byte, and
> the three binaries match their receipts on disk. A new `--preflight` prints the exact live dispatch
> shape: `https://openrouter.ai/api/v1`, no fake upstream, no insecure-upstream flag, no provider
> credential in the child process, loopback proxy only, 24 requests and USD 0.72 reserved for the
> decisive run. The budget audit says USD 8.16 reserved for the twelve frozen runs at the enforced
> caps, which with the USD 10.03 already spent means a workspace cap of about USD 18.23. I could not
> read the workspace state, because there is still no `OPENROUTER_API_KEY` in this session. Put the
> key in the launcher environment (never in a file), make sure the provider-side cap covers ≈ USD
> 18.23, and the ten principal pairs can run unchanged — I will not pick or trim cases based on how
> they come out.
