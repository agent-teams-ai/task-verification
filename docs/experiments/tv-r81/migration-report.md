# TV-R81 migration report

Outcome: **`TV_R81_MIGRATION_COMPLETE_WITH_TEST_LIMITATIONS`**.
The minimum complete Python evaluation closure is now in canonical
`tools/evaluation/`, including exact uncommitted TV-R76 working-tree versions.
Fresh Windows focused and combined runs pass all 81 tests. No code change,
dependency installation, test exclusion or assertion weakening was necessary.

The accepted public-home decision remains in force: one public
`agent-teams-ai/task-verification` repository; TV-R79's private path is superseded.
No additional architecture approval was sought. Original local work, source
repository, PR #29, TV-R80 branch and PR #6 remain intact. Migration is a
non-destructive file copy from the verified source, with explicit provenance
and compatible code licensing, not a history merge or external dependency.

## Integration boundary and evidence

Only ordinary Python imports and sibling-file resolution are used. Synthetic
tests run from the canonical repository root. Cleanup ownership, 64 MiB Collector
payload cap, 1 MiB shared stream cap, fixed fixture allowlist, timeouts, error
reporting, tombstone retryability and guarded marker initialization are unchanged.
The new README documents usage and attribution, replacing no frozen historical
record. This tooling migration adds no application module/update framework or
live-runtime boundary; static Python modules remain independently usable.

The source's **Managed OCR CI `verify`** is an application contract: `make check`,
action-pin and generated-provider validation, full native race tests,
`govulncheck`, coverage, managed CLI build, real-CLI fixed-loopback qualification,
source-bound receipts and artifact publication. It relies on donor application
code/build tools outside this dependency closure. That contract and its history
were inspected but not changed, copied, dispatched or represented as executed.

Canonical base has no Makefile, package manifest or workflow file. An API listing
still names an active M2-A workflow on another branch; its existence does not
make it part of default-branch source. No full `verify` entrypoint can run in
this migration without importing unrelated application code or inventing a
different gate. This is a specific missing integration contract, not a test
failure, security-approval blocker or reason to create a static-only workflow.
No CI structure was redesigned. See [test results](test-results.md).

## Technical limits retained

Fixed-fixture direct-child termination is not arbitrary descendant containment.
Windows success does not prove Linux locking/pipe behavior or process isolation.
`owner_stopped=True` remains a caller assertion, not liveness evidence. Recovery
locks only serialize recoverers. Trusted-parent filesystem assumptions, blocking
OS/syscall limitations, Windows unlock/unlink window, crash quarantine and lack
of power-loss durability remain explicit in the evaluation README. No Candidate
sandbox, CPU/memory isolation, whole-tree shutdown or arbitrary execution claim
is made. No speculative containment redesign or new runtime capability was added.
