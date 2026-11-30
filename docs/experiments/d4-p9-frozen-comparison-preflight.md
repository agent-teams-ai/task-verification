# D4-P9 — frozen BEFORE/AFTER preflight

**Status: `D4_P9_BLOCKED — APPROVED_CREDENTIAL_UNAVAILABLE`**

The frozen eight-run comparison cannot be dispatched from this session: no approved provider
credential is reachable, so the provider workspace state cannot be read either. Nothing was charged,
and nothing in this report is evidence about model quality.

The preflight was still completed, and it produced three findings that must be settled before the
batch can run — one of them about the provenance of the historical BEFORE measurements.

| Item | Value |
| --- | --- |
| OCR tip | `f504f018ab842dc919ae3091650d4a924dc6f84c`, clean, CI run `46473171543` pass |
| Research tip | `3dc271d4d85766c408cc41e7dbb7f7e34ea7d233`, clean |
| BEFORE (measured) | `e9aff150b70743142d742060932d3c15460f5e01` |
| AFTER (not measured) | `54ba6ceccd2d7ddb0068e27d9483dfddde3f8941` |
| Frozen design | `d4/p7/design.json`, sha256 `079c7b53…`, freeze manifest verified 7/7 |
| Pull request #15 | `OPEN`, **Draft**, `MERGEABLE`, `mergedAt: null` |
| Paid requests sent | **0**, charge USD 0.00 |
| Machine record | `d4/p9/status.json` |

---

## 1. What the frozen manifest says, and what it does not

Verified against the file itself, not against earlier reports:

- BEFORE `e9aff15`, AFTER `54ba6ce`; model `z-ai/glm-5.3`, effort `medium`, tier `default`,
  `openai-responses` through the loopback proxy;
- 16 fixture / 24 real requests per run, 262 144-byte input cap, 8192 / 16384 output caps;
- owner text unchanged with digests recomputed by the validator;
- rubric `d4/p5/oracle/expected.json` + `d4/p7/oracle/heldback-span-coverage.json`, oracle paths on
  every case's exclusion list, and a held-back task file that carries no requirement wording;
- reservation USD 1.10 for at most 8 runs, with a stop rule.

Three things the manifest does **not** define, all of which matter at dispatch:

| ID | Gap | Why it blocks |
| --- | --- | --- |
| P9-D1 | `budget.planned_runs: 8`, but `primary_cases` has **7** entries and the AFTER block has no run table | running eight would mean inventing which case runs twice; the brief forbids inventing cases without a pre-frozen sequencing policy |
| P9-D2 | no sequencing policy (order, stop-on-first-control-violation, interleaving) | a stop condition that depends on an earlier case is unrecoverable if order is decided during the run |
| P9-D3 | no named raw-retention field (path, hash-before-scoring order, manifest) | the hash-then-score rule exists only in prose |

The design is substantively complete for the scientific variable and operationally under-specified.
It was **not** modified: the discrepancies are recorded in `d4/p9/status.json` and must be frozen in a
versioned amendment before dispatch. Silently picking an eighth run is exactly the kind of quiet
change the freeze exists to prevent.

---

## 2. Arm safety: can both historical binaries execute?

Both revisions were built from clean worktrees with the current toolchain. Both build. The prompt is
embedded (`go:embed`), so binary identity determines prompt identity, which makes the comparison
checkable by fingerprint rather than by trusting a flag:

| Probe | `ocr-p5.exe` (used by the P5 runs) | rebuild of `e9aff15` | rebuild of `54ba6ce` |
| --- | --- | --- | --- |
| P6 sentence "required shape or content" | **0** | **0** | **1** |
| control "preserved_contract" | 8 | 8 | 8 |
| sha256 | `bb1e6314…` | `b9cdf796…` | `632f74da…` |
| build stamp | `v0.0.0-20261129185129-5ca4fa044b44+dirty` | `v0.0.0-20261129203850-e9aff150b707` | `v0.0.0-20261129220434-54ba6ceccd2d` |

**Verdict on safety:** no material defect makes either arm unsafe, the P8 provenance fix is
metadata-only, and both arms can run through **one** external wrapper, so the wrapper is a shared
constant rather than a confound. Option A stands: execute the original design at its pinned
revisions.

### 2.1 A provenance finding about the BEFORE measurements

The binary that produced the P5 BEFORE numbers is not a clean `e9aff15` build. Its embedded stamp
says `5ca4fa044b44+dirty`. What the binary actually contains settles it: `declare_intent` (6
occurrences), `intent_not_declared` (1), `revision_reason` (3) — and `derive.go` does not exist at
`5ca4fa0`, so the content is the `e9aff15` work built **before that commit existed**. Its mtime
(21:38) is the commit time of `e9aff15` (21:38:50).

So the historical BEFORE evidence is attributable to `e9aff15`'s **content by symbol evidence**, not
by hash, and a reader who trusted the stamp alone would attribute it to `5ca4fa0`. This is not a
reason to distrust the P5 result — the prompt probe rules out the only change that matters — but it
is a reason the resume must **re-measure BEFORE with a clean, hashed binary**, as the plan already
requires. The historical evidence is preserved and not rewritten.

### 2.2 The wrapper is missing

The P5 harness enforced its limits from **outside** the CLI: the CLI was pointed at a loopback proxy
(`--llm-url http://127.0.0.1:64357/responses`) which injected model/effort/tier and max output
tokens, enforced the per-request byte and token ceilings and the per-stage allowance, and wrote a
reservation+usage ledger (`proxy stage=… requests=24 tokens=6305280/196608 per-request=262144B/262720tok/8192tok`).

That proxy program is **not in the workspace**. A resume must re-qualify an equivalent wrapper and
prove its limits against a fake upstream, then use that same wrapper for both arms. Comparing a new
wrapper's AFTER against the old wrapper's BEFORE would be exactly the mismatched-protection error the
brief forbids.

---

## 3. Provider access

The approved mechanism is `OPENROUTER_API_KEY` in the launcher's environment; the CLI child is
scrubbed and the key never enters a project file. It is **absent** (`OPENROUTER_API_KEY`,
`OPENROUTER_KEY`, `OPENROUTER_API` all unset), and there is no public, credential-free route to
workspace budget metadata.

Consequences, stated precisely:

- **No metadata read was possible**, so the workspace state is **unknown**, not "still exhausted".
  The last authoritative reading (2026-11-29T22:20Z: USD 10.031942044 of 10.00, `resets_at: null`)
  is preserved as history and is not presented as current.
- **No inference request was sent**, so no charge was incurred and no reservation was consumed.
- **No key, account, provider or endpoint was changed, added or rotated.**

---

## 4. Budget: an evidence-based reservation

The P7 figure (USD 1.10) was derived from a single run's effective rate. The ledgers give 118 actual
forwarded requests, so the reservation can be fitted to observed charges instead:

| Quantity | Observed |
| --- | --- |
| total, all P5 ledgers | USD 0.374410819 |
| mean / median / p90 per request | 0.003172973 / 0.002699616 / 0.00518944 |
| **max single request** | **USD 0.036936942** |
| **max run total** | **USD 0.09258348** |
| max input / output tokens per request | 32 210 / 8192 |

**Reservation for the frozen batch: USD 1.50** — 8 × the largest observed run (0.7407) with 2×
headroom, rounded up — with a **per-run hard stop of USD 0.15**. The per-run stop is the enforceable
control, because the worst case where every request costs the observed maximum is 8 × 24 × 0.0369 =
**USD 7.09**; an average-based ceiling is not a ceiling. This is a planning reservation, not a
billing guarantee, and must be refitted against current pricing and the remaining workspace allowance
immediately before dispatch.

---

## 5. What this phase did not do

- No inference, no probe, no metadata call (no credential).
- No change to `d4/p7/design.json`, no new prompt, no wider source scope, no different candidate.
- No new mechanism, corpus case or architecture.
- No merge, no deployment, no force-push.

---

## 6. Deliverables

| Required | State |
| --- | --- |
| Verified SHAs | §0 table |
| Frozen manifest identity | §1, `d4/p9/status.json` |
| Provider access status | §3 — credential unavailable, workspace unknown |
| Execution record | none: 0 requests, USD 0.00 |
| Budget and spending | §4 — USD 1.50 reservation, USD 0.00 spent |
| Raw results / freeze hashes | none exist (nothing ran) |
| BEFORE/AFTER table | not producible: AFTER has no measurement |
| Correct-control and held-back results | unchanged from P7/P8; held-back oracles re-executed in P8 (108/108, 105/108) |
| Provenance qualification | §2.1 — historical BEFORE attributable by symbol evidence, not hash |
| Variability limitations | unmeasured; the design already requires repeat sampling before any general claim |
| Keep / revert / investigate | **no evidence-based recommendation is possible**; the provisional state is to hold the P6 guidance frozen as-is and measure it |
| Living plan | `synthetic/plans/D4-ADAPTIVE-OCR-QUALIFICATION.md`, P9 row and §J |
| Discord handoff | §8 |

---

## 7. Resume procedure (also in `d4/p9/status.json`)

1. Inject `OPENROUTER_API_KEY` through the approved launcher mechanism only.
2. Read `GET /api/v1/key` **and** the workspace budget record; the key balance is not authoritative.
3. Recheck current pricing for `z-ai/glm-5.3`; refit the reservation and keep the per-run stop.
4. Re-qualify the external wrapper against a fake upstream and hash it.
5. Freeze P9-D1/D2/D3 in a versioned amendment — do not edit the P7 design.
6. Build both arms cleanly, hash both binaries, probe both for the P6 sentence.
7. Re-measure BEFORE on the frozen inputs through the re-qualified wrapper.
8. Run the frozen batch, count every attempt, freeze raw outputs and hashes before scoring.
9. Stop on any refusal, budget stop or unexplained charge, and record the actual amount.

---

## 8. Discord-ready handoff

> D4-P9 blocked: `D4_P9_BLOCKED — APPROVED_CREDENTIAL_UNAVAILABLE`.
> No `OPENROUTER_API_KEY` in this session, and no credential-free way to read the workspace budget — so the workspace state is **unknown**, not assumed. 0 requests, USD 0.00.
>
> Preflight still found things that matter:
> 1. The frozen design budgets **8 runs but names 7 cases** — no eighth run, no sequencing policy, no named raw-retention rule. I did not invent one; that needs a versioned amendment before dispatch.
> 2. Both arms build, and the prompt probe is decisive: P6 sentence absent in the BEFORE binary, present once in the AFTER binary. No safety defect on either arm.
> 3. The P5 binary's own build stamp says `5ca4fa0+dirty`, not `e9aff15` — its content is the e9aff15 work built before that commit existed. So BEFORE is attributable by symbol evidence, not hash, and must be re-measured with a clean binary.
> 4. The P5 proxy wrapper isn't on disk any more; it has to be re-qualified before it can protect the batch.
>
> Reservation refitted from 118 real ledger requests: **USD 1.50**, per-run stop USD 0.15.
> To resume: give me the key through the launcher and confirm the workspace limit; then I freeze the three gaps, rebuild both arms, reproduce BEFORE, and run the eight frozen runs. PR #15 still Draft, unmerged.
