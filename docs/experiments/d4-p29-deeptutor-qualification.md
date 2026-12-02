# D4-P29 — DeepTutor issue and oracle qualification

**Status: `D4_P29_PARTIAL — CORRECT_INCOMPLETE_PAIR_UNPROVEN`**

Issue #2538 is an authentic, independently authored pre-fix feature request; its
referenced source is an ancestor of the proposed fix. A narrow, model-free synthetic
parser probe distinguishes the immediate parent from the fix. It does **not**
establish that the fix is a correct implementation of the accepted issue as a whole,
or that the parent is a qualified incomplete candidate under the requested full
oracle. No new case is registered, no OCR inference is run, and no prompt is changed.

## Identity and provenance

Research before P29: `36becd721eebabc525da0a88c7ada055462b3f95`. OCR PR #15 is
open, non-draft at `f504f018ab842dc919ae3091650d4a924dc6f84c`; no PR or product
change was made. Existing DeepTutor checkout is clean on `integration/lernfaro-v1.7.3`;
its files and branch were not modified.

Issue [#2538](https://github.com/HKUDS/DeepTutor/issues/2538), titled
"[Feature Request]: Detect lack of effective progress and recover a known provider
response before recreating it", was authored by `Scarffe`, created
`2026-11-09T05:54:58Z`, and asks maintainers whether they support a bounded
first slice. GitHub GraphQL reports `lastEditedAt: null` and zero visible
`userContentEdits`; the current full body and edit-history response are retained in
`d4/p29/issue-current.json` and `d4/p29/issue-edit-history.json`. This is a
verifiable no-recorded-edit result, not a separately archived creation-time copy or
proof of invisible administrative history. The author disclosed AI assistance.

Before the fix, the author's November 9 comment corrected the Python claim: SDK
comment-only keepalives are filtered on the tested default Python Responses path;
the TypeScript experimental parser was shown to remain waiting. Python
`response.in_progress` events were a separate synthetic observation. A collaborator
proposed a warning-only Python slice and explicitly left recovery out of scope.
On November 14 a maintainer reported the broader fix and synthetic results; this
post-implementation comment is not substituted for the original task. The issue's
proposal, its scope and uncertainty must not be silently upgraded into a universally
accepted comprehensive specification.

| Identity | Commit |
| --- | --- |
| Issue-inspected source | `60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db` |
| Immediate fix parent, potential incomplete | `ce4434e75a65b8b293af6ec4216978bc7ad34c35` |
| Proposed fix, potential good | `3166cda2061a2157abfb819dd575b71cfb417d0c` |

The issue-inspected revision is an ancestor of the fix, not its direct parent;
there are 303 commits on the ancestry path to the parent. Several intervening SSE
and Python changes require the parent itself to be assessed, not assumed identical
to the issue snapshot. The fix is timestamped `2026-11-15T01:42:46+08:00` and
references #2538. Its diff spans Python response recovery, stream parsing, TypeScript
native client, and tests; the fix alone does not establish semantic completeness.

## Provisional authority matrix

The author requested the following; acceptance by project maintainers of every
item and exact bounds is not proven. The labels below apply to the **proposed task**,
not an established claim of whole-project acceptance.

| Dimension | Provisional classification and basis |
| --- | --- |
| Separate transport liveness from meaningful progress; comments alone are not progress | Mandatory for the proposed goal, explicitly stated in the original issue; experimental TypeScript path reproduced. |
| Bounded lack-of-progress handling | Mandatory as a bounded goal, but deadline and exact warning/pause policy require agreement; do not infer a 40 ms product requirement. |
| Retrieval only for supported provider and known bound operation | Expressly conditional in the proposal; bounded provider-specific slice and exact acceptance need verification. |
| No blind replacement for unknown creation outcome; preserve tool/write identity and cancellation uncertainty | Explicit proposed safety requirements; not independently executed or established across all code paths here. |
| Recovery for every provider, a second turn store, automatic replacement, or confirmed remote cancellation without evidence | Unsupported; the issue explicitly limits or rejects these inferences. |
| Exact timeout threshold and selected adapter | Ambiguous / subject to agreement, not fixed by the synthetic test. |

## Oracle and execution boundary

The fix adds owner-side regression machinery, including TypeScript
`packages/chat-engine/test/sse-framing.test.ts` (comment-only and unchanged semantic
cursor) and Python `tests/services/llm/test_response_recovery.py` (same-operation
retrieval, one create, pending/failure, ownership, cancellation and related guards).
These are implementation-authored tests, not independent authority by themselves.
The issue supplies independent rationale, but no complete independent executable
oracle for all requested recovery and replay properties was run here.

The evaluator-only `d4/p29/heartbeat-probe.mjs` adapts the issue author's
transport-only in-memory reproduction. With Node `v24.13.1`, extracted exact Git
blobs in an approved temp directory, no provider or network calls:

| Revision / parser blob | Observation | Exit |
| --- | --- | --- |
| Parent `ce4434e75a65b8b293af6ec4216978bc7ad34c35`, blob `9af46b608002bd42376c03b44cb8baf3c9377826` | `still-waiting`, 2 heartbeats, zero semantic events | 0 |
| Fix `3166cda2061a2157abfb819dd575b71cfb417d0c`, blob `bc97fe0c7db8a37d4158dbe4a1c7a32e433dcfed` | `pause`, 3 heartbeats, zero semantic events | 0 |

The probe passes a shortened `progressMs=40` parameter; the old parser ignores this
additional argument and remains waiting after the 200 ms observation window. The
new parser pauses. Timing and sample counts are environment-dependent; this one
run is not an end-to-end verdict or proof of recovery, cancellation safety, tool
replay, all source consumers, or real-provider behavior. The issue's reproduction
was a negative transport-only demonstration; the adapted probe additionally uses
the proposed fix's testing seam and is not independent evidence that its exact
pause policy was accepted.

Reproduce without changing a checkout: extract the exact `sse.ts` blob for each
commit into an isolated temp file with byte-preserving `git show`, then run
`node --experimental-strip-types d4/p29/heartbeat-probe.mjs <parent.ts> still-waiting`
and the same command with `<fix.ts> pause`. The source blob SHA-256 values are
`64f2409523c9066aef3fbb3b1b50c1539c037d3e8e79a0cbf80727ad46f9ded4` and
`b83d9543f36c54737e1750b633fb8a80b8a0a4e3504811900d6d6a917af3b2f3`.
Node emitted module-type warnings but both probe commands exited zero.

## Qualification gate and future readiness

No authorized full source inventory or oracle-exclusion proof has yet been frozen;
the parser file is a potential permitted source, whereas the evaluator probe and
acceptance-only tests must be excluded from a future model input. The detailed issue
contains its own reproduction, so the exact task-time input and any exclusion policy
must be reconciled before calling any oracle hidden. The original issue title could
be a verbatim short task, but doing so loses requested safety qualifications and needs
separate provenance and scoring design; no synthetic paraphrase is substituted.

Qualification needs a scoped, independently justified acceptance subset; an
executable GOOD/INCOMPLETE oracle for that subset with reproducible receipts;
source inventory and oracle exclusion checks at both pinned revisions; immutable
task/oracle/receipt hashes; and a decision whether the proposed issue is an accepted
project task rather than a request for discussion. The case is already known to the
treatment developer and cannot be called strictly held back. Do not treat the fix
as GOOD for all requirements solely from its commit or its author's test report.

Corpus validator remains `7 qualified, 0 candidate, 3 correct controls, 4 incomplete,
4 real-project, 3 fixture`. No independent transfer result exists. P21/P23 remain
separate and experimental; unresolved precision, autonomous recall and independent
real-project qualification remain merge blockers. No future matched model design is
frozen because the qualification gate is not met.
