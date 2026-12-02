# D4-P13 maintainer handoff

**`D4_P13_REVIEW_READY — CRITICAL_GATES_PASS`**

PR #15 remains **Draft/open** at `f504f018`; no merge or deployment is proposed.

- Current PR binary has live Sub2API E2E evidence: correct S1 control, green-but-incomplete S2 correctly reports R1.1 violation, and an owner-only short task uses native `declare_intent` without overclaiming the broad R1 obligation.
- Source/provenance/task/revision binding and bounded request behavior are verified. S1/S2 preserve R4 optional, R5 ambiguous, and R6 insufficient rather than converting uncertainty into a verdict.
- D12-B4 remains research: it repaired an evidence-ID rendering contract but measured zero accuracy gain. Its experimental CheckEvidence subsystem is **not** merged because PR #15 has no check-only satisfaction path.
- The D12 native launcher cap defect is repaired in separately frozen `native-v2`: it admits 3 requests, completes live, and does not force a check citation. This is a launcher qualification, not an adoption decision.
- Recovery, generic doom-loop detection, and a second goal-engineering runtime are deferred: no reproducible D4 failure justifies their maintenance cost.

**Ask:** review the PR for Ready-for-Review status. Keep it Draft until your review; do not merge automatically.

Full report: `docs/experiments/d4-p13-requirements-investigator-completion.md`.
