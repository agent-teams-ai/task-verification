# TV-P1 — practical explicit-requirement verifier proposal

**Status: PROPOSED — NOT IMPLEMENTED OR EXECUTED.** D4 autonomous semantic research
remains paused; Iliya's 2026-12-05 direction permits a separate, narrower practical
proposal. General semantic reliability and independent-project transfer remain
unqualified. PR #15 stays open, Ready for Review and unmerged. Research base
`f3a94064389cc1786ba470a3bb10816a3cda6486`; OCR PR head
`f504f018ab842dc919ae3091650d4a924dc6f84c`; Agent Teams Desktop inspected local
`4a0e06277fe216d9f82dbbede362668fe46622ee` (main behind remote); Orchestrator
`a34587b313e656eeb43d755b4a4f08c40dff2116`. No production adoption follows.

## Independent assessment and choice

**Agree:** explicit, approved requirements make the supplied-intent diagnostic
relevant and reduce reliance on unsupported hidden-requirement discovery. A pinned
candidate, evidence-grounded per-requirement outcomes and a real prospective task
are appropriate. **Change:** do not assume owner approval is implemented, that a
plan adds authoritative criteria merely because an agent wrote it, or that test
success proves an obligation. Do not start with automatic workflow integration.

Choose **Option A: reuse the existing native Requirements task in supplied-intent
mode**, invoked manually once at handoff, wrapped by a small model-free authority
and identity preflight. Existing `--task-file` accepts owner text and strict
structured requirements; `internal/requirementstask/semantics.go` defines supported,
violation, insufficient, unassessed and ambiguous statuses. In supplied mode
`declare_intent` is unavailable (`derive_declare.go`), so the verifier cannot revise
the inventory in-session. This does not authenticate whoever constructed the file.

Option B, a smaller adapter over ordinary OCR and checks, avoids this feature's
maintenance but would need to rebuild criterion coverage, source identity,
authorization, per-criterion settlement and honest partial semantics—or forgo
these guarantees. It has no demonstrated accuracy advantage. Do not implement B
without a concrete comparative gap. A can still fail semantically; no inference
savings or accuracy improvement is claimed from reuse. A manual proof of concept
can run the existing supplied-input path without product code changes, but a
trustworthy repeatable pilot requires independently verified authority and binding
outside the current CLI before dispatch. Existing CLI ignores top-level extras and
must not be treated as validating an approval receipt or a plan digest.

| Component | Purpose | MVP decision | Evidence / maintenance |
| --- | --- | --- | --- |
| Native loop and source tools | bounded inspection | Keep | Existing OCR reuse; shared-tool compatibility remains a sync cost |
| Candidate revision and authorization | prevent stale/out-of-scope evidence | Keep | Candidate/scope/provenance checks; not semantic proof |
| Supplied requirement inventory | explicit per-criterion input | Keep | Existing `--task-file`; external authority is not authenticated |
| Derived intent and append-only revisions | discover/refine short tasks | Defer | P21 miss and P23 precision failure; not needed in supplied mode |
| Observations/findings and typed results | cited claims and partial outcomes | Keep, simplify presentation only | Existing semantics; review semantic support independently |
| Request caps and grace/partial handling | bounded and honest execution | Keep | Historical tests; body/truncation remain practical limits |
| P19 recorder | research source-bearing traces | Defer/optional | Separate branch, not in PR #15; protect private data |
| CheckEvidence/D12 | check-ingestion subsystem | Defer | B4 3/3 both arms, more context/time, no gain; PR has no check-only path |
| Plan approval integration | authenticated plan authority | Minimal external preflight, not yet implemented | Orchestrator Approval Management is proposed/blocked by OD-011, not an accepted approval ledger |
| New engine/judge/graph or policy DSL | additional system | Not proposed | duplicates responsibilities and increases operational and upstream burden |

## Authority and flow

1. Freeze verbatim owner text and explicit criteria by digest, IDs, mandatory/optional
   classification and owner-source reference. Owner requirements are authoritative.
2. A plan may decompose or add acceptance detail; only an independently verifiable
   event by an authorized owner, explicitly bound to **that exact plan digest and
   owner-requirements digest**, admits plan-added criteria. A subsequent edit requires
   a new approval; absent, stale, revoked, ambiguous or unverifiable approval means
   do not treat the plan as approved. No trust in agent assertions. Material changes
   to owner obligations require explicit authorized amendment and supersession;
   otherwise retain the original requirements and block the disputed change.
3. With no verifiable plan approval, proceed only with genuinely explicit owner
   criteria if independently attributable; otherwise stop with a specific missing
   authority request. Never silently substitute inferred criteria.
4. Pin repository, base/head and authorized paths; freeze input and approval receipt
   identity. Run a single optional supplied-requirements invocation; validate result
   identity against the frozen input externally. Reject stale or unrelated artifacts.
5. Reuse source/diff evidence. Record ordinary CI and test receipts alongside the
   report for human review, bound to candidate, command, status and applicability.
   The current PR has no check-evidence ingestion: don't claim the model consumes or
   semantically validates those receipts. Green tests alone do not prove satisfaction.
6. Report each requirement's status, evidence, candidate, uncertainty and smallest
   supported follow-up. Unassessed/inconclusive is never completion; a proposed fix
   is not asserted as certain. Human retains the decision; no mandatory CI gate.

**Minimum delta:** first prove supplied-mode input and output mapping with the existing
CLI; then a narrow deterministic preflight validates a real owner approval event,
exact digests, no unauthorized weakening, candidate/scope and result binding. Its
location, event provider, identity authentication, revocation semantics and code size
are not established. Do not estimate LOC as measured or create an approval database.
Tests must include forged/agent-authored, stale/revoked approval, dropped/optionalized
requirements, changed plan, stale candidate, inaccessible scope and partial results.

## Actual workflow and pilot

Desktop `src/shared/types/team.ts`, `src/main/services/team/TeamTaskWriter.ts` and
`src/main/ipc/teams.ts` implement task descriptions, assignment/status and dependency
fields. This is not evidence of a verified approval of an exact plan. Orchestrator
`docs/domain/contexts/approval-management/README.md` labels Approval Management
**proposed**, blocked by OD-011; product approval and technical permission differ.
No cross-system plan-digest approval interface was verified. Do not infer it from
assignment, completion, chat text or an agent claim. Investigate existing authenticated
owner event/export at selection time; manual owner-origin signed or independently
verifiable repository review receipt may be used only if identity and digest binding
are demonstrable, not simply typed by the implementer.

Open Agent Teams issues #968 and #618 were screened; #968 expressly requests contract
clarification, not implementation, and neither is shown to have an upcoming assigned
task with an approved plan. **No genuine prospective task selected.** Select the next
actual non-Review-Router team task through the existing authenticated task/PR workflow:
owner-authored explicit criteria, a pre-implementation plan and independently verifiable
approval, bounded code scope, observable acceptance, deterministic checks and an
independent owner/reader. Freeze task, approved plan, criterion-to-test mapping,
expected owner action and candidate base before implementation completes; do not
retrofit oracle truth. Freeze candidate head, ordinary tests, CI and completion report
before verifier output. Protect evaluator scoring separately; record if blinding is
impossible. No forced defects and no claim a clean task proves detection.

Baseline: existing completion report, relevant CI/tests and ordinary OCR on the same
head/scope where fairly available; otherwise mark comparator unavailable. Then one
advisory Requirements invocation with the same candidate and explicit accepted inputs.
Record all per-criterion outcomes, missed defects, false satisfaction/violations,
unsupported claims, independently checked citations, incremental actionable feedback,
owner decision/rework and reviewer time; record requests, tokens, body/truncations,
wall time and authoritative spend if available. A supported issue already found by
CI/review is not incremental. One case is exploratory, not population accuracy.

GO requires verifiable authority and exact approval revision, pinned candidate and
source scope, pre-frozen independent evaluation, intact existing safeguards, named
reader, and an enforceable bounded budget; otherwise do not dispatch. Propose at most
one invocation, no retry to improve outcomes, maximum 12 requests, 327680 bytes per
request and 8192 output tokens/request as preliminary **technical ceilings**, not
validated financial limits; tighten to task scope at preflight. Before execution verify
current model/route, reservation enforcement and actual provider pricing/quota; compute
max input/output charges from the final enforced token caps plus fees and require an
independent enforceable monetary ceiling. If pricing, quota, ceiling or payment authority
cannot be verified, do not run. No current price, USD ceiling, latency guarantee or
new spending authorization is asserted. Preserve transport failures and non-verdicts.
Positive: evidence-backed incremental actionable value without material false claims or
disproportionate cost. Negative: only duplicate CI/review findings, false satisfaction
or violation, avoidable rework, or excessive cost; retain the result and simplify or
stop, not add another agent automatically.

## Status and next slice

Must have: authenticated requirement/approval binding, immutable candidate/scope,
per-criterion source-backed result, partial states and budget. Reuse the native task;
defer autonomous discovery, automatic integrations, continuous checking, P21/P23,
D12, repair loops and plan UI. The smallest next implementation slice is an offline
authority-preflight spike against a *real identified* approval event and existing
supplied-mode CLI; no event currently demonstrated, so authority is an explicit GO
blocker, not an assumed feature. No product files, model calls, deployment or PR state
changed. AI-generated content requires human review and AI/tool disclosure in any
initial issue or PR under repository contribution guidance.

**TV-P2 update:** A research-only structural preflight prototype exists; actual
authenticated owner identity, trusted source scope and native CLI binding remain
unverified. Plan approval mode is deferred, not authenticated. See
[tv-p2-authority-preflight.md](tv-p2-authority-preflight.md).

**TV-P3 update:** Real-Git trusted-Operator owner-only preflight and native offline
E2E are qualified under a local execution trust assumption. Mode B remains deferred;
no authenticated Agent Teams approval source or pilot task exists. See
[tv-p3-trusted-invocation-e2e.md](tv-p3-trusted-invocation-e2e.md).

**TV-P4 update:** a manually invoked Operator-bound offline runner and receipt
verifier are qualified under a local process trust assumption; no genuine pilot task,
external owner authentication, plan approval or live inference exists. See
[tv-p4-operator-runner-receipts.md](tv-p4-operator-runner-receipts.md).

**TV-P5 update:** No genuine prospective task was eligible. The reusable selection,
freeze, baseline and live G1–G10 gate protocol is in
[tv-p5-prospective-pilot-gate.md](tv-p5-prospective-pilot-gate.md); no provider or
financial readiness was checked and no inference ran.
