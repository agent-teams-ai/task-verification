# Operator task intake — prospective freeze

**State: `OPERATOR_CRITERIA_CAPTURED — OFFICIAL_TASK_AND_SCOPE_PENDING`.**
The Operator approved R1–R5 and the five additional constraints in the current
conversation. The exact approved proposed criteria and original owner objective
are preserved in `synthetic/inputs/tv-acceptance-status-owner-v1.md`, SHA-256
`a173c91fe67f57d43c0827e50c9f0760b445d319d0537b3d29ad3ef93da78e54`,
recorded locally at `2026-12-05T11:18:21+01:00`. This is a
trusted local Operator selection, not authenticated Agent Teams plan approval.
No agent-authored plan is admitted as authority. No implementation was started.

Local intake reference `tv-acceptance-status-v1` is a research reference, **not an
official Agent Teams task ID**. The freeze is incomplete until the Operator or an
authorized Desktop session creates and independently confirms the official task,
the actual evaluation/source scope is authorized, and the Operator-selected base
is pinned. Do not start implementation on the strength of this record alone.

## Baseline and scope review

Local `D:/Project/agent-teams-ai` is at
`4a0e06277fe216d9f82dbbede362668fe46622ee`; untracked `.m1review/` remains
untouched. Current remote `main` was read-only inspected at
`ece8522d7768e25fcc68de63dbb96ccba68c28f6`. On that exact revision the inspected
task type, task-detail read model, renderer content/workflow and task reader have
no fields matching acceptance-criteria/requirement verification status. This is a
focused inspection, not proof no equivalent functionality exists anywhere in the
repository. Re-check the actual intended base and all relevant existing interfaces
before development; stop if equivalent functionality is found.

Provisional scope for review, not final authorization: `src/shared/types/`,
`src/main/services/team/`, `src/main/ipc/`, `src/features/team-task-detail/`,
relevant task creation/renderer code and corresponding tests/localization. The
Operator has required final scope review but has not selected an exact source
inventory. Do not treat this provisional list as authorized OCR scope.

## Prospective independent evaluation plan

Freeze this plan before inspecting any implementation outcome; it is a test
method, not additional owner requirements or a hidden implementation recipe.
Use a disposable task/project and deterministic inputs; preserve source versions,
commands, result receipts, test counts and screenshots/observations where useful.

| Criterion | Independent observation | Insufficient / false-positive boundary |
| --- | --- | --- |
| R1 | Enter multiple criteria on a task; at handoff open details and compare each displayed text to the accepted data. | Missing access or partial rendering is inconclusive; a single free-text description is not separate criterion display. |
| R2 | Provide each of the four states for distinct criteria and inspect distinguishable labels. | Labels not attributable to each item do not establish status; do not infer semantic correctness from the label. |
| R3 and constraint 1 | Record a status with a source and an evidence reference; verify both are shown as an attributed claim, and separately test missing evidence. | Do not call an unsupported claim independently proven; inability to judge evidence sufficiency is inconclusive. |
| R4 and constraint 3 | Open a pre-existing task without structured criteria; verify it opens and is not shown as fully verified. | A missing old-task fixture or a crash elsewhere is not evidence of this criterion's violation. |
| R5 | Persist criteria/status, close and reopen details, compare exact recorded values; run deterministic display, empty-state and retrieval tests. | A UI-only transient state or an unrun test is not persistence evidence. |
| Constraint 2 | Change a criterion-level status and observe task status/review state before and after without other transitions. | Concurrent unrelated status changes make the observation inconclusive. |
| Constraint 4 | Inspect changed architecture/dependencies and runtime calls; verify no new approval platform, LLM judge or automatic verification engine was introduced. | Naming alone does not establish behavior or absence. |
| Constraint 5 | Verify the actual chosen base and source scope were reviewed before work began. | This record's provisional scope is not final approval. |

Existing CI/tests and the implementer's completion report are baseline evidence,
not an oracle by themselves. Capture them at the actual immutable candidate head.
Ordinary OCR remains `ORDINARY_OCR_NOT_OBSERVED` unless a fair authorized run is
actually performed. An offline fake-provider result cannot establish correctness.
Task Verification is advisory; no live call until all TV-P5 G1–G10 gates, including
content/privacy authorization and a freshly verified enforceable budget, pass.

## Official task handoff and amendments

No accessible authorized Desktop session or task persistence result has been
established. Do not write task-store JSON or call Electron IPC out of context.
Operator may create the task in the appropriate Desktop team/project with immediate
start disabled, then return the confirmed canonical task ID and source reference.
Compare the created description against the approved artifact; preserve any
authorized amendments as a new immutable revision. The implementing Agent must
not control the approved artifact or evaluator-only outcomes. No model inference,
PR change, merge, deployment or task creation occurred in this intake step.
