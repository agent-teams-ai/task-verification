---
id: experiments.index
type: index
status: active
owner: research/maintainers
summary: Dated Task Verification experiment plans and their execution state.
---

# Experiments

Dated plans and, once they exist, dated results. A plan is not an execution: the execution state of every proposed run is recorded explicitly in the document and in its delivery pull request.

## Documents

- [Task Verification — Stage A/B Experiment Plan, 2026-11-12](2026-11-12-stage-a-b-experiment-plan.md) — Owner-review revision 2026-11-14: up to 36 scheduled review attempts (12 managed OCR sessions, 24 single `/llm` calls), four sealed candidates, conditional recorded-evidence comparison with a deterministic baseline, three separate model-free admission controls, and zero live reviewer executions. The earlier 39-run proposal is explicitly superseded.
- M2-A (WP0–WP2) results: [verification report](m2-a-verification-report.md), [environment](m2-a-environment.md), [fixture](m2-a-fixture.md), [candidate snapshots](m2-a-candidates.md), [oracle protocol](m2-a-oracle-protocol.md), [criterion mapping](m2-a-oracle-mapping.md), [adequacy](m2-a-oracle-adequacy.md), [repeatability](m2-a-repeatability.md), [reviewer isolation](m2-a-reviewer-isolation.md). Model-free; no live reviewer execution.
- M2-B (WP3–WP4) results: [truth and evidence](m2-b-truth-evidence.md). Model-free; no live model calls.
- D4-P2b results: [quota-service fixture and independent oracle](d4-p2b-quota-fixture.md). Model-free; the fixture, frozen task, candidate identities and receipts live under [`d4/`](../../d4/README.md) and are evaluated by `d4/scripts/evaluate.sh`.

[Documentation map](../README.md)

## Current practical direction (2026-12-05)

[D4 closure](d4-p33-closure-and-maintainer-handoff.md) preserves the unqualified
autonomous-discovery result. [TV-P1 practical MVP proposal](tv-p1-practical-mvp-proposal.md)
proposes supplied requirements and a verifiable approval preflight for one prospective
Agent Teams task; it is not implemented or executed. The authoritative living
[qualification plan and roadmap](../../synthetic/plans/D4-ADAPTIVE-OCR-QUALIFICATION.md)
retains D4 paused and links the current decision. No independent task or owner-plan
approval interface is yet qualified.
