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

- [TV-R85 — Independent Task Verification engine core](tv-r85/implementation-report.md) — Outcome `TV_R85_ARM_B_CORE_IMPLEMENTED_PROVIDER_UNQUALIFIED`: read-only engine core, fail-closed snapshot/citation validation, explicit limits and deterministic synthetic contract tests; no provider adapter, inference, OS isolation or TV-R83 authorization. See the [engine architecture](../architecture/task-verification-engine.md) and [usage](../../tools/verification/README.md).
- [TV-R82 — Linux synthetic qualification](tv-r82/linux-ci-report.md) — [Merge verification](tv-r82/merge-verification.md), [compatibility](tv-r82/linux-compatibility-report.md), [test results](tv-r82/test-results.md), [architecture boundaries](tv-r82/architecture-boundaries.md), [public review](tv-r82/public-content-review.md), [TV-R83 readiness](tv-r82/tv-r83-study-readiness.md), [next actions](tv-r82/next-actions.md) and [manifest](tv-r82/evidence-manifest.sha256).
- [TV-R81 — Canonical evaluation source migration](tv-r81/migration-report.md) — [Inventory](tv-r81/source-inventory.md), [source mapping](tv-r81/source-mapping.md), [fresh test results](tv-r81/test-results.md), [public-content review](tv-r81/public-content-review.md), [next actions](tv-r81/next-actions.md) and [evidence manifest](tv-r81/evidence-manifest.sha256). All 81 synthetic tests pass on Windows; full application verification and Linux execution limitations remain explicit.
- [Task Verification — Stage A/B Experiment Plan, 2026-11-12](2026-11-12-stage-a-b-experiment-plan.md) — Owner-review revision 2026-11-14: up to 36 scheduled review attempts (12 managed OCR sessions, 24 single `/llm` calls), four sealed candidates, conditional recorded-evidence comparison with a deterministic baseline, three separate model-free admission controls, and zero live reviewer executions. The earlier 39-run proposal is explicitly superseded.

[Documentation map](../README.md)
