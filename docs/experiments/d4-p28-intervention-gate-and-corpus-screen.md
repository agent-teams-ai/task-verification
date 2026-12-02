# D4-P28 — intervention gate and bounded corpus acquisition

**Status: `D4_P28_PARTIAL — INTERVENTION_NOT_JUSTIFIED`**

P28 did not implement or test a treatment. The requested selection constraint
precludes an experiment that simply restates P21. P21 already asks the same
Investigator, after reading task-relevant output-producing or validating source,
to check the frozen intent, revise with cited observations if evidence establishes
a concrete requirement, and preserve uncertainty otherwise. P25 did not recover
the P5 target under that treatment. Adding reconciliation of historical versus
intentionally replaced behavior would substantially overlap the separate P23
precision treatment. Combining the two or rewording them would not isolate a
materially distinct admission intervention. A timing or sequencing change could
be distinct, but the current traces do not identify a grounded point or mechanism
that discriminates authority recognition from admission choice without imposing a
new step. It was not implemented.

No BEFORE/AFTER design, binary, availability probe or model run exists for P28;
there are consequently no new precision, recall, defect-detection or cost results.
This is not evidence that authority reassessment cannot work. P21 and P23 remain
separate and unqualified. PR #15 is Ready for Review, open, unmerged and undeployed
at `f504f018ab842dc919ae3091650d4a924dc6f84c`.

## Verified state and evidence boundary

| Identity | Exact SHA |
| --- | --- |
| Research base | `87adec9eb565a2d273c9e950ebbb6643e49e85ac` |
| OCR recorder baseline | `50c1fe01c1767004ba8707c8098e3b04ab41df6a` |
| P21 | `f0dfe50459a417365f2f62afba2e7c9252e1b72b` |
| P23 | `28f84f68e35be86114c1f78c82a535224eeffa17` |

Remote branch tips and PR state were checked; the latest PR comment is P16 and
no formal review is recorded. P27's four private trace hashes and event counts
were rechecked with `node d4/p27/verify-diagnostic.mjs`. P25 displayed the P5
producer fallback in complete observation `obs-fee596e586933ffd` before an
available revision, which instead added the unrelated resolve-mode obligation.
The P20 supplied diagnostic found the target with a supplied value-level
requirement, not autonomously. The P23 good-control oracle establishes that the
mixed-history report-only change is intentional; a base-side citation is not
itself mandatory authority. These observations do not reveal internal reasoning.

The developer-visible P5 and P23 controls cannot be called held back. Existing
quota controls are fixtures and the Review Router span pair is related same-project
evidence. The P24 isolated P23 comparison remains exploratory and does not
establish target recall or independent transfer.

## Bounded independent-project screen

`d4/p28/CANDIDATE-SCREEN.md` fixed the three existing local repositories before
history inspection. No clone, checkout, omission creation or oracle change occurred.

| Candidate | Acquired evidence | Qualification decision |
| --- | --- | --- |
| `agent-teams-orchestrator` | Owner PR [#84](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/84), admission base `b07c6adab040a443735a5d8bfe1fd2537f7f049b`, merged implementation `98f653172215e2a2c73cc484db3fa4fe72ed21ba`, and PostgreSQL test files. PR [#97](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/97) expressly describes a synthetic test-only conformance fixture. | Not qualified: #84's PR description is an implementation description, not yet established as a pre-implementation owner task; no reproducible incomplete implementation, isolated oracle receipts, scope and exclusions were established. #97 is explicitly not a production implementation case. |
| `777genius/agent-teams-ai` | Owner-authored changes, e.g. good candidate `1601ddd2cfba14ae1ff774e46064089e186afe53` and focused provider-summary tests; pre-existing `.m1review/` remains untouched. | Not qualified: no contemporaneous owner task and independently decided incomplete/control pair were established; no isolated oracle receipts or authorized inventory. |
| `HKUDS/DeepTutor` | Authentic [issue #2538](https://github.com/HKUDS/DeepTutor/issues/2538), created 2026-11-09, identifies inspected source `60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db`, supplies a bounded synthetic transport reproduction and states acceptance; local fix `3166cda2061a2157abfb819dd575b71cfb417d0c` names that issue and adds `tests/services/llm/test_response_recovery.py`. | Promising acquisition lead, **not qualified**: exact task-time scope and issue-to-accepted-fix mapping, appropriate base/good/incomplete heads, independent test applicability and exclusion, reproducible execution receipts and immutable manifest remain unverified. The issue's synthetic reproduction is an oracle candidate, not an actual correct/omission comparison. |

DeepTutor is a separate project from Review Router, but its issue and potential
oracle have now been inspected by the treatment-development session. Any eventual
case may be independently oracled but cannot honestly be called strictly held back
from this developer. No result or case was added to `d4/corpus/registry.json`.
The registry remains seven qualified cases, four real-project cases all from Review
Router and three fixtures. Next corpus work should verify the DeepTutor issue/fix
relationship and executable oracle at pinned revisions in an isolated environment,
freeze task and source inventories, and establish an independently reproducible
incomplete candidate without retrofitting truth to model output.

## Feasibility and checks

P25's archived records document the bounded loopback Sub2API route, exact observed
model `gpt-6.1-terra`, accounting, and private recorder retention. They are historical
evidence, not a current provider-availability result. No provider, credential,
account, balance, routing or database change was made. A future study must freeze
new matched identities, conditions, oracle exclusions and stop rules before any
probe or inference; known baseline semantic failures must be scored rather than
blocking the matched AFTER, while safety and evidence-integrity failures still stop.

Executed: P27 verifier (four trace commitments pass), corpus validator (7 qualified),
remote branch/PR checks and bounded read-only local history/issue screening. No OCR
source changed; no new Go engineering campaign or model-backed review was run.
No model improvement, independent transfer, general merge readiness or cost claim
follows. Prior private traces and historical freezes remain untouched.
