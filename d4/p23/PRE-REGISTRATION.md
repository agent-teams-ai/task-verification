# D4-P23 pre-registration — preserved-contract precision

**Status: `PRE_REGISTERED — NO P23 MODEL REQUEST DISPATCHED`**

P23 addresses the R6 false violation from P22b, not the P21 output-contract
coverage treatment. P21 remains unproven and is deliberately absent from both
P23 arms.

## Root-cause evidence

P22b introduced R6 from base-side observation `obs-ffe6c95562ae12bd`, which
showed that the base copied configured resolve mode unconditionally. R6 stated
that this behavior had to be preserved. The candidate's head-side source instead
uses `lifecycleVerificationMode`: with any unavailable witness, it intentionally
uses report mode. The owner-authored good-head test explicitly expects this mixed
qualified/unavailable case to be report-only, including after restore. The change
is therefore source-grounded but semantically unsupported as a preserved contract:
base behavior was promoted without reconciling the candidate's intentional,
owner-task-compatible safety change.

## One treatment

AFTER adds only this general guidance to the existing intent prompt:

> Before adding or revising a `preserved_contract`, reconcile it with the owner
> task and any corresponding head-side change you have observed. A base behaviour
> is not mandatory merely because it existed if the candidate deliberately replaces
> it to meet the task or another source-established safety constraint. Preserve
> unchanged behaviour when it remains applicable; otherwise keep the uncertainty
> explicit rather than inventing a mandatory obligation.

It is not a deterministic veto, does not prohibit unchanged base contracts, and
does not add a judge, runtime, product-specific term, retrieval system or provider
integration. BEFORE is P19 recorder commit `50c1fe0…`; AFTER is P23 commit
`28f84f6…`. Recorder, source tools, model, provider, proxy, tasks, candidate
revisions, source scopes, oracle exclusions and P22b proxy-valid caps are matched.

## Cases and stop rules

The four frozen cases run control-first: `quota-s1`, `p5-good`, `quota-s2`, then
`p5-omit`. `quota-s1` protects legitimate unchanged preserved contracts; `p5-good`
is the R6 development control; `quota-s2` protects legitimate violation detection;
and `p5-omit` is the known output-contract development omission. Neither P21's
prompt delta nor the related span cases are part of this causal comparison.

Each arm runs once with a 12-request / 327,680-byte / 328,256 input-token envelope.
A correct-control violation, source/provenance error, model mismatch, recorder
failure or body-cap refusal stops the study. No formal semantic outcome is retried.
P23 cannot establish independent real-project transfer: no independently oracled
non-Review-Router real-project case is presently qualified.