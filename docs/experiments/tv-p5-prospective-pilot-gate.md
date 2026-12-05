# TV-P5 — prospective pilot preregistration and value gate

**Status: `TV_P5_PARTIAL — GENUINE_TASK_NOT_AVAILABLE`.** No live Task
Verification invocation was dispatched. TV-P5 selected no task because the bounded
screen did not establish all prospective conditions before implementation completion:
a real owner-only criteria artifact, explicit trusted Operator authorization,
pinned pre-completion candidate strategy, authorized source inventory and an
independently frozen evaluation protocol. Existing open issues/PRs are not silently
relabelled as prospective owner-authorized pilots.

## Identity and task-source screen

Research base `af8f6d79817a8e0c6cf668f07547e373f3a85078`; OCR PR #15 remains
open/non-draft at `f504f018ab842dc919ae3091650d4a924dc6f84c`, with no review
decision. The corpus still validates at 7 qualified pairs. The local Agent Teams
Desktop checkout is `4a0e06277fe216d9f82dbbede362668fe46622ee`, behind origin by
one commit and with unrelated untracked `.m1review/`; it was not modified. The
Orchestrator checkout is `a34587b313e656eeb43d755b4a4f08c40dff2116` and was not
modified. D4 remains PAUSED.

| Screened authentic source | Why not selected |
| --- | --- |
| Agent Teams issue #968 | Explicitly requests interface/contract clarification, not an implementation task. No criteria freeze, candidate or Operator authorization. |
| Agent Teams issue #618 | Existing bug report, not an upcoming authorized task with prospectively frozen criteria. No selected implementer/candidate/scope or owner-only Operator artifact. |
| Agent Teams open PR #1339 | Extensive pre-existing qualification work, not a bounded newly selected task; no TV authority artifact/evaluation protocol was frozen before implementation. |
| Orchestrator open PRs #98–#101 / #141 | Existing sandbox/decision work with unresolved gates or documentation changes; no current Operator-bound task artifact or fair pre-completion baseline. |

The screen does not say these are poor work items. It says their present evidence
cannot support the **prospective** pilot claim. No completed task was selected after
the fact, no task was fabricated, and no candidate was chosen because a hidden
violation was known.

## Ready-to-use prospective freeze protocol

An Operator may select the next genuine non-Review-Router task only before its
implementation is complete. Freeze a private bundle containing:

1. `owner.json`: authentic owner text, explicit requirements with IDs and
   mandatory/optional classification, stable task reference and exact SHA-256.
2. Operator authority artifact used by the TV-P4 runner: selected repository,
   immutable base/head strategy, minimum authorized source scope, task digest and
   local execution trust acknowledgement. Plan is omitted unless a future
   authenticated approval source exists.
3. An evaluation card per mandatory ID: expected observable behavior, independent
   test/probe method, insufficient-evidence condition, potential false-positive
   condition and owner decision that the criterion governs the candidate.
4. Baseline card: exact test/CI commands, expected output capture, Agent completion
   report location, and ordinary OCR configuration or `ORDINARY_OCR_NOT_OBSERVED`.
5. Candidate freeze procedure: capture the actual immutable head only when the Agent
   declares completion; preserve CI/check receipts before Task Verification output.
6. Named Operator and reader, privacy/provider-content permission, and an explicit
   decision that one advisory live invocation may be considered later.

Any owner amendment creates a new artifact/digest and records its effective time.
No plan-derived criterion is admitted by a plan flag, a task review event or an
Agent statement. The Operator-bound runner may be rehearsed with `--offline-fake`
only after safe task inputs/candidate state exist; its scripted result is execution
plumbing, never semantic assessment.

## Pilot baseline, metrics and gates

The prospective comparator uses the same final candidate and comparable authorized
source: project tests/CI, Agent completion report and ordinary OCR only if it can be
run fairly. A missing ordinary-OCR comparator is recorded as unavailable, not empty.
Evaluation freezes independently before live OCR output and records each mandatory
criterion as supported, violated, insufficient or unassessed. An incremental finding
counts only if independently corroborated, actionable and not already supplied by
the baseline. Record false violations, unsupported satisfaction, reviewer effort,
unnecessary rework, requests/tokens, latency, partial/aborted requests and only
actual authoritative cost.

| Gate | Current state |
| --- | --- |
| G1 genuine task + owner criteria | Blocked: no task selected |
| G2 prospective requirement freeze | Blocked |
| G3/G4 real immutable implementation candidate | Blocked |
| G5 authorized source scope | Blocked |
| G6 independent evaluation protocol frozen before outcome | Blocked |
| G7 baseline checks/completion report captured | Blocked |
| G8 TV-P4 offline runner | Ready, under local Operator trust only |
| G9 provider/model/pricing/quota/enforceable budget | Not checked; do not infer from historic D4 |
| G10 explicit concrete live-run authorization | Not recorded |

`PILOT_NOT_EXECUTED` is the only current practical-value classification. No current
provider identity, route, pricing, quota, balance, enforceable monetary limit,
credential authorization or task-content transmission authorization was checked.
Historical D4 budgets are not reusable. No financial ceiling is proposed.

## First live-pilot decision

Dispatch exactly one advisory supplied-requirements run only if G1–G10 are true and
an explicit current Operator approval names the actual task, provider route/model,
source scope, request/token cap, enforceable monetary ceiling and private evidence
handling. Do not retry unfavorable results, widen scope, change criteria or add a
model. Useful result: independent actionable feedback beyond the captured baseline
without material false findings. Negative result: duplication only, unsupported
finding, false satisfaction/violation, disproportionate effort/cost, or incomplete
execution. Preserve either outcome; no automatic repair, merge, CI gate or product
deployment follows.

**Smallest next action:** wait for a real bounded task with explicit owner criteria,
then have the authorized Operator create the freeze bundle before completion. Do not
run a broader search or contact a provider first.
