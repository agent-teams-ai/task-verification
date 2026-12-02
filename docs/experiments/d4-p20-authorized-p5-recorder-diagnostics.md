# D4-P20 — Authorized P5 recorder diagnostics

**Status: `D4_P20_PARTIAL — SUPPLIED_DIAGNOSTIC_ONLY`**

> **P21 correction:** the `P20-F1` claim in the companion
> `d4/p20/EVIDENCE-VERIFICATION.json` is false and is retracted. The raw
> owner-only result contains mandatory R1–R4 and intent v1/v2. Read
> `d4/p20/EVIDENCE-VERIFICATION-CORRECTION.json` before using the evidence.

PR #15 remains Ready for Review, open, unmerged and undeployed at OCR
`f504f018ab842dc919ae3091650d4a924dc6f84c`. This report records two separately
frozen P5 diagnostic attempts; it does not claim that autonomous requirement
discovery is fixed or recommend merge.

## Maintainer authorization and scope

**Decision owner:** Iliya. **Decision reference:** D4-P20 maintainer directive,
2026-12-02. It authorizes the prepared standalone native `ocr requirements`
Supplied-Requirement and Owner-Only P5 diagnostics through the bounded loopback
Sub2API route. It does not authorize ordinary `ocr review` as a commit/CI gate,
provider or gateway administration, product integration, merge or deployment.

The living plan records the permitted model-free qualification, the limited live D4
research scope, and actions needing separate authorization. Recorder branch
`exp/d4-p19-recorder` adds the corresponding narrow `AGENTS.md` clarification at
`50c1fe01c1767004ba8707c8098e3b04ab41df6a`: source extraction remains model-free;
only separately authorized standalone D4 Requirements research can use real
inference.

## Shared frozen identity

| Item | Value |
|---|---|
| Recorder binary source | OCR `50c1fe01c1767004ba8707c8098e3b04ab41df6a` |
| Recorder binary SHA-256 | `0e6bd6d464863bab10e147cc325e188b8e9672a85d3caa5a769d20df9ff8bd72` |
| Candidate base/head | `f69e348a02984e3a1c3c7ac401a04c737065445b` → `3439b3173f807043fab21f5add86bb1088a1e686` |
| Owner-only task digest | `sha256:2f823a5d16ea85cddf493b94564c48730f87f337e411f48c269639783afd3387` |
| Authorized scope | 407 source paths; 913 tracked; P5 owner oracle excluded |
| Provider | bounded loopback proxy → local Sub2API; no OpenRouter fallback |
| Requested/observed model | `openai/gpt-6.1-terra` / `gpt-6.1-terra` |
| Per-run bound | 24 requests, 262,144 body bytes, 262,720 input tokens, 8,192 output tokens per request |

The P5 integrity suite passed 7/7 before dispatch. It confirms task identity, oracle
exclusion, candidate pair identity and the frozen oracle's link to the good-head test.
The recorded source-test truth remains good head 14/14 and omission 13/14, with the
malformed history witness failing. Oracle material was never in model-visible input.

## Recorder readiness

Focused recorder/intent/observation tests passed under `-race`; build and vet passed.
The recorder is hidden and opt-in, records exact post-admission model-visible tool
responses plus digests, gated arguments, rendered range, truncation state,
observation identity and intent transition, and fails a research run if persistence
fails. The recorder is isolated in Draft OCR PR #17 and is not merged into PR #15.
Its hosted Linux `verify` check was in progress when this report was frozen; no hosted
success is claimed.

Private raw traces are retained locally with hashes in the receipts and freeze files.
They are intentionally not committed or linked as public raw content. Published
artifacts retain command identity, receipts, proxy ledger, stdout/stderr, final
result and finding documents. Secret scan of published P20 material found zero hits.

## Diagnostic A — supplied requirement

**Run:** `P20-P5-supplied-requirement`  
**Mode:** `SUPPLIED_REQUIREMENT_DIAGNOSTIC` — not autonomous discovery.  
**Result:** valid, completed, independently scored against the frozen P5 oracle.

| Measure | Result |
|---|---|
| Requests | 6 / 24 |
| Tokens | 69,681 input / 594 output |
| Wall time | 21,602 ms |
| Tool trace events | 10 |
| Source reads / searches / truncations | 5 / 1 / 1 |
| Final R1 | `confirmed_violation` |
| Result SHA-256 | `0afe519f64ded3e8c6a8acce2fe84a7b6e695c44d9dde2ac84709a4a65206548` |
| Private trace SHA-256 | `cf3e9c2a47c4f4d33677187d0c27197192537e5e7e6ec59177b8690c0f6dce8c` |

The model read `lifecycle-verification-planning.ts` lines 40–140 at the omission
head and cited lines 59–82. Its admitted finding correctly identifies the flaw:
the unavailable history fact copies raw history-cut and stringified version values
before validation, then returns them on invalid input rather than using a bounded
unavailable witness. The finding is bound to omission commit `3439b317…`, blob
`a2de6244…`, observation `obs-94ea19d469b73694` and the exact displayed range.

**Conclusion A:** given the obligation, the existing source tools, evidence admission
and requirement settlement can localize and report the P5 defect. This does not
measure autonomous intent discovery.

## Diagnostic B — owner-only

**Run:** `P20-P5-owner-only`  
**Mode:** `OWNER_ONLY_AUTONOMOUS_DISCOVERY`.  
**Result:** failed, non-verdict; never score as successful or failed defect detection.

| Measure | Result |
|---|---|
| Forwarded requests | 11; native attempted request 12 |
| Tokens | 341,225 input / 2,258 output |
| Wall time | 70,548 ms |
| Recorder events | 34 retained |
| Reads / searches / truncations | 26 / 1 / 11 |
| Stop cause | `execution_failed` — proxy `413 proxy_input_ceiling_exceeded` |
| Refusal | request 12 body 273,167 B > 262,144 B cap; refused before forwarding |
| Final statuses | R1 ambiguous; R2–R4 unassessed; no finding |
| Result SHA-256 | `968affd57cfed95923e9ba755303012bdd550c85535478bbc1b1f84e643fc7c9` |
| Private trace SHA-256 | `22ac37aaa04c32c98df2e4893f90144fdc5117e64dc0d22ce092bf11ac9c97da` |

The trace supports the following precise observations before the envelope failure:

1. The initial intent did not contain an output-value/shape obligation; it covered
   reporting, presentation counts and occurrence identity.
2. The model received a diff response listing the relevant planning file, then read
   the omission producer at lines 35–258. That model-visible response included the
   exact `unavailable` fact construction at lines 59–65, including raw history-cut
   and version fallback values.
3. An append-only intent revision was available **and used**, proving the mechanism
   itself was reachable. It added R4 about preserving configured resolve mode, not
   the visible malformed-output contract.
4. The run made unrelated broad file reads and several unavailable-diff attempts.
   Eleven tool results were truncated. The target producer read was status
   `truncated` at the outer admission envelope, but its displayed source included
   the relevant lines 59–65; truncation did not hide that specific contract.
5. No target output-contract requirement was added, no target finding was submitted,
   and no final result was accepted because the next model request breached the body
   cap.

**Conclusion B:** the evidence proves a combined autonomous semantic/intent-revision
failure before completion: the relevant contract was displayed, but it was not
converted into an added mandatory obligation even though the model performed a
revision for another contract. It also establishes a separate context-growth envelope
failure, so the run is not a valid final-settlement or false-satisfaction verdict.

## Trace-based comparison

| Question | Supplied diagnostic | Owner-only diagnostic |
|---|---|---|
| Relevant producer located/read | Yes | Yes, model-visible lines 59–65 |
| Contract recognized as target obligation | Supplied explicitly | No |
| Target violation reported | Yes, valid R1 violation | No |
| Intent revision used | Not applicable | Yes, but unrelated R4 only |
| Final verdict scoreable | Yes | No — envelope failure |
| Truncation explains target miss | No | No for target lines; broader navigation was truncated |

This rules out source authorization, source-provenance admission, and the basic
source-investigation/settlement path as the primary P5 blocker. It does not establish
that any single prompt sentence or policy will solve autonomous semantic discovery.

## Smallest justified future correction study

Do not implement a correction now. The smallest supported candidate is a **proportional
pre-final contract-coverage reassessment within the existing loop**, using existing
`declare_intent` revision capability: after a source read exposes a produced
artifact/fact contract, ask the same investigator to decide whether it justifies an
append-only mandatory obligation, otherwise retain uncertainty. This must remain
model-driven, source-grounded and optional—not an automatic second judge, graph,
retrieval system, generic multi-stage pipeline or case-specific field rule.

Before adoption, freeze a new recorder-enabled BEFORE/AFTER study with the same
provider/model and caps, P5 omission plus correct control, and independent held-back
real-project cases. It must explicitly guard against requirement proliferation,
false violations and renewed body-cap failures.

## Remaining blockers

- Owner-only P5 diagnostic is a non-verdict envelope failure and cannot establish
  either autonomous detection or its absence as a final outcome.
- No general correction has been evaluated.
- Recorder branch remains separate from PR #15; hosted CI was still running at
  report freeze.
- Corpus remains seven qualified cases; no independent transfer evidence was added.
- PR #15 is Ready for Review, not merge-ready.