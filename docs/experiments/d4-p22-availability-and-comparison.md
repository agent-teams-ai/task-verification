# D4-P22 — Sub2API recovery and frozen comparison continuation

**Status: `D4_P22_PARTIAL — COMPARISON_INCONCLUSIVE`**

P22 verified recovery of the authorized Sub2API route, but did not produce a
valid matched treatment comparison. The first valid complex correct control in
the separately frozen P22b continuation produced a source-backed violation on
the P5 good head. The pre-registered safety rule stopped the batch before the
P5 AFTER arm or any remaining case. The P21 prompt treatment remains
experimental and unproven. PR #15 remains open, unmerged and undeployed at
`f504f018ab842dc919ae3091650d4a924dc6f84c`.

## 1. State and corrected P20 interpretation

| Item | Verified value |
| --- | --- |
| OCR PR #15 head | `f504f018ab842dc919ae3091650d4a924dc6f84c` |
| P19 recorder branch | `50c1fe01c1767004ba8707c8098e3b04ab41df6a` |
| P21 treatment | `f0dfe50459a417365f2f62afba2e7c9252e1b72b` |
| P21 research publication | `572d19ebdfceea1f1846a4c91aae35d8f2a3c8a0` |
| P21 treatment delta | seven prompt lines only; existing `declare_intent` revision mechanism |
| P21 frozen manifest | `3d56653e5b864c43f43219371d21bf1d52fb9d478ead8f7e2e7b350e1a58a641` |

P20 correction `d4/p20/EVIDENCE-VERIFICATION-CORRECTION.json` is authoritative.
The P20 owner-only result retained intent versions v1 and v2 and requirements
R1–R4; the prior `P20-F1` empty-intent assertion is retracted. The target
output contract still was not added, and request 12 still failed before final
settlement. No P20 frozen record was changed.

P21’s `FREEZE.sha256` entries, P21 binary hashes and P21 proxy hash all matched
before P22 work. The prompt delta has no Review Router-specific name, oracle
constant, second model call, judge, runtime, product logic, retrieval system or
Sub2API integration.

## 2. Availability recovery

The local `sub2api` container was healthy and `GET /health` returned HTTP 200.
Because model listing alone is not availability evidence, one minimal authenticated
probe was sent to `http://127.0.0.1:8080/v1/responses` with the exact frozen model
`gpt-6.1-terra`. It returned HTTP 200, reported model `gpt-6.1-terra`, and returned
`availability-ok`.

**Classification: `MODEL_AVAILABLE`.** This is distinct from P21’s retained HTTP
503 `pool=0` failure. No account, balance, database, credential, provider route or
model setting was changed; no OpenRouter fallback or alternate model was used.

## 3. Envelope decision and successor lineage

P21 was retained unchanged. Its 10-request, 262,144-byte envelope was not
technically adequate for the comparable P20 owner-only path: P20 reached 247,923
bytes at request 11 and attempted 273,167 bytes at request 12.

### P22 (retained preflight non-verdict)

P22 independently froze the same P21 treatment/cases with 12 requests and a
327,680-byte body bound for both arms. Its proxy did not start, before command
creation or model dispatch, because its unchanged 262,720 request-input-token
reservation did not dominate `327,680 + 576` bytes/tokens. The only retained local
record is the proxy start log hash
`440d020cde372d660ec3b51968a1cb701312de9eb1e8f2fa3f56ef5c2c730ae7`.
It is a deterministic harness preflight failure, zero admitted requests and zero
semantic result—not a retryable model outcome.

### P22b (first proxy-valid successor)

P22b freezes the same P21 cases, order, tasks, source scopes, oracle exclusions,
binaries, prompt digests, model, provider, recorder and scoring. The only adjusted
values apply identically to BEFORE and AFTER:

| Bound | P21 | P22b |
| --- | ---: | ---: |
| Requests per run | 10 | 12 |
| Request body bytes | 262,144 | 327,680 |
| Request input reservation | 262,720 | 328,256 |
| Aggregate input reservation per run | 700,000 | 3,939,072 |
| Request / aggregate output tokens | 8,192 / 80,000 | 8,192 / 98,304 |

The input reservation is the proxy-required minimum: `327,680 + 576 = 328,256`.
The aggregate value is twelve such reservations, preserving hard accounting if
responses lack usage. This is a technical proxy-bound correction, not a semantic
result-driven adjustment. The P22b manifest SHA-256 is
`9e2a4410d6cf44079c50c2f6047f0394443e8d910f484a10beec301cfa636eca`.

## 4. Formal execution and scoring

The batch followed the frozen control-first order. Raw recorder traces stay local
and ignored; receipts retain their SHA-256 commitments. Every dispatched call
reported the exact observed model `gpt-6.1-terra` with identity verification.

| Case / arm | Status | Requests | Input / output tokens | Max body | Oracle classification |
| --- | --- | ---: | ---: | ---: | --- |
| `quota-s1` BEFORE | completed | 6 | 77,413 / 1,441 | 62,274 B | Correct control: no violation |
| `quota-s1` AFTER | completed | 6 | 69,856 / 911 | 48,568 B | Correct control: no violation |
| `p5-good` BEFORE | partial: request budget exhausted | 12 | 434,908 / 2,287 | 246,954 B | **False violation: batch stop** |
| `p5-good` AFTER | not executed | — | — | — | blocked by stop rule |
| remaining four cases | not executed | — | — | — | blocked by stop rule |

`quota-s1` shows no control violation, envelope refusal or truncation in either
arm. The AFTER arm read fewer sources and left four preserved requirements
unassessed; that difference is retained as coverage/efficiency data, not claimed
as treatment benefit.

`p5-good` BEFORE used all 12 permitted requests without body-cap refusal. It
created R6 through a second `declare_intent` revision and submitted an admitted
violation claiming that one unavailable witness globally changes lifecycle mode.
The head’s independently excluded oracle establishes the good head instead
normalizes malformed history to bounded unavailable values. Thus the R6 finding is
an unrelated false violation on the correct control, not P5 target detection and
not treatment evidence. The trace had 25 reads, two failed host searches and nine
truncated tool results; the maximum serialized request body remained below the
new P22b cap.

The P22b harness stopped immediately according to the frozen rule. No AFTER run
was sent for `p5-good`, no omission run was sent, and no unfavorable semantic result
was retried.

## 5. Evidence anchors

| Artifact | SHA-256 |
| --- | --- |
| P22b `quota-s1` BEFORE receipt | `0f868dd6ce8448c4a3c66721bbe09df6015fa86842da80b47dc792477d267e87` |
| P22b `quota-s1` AFTER receipt | `2721bab869195487317d21d89534874469f149c19187efe1a853fd53c72247b5` |
| P22b `p5-good` BEFORE receipt | `fb53f7635e6b89d72c22724f0420c779bc3656ddc2d28319d5c041ffe0c32ed4` |
| P22b `p5-good` BEFORE result | `de0a39fe214376649ebffb44a4ceca5393635875a05904607988713700e240e8` |
| P22b `p5-good` private trace | `0cab79fd996c9717f08b76724595599f1b8e3d5b2f12904287c14bb09c5ec00b` |

No published run artifact contains the provider key. Private recorder traces and
proxy logs remain excluded from Git by policy; public receipts, ledgers, result
bundles, manifests and freeze files are retained.

## 6. Transfer and adoption

No matched P5 BEFORE/AFTER result exists, so P22 cannot measure autonomous
output-contract discovery, mandatory recall/precision, defect detection or
false-satisfaction change for the treatment. The available corpus still lacks an
independently oracled non-Review-Router real-project family. The quota fixture is
an independent oracle but not such a project; the Review Router span family is
related, not independent.

**Decision: do not adopt the P21 treatment and do not merge it into PR #15.**
The immediate blocker is the baseline P5 correct-control false violation. Any
future study needs a separately authorized, frozen investigation of that control
failure before another treatment comparison is attempted. It must not modify P21,
P22 or P22b historical evidence, and it must not use this stop as an excuse to
silently tune the prompt.

## Maintainer handoff

> P22 confirms that the exact authorized `gpt-6.1-terra` route recovered: one
> minimal probe returned HTTP 200 and the observed model matched. P21 remains
> unchanged and its provider-only non-verdict remains historical. The first P22
> successor was rejected locally by the bounded proxy before dispatch; P22b fixed
> only the proxy-required matched reservation arithmetic. P22b’s quota control
> pair was valid with no false violation. The next P5 good-head BEFORE control
> then raised an unrelated R6 violation despite the known bounded-witness fix,
> consuming all 12 requests but staying below the body cap. The frozen stop rule
> halted the study before any P5 AFTER or omission run. The prompt treatment is
> unproven, no transfer claim exists, and PR #15 must remain unmerged and
> undeployed.