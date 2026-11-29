# D4-P3 readiness corrections — 2026-11-29

Owner brief: final launcher audit, budget reconciliation and handoff, followed by the
delegated readiness work in the active plan. This report covers only what was executed:
offline qualification of both native entry points, the corrected controls, and the live
preflight that stopped on a missing credential. **No paid request was made, no model
metadata call was made, and no real-model result is claimed.**

| | |
| --- | --- |
| OCR head | `b7b1180` (`exp/d4-requirements-investigator`), previous `84686b7` |
| Research head | this commit on `exp/d4-requirements-investigator`, previous `823a015` |
| Draft PR | https://github.com/agent-teams-ai/open-code-review/pull/15 (open, unmerged) |
| Execution card | `docs/experiments/d4-p3-execution-card.md` (P0.1 section is authoritative) |
| Live status | **blocked — no approved credential in this workspace** |

## Changed source

OCR (`b7b1180`, 4 files, +253/−5; ~100 production lines):

| Path | Change |
| --- | --- |
| `cmd/opencodereview/requirements.go` | `--task-file`; strict per-requirement decoding; refuses task-file+requirement together; passes `OwnerText` |
| `internal/requirementstask/runner.go` | prompt carries the verbatim owner task and per-requirement provenance, optionality, ambiguity, clause link, evaluator-supplied marker |
| `internal/requirementstask/prompt_owner_test.go` | 2 tests pinning the prompt contract |
| `cmd/opencodereview/requirements_task_test.go` | 2 tests pinning task-file parsing and the ambiguity refusals |

Research (`d4/p3/`): `mode.mjs` (new, 150 lines), `launcher.mjs`, `ledger.mjs`,
`limits.mjs`, `manifest.json`, `fake-upstream.mjs` (`--capture`), `script.js`,
`tests/mode.test.mjs` (new, 9 tests), `tests/ledger.test.mjs` (+5 tests),
`tests/proxy-restart.test.mjs`, `runs/qualification/` (six runs of evidence).

## Before → after

| Defect | Before | After |
| --- | --- | --- |
| Live/fake crossing | fake upstream started and used as the upstream in every mode while a real key was selected | `resolveMode` refuses every crossing; live never starts the fake; offline proxy holds no real key and cannot reach a routable host |
| Task delivery | Requirements got `id=text`; ordinary review got nothing | frozen task document to Requirements; owner task + base contracts to Review through `--rule` |
| Intent structure | clause/optional/ambiguity/provenance dropped at the CLI | preserved and rendered in the model-visible prompt; evaluator-supplied rows labelled |
| Source scope | only changed files authorized | separate `sources` inventory; unchanged decisive files readable; oracle path refused |
| Accounting | `Math.min` clamped a real charge to the reservation | actual charge kept, `overrunUsd` recorded, `ledger_overrun` blocks further dispatch |
| Failed preflight | run reservation stayed committed after a pre-dispatch error | `releaseRun` returns it only with evidence and only before any request |

## Captured model-visible context

`d4/p3/runs/qualification/R-S*/model-requests/turn-01.json` and
`.../O-S*/model-requests/turn-01.json` are the exact bodies the native loops sent:

- Requirements: owner text verbatim; `[R1.1] … (clause of R1; owner-stated)`;
  `[R4] … (optional: advice, never a violation; owner-stated)`;
  `[R5] … (ambiguous: …)`; `[R6] … evaluator-supplied, not stated in the owner task`;
  13 authorized sources listed.
- Ordinary review: owner text and `[R2] base refused a closed plan …` via the rule
  document; no requirements schema, no `--analysis`.

## Authorized and refused tool operations

Each Requirements run recorded 3 reads (`internal/worker/expiry.go`,
`internal/admission/handler.go`, `internal/ledger/store.go`), 1 `code_search` over
`Window`, and 1 refusal of `d4/oracle/truth.json` outside the inventory. The S3 run
therefore reaches the decisive unchanged admission path rather than only the changed
worker file.

## Proxy routing evidence

Per run, `dispatch.json` records `mode=offline`, `dispatch.kind=fake`,
`fake_upstream_used=true`, `proxy_credential_source=none`, `credential_in_native_child=false`.
The proxy ledger shows 7 forwarded requests for each R run and 1 for each O run, the
injected `medium` effort on all 24, and no halt or refusal.

## Ledger tests added

Overrun above reservation, charge exactly at and below it, overrun at run settlement,
release with and without evidence, release refused after any request, invalid/missing
usage staying unresolved, and an overrun blocking the next run. All 37 `d4/p3` tests
pass; the race test now fills the residual margin before racing, so it still competes for
one slot.

## Model and endpoint assumptions

`openai/gpt-5.2`, `POST /api/v1/responses` through OpenRouter, reasoning effort `medium`,
`service_tier=default`, 8 requests/run, output 8,192 (R) / 16,384 (O). Pricing $1.75 in /
$14.00 out per 1M (no cache discount). Bound: 61,440 forwarded bytes + 576 framing =
62,016 tokens/request; 49 requests; worst case **USD 13.804784**; ceiling **USD 15.00**
(margin 1.195216).

## CI and evidence

- OCR unit suites: `go test ./internal/requirementstask/ ./cmd/opencodereview/` pass;
  `go vet` and `gofmt` clean. CI run ID: recorded on the pushed commit.
- Offline qualification: `d4/p3/runs/qualification/{result-manifest.json,R-S1..O-S3/}` —
  six runs, 0 proxy refusals, 0 halts, 0 unresolved, 0 overrun, USD 0.342720 simulated.

## Remaining limitations

- **Live execution did not happen.** The preflight reported
  `live_credential_missing` (plus `ocr_worktree_dirty` before the commit); no
  `GET /v1/models`, no compatibility probe, no spend, no liability.
- Model access, real tool-call/usage semantics, live framing-token accuracy, S2/S3 live
  behaviour and eight-request sufficiency remain unproven.
- The Next-family D3 suite still cannot run: its pinned Gateway SDK is built only by CI
  and the packed artifact is not retained. Its proxy coverage is replaced here by the 11
  `proxy-restart` tests, not by a claimed PASS.
- The offline script is deterministic and says nothing about model quality; it exists to
  exercise admission, source gating, submission and stop paths.
