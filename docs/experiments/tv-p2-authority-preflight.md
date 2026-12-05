# TV-P2 — research-only authority preflight prototype

**Status: `TV_P2_PARTIAL — OWNER_IDENTITY_OR_SOURCE_UNVERIFIED`.** A small
model-free structural preflight exists at `synthetic/tools/authority-preflight/`.
It is not a trusted integration, CLI launcher, authorization system, or production
gate. Its caller supplies `verifyOwner`, candidate and scope as trust inputs; the
repository has not established a real independent source for those values. An
agent-controlled caller can provide a dishonest callback. No actual owner-only
admission is qualified until an authenticated owner/task source, trusted candidate
and scope are independently obtained and bound to the exact OCR invocation.

## Identity and approval-source audit

Research base `4e519787c3a50d0d329d28853fb662a0f9c14001`; OCR PR #15 is open,
non-draft at `f504f018ab842dc919ae3091650d4a924dc6f84c`. Desktop task history
`src/shared/types/team.ts:155-198` defines `review_approved` with optional actor,
timestamp and note, but no exact plan or owner-criteria digest. Creation, mutation,
owner authentication and revocation enforcement were not independently verified;
classify **UNVERIFIED**, not a trusted approval source. Agent assertions and JSON
flags are **AGENT_CONTROLLED**. Orchestrator Approval Management remains
**PROPOSED_ONLY**, blocked by OD-011. No actual plan approval source was qualified;
Mode B is rejected, not silently downgraded. Hashes identify bytes but authenticate
neither a person nor a decision.

## Contract and limitations

`tv.authority/v1` accepts exact owner artifact bytes containing `taskId`,
`owner_text`, and the ordered `requirements` array. SHA-256 hashes the original
bytes exactly: no Unicode, newline, JSON key-order or whitespace normalization.
The output constructs the native supplied-task shape with owner text and unchanged
requirement objects. A supplied independent trust callback must authenticate the
task and exact digest; candidate and scope must match independently trusted values.
The prototype preserves exact requirement objects structurally; it does not assess
semantic weakening, authenticate the trust callback, prove a Git revision exists,
inspect filesystem paths, or enforce OCR CLI arguments. Do not treat it as a
security boundary when the caller can control both the input and trust values.

A plan input always yields `REJECT_UNTRUSTED_APPROVAL`: no stale/revoked approval
classification or valid Mode B authentication is implemented. An explicit separate
owner-only attempt can be submitted without the plan; there is no automatic downgrade.
A future trusted adapter must independently verify owner and approval identity,
exact task/criteria/plan digest, authorization, event freshness and revocation;
no ledger is invented here.

## Verification and next action

`node --test synthetic/tools/authority-preflight/preflight.test.mjs`: 6/6 passed
with fake trust callbacks and synthetic candidate strings. These are structural unit
tests, not real Git, authentic owner, scope authorization, native CLI or semantic
compatibility qualification. Pinned OCR source accepts a supplied `--task-file`,
`--repo`, `--base`, `--head` and repeated `--candidate`; its `--offline-fake`
requires a supplied requirement and scripts a result. TV-P2 did not run that CLI,
so requirement preservation, partial states and citation scope across the actual
invocation remain unverified. Historical tests are not relabelled as new evidence.

No genuinely upcoming task or authenticated owner criterion source was selected.
The smallest next action is to identify an independently authenticated owner task
and source-scope authority, then freeze an invocation-bound input and exercise the
real fake-provider CLI with local Git positive and negative controls. Until then,
Mode A is a prototype, not a qualified usable pilot; Mode B remains deferred. No
OCR source, prompts, PR state, provider or paid inference changed. D4 autonomous
semantic research stays paused; no accuracy or production claim is made.
