# TV-R81 source inventory

Recorded 2026-12-25. Source inspected read-only with `git --no-optional-locks`;
no source tests, writes, checkout changes, commit or push were performed there.

| Identity | Verified value |
| --- | --- |
| Source path | `D:/Project/worktrees/ocr-tv-r68` |
| Source origin (fetch/push) | `https://github.com/agent-teams-ai/open-code-review.git` |
| Source branch | `tv-r68/github-hosted-evaluation-preparation` |
| Source HEAD | `597b1b28258f96aa58ac38016e6451a9f1b38ade` |
| Staged changes | None (`git diff --cached --name-status` empty) |
| Unstaged tracked change | `tools/evaluation/test_collector.py`, 36 insertions / 5 deletions |

Complete initial `git status --short` (also the complete relevant untracked set):

```text
 M tools/evaluation/test_collector.py
?? tools/evaluation/stream_capture.py
?? tools/evaluation/stream_supervisor.py
?? tools/evaluation/synthetic_pipe_producer.py
?? tools/evaluation/test_stream_capture.py
?? tools/evaluation/test_stream_supervisor.py
```

The full unstaged diff was reviewed: use an explicit byte-stream fixture for
short reads, plus tests for excess stream data, partial manifest write and
interrupted-stream cleanup. The five untracked files include TV-R73 capture,
TV-R74 supervision and TV-R76 cleanup-recovery/owner-initialization work; copying
committed HEAD alone would lose them. All eleven donor evaluation files were
read, including the old README, host probe and contract checker. TV-R71 managed
CI evidence, TV-R72 capture audit, TV-R73 capture design, TV-R74 supervisor
design, TV-R75 timing limits and TV-R76 repair/test records informed review.

## Dependency closure

`test_collector -> collector`; `test_stream_capture -> stream_capture`;
`test_stream_supervisor -> stream_supervisor -> stream_capture`.
The supervisor resolves sibling `synthetic_pipe_producer.py` by `__file__`;
subprocess test scripts insert the destination evaluation directory explicitly.
`check_contract.py` reads sibling `contract.json`. All other imports are standard
library, including conditional Windows `msvcrt`/`ctypes` and POSIX `fcntl`.
Tests construct their synthetic files in temporary directories. No external
fixture directory, application module, package, provider or generated file is
required. See [mapping](source-mapping.md) for all eleven original file hashes.

`runner_probe.py` is a standalone Linux host/cgroup observation script, not a
dependency. It is not migrated or executed. The old README's private-retention
and donor Draft-PR workflow instructions are not current canonical guidance;
a new README documents actual synthetic usage and unchanged technical limits.

## Destination before copying

GitHub metadata: `agent-teams-ai/task-verification`, `PUBLIC`, viewer `WRITE`,
default `main`. Origin fetch/push:
`https://github.com/agent-teams-ai/task-verification.git`. Fetched default HEAD:
`f6fed714a1105afe9dc967494740cfc74904f1c9`.

The existing TV-R80 worktree was clean on `docs/tv-r80-public-continuation` at
`fab9db16e145fce3c941d9b7b6178e753c704e06`; its PR
[#6](https://github.com/agent-teams-ai/task-verification/pull/6) is OPEN against
`main`, not merged. It was not changed or used as the migration base.

`feat/tv-r81-evaluation-migration` was absent locally and remotely before creation.
New worktree `D:/Project/worktrees/task-verification-tv-r81` started clean from
the fetched default HEAD. No previous worktree or unrelated PR was modified.
