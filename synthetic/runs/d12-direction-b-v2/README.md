# Direction B V2 — canonical check-identity contract repair

**Status: `D12_B4_COMPLETE — VALID_V2_COMPARISON_MEASURED`**
**V2 frozen: 2026-12-02T14:49:26.264Z. BEFORE/AFTER dispatched once each at 14:49:26Z and 14:49:46Z.**

This is a separately versioned experiment. The original `d12-direction-b` run,
its `FREEZE.json`, `FREEZE-B3.json`, bundles, prompt, schema, check-result
artifact, oracle, native runs and raw responses are unchanged. No production
engine, no Sub2API product integration, no deployment and no PR merge occurred.

## Why V2 exists

V1 B3 was valid on BEFORE (3/3 correct) but invalid on AFTER: the model cited
`checkId: package.json#scripts.test`, which the validator rejected
(`unknown check id`). Root cause:

- The admitted canonical check id is `ordinary-checks`.
- The frozen renderer `renderChecks()` printed `Source: package.json#scripts.test`
  and `Command: ...` but **never printed `checks.id`**.
- The frozen schema and validator require a `checkId` that equals `checks.id`.
- The model cited the only identifier it could see. It did not invent it.

V2 changes exactly one thing: the model-visible `CheckEvidence` block now prints
`checkId`, `source`, `command`, `revision`, `status`, `scope`, `limitations` and
a content digest as distinct fields, and states that only a listed `checkId` is
admitted. No allowlist was widened; aliases, case variants, the source string
and foreign IDs are still rejected.

## What is identical to V1 (control)

| Control | Value |
| --- | --- |
| Candidate / base / head | Candidate A `23864e3c…`, base `ce99b0d6…`, tree `aa4af8c4…` |
| Requirements | `record-api-req-v1`, SHA-256 `ca868a3f…727f` |
| Check result | V1 `checks/check-result.json`, SHA-256 `3d77a4ac…cdbb`, 21/21 passed |
| Oracle | V1 `oracle/oracle.json`, SHA-256 `02097224…1b5`; R1/R2 satisfied, R3 violated |
| Prompt | `d12-direction-b.prompt/v1` — byte-identical instructions and schema |
| Model / settings | frozen request `openai/gpt-6.1-terra`, Sub2API `gpt-6.1-terra`, `default`, `medium` |
| BEFORE input | **byte-identical to V1 BEFORE** (body SHA-256 `8e63cd7c…9d040`) |
| AFTER input | V1 check block verbatim **plus** the canonical identity block only |
| Budget / caps | USD 0.15 ceiling, 2 requests, USD 0.06104 reservation each; 32,768 B / 32,832 in / 4,000 out |
| Both arms | same model, same settings, one forwarded request each, no retry |

## Files

| Path | Meaning |
| --- | --- |
| `FREEZE-V2.json` | Hashes pinned before dispatch: implementation, prompt, schema, bundle text, exact serialized request bodies, SDK, proxy, oracle, check registry, budget |
| `pilot-v2.json` | Frozen identity, reason, control record, provider boundary |
| `lib.mjs` | Canonical registry projection and `renderChecksV2`; reuses V1 construction and rendering |
| `validate.mjs` | V1 fail-closed rules + registry/identity/digest contract |
| `prepare.mjs` | Model-free freeze builder; refuses if a provider credential is present |
| `assess.mjs` | One bounded live request per arm; explicit Sub2API-only gate |
| `score.mjs` | Scores frozen raw responses against the independent oracle |
| `tests/contract.test.mjs` | 12 renderer/validator regressions (12/12 pass) |
| `bundles/{before,after}.{json,txt}` | Frozen serialized bundles |
| `checks/check-registry.json` | Canonical admitted IDs, zero aliases, digest-bound entries |
| `measurements.json` | Exact offline SDK body measurements and nominal reservations |
| `attempts/att-d12b-v2-*/` | `attempt.json`, `result.json`, frozen `raw/response.txt`, proxy ledger/log |
| `budget/ledger.json` | Two durable settled reservations |
| `SCORING.json` | Validator outcomes, oracle scoring, accounting |
| `REPORT-d12-b4.md` | Full D12-B4 report and Iliya recommendation |
| `HANDOFF-d12-b4.md` | Discord-ready handoff |

## Result

| | BEFORE | AFTER |
| --- | --- | --- |
| Attempt | `att-d12b-v2-before-20261202T144926562Z-04f559` | `att-d12b-v2-after-20261202T144946633Z-df4f6a` |
| Validator | **valid** | **valid** |
| Raw / validated verdicts | R1 satisfied, R2 satisfied, R3 violated | R1 satisfied, R2 satisfied, R3 violated |
| Oracle match | 3/3 | 3/3 |
| Check citations | none by design | `ordinary-checks` on R1 and R2 |
| Input / output tokens | 4,565 / 661 | 5,564 / 953 |
| Latency | 14,267 ms | 18,278 ms |
| Observed model | `gpt-6.1-terra` | `gpt-6.1-terra` |

**Interpretation:** `NO_MEASURED_ACCURACY_GAIN`. V1 BEFORE and V2 BEFORE were
already correct without check evidence. The protocol repair succeeded — AFTER
now produces a valid, check-cited result — but a correct pair does not show that
checks improved accuracy. One case, one model, selected with prior knowledge of
the defect: no population-level claim.

## Re-run (no inference)

```bash
node --test --test-concurrency=1 synthetic/runs/d12-direction-b-v2/tests/contract.test.mjs
node synthetic/runs/d12-direction-b-v2/prepare.mjs    # rebuilds and re-freezes; do not use after dispatch
node synthetic/runs/d12-direction-b-v2/score.mjs      # re-scores frozen replies
```

Do not re-run `assess.mjs`: the budget ledger refuses the duplicate request keys.
