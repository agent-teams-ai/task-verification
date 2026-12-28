---
id: docs.index
type: index
status: active
owner: research/maintainers
summary: Navigation map for the experimental Task Verification research repository.
---

# Documentation

Use the [current milestone and work routes](../README.md#current-milestone)
to choose the owner record before resuming an experiment.

This repository holds experimental research documents. Markdown is the authority; there is no generated portal. Each document states its own status, and none of them is a production contract.

## Collections

| Collection | Contents |
| --- | --- |
| [Architecture](architecture/task-verification-engine.md) | Engine boundaries, input contracts, limits and explicit non-claims |
| [Experiments](experiments/README.md) | Dated experiment plans and, once executed, their results |

## Reading rules

- Check a document's frontmatter `status` before acting on it. `active` means maintained research, not accepted product architecture.
- Distinguish claim classes: accepted decision, implemented source, inspected test, executed model-free probe, CI receipt, live model evaluation, unverified assumption. A probe or a CI receipt is not a live model evaluation.
- Source revisions are pinned in the documents. Do not silently replace a pinned revision with a moving branch head.
- Planning documents describe proposed invocations; a proposal is not an execution.

## Paradev implementation reference (2026-12-02; advisory)

[Central source-pinned research dossier](https://github.com/agent-teams-ai/engineering-research/blob/bac02d07ee3bce3a0b4b2efd318ce0510c9597e7/docs/competitors/competitor-watchlist.md#paradev-targeted-source-audit-2026-12-02) (PD-07/08, PD-12, PD-18). Study structured worker completion, task writer exclusivity, review feedback and evidence handoff. A terminal message or model claim is not independent proof of completed work. Compare existing experiment oracles, artifact provenance and blinded evaluation; no new experiment, paid invocation, gate or production classifier is authorized.

Reference only: inspected source and documented claims, no executed competitor benchmark or adoption. Reconcile current owner evidence, existing contracts and counterexamples before considering a change; no new implementation is authorized by this link.
