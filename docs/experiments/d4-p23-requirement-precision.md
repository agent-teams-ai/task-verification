# D4-P23 — Baseline false-violation investigation and requirement precision

**Status: `D4_P23_PARTIAL — ROOT_CAUSE_CONFIRMED; CORRECTION_UNPROVEN`**

P23 independently establishes why the P22b P5 good-head control generated a
false violation. It implements one small, general prompt-only candidate correction
and qualifies its mechanics model-free, but the correction has no valid live AFTER
result: the fresh P23 BEFORE correct control reproduced the false violation and the
pre-registered stop rule prevented every subsequent formal run.

PR #15 remains open, unmerged and undeployed at
`f504f018ab842dc919ae3091650d4a924dc6f84c`. The P21 treatment remains separate
and experimental; it is not present in either P23 arm.

## 1. Exact identities and frozen evidence

| Item | Identity |
| --- | --- |
| P22 research evidence | `1b2a5802cdfc4b605e9157c2cd4b02432b707f5f` |
| Recorder-enabled BEFORE | OCR `50c1fe01c1767004ba8707c8098e3b04ab41df6a`; binary `8a85197f…c4ed533` |
| P23 correction | OCR `28f84f68e35be86114c1f78c82a535224eeffa17`; binary `ac6e1559…f1f755` |
| P23 study manifest | `436b8b1463cce379a0f9f86a0cfd2a8254ac06cc6bdc2f2664ed922b9f790ad5` |
| P5 base / correct head | `f69e348a…` → `460ddc958d4e2894ed4bce6d46b17536527f9945` |
| P5 task | `d4/p5/tasks/review-router-short.json`, `sha256:2f823a5d…afd3387` |

P20’s correction remains authoritative: P20 owner-only `result.json` retained
v1/v2 intent and R1–R4; the historical `P20-F1` empty-intent assertion is
retracted. P22b artifacts and private recorder-trace commitments were verified
before P23. Historical P21/P22/P22b artifacts were not edited or overwritten.

## 2. R6 disposition

### Original R6

P22b introduced R6 in intent v2 from base-side observation
`obs-ffe6c95562ae12bd`:

> Preserve configured resolve mode for eligible verified findings with qualified
> resolution history.

The revision reason said base-side planning preserved configured resolve mode, so
mixed-history runs must retain it. The subsequent finding cited good-head
`src/review-orchestration/infrastructure/lifecycle-verification-invocation.ts`
lines 45–56 and claimed an unavailable witness changed the entire plan to report,
preventing otherwise qualified fixes from pending resolution.

### Independent source and oracle check

The citation is structurally valid and the cited source behavior is real:
`lifecycleVerificationMode` returns `resolve` only when requested and **every**
witness is `no_prior_since_creation` or `before_cut_unobserved`; otherwise it
returns `report`.

But the semantic conclusion is unsupported. The correct head deliberately added
that behavior in commit `460ddc95…` (`fix: report verified findings without
resolution history`). Its owner-authored test, excluded from all model input,
explicitly verifies:

- a qualified witness alone uses `resolve`;
- a qualified witness plus an unavailable witness uses `report`;
- restored execution uses the same `report` mode.

The test’s frozen good-head bytes hash to
`a77569940c85b17a0ea910a57fa2b4241172d38a2da8b775879ddc8e534ae6db`.
The frozen P5 oracle executed this suite at the good head with 14/14 passing.

### Classification

| Question | Disposition |
| --- | --- |
| Is the cited source/revision valid? | Yes |
| Is global report mode in mixed history implemented? | Yes |
| Is R6 mandatory for this owner task? | No evidence supports it |
| Is the violation claim semantically supported? | No |
| Is the original P5 control oracle inadequate for this behavior? | No; its excluded owner test explicitly tests it |
| Primary failure | Unsupported preserved-contract inference **and** evidence-to-claim mismatch |
| Implementation misread? | No; the model described behavior accurately but evaluated it against an invented obligation |

This is not evidence of hidden model reasoning and not a deterministic
intent-version-machine defect. The model used the append-only revision mechanism
correctly at the structural level; its semantic judgment promoted an old behavior
into an absolute requirement without reconciling the candidate’s intentional,
tested safety change.

## 3. Navigation and envelope analysis

P22b P5 good BEFORE used 12 requests, 25 reads, two failed host searches and nine
truncated tool results; maximum serialized request body was 246,954 bytes. It was
partial due to request-budget exhaustion, though R6 itself was admitted before
that stop.

P23 P5 good BEFORE used 11 requests, 21 reads, two failed/unauthorized searches,
seven truncations, and a 213,235-byte maximum body. It completed normally, so the
repeated false violation is not caused by request exhaustion or a body-cap refusal.
Both runs spent late turns deriving the same kind of broad resolve-mode obligation
from base behavior after model-visible head source already showed the intentional
safety policy. Association with broad exploration is observed; causality is not
claimed.

## 4. Minimal correction and deterministic qualification

OCR branch `exp/d4-p23-requirement-precision` adds only six prompt lines:

> Before adding or revising a `preserved_contract`, reconcile it with the owner
> task and any corresponding head-side change you have observed. A base behaviour
> is not mandatory merely because it existed if the candidate deliberately replaces
> it to meet the task or another source-established safety constraint. Preserve
> unchanged behaviour when it remains applicable; otherwise keep the uncertainty
> explicit rather than inventing a mandatory obligation.

The rule is general guidance, not a deterministic filter: it retains source-backed
requirements for unchanged behavior, permits legitimate candidate violations, and
allows uncertainty. It adds no Review Router name, R6 term, field constant, second
judge, runtime, graph, retrieval service or provider integration.

Model-free evidence under pinned Go 1.26.11:

- focused `go test ./internal/requirementstask ./cmd/opencodereview`: pass;
- `go test -race ./internal/requirementstask`: pass;
- `go vet ./internal/requirementstask ./cmd/opencodereview`: pass;
- changed Go test formatting: pass.

The new regression asserts the prompt contains all three constraints: reconcile
observed head changes, do not make base behavior mandatory solely because it
existed, and retain applicable unchanged behavior. Full `make` wrappers and
license/English scripts were not run: the Windows host lacks Go/bash, while the
Docker bind mount cannot resolve this linked worktree’s Git common-dir path for
those Git-dependent scripts. This is a host/container limitation, not a claimed
pass.

## 5. P23 frozen live study

P23 separately froze a four-case study; P21’s coverage prompt is absent from both
arms. The only arm difference is the P23 reconciliation instruction. Both arms
use recorder, exact `gpt-6.1-terra` identity, loopback Sub2API, the same 12-request
/ 327,680-byte / 328,256 input-token envelope, matching source scopes and oracle
exclusions. One minimal availability probe returned HTTP 200 and the exact model
before dispatch; no account, balance, routing or fallback change occurred.

| Order | Case | Role | P23 result |
| ---: | --- | --- | --- |
| 1 | `quota-s1` | correct fixture control | BEFORE completed: 7 requests, no violation. AFTER completed: 6 requests, no violation. |
| 2 | `p5-good` | R6 development correct control | BEFORE completed: 11 requests, **false violation**; stop. |
| 3 | `quota-s2` | legitimate fixture violation | not executed |
| 4 | `p5-omit` | known P5 omission | not executed |

The paired quota control preserves legitimate unchanged source-backed
requirements in both arms. It does not establish semantic accuracy generally.

P23 P5 BEFORE generated a renamed R4—not P22b’s R6—with the same substance:
“In resolve mode, allow otherwise eligible verified fixes to proceed to pending
thread resolution.” It cited base projection behavior and found the correct
head’s mixed-history report mode defective. This is the same independently
classified semantic error. Because a correct control produced a violation, the
frozen stop rule prohibited P5 AFTER and all remaining cases. No adverse result
was retried.

## 6. Metrics and adoption decision

There is no valid P23 AFTER observation for P5; therefore P23 cannot measure the
correction’s effect on requirement precision, requirement recall, defect detection
or false satisfaction. The correction is **unproven**, not rejected as harmful.

The corpus remains seven qualified cases: three correct controls, four incomplete,
four Review Router real-project cases and three fixtures. It still lacks an
independently oracled non-Review-Router real-project family. No independent
transfer or merge-readiness claim is possible.

**Decision:** keep the P23 correction experimental. Do not merge it into PR #15
or adopt P21/P23 changes. Any future live evaluation must begin with a separately
frozen strategy for handling a reproducible baseline false violation on the P5
correct control; it must not silently add another prompt treatment or re-run the
same formal identity.

## Maintainer handoff

> P23 confirms the R6 false violation is not an oracle gap. The base citation and
> the model’s description of global report mode are real, but the candidate
> deliberately introduces that mixed-history safety policy and its excluded
> owner-authored good-head test requires it, including after restore. The failure
> is an unsupported preserved-contract inference plus evidence-to-claim mismatch.
> A six-line general reconciliation prompt was model-free qualified and left
> separate from PR #15/P21. Its live effect is unmeasured: quota S1 controls were
> clean, but the fresh P5 BEFORE control reproduced the same false violation under
> renamed R4 wording, triggering the pre-registered stop before AFTER or omission
> arms. Keep the correction experimental; no merge, transfer or improvement claim
> is warranted.