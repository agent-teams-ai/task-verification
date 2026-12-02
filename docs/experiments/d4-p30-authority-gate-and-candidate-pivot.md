# D4-P30 — narrow authority gate and independent candidate pivot

**Status: `D4_P30_PARTIAL — NO_QUALIFIABLE_INDEPENDENT_FAMILY`**

The final bounded review does not qualify the DeepTutor #2538 parser subset. The
author requested meaningful progress and supplied a TypeScript synthetic
reproduction, but the inspected pre-fix discussion does not establish an accepted
project obligation to pause that parser under the tested conditions. A collaborator
proposed a narrower Python warning-only slice, explicitly leaving the TypeScript
parser and recovery out of scope. The later maintainer-reported fix is evidence of
implementation, not a contemporaneous independent authority for its exact policy.
No additional DeepTutor #2538 engineering was undertaken after this gate.

The bounded pivot found a stronger lead in DeepTutor updater issue #2330 and merged
PR #2357, but no alternative passed all qualification gates in P30. No corpus case
was added; no OCR change, model inference, provider modification or deployment
occurred.

## Identities and historical evidence

Research base `d8f18ff8fd8ce2da937fa077c8b4a64879500ff8`; OCR PR #15 is
open, non-draft at `f504f018ab842dc919ae3091650d4a924dc6f84c`. The preserved
P29 files' Git blob identities match their committed versions; the P27 trace
verifier passes. Issue #2538 revision `60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db`
is an ancestor of fix `3166cda2061a2157abfb819dd575b71cfb417d0c`, whose immediate
parent is `ce4434e75a65b8b293af6ec4216978bc7ad34c35`. The parent is not the
issue-time revision; 303 intervening ancestry-path commits were recorded in P29.

## DeepTutor #2538 authority decision

| Candidate claim | Classification | Independent basis / limit |
| --- | --- | --- |
| Heartbeats alone should not masquerade as meaningful progress | `PROPOSED_ONLY` | Original author requested this in the pre-fix issue; no inspected pre-fix maintainer acceptance of the TypeScript pause contract. |
| Exact progress deadline and pause action in the TypeScript parser | `AMBIGUOUS` | Issue asks for agreement; the original parser documents a per-read idle timeout, not a semantic-progress deadline. No independent authority for the P29 probe's shortened timeout or exact pause. |
| Warning on Python Responses lifecycle-only events | `PROPOSED_ONLY` | Collaborator's pre-fix November 11 comment specifies warning-only Python scope, preserving read deadline, retries and terminal result; it is not acceptance of the broader TypeScript pause. |
| Comment-only keepalives reproduce the same failure on the default Python path | `UNSUPPORTED` | The issue author corrected this: the tested Python SDK filters comment-only events before the iterator yields. TypeScript was experimental and opt-in. |
| Recovery for every provider or automatic replacement of an unknown operation | `UNSUPPORTED` | Original issue limits retrieval to capable providers and rejects blind replacement. |
| An independently accepted mandatory TypeScript pause on these exact inputs | `ACCEPTED_MANDATORY` **not established** | The post-fix maintainer comment reports implementation and synthetic tests; it does not prove a pre-fix accepted obligation with that exact observable behavior. |

This is a scoped evidence finding, not a claim that the project rejected the
feature. Existing P29 `heartbeat-probe.mjs` remains an observational diagnostic:
parent stayed waiting, fix paused. It does not become an acceptance oracle by
observing the fix. No new GOOD/INCOMPLETE receipt, authorized source inventory or
oracle-exclusion proof was produced, because the authority prerequisite failed.
No full issue or narrow-family qualification is claimed.

## Bounded alternative screen

The candidate set was recorded in `d4/p30/SCREEN.md` before inspection. All
screened repositories already existed locally; no checkout, worktree or clone was
changed or created.

| Candidate | Evidence obtained | Missing qualification evidence / decision |
| --- | --- | --- |
| `agent-teams-orchestrator`, PR #84 | Owner's merged [PR #84](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/84), base `b07c6adab040a443735a5d8bfe1fd2537f7f049b`, merge `98f653172215e2a2c73cc484db3fa4fe72ed21ba`; prior admission contract states immutable manifests and atomic receipt/domain/outbox semantics. | Strong pre-existing authority, but the base lacks the newly introduced production package. No reproducible incomplete implementation and independently run excluded PostgreSQL oracle/scope were established. Its linked #82 is an unrelated Gateway workflow PR, not the implementation's original task. Not qualified. |
| `777genius/agent-teams-ai`, PR #1178 | Owner's merged [PR #1178](https://github.com/777genius/agent-teams-ai/pull/1178), base `b6198dc087a7417c67409f9ee5c53fd3dddadab1`, merge `1601ddd2cfba14ae1ff774e46064089e186afe53`; focused UI tests exist. | PR description is an implementation account; a separate contemporaneous accepted task, independent same-environment GOOD/INCOMPLETE oracle, scope and receipts were not established. Not qualified. |
| `HKUDS/DeepTutor`, issue #2330 / PR #2357 | Authentic [bug #2330](https://github.com/HKUDS/DeepTutor/issues/2330), pre-fix base `f7aed0744c36c5afef16a4261c31ebee1208cac2`, merged [PR #2357](https://github.com/HKUDS/DeepTutor/pull/2357) merge `b837217cb5a477f98537d528bbfa535d26c35d37`; a different contributor reported a recording-pip and real synthetic child probe at both revisions. | Strongest next candidate: the independently reported probe and tests were not acquired, pinned, independently run or frozen; authorized inventories and oracle exclusions are absent. The merged fix explicitly covers 1.7.x upgrades, not the reporter's original 1.6.x migration. Do not equate reported test results with P30 receipts. Not qualified. |

## Next opportunity and limitations

The next bounded scientific opportunity is to independently reproduce the #2330
**1.7.x installed-module preservation and failed-restart subset** against the
exact accepted task and relevant history, first checking maintainer acceptance and
the independently reported probe's provenance. Freeze an excluded oracle, exact
GOOD/INCOMPLETE inputs and revision-specific scope before any OCR evaluation.
Do not silently expand that subset to the reported 1.6.x migration or claim a clean
correct head merely because the fix was merged. The P30 session has read these
materials, so this is not strictly held back from treatment development.

The corpus remains `7 qualified, 0 candidate, 3 correct controls, 4 incomplete,
4 real-project, 3 fixture`; all four real-project cases are Review Router, not four
independent project families. No new scope freeze, candidate registration,
independent transfer evidence or model-quality result exists. P21/P23 remain
separate and experimental; autonomous recall, false-violation precision and
independent transfer remain PR #15 merge blockers.

## Checks

`node d4/corpus/validate.mjs` passed; `node d4/p27/verify-diagnostic.mjs` passed
all four private-trace commitments. Git confirmed preserved P29 artifacts match
their committed blobs, the issue/fix ancestry, and current PR state. These checks
do not establish a newly qualified oracle. P29's historical probe was not rerun or
represented as a P30 test.
