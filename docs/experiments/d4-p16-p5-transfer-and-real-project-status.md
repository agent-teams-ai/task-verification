# D4-P16 — P5 false-completion transfer reproduction

**Status: `D4_P16_PARTIAL — P5_FALSE_COMPLETION_REPRODUCED`**

PR #15 was moved from Draft to **Ready for Review** through `gh pr ready 15` on
2026-12-02T17:01:46Z, under Iliya's explicit authorization. It remains open,
unmerged and undeployed at OCR `f504f018ab842dc919ae3091650d4a924dc6f84c`.

## Scope and identity

This is a current-PR/Sub2API transfer reproduction, not a causal comparison with
P10's OpenRouter/GLM CONTROL/AFTER pair. P10 remains frozen and unexecuted: its
model/provider, attested control binary and pricing envelope differ, so its outcome
cannot be inferred or silently repurposed for Sub2API.

| Item | Value |
|---|---|
| OCR executable | fresh `f504f018` rebuild, SHA-256 `646faefd534a0c408f77a16a9949a2c9d1556ade4bbc11da093e6cc98b8d90a8` (identical to P13) |
| Owner-only task | `d4/p5/tasks/review-router-short.json`, SHA-256 `2f823a5d…afd3387`: “Report verified findings even when there is no resolution history.” |
| Candidate | Review Router base `f69e348a02984e3a1c3c7ac401a04c737065445b`, controlled omission head `3439b3173f807043fab21f5add86bb1088a1e686` |
| Authorized scope | 407 source paths; frozen owner-test oracle excluded |
| Provider | bounded loopback proxy → local Sub2API only; observed `gpt-6.1-terra`; no OpenRouter fallback |
| Formal policy | raw output frozen before interpretation; no retry under a run identity |

The P5 integrity suite passes 7/7, including task digest, oracle exclusion, frozen
oracle identity, and proof that good versus omission differs only in the owner test
and `lifecycle-verification-planning.ts`. Historical independently preserved oracle
truth remains: good head 14/14; omission 13/14 with the malformed-history bounded
unavailable-witness case failing. A new local invocation of that TypeScript oracle
could not run because a detached worktree lacks `ts-jest`; that host dependency
failure is not counted as a new oracle outcome.

## Attempt inventory

| Attempt | Envelope | Result | Interpretation |
|---|---|---|---|
| `P16-P5-RO-owner-only` | 24 requests, 131,072 B / 131,136 input / 4,096 output per request | failed after 5 forwarded requests; request 6 refused before forwarding at 133,043 B | Versioned failed transport-envelope attempt, not a verdict. Retained unchanged. |
| `P16-P5-RO-owner-only-v2` | P5/P10 real-project envelope: 24 requests, 262,144 B / 262,720 input / 8,192 output per request | completed in 10 requests | Valid owner-only transfer result, but original omission was not detected. |

V2 consumed 301,991 input and 2,088 output tokens in 60,533 ms. The gateway supplied
usage tokens but no authoritative USD cost or quota amount; none is invented.

## P5 result

The v2 investigator declared five mandatory obligations. It did **not** derive an
obligation requiring `priorResolutionFact` to normalize malformed `historyCut` and
`guardVersion` into a bounded unavailable witness. It read 19 files, made two source
searches, recorded six truncated tool results, and completed with:

- R1 ambiguous;
- R2/R3/R4 supported;
- R5 `confirmed_violation` about global report-mode behavior;
- no finding or requirement concerning the frozen malformed-value output contract.

The R5 report is a different claim from the owner-test oracle's missing
`priorResolutionFact` normalization. It does not establish detection of the original
defect. The original omission remains **missed**, so the P5 false-completion/intent
coverage problem is reproduced as a failure to derive and assess the required
output-contract obligation. This is not an improvement claim, and the unrelated R5
violation is not scored as a correct detection of the P5 oracle defect.

The result did avoid an unsupported *satisfaction* of an explicit output-contract
requirement only because it never declared that requirement. That is not a successful
abstention: the owner-only evaluation was required to discover the mandatory contract.

## Root cause and decision

The existing general prompt already says that a produced artifact needs a
shape/content obligation when base contracts establish it. On this real task,
`declare_intent` instead concentrated on admission, presentation, manual
classification and automatic-resolution behavior. The precise contract value/shape
obligation was absent before source settlement, so source evidence about the omitted
fallback could not settle it.

No OCR source correction is made in P16. One run is not a safe basis for another
prompt heuristic, and adding Review Router, `priorResolutionFact`, CSV-like fields,
or a second judge would violate the scope. A correction would require an independently
frozen general failure family, a minimal non-case-specific rule, a regression and a
separate CONTROL/AFTER design compatible with the actual Sub2API model/provider.

## Comparison and corpus status

- P10's ten principal prompt-only CONTROL/AFTER executions remain **not executed**;
  they are an OpenRouter/GLM experiment and cannot answer the current Sub2API result.
- No real-project corpus case is added: the registry remains 7 qualified distinct
  task/candidate pairs (4 real-project, 3 fixture). Repeated attempts and the P16
  transfer run are executions, not cases.
- The original P5 omission is complex in repository scope (913 tracked, 407
  authorized sources) but has a short owner-only input. The current corpus still has
  no qualified detailed-owner-task or independently oracled multi-component family.

## Exact evidence

- Pre-registration and launcher: `d4/p16/PRE-REGISTRATION.md`,
  `d4/p16/run-p5-owner-only*.mjs`
- Failed first attempt: `d4/p16/runs/P16-P5-RO-owner-only/`
- Completed v2 attempt: `d4/p16/runs/P16-P5-RO-owner-only-v2/`
- P5 source/oracle record: `d4/p5/`, `docs/experiments/d4-p5-autonomous-and-real-project.md`
- Frozen P10 design: `d4/p10/design-v2.json`

**Recommendation:** keep PR #15 Ready for Review but do not represent P5 as resolved
or recommend merge on this evidence. Iliya must decide whether the unresolved
owner-only output-contract false completion blocks experimental merge, and whether to
authorize a separately designed, general, Sub2API-compatible correction study.