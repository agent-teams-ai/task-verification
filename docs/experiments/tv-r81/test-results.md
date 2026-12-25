# TV-R81 test results

Fresh execution: 2026-12-25 in canonical worktree
`D:/Project/worktrees/task-verification-tv-r81`, branch
`feat/tv-r81-evaluation-migration`, base
`f6fed714a1105afe9dc967494740cfc74904f1c9` plus the exact copied files identified
by [source mapping](source-mapping.md). Windows 10 AMD64,
`Windows-10-10.0.19045-SP0`; CPython 3.12.0, MSC v.1935 64 bit.
No third-party Python packages or source-worktree execution.

| Command from canonical root | Fresh result | Exit |
| --- | --- | ---: |
| `python -E -s -B -m unittest discover -v -s tools/evaluation -p test_collector.py` | 17 passed in 1.474s | 0 |
| `python -E -s -B -m unittest discover -v -s tools/evaluation -p test_stream_capture.py` | 19 passed in 0.727s | 0 |
| `python -E -s -B -m unittest discover -v -s tools/evaluation -p test_stream_supervisor.py` | 45 passed in 6.883s | 0 |
| `python -E -s -B -m unittest discover -v -s tools/evaluation -p "test_*.py"` | 81 passed in 6.184s | 0 |
| `python -I -B tools/evaluation/check_contract.py` | `Frozen configuration verified; exact image identity and runtime enforcement: UNVERIFIED` | 0 |

All tests executed: zero failures, errors or skips. Focused suites were run
independently in parallel; the combined suite was a separate subsequent run.
Historical TV-R76 source-worktree results were 17/19/45 = 81 passed; fresh counts
match exactly. No tests added, removed or excluded. TV-R80's missing-directory
discovery limitation is resolved; no missing paths are called assertion failures.

## Full verification and CI limitations

`git ls-files .github package.json Makefile` returned no paths at the canonical
base. `gh api repos/agent-teams-ai/task-verification/actions/workflows` lists
`M2-A deterministic checks` / `.github/workflows/ci.yml`, but that file is not
in the verified default tree or migration branch. No applicable existing CI
command is present here. No new workflow or unrelated manual dispatch was added.

The donor `Managed OCR CI` job named `verify` was inspected in full. It is not
a runnable command in this canonical checkout and depends on unrelated Go
application/build/qualification code. **Full application `verify`: not run,
missing canonical entrypoint/dependency closure; no exit code or PASS claimed.**
Neither the combined Python suite nor the configuration checker substitutes for
that gate. Its original source contract remains unchanged.

No Linux tests were executed locally; no Linux CI success is claimed. On Windows,
Collector tests use a test-only tree adapter; the Linux-only public entrypoint
is tested for rejection. Supervisor uses real Windows pipes and locks. Linux
descriptor, nonblocking-pipe and POSIX-lock branches remain unexecuted here.
Neither platform would make these tests proof of arbitrary process containment.

Publication checks: complete staged diff and filename/content review,
`git diff --cached --check`, nine source/destination/staged-blob hash comparisons,
unchanged eleven-file source inventory/status verification, and SHA-256 manifest
verification. These content checks are separate from runtime test evidence.
