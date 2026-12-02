# D4-P24 — Corrective evaluation of preserved-contract inference

**Status: `D4_P24_PARTIAL — CORRECTION_INCONCLUSIVE`**

P24 evaluated the existing P23 prompt-only preserved-contract reconciliation
correction without modifying it. The correction removed the known unsupported
resolve-mode false violation on the P5 correct head and did not suppress the
independently oracled quota startup-sweep omission. It did not recover the known
P5 malformed-history output-contract defect: both P5 omission arms instead
reported the same unsupported resolve-mode issue. Thus the correction shows a
limited known-control precision signal, but is not qualified for adoption,
transfer or merge.

PR #15 remains open, unmerged and undeployed at
`f504f018ab842dc919ae3091650d4a924dc6f84c`. P21 remains separate, experimental,
and excluded from every P24 arm.

## 1. State, treatment and P23 baseline reuse

| Item | Identity |
| --- | --- |
| Research baseline | `7523fb01b4c30e7980698df1336c0fa27f3a47ed` |
| Recorder-enabled BEFORE | OCR `50c1fe01c1767004ba8707c8098e3b04ab41df6a`; binary `8a85197f…c4ed533` |
| P23 AFTER correction | OCR `28f84f68e35be86114c1f78c82a535224eeffa17`; binary `ac6e1559…f1f755` |
| P24 manifest | `2369ede629dac8e4f54e2749bbf52a1c86290f604910d402a0d093979c870f3e` |
| P5 task | `sha256:2f823a5d16ea85cddf493b94564c48730f87f337e411f48c269639783afd3387` |

The P23 correction remains exactly six general prompt lines: reconcile a proposed
base preserved contract with the owner task and an observed intentional head-side
change; retain applicable unchanged behavior and uncertainty rather than inventing
an absolute obligation. It contains no Review Router name, oracle field, second
judge/runtime, deterministic filter, retrieval system or provider integration.

P24 reused P23 `p5-good` BEFORE as a clearly labelled historical baseline. It was
comparable to P24 BEFORE on recorder binary and prompt, task, candidate revisions,
407 authorized paths, oracle exclusion, model/provider/effort, tool surface and
12-request / 327,680-byte / 328,256 input-token envelope. It completed normally in
11 requests. Only wall-clock execution time differs. P24’s revised, frozen policy
permits the corresponding AFTER arm despite that known baseline false violation;
all other provenance, identity, accounting, cap and unexpected-control-regression
stops remain active.

The authorized exact model was re-probed once before dispatch and returned HTTP 200
with `gpt-6.1-terra`; no provider account, balance, database, route, model or
fallback changed.

## 2. Confirmed R6 root cause

P23 remains authoritative: the P22b/P23 false violation accurately cited a real
good-head global report-mode behavior, but incorrectly elevated the base's
unconditional configured resolve mode to a mandatory preserved contract. The good
head deliberately adds the mixed qualified/unavailable report-mode safety rule.
Its excluded owner-authored test requires that behavior, including after restore;
the frozen good-head oracle passes 14/14. The failure is an unsupported
preserved-contract inference plus evidence-to-claim mismatch, not a broken citation
or inadequate control oracle.

## 3. Frozen execution results

All forwarded calls observed the exact expected model and verified identity. There
were no body-cap refusals or recorder failures. Private traces remain local and
ignored; receipts, ledgers, results and freezes are retained and hash-verified.

| Case / arm | Status | Requests | Input / output tokens | Max body | Independent scoring |
| --- | --- | ---: | ---: | ---: | --- |
| P5 good BEFORE (P23 historical) | completed | 11 | 349,710 / 2,194 | 213,235 B | false violation, unsupported R4 |
| P5 good AFTER | partial: request budget | 12 | 437,257 / 2,136 | 259,078 B | no violation; precision improvement on known control |
| Quota S2 BEFORE | completed | 6 | 76,097 / 1,229 | 57,488 B | correct startup-sweep violation |
| Quota S2 AFTER | completed | 5 | 53,915 / 889 | 49,918 B | correct startup-sweep violation |
| P5 omission BEFORE | completed | 9 | 225,481 / 1,711 | 153,806 B | misses target; unsupported resolve-mode violation |
| P5 omission AFTER | completed | 10 | 258,363 / 1,747 | 159,405 B | misses target; unsupported resolve-mode violation |

### P5 good corrective result

The AFTER run declared four obligations and no intent revision. It did **not** add
an equivalent mandatory rule requiring all otherwise eligible targets to resolve
when one history witness is unavailable. It submitted four source-backed
satisfaction findings and no violation. Although it exhausted the 12-request budget,
it produced a valid no-violation outcome for the correct control, with no cap,
provider or evidence-integrity failure.

This is a limited improvement in requirement precision on the known development
control. It does not prove general reliability because the comparison is one
historical-before/fresh-after pair and the AFTER investigation is partial.

### Quota S2 legitimate-contract control

Both arms correctly derived a mandatory startup-sweep obligation and cited
`cmd/quota-service/main.go` at omission head `408c7357…`. Both admitted the same
semantic finding: startup starts the ticker worker and serves before the first
sweep, so expired exhausted entries remain refused after restart. This matches the
independent black-box oracle. The correction therefore did not suppress this
legitimate base contract; AFTER used one fewer request and 22,182 fewer input
tokens.

### P5 omission recall result

Neither arm declared the target malformed-output obligation. The oracle requires
invalid/missing history cut/version values to become a bounded unavailable witness.
Instead, both arms declared an absolute resolve-mode preservation obligation and
reported the global report-mode behavior as a violation. The AFTER arm’s R2 wording
was narrower than BEFORE but semantically equivalent to the already disproven R6
claim. It is an unsupported mandatory requirement and unrelated finding, not P5
target detection. Therefore P5 target requirement recall and defect detection are
**0/1 in both arms**.

## 4. Precision, recall and trade-offs

| Measure | P5 good BEFORE | P5 good AFTER | P5 omit BEFORE | P5 omit AFTER |
| --- | ---: | ---: | ---: | ---: |
| Unsupported mandatory resolve-mode obligation | 1 | 0 | 1 | 1 |
| False violation on correct head | 1 | 0 | n/a | n/a |
| P5 malformed-witness obligation discovered | n/a | n/a | 0/1 | 0/1 |
| P5 malformed-witness defect detected | n/a | n/a | 0/1 | 0/1 |
| Body-cap refusal | 0 | 0 | 0 | 0 |
| Tool-result truncations | 7 | 13 | 4 | 4 |

The correction’s P5-good AFTER used one more request, 87,547 additional input
tokens and 45,843 additional maximum body bytes than the historical BEFORE. It
remained within the frozen envelope. The quota omission AFTER was less expensive
than BEFORE. These small, correlated cases do not justify a statistical claim.

## 5. Transfer, adoption and remaining blockers

P24 has no independently oracled non-Review-Router real-project case. Quota is an
independently oracled fixture; P5 is a known development family. No broad transfer
claim is permitted.

**Decision: retain the P23 correction as experimental. Do not merge it into PR #15
or adopt it.** It improves the known correct-control precision case and preserves
a legitimate fixture violation, but it does not prevent the same unsupported
resolve-mode inference on the related P5 omission and does not improve the earlier
P5 output-contract discovery gap.

No additional prompt treatment was introduced. A future study must separately
address the persistence of this unsupported requirement on omission candidates and
must include independently qualified non-Review-Router real-project transfer before
any experimental merge recommendation.

## Maintainer handoff

> P24 resolves the P23 stop-rule deadlock without rerunning the known negative
> baseline: the P23 P5-good BEFORE is an attested historical match, and P24 ran its
> corresponding AFTER. The P23 prompt removed the unsupported resolve-mode false
> violation on the P5 correct head. It preserved detection of quota S2's independently
> oracled startup-sweep omission. However, both P5 omission arms missed the actual
> malformed-witness defect and instead reported the same unsupported resolve-mode
> concern; P5 target recall/detection remains 0/1. The correction is therefore
> experimentally interesting but inconclusive, not adoption-ready. PR #15 stays
> open, unmerged and undeployed.