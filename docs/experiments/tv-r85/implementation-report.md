# TV-R85 independent engine core implementation

**Date:** 2026-12-28 (UTC). **Branch:** `feat/tv-r85-arm-b-engine-core`.
**Implementation commit:** `b3c57ad9d07f178a44f4c95b51319ca10a177c6d`.
**Review PR:** [#10](https://github.com/agent-teams-ai/task-verification/pull/10).
**Outcome:** `TV_R85_ARM_B_CORE_IMPLEMENTED_PROVIDER_UNQUALIFIED`.

## Preflight

TV-R85 started only after the mandatory PR #9 preflight passed: live GitHub
state was merged, approved and normal, merged at `2026-12-28T14:10:04Z` with
merge commit `3bc6b6b0e3e40d6414bfd98d09a6ff800b819de1`; that commit was verified
on canonical `main` / `origin/main`. The branch-creation base is
`3bc6b6b0e3e40d6414bfd98d09a6ff800b819de1`. No bypass, force-push or history
rewrite was used.

## Implemented scope

The minimal independent, provider-neutral engine lives in
[`tools/verification/`](../../../tools/verification/README.md). It reads one
immutable snapshot and never executes, edits or embeds OCR source, the OCR
Requirements Investigator or evaluation oracle material.

- Strict task, criteria, limits/policy, manifest and single-snapshot validation;
  rejects `.git`/custodian patterns, symlinks/reparse points, traversal,
  missing/extra files, size/hash changes and output inside the snapshot; then
  re-verifies the snapshot after assessment.
- Bounded read-only navigation (`list_files`, `search`, `find_symbol`,
  `read_file`, `diff_files`) with explicit no-match, unavailable, truncation,
  limit, error, deadline and cancellation outcomes, plus an optional
  `allowed_paths`/`allowed_tools` policy and a redacted navigation log.
- Backend contract returning per-criterion statuses (`satisfied`, `violated`,
  `partial`, `insufficient_evidence`, `not_assessed`, `error`) with observed
  facts, inference, limitations and recommended next step. The shipped
  `UnavailableBackend` returns only `not_assessed` with a precise reason; invalid
  backend output/citations become `error`, and unsupported claims without
  evidence are downgraded to `insufficient_evidence`.
- Same-snapshot citation validation for path/line range/symbol, evidence type
  and primary/explanatory context, inside the configured path scope.
- Explicit limits with cooperative deadline/cancellation and budget stops,
  writing partial per-criterion metadata instead of continuing silently.
- Deterministic `result.json`, `report.md`, `evidence-index.json`,
  `navigation-log.jsonl` and `provenance.json` with stable finding IDs,
  provenance hashes, explicit `NOT AVAILABLE` cost and secret redaction.
- Executable CLI: `python -E -s -B tools/verification/task_verify.py assess ...`.
- Architecture/limits documentation:
  [task-verification-engine.md](../../architecture/task-verification-engine.md).
- Synthetic, unrelated fixture and offline tests in `tools/verification/`;
  the synthetic `FakeBackend` is marked `synthetic: true` and is used only for
  protocol/schema contract tests. An additional Linux workflow step runs the
  verification suite.

No provider/model adapter, inference, external model request, credential read
or copy, paid cost, or live qualification was performed. No Docker, cgroups,
WSL, OS isolation, arbitrary-code containment or sandbox claim is made. No OCR
source, real TV-R83 snapshot, RA-01–RA-09 oracle, historical D4/TV-R42/TV-R45
record or TV-R76/PR #29 material was modified or used.

## Local verification

Local host: Windows, CPython 3.12.0. Run from the canonical TV-R85 worktree on
the implementation working tree:

| Command | Result | Exit |
| --- | --- | ---: |
| `python -E -s -B -m unittest discover -v -s tools/verification -p 'test_*.py'` | 65 passed, 3.349s | 0 |
| `python -E -s -B -m unittest discover -q -s tools/evaluation -p 'test_*.py'` | 81 passed, 6.475s | 0 |
| `python -I -B tools/evaluation/check_contract.py` | Frozen configuration verified; runtime enforcement UNVERIFIED | 0 |

The 54 offline tests cover the required contract cases, including valid
snapshot, missing task/criteria/manifest, multiple snapshots, changed byte,
unexpected/custodian material, traversal, symlink, read-only navigation,
no-match/truncation/unavailable file, valid and invalid citations,
insufficient evidence, unavailable backend, synthetic backend schema,
deadline/cancellation, budget exhaustion, determinism/provenance hashes,
snapshot unchanged, raw-log/evidence outputs and secret redaction. Tests use
only synthetic temporary fixtures.

## Hosted Linux receipt

Pull-request workflow run
[52321519456](https://github.com/agent-teams-ai/task-verification/actions/runs/52321519456),
job [161817218489](https://github.com/agent-teams-ai/task-verification/actions/runs/52321519456/job/161817218489),
passed on implementation commit `b3c57ad9d07f178a44f4c95b51319ca10a177c6d`.
The `Task Verification engine contract (synthetic)` step ran 65 tests in
0.847s with `OK`; the existing evaluation and frozen-checker steps also passed.
This report-only follow-up does not change the tested Python/workflow closure.

## R1 — Maintainer review fixes

PR #10 remains on its original branch. The engine now preflights all five report
destinations and publishes exclusively created staging files by replacing the
destination entries. It retains valid rows from a final backend call while
reporting cancellation or deadline expiry, rejects malformed backend rows at the
criterion level, and checks the snapshot root's type and identity before the
final scan. The backend contract still accepts one mapping per criterion;
batch-shaped responses and unexpected criterion IDs are protocol errors.

Eleven focused synthetic regressions bring the offline verification suite to 65
tests; the existing evaluation suite remains at 81. Hosted Linux evidence for
the exact remediation head is recorded in the PR review handoff. File publication
is atomic per file, not transactional across the whole report. Filesystem checks
assume a trusted, quiescent workspace; cancellation remains cooperative. No
provider inference or paid operation occurred.

## R3 — Review handoff and merge

The maintainer (`777genius`) re-reviewed remediation head
`b3c57ad9d07f178a44f4c95b51319ca10a177c6d` and approved it: all four change
requests were confirmed addressed. The maintainer independently reran 65
verification-core tests and 81 evaluation tests on macOS plus the frozen
configuration checker, all passing. PR #10 was merged normally into `main` via
merge commit `7bc16cba97806c54fed12ca66d9203a147368b73` with no bypass,
force-push or history rewrite. `main` now includes the full TV-R85 engine core,
tests and documentation.

**Final outcome:** `TV_R85_ARM_B_CORE_IMPLEMENTED_PROVIDER_UNQUALIFIED`.

## Remaining boundary

This outcome is **core implemented, provider unqualified**: semantic quality
against a real model/provider is untested and unauthorized. Before any TV-R83
use, independent review, an approved execution envelope, pinned engine
version/commit and explicit TV-R83 execution authorization remain required.
TV-R83 is not ready as a result of TV-R85.

## Known local environment note

On the local Windows 10 host, the unrelated existing
`tools/evaluation/test_stream_supervisor.py` supervisor-death case can fail
during Windows temp-directory cleanup (pipe file still held by a spawned
helper); the same 81-test evaluation suite passes on hosted Linux CI
(run 52321519456, exact head `b3c57ad9d07f178a44f4c95b51319ca10a177c6d`).
This is environmental and outside the TV-R85 verification core.
