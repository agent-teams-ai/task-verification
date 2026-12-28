# Task Verification (experimental)

**Status: experimental, research-only. Not production-ready.**

This repository holds the experimental Task Verification research programme: checking whether an immutable deliverable meets explicitly supplied acceptance criteria, and reporting what is satisfied, violated or unverifiable.

## What this repository is not

- **No stable API or SDK.** Nothing here is a published contract; interfaces may change or disappear without notice.
- **No support commitment.** There is no service level, maintenance promise, or answer guarantee.
- **No production suitability claim.** Nothing here is qualified for production use, and no deployment is implied.
- **No package publication implied.** No npm package, image or release artifact is promised or produced by this repository.
- **No production integration implied.** ReviewRouter, Agent Teams Orchestrator and any other consumer remain unmodified unless a separate, explicitly authorised change says otherwise.

Descriptions of future work in the documents are proposals for review, not commitments.

## Current milestone

Start with this map when resuming verification work. Check the current PR
state and latest evidence before acting.

| Work | Where to continue |
| --- | --- |
| Public repository scope and source reconciliation | See [PR #6](https://github.com/agent-teams-ai/task-verification/pull/6) for the public continuation record and source mismatch. |
| Evaluation tools and model-free tests | See [PR #7](https://github.com/agent-teams-ai/task-verification/pull/7) for the evaluation-source migration candidate, its evidence, and outstanding Linux qualification. Check the current main revision before using the candidate. |
| Task Verification engine core (TV-R85) | [`tools/verification/`](tools/verification/README.md) implements the independent read-only engine core and contract tests; the [architecture boundary](docs/architecture/task-verification-engine.md) and [TV-R85 report](docs/experiments/tv-r85/implementation-report.md) record usage, limits and the unqualified provider boundary. No real inference, provider adapter or TV-R83 execution is authorized by this core. |
| Earlier experimental substrate | [Draft PR #2](https://github.com/agent-teams-ai/task-verification/pull/2) records the earlier M2 proposal. |
| Research behind the selected direction | The [November research checkpoint](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/studies/task-verification-handoff-2026-11-22.md) records D3 closeout, evidence and the owner-selected direction at that date. |

The [November Stage A/B experiment plan](docs/experiments/2026-11-12-stage-a-b-experiment-plan.md)
preserves the original planning scope and proposed run budget. Consult the
current owner records before resuming any experiment. These links establish
the research reading order. Paid runs, product adoption and transport
qualification each require their own evidence and authorization.

## Reading

- [Documentation map](docs/README.md)
- [Task Verification engine architecture and boundaries](docs/architecture/task-verification-engine.md)
- [Experiment plans](docs/experiments/README.md)
- [Stage A/B experiment plan, 2026-11-12](docs/experiments/2026-11-12-stage-a-b-experiment-plan.md)

Every material claim in the research documents is expected to carry a source class (accepted decision, implemented source, inspected test, executed model-free probe, CI receipt, live model evaluation, or explicit uncertainty label). Research sources live in [agent-teams-ai/engineering-research](https://github.com/agent-teams-ai/engineering-research); this repository does not restate them.

## Licensing

- **Code, tests and tooling:** Apache License 2.0 (see [LICENSE](LICENSE)). Contributors retain copyright in their contributions. Apache 2.0 covers original code, tests and tooling only.
- **Original Phase 0 report (external):** CC BY 4.0, with the agreed attribution. It is referenced, not reproduced here, and remains unchanged.
- **Original research and planning documents, experiment reports and original research results:** Creative Commons Attribution 4.0 International (**CC BY 4.0**), as confirmed by the owner on 2026-11-14. See [LICENSE-DOCS](LICENSE-DOCS) for the scope, attribution notice and full licence link. Contributors retain copyright; third-party material keeps its own terms.

## Contributing

This is an experimental research repository with an unstable public surface. Open an issue describing the evidence you want to add before sending substantial code; acceptance of contributions is at the maintainers' discretion and does not create a support relationship.
