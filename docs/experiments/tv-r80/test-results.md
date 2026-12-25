# TV-R80 test results

Environment: Windows 10 build 19045; Python 3.12.0. Commands ran on 2026-12-25
from `D:/Project/worktrees/task-verification-tv-r80`, canonical base
`f6fed714a1105afe9dc967494740cfc74904f1c9`.

| Command | Exact outcome |
| --- | --- |
| `python -E -s -B -m unittest discover -v -s tools/evaluation -p test_collector.py` | Exit 1; discovery error; no tests executed |
| `python -E -s -B -m unittest discover -v -s tools/evaluation -p test_stream_capture.py` | Exit 1; discovery error; no tests executed |
| `python -E -s -B -m unittest discover -v -s tools/evaluation -p test_stream_supervisor.py` | Exit 1; discovery error; no tests executed |

All three errors: `ImportError: Start directory is not importable: 'tools/evaluation'`.
The directory is absent, not a newly failing test assertion. **Zero tests ran;
the 81-test baseline was not reproduced.** Historical TV-R76 Windows results
remain Collector 17 passed, Stream Capture 19 passed, Stream Supervisor 45 passed.
No substitute zero-test discovery run is reported as success.

`git ls-files .github package.json Makefile tools/evaluation` returned no paths
at this base. There is no full `verify` command or normal Linux CI workflow in
this default-branch tree to invoke. The unrelated `open-code-review` workflow
and experimental canonical branch workflows were not changed or dispatched.
Do not treat their previous receipts as TV-R80 Linux test evidence.

Delivery checks: `git diff --cached --check`; review of the complete staged diff
and status; lightweight credential/filename scan; SHA-256 verification of all
six manifest members. These are documentation/content checks, not runtime tests.

No Candidate, Canary, real OCR, external inference, Docker, WSL, cloud runtime,
provider credentials or host modification was used. GitHub operations were
ordinary repository metadata, fetch and feature-branch publication only.
