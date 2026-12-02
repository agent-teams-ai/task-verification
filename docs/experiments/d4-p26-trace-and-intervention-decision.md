# D4-P26 — trace comparison and intervention decision

**Status: `D4_P26_PARTIAL — CORRECTION_NOT_JUSTIFIED`**

No P26 model inference or new implementation was run. The available traces show a
specific semantic coverage failure but do not distinguish which of the proposed
interventions will fix it without increasing unsupported requirements. Rather than
perform an ungrounded prompt search or force a deterministic semantic rule, P26
leaves the correction selection unresolved. PR #15 remains open, Ready for Review,
unmerged and undeployed at `f504f018ab842dc919ae3091650d4a924dc6f84c`.

## Identity and evidence

Research base `b56ed2645a21b572900b58fbb69e2b8af1ba97c6`; recorder baseline
`50c1fe01c1767004ba8707c8098e3b04ab41df6a`; P21 `f0dfe50459a417365f2f62afba2e7c9252e1b72b`;
P23 `28f84f68e35be86114c1f78c82a535224eeffa17`. Remote branch heads and PR head
were checked. P21 is exactly seven prompt lines over the recorder baseline; P23
remains separate. P21/P24 freeze hashes and both local P25 private-trace hashes
matched. The P20 supplied and owner-only local trace SHA-256 values matched their
frozen commitments: `cf3e9c2a…0c6dce8c` and `22ac37aa…1ac9c97da`.

P20's correction remains authoritative: the owner-only result retains v1/v2
intent; the earlier empty-intent claim is retracted. No historic record is changed.

## Observable trace chronology

| Event | Supplied P20 | Owner-only P20 | Owner-only P25 (P21 treatment) |
| --- | --- | --- | --- |
| Contract given? | Explicit evaluator-supplied mandatory R1 | No; short owner task | No; same owner task |
| Producer diff | event 5 | event 12 | event 5 |
| Producer read | event 6, lines 40–140, complete | event 15, lines 35–258, outer status truncated | event 22, lines 21–95, complete |
| Target branch visible | lines 59–82; `obs-94ea19d469b73694` | lines 59–82; `obs-5365fe52dee4b669` | lines 59–82; `obs-fee596e586933ffd` |
| Intent | target supplied, not autonomous | v1 R1–R3, v2 adds unrelated resolve-mode R4 | v1 R1–R4 includes generic artifact shape; v2 adds unrelated resolve-mode R5 |
| Target finding | admitted, source-backed violation on lines 59–82 | none before transport cap | none; unrelated R5 violation |
| Outcome | completed, 6 requests | failed: request 12 refused at 273167 bytes | completed, 9 requests |

P25 also saw the base-side producer in event 6 and the producer's head-side mode
selection in event 18. The complete event 22 displayed the fallback construction,
version validation and return on validation failure. The specific target lines were
not hidden by that read's truncation. P25's R4 mentions target-bound witnesses and
verdicts but does not state the bounded malformed-value obligation, and its v2
revision concerns resolve mode. No tool-visible declaration or finding explicitly
assesses malformed output values; absence of such an output does not establish what
the model privately considered.

The supplied run additionally read the revalidation planner and packet domain
before submitting a finding. Its distinctive observable action was applying an
**explicitly supplied value-level obligation** to the producer's invalid-value
fallback and submitting the pinned violation; it was not simply that it located a
file unavailable to owner-only runs. The supplied run cannot establish autonomous
contract discovery. P20 owner-only's later 413 prevents a final semantic verdict;
P25 is a completed miss of the independently oracled target, not a justified
abstention merely because another requirement was marked insufficient.

## Intervention selection gate

* **A — follow producer to consumer:** plausible, but P25 already read both the
  producer and packet/domain context. More navigation alone is not demonstrated to
  recover the missing value-level obligation, and could increase context and cost.
* **B — evidence-triggered reassessment:** conceptually compatible with existing
  observations and append-only `declare_intent`; however P21 already instructed a
  same-investigator reassessment after such a read, and P25 then revised intent for
  a different, unsupported resolve-mode obligation. A deterministic trigger cannot
  establish semantic authority and a new mandatory call would violate scope.
* **C — pre-submission reconciliation:** could place reconsideration later, but
  the traces do not demonstrate that timing rather than semantic recognition is the
  cause. A late broad instruction risks obligation proliferation; existing
  append-only rules cannot erase an unsupported earlier requirement.

The P25 event order is evidence of a candidate mismatch, not a controlled test
isolating timing, navigation or model comprehension. A and C remain hypotheses;
B as prompt guidance has one negative development observation, not universal proof
of failure. **No one candidate has sufficiently discriminating evidence to choose
for a formal correction study without speculative prompt tuning.** No source or
prompt is changed; no P26 BEFORE/AFTER design, binary or semantic result exists.

## Available native mechanisms and safeguards

`declare_intent` accepts append-only revisions with a previous digest and reason;
`preserved_contract` provenance requires an observed base-side citation. Source
reads, observation IDs, pinned findings, authorization and request budgets already
exist. Structural provenance validates identity, not semantic necessity: P23's
owner-authored good-head test explicitly expects mixed qualified/unavailable
witnesses to use report mode, while the model promoted unconditional base resolve
mode to a mandatory obligation. Any future strategy must protect that precision
case as well as output recall, without hard-coding it or assuming changed behavior
is automatically correct.

## Corpus and next evidence

`node d4/corpus/validate.mjs` reports seven qualified cases: three correct, four
incomplete; four real-project candidates all from Review Router, three quota
fixtures. No independently oracled non-Review-Router real-project family is
qualified. The existing registry identifies `agent-teams-orchestrator / agent-teams-ai`
as an unqualified candidate without a pinned owner task and independent output
oracle; it is not counted as transfer. A future selection needs an independently
prepared task, immutable base/good/omission identities, excluded executable or
owner-authored oracle, source inventory and reproducible qualification before
model output is examined. Do not edit held-back truth to fit a treatment.

Next research should first create a model-free discriminating diagnostic that
separates whether source/consumer evidence is available at the proposed decision
point from whether the investigator elevates it to a mandatory obligation, with
negative controls for intentionally replaced base behavior. This is a proposed
research design, not an implemented mechanism or a request for another prompt
clause. Any later formal treatment requires a new frozen matched design and
controls. P21 and P23 remain unqualified and must not be combined by default.

## Verification and handoff

Newly executed: corpus validator passed; frozen P21/P24 manifests and private
trace digests checked; source/tool definitions and prior results inspected. No
new Go source, tool, treatment, binary, real-model request or engineering test
was run. Historical P23 focused tests remain historical evidence only. No USD cost
is asserted.

Maintainer handoff: the P25 investigator read the exact malformed fallback and its
validation/return branch, declared a generic artifact contract, and used a later
revision for an unrelated mode obligation. Supplying the exact output requirement
led to a valid source-backed finding, but does not identify which unsupplied
intervention would reliably recover it. The model's internal reasoning is unknown.
No correction is justified yet; preserve the PR and procure discriminating,
independently oracled evidence before testing another treatment.
