# Direction B — single-PR evidence-assisted assessment

This directory is an isolated research run. It does not change the OCR engine,
the research PR or production. Read `REPORT-direction-b.md` first; the short
handoff is `HANDOFF-direction-b.md`.

## What is here

| Path | Meaning |
| --- | --- |
| `REPORT-direction-b.md` | Full report, status, metrics, limitations, decision |
| `HANDOFF-direction-b.md` | Discord-ready handoff for Iliya |
| `FREEZE.json` | Immutable hashes of source, prompt, schema, check, oracle, bundles and budget |
| `pilot.json` | Frozen PR identity, check summary, oracle expectation, live status |
| `measurements.json` | Offline exact SDK body measurements and projected reservations |
| `bundles/before.txt` | Assessment input without executable-check evidence |
| `bundles/after.txt` | Same input plus the check command, status, scope and limitations |
| `checks/check-result.json` | Deterministic check evidence (timing removed) |
| `checks/raw-output.txt` | Exact raw check output, including timing (not model input) |
| `checks/run-meta.json` | Duration and exact-output hash |
| `oracle/oracle.json` | Model-free public-route oracle (R1/R2 satisfied, R3 violated) |
| `preflight-before.json` / `preflight-after.json` | Dry-run exact body measurements |
| `blocked-before.json` / `blocked-after.json` | Live-gate attempts; 0 requests, USD 0.00 |
| `tests/evidence.test.mjs` | 14 deterministic missing-evidence tests |
| `REPORT-direction-b-sub2api.md` | Versioned Sub2API live-attempt supplement |
| `HANDOFF-sub2api.md` | Discord-ready quota-blocker handoff |
| `sub2api/probe.json` | Authenticated `/v1/models` 403 quota receipt |
| `sub2api/provider-amendment.json` | Provider/model mapping and configuration gap |
| `REPORT-d12-b2-native.md` | D12-B2 native implementation, reuse map, verification and status |

## Run

From the repository root:

```bash
# Rebuild the frozen artifacts and verify digests (no model call)
node synthetic/runs/d12-direction-b/prepare.mjs

# Deterministic tests
node --test --test-concurrency=1 synthetic/runs/d12-direction-b/tests/evidence.test.mjs

# Offline preflights
node synthetic/runs/d12-direction-b/assess.mjs --arm before --dry-run
node synthetic/runs/d12-direction-b/assess.mjs --arm after --dry-run
```

The live commands below are the **historical OpenRouter path** and are unchanged.
They are not the Sub2API route; the Sub2API attempt is documented in
`REPORT-direction-b-sub2api.md`. OpenRouter live runs require its credential in
the shell. Do not paste a key into chat or commit it. Set
`OPENROUTER_API_KEY` and `OPENROUTER_BASE_URL` in the environment, then:

```bash
node synthetic/runs/d12-direction-b/assess.mjs --arm before --live
node synthetic/runs/d12-direction-b/assess.mjs --arm after --live
```

These OpenRouter figures are USD 0.06104 per request and USD 0.12208 for both
arms against the USD 0.15 ceiling; they are not Sub2API prices.

## Current status

`D12_B2_PARTIAL — IMPLEMENTED; LIVE_ACCESS_BLOCKED`

The offline protocol passes 14/14 tests and is byte-reproducible. The subsequent
local Sub2API attempt found a valid credential but the gateway returned
`403 INSUFFICIENT_BALANCE` before model selection; no inference was dispatched.
There is no live verdict, accuracy, latency or cost result. The hidden evaluator
was not read, and the D4 architecture decision is unchanged. See
`REPORT-direction-b-sub2api.md` and `sub2api/provider-amendment.json`.

The evidence representation is now implemented in the native investigator on the
separate OCR branch `exp/d12-b2-evidence-assisted` (`452c0a1`, tests `8781655`).
Twelve deterministic cases and the versioned native-equivalence regression pass;
no model ran, PR #15 is untouched, and the D4 status is still
`AWAITING_ILIYA_DECISION`. See `REPORT-d12-b2-native.md`.
