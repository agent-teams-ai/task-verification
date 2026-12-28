# TV-R82 test results

## Hosted Linux — fresh execution

Run [52290135756](https://github.com/agent-teams-ai/task-verification/actions/runs/52290135756)
at workflow head `fb7f6cb61c4868ee47f69835651dd1d550eb6ae4` and actual checkout
`c4f162ca64945041300388b44c43a7ee27a521fe` (PR merge ref). Runner label
`ubuntu-latest`, image `ubuntu-26.04` version `20261214.36.1`; provisioner reports
Ubuntu 26.04.1 LTS, `/etc/os-release` VERSION_ID 26.04. Linux kernel
`7.0.0-1024-azure`, x86_64, glibc 2.43. Python **3.12.16**, GCC 15.2.0.

| Exact command | Result | Exit |
| --- | --- | ---: |
| `python -E -s -B -m unittest discover -v -s tools/evaluation -p test_collector.py` | 17 passed, 0.119s | 0 |
| `python -E -s -B -m unittest discover -v -s tools/evaluation -p test_stream_capture.py` | 19 passed, 0.078s | 0 |
| `python -E -s -B -m unittest discover -v -s tools/evaluation -p test_stream_supervisor.py` | 45 passed, 2.770s | 0 |
| `python -E -s -B -m unittest discover -v -s tools/evaluation -p 'test_*.py'` | 81 passed, 2.402s | 0 |
| `python -I -B tools/evaluation/check_contract.py` | Frozen configuration verified; exact image identity and runtime enforcement: UNVERIFIED | 0 |

Zero failures, errors or skips; first run successful. No compatibility edits,
test exclusions, weakened assertions or additional dependencies. Counts match
the historical TV-R81 17/19/45 baseline. The hosted logs show the actual Linux
Collector, POSIX locking and pipe paths executing through these tests; this is
not inferred from another operating system.

## Local Windows — separate fresh execution

2026-12-28, canonical R82 worktree, same unchanged Python files; Windows 10 build
19045 / CPython 3.12.0. Command
`python -E -s -B -m unittest discover -s tools/evaluation -p "test_*.py"`:
**81 passed in 6.190s**, exit 0, no failures/errors/skips. Frozen checker command
above also exited 0 with runtime enforcement UNVERIFIED. TV-R81's older Windows
results and maintainer-reported macOS 81 passed remain historical evidence,
not fresh hosted Windows/macOS CI receipts.

Content checks: full diff/status review, whitespace check, unchanged Python/test
blob comparison with merged base, lightweight secret/filename review and report
SHA-256 manifest verification. Reports name the executed input revision rather
than claiming this evidence covers future changes. Later documentation-only
commits do not change the tested workflow or Python closure.

No application-wide Managed OCR verify, Candidate/Canary, real OCR or provider
inference ran. Linux success does not qualify arbitrary code or containment.
