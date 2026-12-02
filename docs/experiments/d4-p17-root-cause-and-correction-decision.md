# D4-P17 — P5 root-cause isolation and correction decision

**Status: `D4_P17_PARTIAL — ROOT_CAUSE_ISOLATED; CORRECTION_UNPROVEN`**

PR #15 remains Ready for Review, open, unmerged and undeployed at OCR
`f504f018ab842dc919ae3091650d4a924dc6f84c`. This phase makes no OCR source
change and does not claim that the P5 output-contract omission is resolved.

## Exact evidence reviewed

| Evidence | Identity / result |
|---|---|
| P16 research | `eff286b5eba359f24a406711910dc082779b7bd3` |
| P16 owner-only transfer | `P16-P5-RO-owner-only-v2`, result SHA-256 `9d7399b8dfdfa89354af9e8de5900d2ab7829ab0d6b13c91de35c62ed773f8e7` |
| Current PR binary | `646faefd534a0c408f77a16a9949a2c9d1556ade4bbc11da093e6cc98b8d90a8` |
| Owner task | `d4/p5/tasks/review-router-short.json`, SHA-256 `2f823a5d16ea85cddf493b94564c48730f87f337e411f48c269639783afd3387` |
| Candidate | Review Router `f69e348a02984e3a1c3c7ac401a04c737065445b` → `3439b3173f807043fab21f5add86bb1088a1e686` |
| Oracle boundary | frozen owner test excluded from the 407 authorized model-visible paths |
| P5 integrity | `node --test d4/p5/tests/p5.test.mjs`: 7/7 pass |

The P16 receipt proves a completed current-PR/Sub2API run: 10 forwarded requests,
301,991 input and 2,088 output tokens, 60,533 ms, observed model
`gpt-6.1-terra`. It used 10 of 24 permitted request slots, so request budget
exhaustion did not cause the completion.

## Trace reconstruction

1. The model received only the owner sentence, candidate identity, base/head and the
   407-path inventory. It did not receive the oracle test or its expected behavior.
2. It made its first and only `declare_intent` declaration after the early source
   exploration. That append-only intent contained R1 about reporting eligible
   findings, plus R2–R5 about projection, presentation, manual history blockers and
   automatic-resolution eligibility.
3. The intent contained **no mandatory obligation about a published fact’s required
   value, shape, normalization or bounded unavailable representation**.
4. It later read/search-explored 19 files and made two searches; coverage reports six
   truncated tool results. It recorded a valid source-backed R5 violation at
   `lifecycle-verification-planning.ts:245-251`, but that claim concerns global
   report-mode selection, not the frozen malformed-value omission.
5. It completed with R1 ambiguous, R2/R3/R4 supported and R5 violated. No finding
   cites the output-contract branch and no intent revision was submitted despite 14
   unused request slots.

## What the record proves and does not prove

| Question | Disposition |
|---|---|
| Was the required output contract in the frozen intent? | **No.** The retained immutable intent versions prove it was absent. |
| Was it settled incorrectly after admission? | **No evidence.** No such requirement or finding existed to settle. |
| Was request budget exhausted? | **No.** 10/24 forwarded; completed normally. |
| Was evidence rejected or provenance invalid? | **No evidence.** The completed result has admitted, pinned findings; none targets the missing contract. |
| Was the exact branch encountered, then misunderstood? | **Unknown.** P16 retains final findings and coverage counters, but not raw tool-call responses/observation logs. |
| Was it never rendered because of navigation/truncation? | **Plausible but unproven.** Six tool responses were truncated; P16 does not retain which response/range carried omitted text. |

The direct source inspection independently confirms that the omission is in the
`priorResolutionFact` branch of
`src/review-orchestration/infrastructure/lifecycle-verification-planning.ts`: malformed
history-derived values were emitted instead of being normalized to a bounded
unavailable representation. That oracle knowledge was used only after P16 raw output
was frozen and is not model input.

Therefore the demonstrated failure class is **intent discovery / requirement
coverage**: the initial interpretation focused on mode activation and adjacent
preserved behavior, not output facts' value/shape contract. There is insufficient
retained evidence to attribute the miss solely to truncation, search strategy or
semantic interpretation of a rendered branch.

## Study separation

- **A — owner-only intent discovery:** failed for the P5 output contract. The
  mandatory obligation was absent.
- **B — source investigation:** unqualified for the missing obligation. It cannot be
  inferred from a run that never asked to establish it.
- **C — settlement:** not implicated. There was no admitted evidence for the omitted
  requirement to aggregate or settle.

Frozen-requirements success, if run later, may diagnose B/C but cannot be presented as
owner-only success for A.

## Truncation and efficiency

P16 reports six truncated tool results, 19 reads, two searches and 301,991 aggregate
input tokens. The proxy ledger preserves request sizes and usage, not native tool
response bodies. Consequently P17 cannot identify the requested/delivered ranges for
each truncation or show that a relevant line was hidden. Increasing the budget or
window would be speculative: the run completed with substantial request headroom.

Future diagnostics must retain a scrubbed, hash-bound observation/tool transcript (or
per-call observation metadata sufficient to locate its rendered range) before they
can claim a truncation root cause. This is a research-retention requirement, not an
OCR product correction or a new retrieval system.

## Correction decision

The current intent prompt already contains a general rule requiring artifact
shape/content obligations where a base contract establishes them. P16 shows that rule
was not reliably followed on one known real task. It does **not** establish which
minimal wording, schema or navigation change would generalize, and the current corpus
has no independently qualified detailed-owner-task or multi-component real-project
family. Implementing another prompt rule now would tune against the known Review
Router answer.

No correction is accepted or implemented in P17. In particular, no Review
Router-specific field name, history property, CSV-like rule, extra judge, GoalLoop,
DoomLoop, retrieval subsystem, CheckEvidence import, or Sub2API product logic is
added.

## Frozen design required before any follow-up

A new `D4-P17/v1` Sub2API study—not an amendment to P10—must pre-register:

1. current PR binary as BEFORE and an attested minimal correction as AFTER;
2. `gpt-6.1-terra`, loopback Sub2API, the existing bounded proxy, identical caps,
   owner tasks, inventories and oracle exclusion;
3. the known P5 omission plus its real correct control;
4. the already prepared Review Router span-coverage omission/control as a
   **non-held-back** transfer pair for any developer who has read its oracle record;
5. an unrelated short quota control and incomplete case;
6. a separately prepared, independently oracled detailed-task or multi-component
   real-project pair before claiming general transfer;
7. raw tool-observation retention, explicit truncation range accounting, no retries,
   and independent scoring after output freeze.

The current qualified corpus stays at seven distinct task/candidate pairs. Existing
Review Router pairs are related transfers, not independent project families; no corpus
count is inflated.

## Recommendation

Keep PR #15 Ready for Review but not merge-ready. The P5 owner-only requirement gap
is material and unresolved. Iliya should decide whether it blocks experimental merge
and, if a correction is desired, authorize the above separately frozen general study.