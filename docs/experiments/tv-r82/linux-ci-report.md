# TV-R82 Linux CI

Outcome: **TV_R82_LINUX_SYNTHETIC_CI_PASS** (synthetic scope only).
Review PR: [#9](https://github.com/agent-teams-ai/task-verification/pull/9), branch
`feat/tv-r82-linux-synthetic-ci`. Workflow implementation commit:
`fb7f6cb61c4868ee47f69835651dd1d550eb6ae4`.

Hosted receipt: [run 52290135756](https://github.com/agent-teams-ai/task-verification/actions/runs/52290135756),
[job 161711408391](https://github.com/agent-teams-ai/task-verification/actions/runs/52290135756/job/161711408391).
PR event, successful first attempt; started 2026-12-28 11:58:35 UTC, completed
11:58:47 UTC (12 seconds). Run head is the workflow commit above; actual tested
PR merge SHA: `c4f162ca64945041300388b44c43a7ee27a521fe`, merging it into
base `63a39bb0173ec81dbb26c38193adbb6bfd591954`.

No workflow existed in this default tree. The old M2 workflow on experimental
branches targets unrelated substrate/runtime qualification and was not copied.
Added only `.github/workflows/evaluation-linux.yml`: PRs and pushes to `main`,
`ubuntu-latest`, Python 3.12, contents read, no persisted checkout credentials,
10-minute timeout. SHA pins follow existing experimental-repository conventions;
maintained checkout v7.0.1 and setup-python v7.1.0 tags were resolved before use.
No pip install, matrix, services, cache configuration, dispatch or artifact upload.

The focused and combined commands intentionally execute tests twice to provide
the separately requested receipts, not 162 distinct tests. Ordinary local work
can use the documented combined command alone. Bash's normal fail-fast behavior
makes assertion/discovery failure fail the job. The frozen checker is separately
labelled as configuration-only, not runtime qualification. No reduced application
`verify` contract was invented. The workflow awaits normal PR review/merge;
push-to-main behavior is configured, not yet observed for this new workflow.
