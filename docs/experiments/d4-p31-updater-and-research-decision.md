# D4-P31 — updater qualification and research decision

**Status: `D4_P31_PARTIAL — ORACLE_OR_REVISION_UNPROVEN`**

No new case is qualified. A frozen synthetic updater probe passed on the proposed
PR head but failed before behavioral execution on the historical base because it
mocked a catalog function absent at that revision. This is an oracle compatibility
failure, not proof of a baseline product defect. The probe was not changed or
retried. No OCR source, prompt, provider, PR status or active DeepTutor checkout
was changed; no inference was run.

## Identity and task authority

Research base `11ec0135866f3bfc908fa7ba17f2e9abbd6a59a1`; OCR PR #15 open and
Ready for Review at `f504f018ab842dc919ae3091650d4a924dc6f84c`.
[DeepTutor issue #2330](https://github.com/HKUDS/DeepTutor/issues/2330), by
Chih-Kai-Wang, created `2026-11-02T02:00:28Z`, reports a 1.6.15 to 1.7.1 update
that installed only core, left modules unavailable, and stayed restarting after
failure. GitHub reports zero visible body edits and `lastEditedAt: null`. The issue
asks that installed modules remain in step with core and failed restarts end as
failed with a clear message. The 1.7.x-to-1.7.y mismatch was an extrapolation from
metadata, explicitly not reproduced by the reporter. Before PR creation another
contributor reported a synthetic worker/restart-child reproduction on
`f7aed0744c36c5afef16a4261c31ebee1208cac2`.

PR [#2357](https://github.com/HKUDS/DeepTutor/pull/2357) was created
`2026-11-02T07:45:50Z`, merged `2026-11-05T19:03:07Z`, base
`f7aed0744c36c5afef16a4261c31ebee1208cac2`, head
`56073ebb759714a68ac53b857fc1ed98d849a1d4`, merge
`b837217cb5a477f98537d528bbfa535d26c35d37`. The branch has module synchronization
`f39b5d1c1fe804c63f6cebe80e439d0a42870acd`, restart handling
`c7f203d594c6ad9ca622038bf6cf668c7b7162b8`, and test correction `56073ebb…`.
The head differs from its base in eight relevant files; the merge includes broad
intervening development changes. The PR author explicitly says the fix covers
1.7.x to 1.7.y, not already-installed 1.6.x workers. The original migration is
not qualified by this study.

## Authority classification

| Obligation | Classification and basis |
| --- | --- |
| Installed required modules remain usable and compatible during supported update | `ACCEPTED_MANDATORY` as the reported product expectation; exact installation policy is not fixed by the issue. |
| Plan must update the necessary installed split distributions when upgrading core in a 1.7.x installation | `ACCEPTED_MANDATORY` as a narrow consequence of module/core compatibility; synthetic inventory must accurately represent a supported installation. |
| A known failed restart must be represented as failed with a clear message, not indefinitely restarting | `ACCEPTED_MANDATORY`, explicitly requested by the issue. |
| Exact pip command ordering, five-second grace and every optional distribution | `AMBIGUOUS` or implementation choice; not independently required. |
| Install unrelated optional packages on a core-only installation | `UNSUPPORTED` as a general requirement; negative control reflects preserving scope, not proof of all optional-package policy. |
| Automatic repair of an already-installed 1.6.x worker using later 1.7.x code | `UNSUPPORTED` by this fix; original user failure remains a separate migration limitation. |

The merged PR supports project acceptance of the narrower direction, but its test
expectations cannot alone establish independent authority for all implementation
details. Existing tests and a separate contributor's reported 1.7.x recording-pip
probe are historical evidence, not P31 execution receipts.

## Frozen oracle and actual results

`d4/p31/ORACLE-FREEZE.md` and `d4/p31/oracle.py` were written before execution.
The same probe attempted the base and head extracted read-only via `git archive`
into the approved temporary directory, using Python 3.12.0, installed `packaging`
26.3, a synthetic registry, a recording runner (no pip call), and a child process
that exits 23. It checks a 1.7.1-to-1.7.2 installed server/web inventory and a
core-only negative control, plus the failed restart state. It is not a full package
upgrade, a successful restart control, or a full 1.6.x migration oracle.

| Candidate | Actual result | Interpretation |
| --- | --- | --- |
| Base `f7aed0744c36c5afef16a4261c31ebee1208cac2` | Exit 1: `AttributeError`, catalog has no `installed_distributions`, before worker execution. | **Non-verdict: harness/setup incompatibility.** No semantic baseline result. |
| Head `56073ebb759714a68ac53b857fc1ed98d849a1d4` | Exit 0: installed specs core/server/web at 1.7.2; core-only only core; both worker results 1, status failed, error includes 23. | Synthetic positive observation for tested conditions only. |

The base and head use the same Python environment and frozen probe, but the
probe injects its synthetic inventory at a function introduced by the fix. Its
absence at base invalidates the intended symmetric comparison. These observations
are not a model result and the good run does not establish full correct behavior.
No source inventory or oracle-exclusion proof was frozen because the pair failed
the reproduction gate. No registry change or new model-visible task exists.
Corpus validator: seven qualified, three correct, four incomplete, four
Review Router real-project cases and three fixtures. No independent family qualifies.

## D4 decision: `GENERAL_RELIABILITY_NOT_QUALIFIED`

The native Requirements session, source authorization, provenance, append-only
intent revisions and optional research recorder have model-free qualification in
prior phases; these engineering checks do not prove semantic accuracy. Supplied P20
R1 led to a source-backed P5 defect finding, and quota fixtures have demonstrated
legitimate defect detection and correct controls. Owner-only P5 repeatedly missed
the mandatory malformed-output obligation; the known correct control also received
an independently disproven resolve-mode violation. Request/body caps produced
non-verdict runs that remain non-verdicts.

P21's isolated coverage prompt had a developmental null on P5 and reproduced the
control false violation; P23 showed a narrow precision signal in P24, without target
recall improvement or independent transfer. P26–P28 found no materially distinct
justified treatment. Neither experiment is approved for adoption or combination.
PR #15 remains open, Ready for Review, unmerged and undeployed; autonomous recall,
precision and independent real-project transfer remain merge blockers.

## Preferred post-P31 path: B

The precise missing artifact is a **revision-neutral, independently justified
synthetic installation-inventory interface or preserved independent probe** that
works unchanged at both historical revisions. Acquire the separately reported
recording-pip probe from the issue discussion or design a separately versioned,
pre-frozen probe against a stable observable boundary; verify it does not depend on
a function introduced by the fix. Then execute once on each immutable revision,
including a successful-restart negative control, and only if both semantic outcomes
are established freeze authorized source inventories and oracle exclusions. Do not
retrofit the P31 oracle or resume broad candidate searches. The case is not strictly
held back from treatment developers. No future treatment or matched live design is
authorized by this partial result.

## Validation

Prior P27 trace commitments and corpus validation passed. The two P31 probe
commands and exact outcomes are reported above; no paid or live provider call was
made. The Windows host uses Python 3.12.0. No claim is made about real package
installation, provider behavior, a model-quality gain or production readiness.
