# D4-P33 — research closure and maintainer handoff

**Status: `D4_P33_COMPLETE — RESEARCH_CLOSED; MAINTAINER_DECISION_READY`**

**Preferred disposition: Option A — maintain PR #15 as an unmerged research PR.**
D4 semantic experimentation is paused, not declared successful. The feature's
general reliability is not qualified. This is a recommendation, not authorization
to merge, close, deploy, or change the PR.

## Verified state

Research before P33: `30063c99947d86e9f21b6bf2f3e17603976c56b7`, matching
`origin/exp/d4-p21-intent-coverage`. OCR [PR #15](https://github.com/agent-teams-ai/open-code-review/pull/15)
is **OPEN**, non-draft, unmerged at `f504f018ab842dc919ae3091650d4a924dc6f84c`,
base `5da4f4f9f2ef08a3a9f0f77a09e7252ab3647a54`. GitHub reports merge state
`BLOCKED`; its exact blocking rule was not established. The managed `verify` check
is successful ([run 46473171543](https://github.com/agent-teams-ai/open-code-review/actions/runs/46473171543));
the cubic check is neutral. The reviews API returned no submitted reviews and
`reviewDecision` is empty. A passing check is not maintainer approval.

The PR includes the native Requirements CLI and owned requirementstask package,
with narrow shared tool/CLI and CI changes. Its intent prompt does not contain
the P21 or P23 experimental additions; neither experimental commit is an ancestor
of the PR head. The P19 research recorder is also **not in PR #15**: the recorder
baseline adds separate recorder files and wiring after the PR head. Its historical
noninterference qualification applies to that research branch, not to an optional
recorder shipped by this PR.

The research Git ignore rule excludes `d4/**/private-tool-trace.jsonl`; no such
trace paths are tracked there. A PR changed-path scan found no paths named for
private traces, credentials, secrets or oracles. This is a limited path-name
check, not a comprehensive secret or content audit; no blanket absence claim is
made. Existing private traces stay local and untouched.

## Evidence matrix

| Area | Evidence and boundary |
| --- | --- |
| Native integration / source authorization / provenance | PR contains the native `ocr requirements` flow, source boundaries and commit/blob observation validation; historical P2/P8 reports and the successful managed CI run record model-free checks. P33 did not rerun engineering suites. A valid citation proves source identity, not semantic authority. |
| Intent / revisions | Existing append-only `declare_intent` revisions operate structurally. P20 owner-only retained v1/v2 and R1–R4 despite its transport failure; the earlier empty-intent claim is retracted by `d4/p20/EVIDENCE-VERIFICATION-CORRECTION.json`. |
| Recorder / ordinary OCR | Recorder is separately experimental on P19. Earlier fake-provider/noninterference and ordinary OCR compatibility checks are historical, scoped evidence, not a new P33 test or proof of arbitrary upstream compatibility. |
| Supplied requirement / settlement | P20 supplied P5 R1 led to a source-backed finding against malformed fallback; it does not demonstrate autonomous requirement discovery. |
| Legitimate defects / controls | Historical quota fixture comparisons detected the startup omission; P24 BEFORE and P23 AFTER also detected it. They are fixtures, not independent large-project transfer. |
| Autonomous discovery | P25 owner-only P5 omission read the producer's target branch in complete observation `obs-fee596e586933ffd`, then revised intent for a different obligation. Target requirement and target detection were 0/1 in both P21 AFTER and historical BEFORE. |
| Precision | The P5 good head received an independently disproven resolve-mode violation; its excluded owner test requires mixed-history report mode. P23's P24 AFTER did not repeat that false violation on the known good control but was request-budget partial; the P5 omission AFTER still raised the unsupported issue. |
| Envelope | P20 owner-only hit a request-body refusal and had no final semantic verdict. P24 good AFTER hit its request budget. These remain partial/non-verdict boundaries, not semantic successes or failures beyond retained findings. |

P21 is a developmental null on the known P5 target, not proof it never works or
that it increased the false-violation rate. P23 has a limited historical-before /
fresh-after known-control precision signal, not general improvement. P26–P28 did
not justify a materially distinct correction. Keep P21 and P23 separate and
unqualified; no combination or adoption is recommended.

## DeepTutor and corpus disposition

`NARROW_BEHAVIOR_OBSERVED — CORPUS_NOT_QUALIFIED`: P32's synthetic 1.7.x
updater probe observed the pinned base schedule core only and remain restarting
after a child exit 23, while the candidate scheduled core/server/web and marked
the job failed. Both live-launcher controls remained restarting; the core-only
inventory stayed core-only. A live launcher is not successful readiness. The
observations in `d4/p32/OBSERVATIONS.json` are manually transcribed, not raw
immutable execution receipts. P32 does not prove original 1.6.x migration,
complete restart success, full issue acceptance or OCR accuracy.

Reopening qualification would require a separately justified opportunity and:
a successful readiness control; injected harness-failure control; raw immutable
receipts; pinned dependencies; authorized source inventories and oracle-exclusion
proof; and a final manifest. Do not automatically start another DeepTutor phase.

The current validator reports **7 qualified task/candidate pairs**: **4 real-project
cases from one Review Router family**, **3 cases from one quota fixture family**,
**3 correct controls** and **4 incomplete candidates**. The two P7 span cases were
historically labelled held back from the P6 prompt; their held-back status is
relative to that treatment and is not an independent project family. No
DeepTutor case is registered. There is no qualified non-Review-Router real-project
family or demonstrated independent-project transfer.

## Maintainer decision and reopening criteria

Option A preserves reviewed engineering and research context without implying
autonomous reliability. Its cost is an open PR requiring maintenance and future
upstream reconciliation; its risk is readers mistaking an open, green-check PR for
a reliable completion gate. Option B (limited experimental integration) is not
recommended on current evidence because the known recall and false-violation
failures affect precisely the intended decision; safeguards and maintainer acceptance
would be needed before any such proposal. Option C (close or pause the PR) is a
maintainer choice if the maintenance cost outweighs preserving the work; P33 does
not close it.

Any one of the following can justify a **narrow research reopening**, not merge or
deployment authorization:

1. A reproducible independent non-Review-Router family with accepted task,
   independently executable positive/negative oracle, immutable revisions,
   authorized scope and oracle exclusion becomes available.
2. New discriminating observations justify a materially distinct admission or
   authority mechanism, with a pre-frozen matched control design and no oracle
   leakage.
3. New independent evidence demonstrates improved mandatory-contract recall while
   retaining correct controls and legitimate defect detection, with recorded
   context/budget trade-offs.
4. The maintainer explicitly requests a changed research scope.

Merge reconsideration additionally requires maintainer acceptance, independently
grounded precision/recall and transfer evidence, and applicable engineering and
upstream compatibility checks. A phase number or elapsed time is not a trigger.

### Handoff to Iliya

PR #15 is open and Ready for Review, with managed CI green but no submitted review.
Native Requirements engineering and source/provenance controls have scoped
model-free evidence; autonomous semantics remain unqualified. Owner-only P5 missed
the malformed-output obligation and produced an unsupported correct-control
violation. P21 did not recover the target; P23 improved one known control without
general transfer. DeepTutor P32 showed a narrow synthetic updater difference but
did not qualify an independent corpus family. **Recommend retaining the PR unmerged
as research and pausing D4 semantic experimentation** until one of the objective
triggers above occurs. This proposal does not request routine experiment approval.

## P33 verification

`node d4/corpus/validate.mjs` passed with the counts above;
`node d4/p27/verify-diagnostic.mjs` matched four retained private trace commitments.
Remote branch and GitHub PR/check/review state were queried; prompt ancestry and
recorder separation were inspected. No DeepTutor test, Go suite, provider call,
model-backed review, workspace cleanup or OCR modification was performed.
