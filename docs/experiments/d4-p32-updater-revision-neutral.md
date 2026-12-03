# D4-P32 — revision-neutral updater behavior and corpus gate

**Status: `D4_P32_PARTIAL — NARROW_BEHAVIOR_QUALIFIED; CORPUS_BLOCKED`**

A new synthetic probe reached the actual updater worker at both historical
revisions without calling the helper introduced by the fix. It observed a narrow
semantic distinction for installed-module scheduling and an already-exited
launcher. This is a useful diagnostic, **not a qualified corpus family**: the
required complete successful-restart control, harness fault-injection check,
raw hashed receipts, frozen dependencies, source inventory and oracle exclusion
proof were not completed. No case is registered and no OCR inference was run.

## Identity, authority and P31 failure

Research base `ed8cc15f0107ce845a2bc87167e58c75eb8719ac`; OCR PR #15 open,
Ready for Review at `f504f018ab842dc919ae3091650d4a924dc6f84c`. DeepTutor
BASE `f7aed0744c36c5afef16a4261c31ebee1208cac2` is an ancestor of GOOD candidate
`56073ebb759714a68ac53b857fc1ed98d849a1d4`. The latter is PR #2357's head.
The original [issue #2330](https://github.com/HKUDS/DeepTutor/issues/2330)
requests compatible installed modules and truthful restart failure; it actually
reported 1.6.x-to-1.7.x. PR #2357 explicitly scopes its fix to 1.7.x-to-1.7.y.
No 1.6.x migration claim follows.

P31 attempted to mock `catalog.installed_distributions`, introduced by
`f39b5d1c1fe804c63f6cebe80e439d0a42870acd`. On BASE that setup raises
`AttributeError` before `run_update_worker`, so P31 had no baseline semantic
verdict. P32 does not modify that frozen test. Issue comments report a separately
developed recording-pip/real-child probe, but its executable artifact was not
acquired; a separate evaluator probe was used instead.

## Oracle design and observations

`d4/p32/DESIGN.md` and `oracle.py` were written before these executions. Both
use the same `run_update_worker`, persisted `UpdateJobStore`, existing catalog
`installed` and `metadata.distribution` boundary, synthetic 1.7.1-to-1.7.2
metadata, a recording runner that never invokes pip, and no revision-specific
adapter. Python 3.12.0 / packaging 26.3 on Windows; both commands exited zero.
The real worker and fake installed inventory were observed on both.

| Scenario | BASE | GOOD candidate |
| --- | --- | --- |
| Installed server/web; child already exited 23 | schedules core only; returns 0; `restarting` | schedules core/server/web at target; returns 1; `failed`, exit-23 error |
| Installed server/web; launcher still alive | core only; `restarting` | core/server/web; `restarting` |
| Core-only; launcher still alive | core only; `restarting` | core only; `restarting` |

The results support the independently grounded narrow obligations that required
installed modules remain compatible and a known failed restart be reported as
failed. But the live launcher is only a negative control against **early** false
failure, not evidence that a restart became ready or succeeded. No package was
installed and no provider or package index was contacted. `OBSERVATIONS.json`
is a manual transcription of tool output, not a raw frozen execution receipt.
The harness was not separately tested against injected infrastructure failures.
Consequently, do not treat these as fully qualified reproducible case receipts.

## Decision and next action

No source authorization inventory, oracle-exclusion proof, immutable end-to-end
receipt set or successful restart check exists. The registry remains seven
qualified cases (four Review Router real-project cases, three fixture cases).
The candidate was already inspected during P30/P31 and is not held back from
treatment development. This phase closes the proposed corpus qualification
without retrofitting controls after observing outcomes. Pause this candidate and
the repetitive D4 corpus-search cycle unless genuinely new independent evidence
becomes available. The only recommended next action is to retain these diagnostic
artifacts for a separately justified future evaluation.

`GENERAL_RELIABILITY_NOT_QUALIFIED` remains the D4 decision. P5 autonomous output
contract recall and preserved-contract precision remain unresolved; P21/P23 are
separate experimental treatments. PR #15 remains unmerged and undeployed. No
model-quality or independent transfer claim follows from a model-free probe.
