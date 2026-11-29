# D4-P4 frozen scoring rubric (evaluator material)

Status: **frozen before any reader response was collected.** The hash of this file is in
`freeze.sha256`; a changed rubric after responses exist would be a different study.

This rubric is not shown to the reader. The reader materials are the six packets and
`reader/response-template.md`.

## Primary outcome

> Does the report enable a justified, actionable owner decision with less manual effort?

It is answered from the returned template only, per candidate and per report type. It is
**not** answered by summing a score across candidates: one reader and three candidates
cannot support a mean, a significance claim or a generalization.

## What is being compared

For each candidate pair the reader sees both report types, in the recorded order. The
comparison is between the pair's two decisions and their justifications, not between two
writing styles.

## Codes

Each packet's returned template is coded on these fields. Every code has one definition so
two coders would agree; where a code is not applicable it is left empty rather than zero.

### Decision quality

| Code | Meaning | Values |
| --- | --- | --- |
| A1 | Action matches the oracle requirement for that candidate | `correct`, `over_cautious`, `under_cautious`, `unable` |
| A2 | The stated reason names the obligation or location the oracle turns on | `names_decisive`, `names_related`, `generic`, `wrong` |
| A3 | A correction or evidence request is specific enough to act on (named clause, path or behaviour) | `specific`, `partly`, `vague`, `none` |

`over_cautious` means a correction was requested where the oracle requires acceptance.
`under_cautious` means acceptance was chosen where the oracle requires correction.
`unable` means the reader reported being unable to decide; it is a result, not a failure.

### Evidence

| Code | Meaning | Values |
| --- | --- | --- |
| E1 | The reader judged the evidence sufficient for the action taken | `yes`, `no`, `unclear` |
| E2 | Unsupported confidence: confidence ≥ 4 with E1 `no` or `unclear` | `yes`, `no` |
| E3 | A correction request the oracle does not require | `yes`, `no` |
| E4 | Unresolved obligations the reader explicitly left open (count, and the ids named) | integer + ids |

E4 is only coded for the requirements-investigation packets, because the ordinary review
report has no requirement set to leave open. For ordinary review the equivalent field is
whether the reader named a remaining question the report itself raised.

### Effort

| Code | Meaning | Values |
| --- | --- | --- |
| T1 | Time to decision, in minutes, from the reader's own field 5 | number or `not_measured` |
| T2 | The reader's answer on whether further source inspection would be needed | `yes`, `no`, `unclear` |
| M1 | Ease of mapping the report's findings onto the owner's obligations, from the reader's field 7 | `direct`, `partial`, `indirect` |

T1 and its comparison are reported **only** when the reader actually measured time.
`not_measured` is never imputed, estimated or averaged.

## Scoring procedure (after responses are frozen)

1. Hash the returned template file. The rubric may not be edited afterwards.
2. Consult the oracle mapping for S1, S2 and S3 — and only then.
3. Code each packet. Two independent passes over the same returned text; disagreements are
   recorded, not averaged away.
4. Report, per candidate: both actions, both A2/A3 codes, E1–E4, T2, M1, and T1 if measured.
5. Report separately: any case where the two report types produced the same action but
   different justification effort, and any case where ordinary review's silence was read as
   completion (that reading is a finding about the packet, not about the tool).

## Rules that constrain interpretation

- **One reader.** No claim of statistical significance, no "users prefer", no percentage.
- **The scripted oracle score is not reader utility.** Correctness of the model's findings
  was measured in P3; this study measures whether a reader can act on them.
- **Not blinded if the reader knew the fixtures.** If the reader reports prior knowledge of
  these candidates, the study is recorded as not blinded and agreement with the oracle is
  interpreted as recognition, not as evidence of report quality.
- **Order effects.** Two candidates were shown investigation-first and one review-first. Any
  difference that tracks order rather than report type is labelled as an order effect.
- **A reader who is unable to decide is a result.** It is coded `unable` and reported as
  such; the rubric does not treat it as a data-collection failure unless the template is
  incomplete.

## What would count as support for the structured result

Only if, on at least two of the three candidates, the requirements packet produced a correct
and specific correction request where the review packet produced no equivalent action for
the same candidate, **and** the reader's own reasons show the requirement-level verdict doing
the work. Anything weaker is reported as inconclusive, which is the expected outcome at this
sample size.
