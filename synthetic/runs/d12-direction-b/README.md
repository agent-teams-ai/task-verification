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
| `REPORT-d12-b3-hardening.md` | D12-B3 evidence hardening, live qualification, outcomes and decision |
| `REPORT-d12-b3-independent-verification.md` | Fresh read-only re-verification of identities, gateway, hashes and tests |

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

`D12_B3_COMPLETE — EVIDENCE_HARDENED; LIVE_QUALIFIED`

D12-B3 corrected the D12-B2 defect where a passed check plus the operator's own
`exercises` claim could satisfy a requirement. Check evidence is now
corroborative: satisfaction also needs a source observation of the same
behaviour; a check-only satisfaction is inconclusive. The bounded bundle is
citable as source observations, and operator check text is single-line and
bounded at admission. OCR branch `exp/d12-b2-evidence-assisted` is at
`cdc8ca9`; PR #15 is still `f504f018`, Draft and unmerged.

Sub2API now authenticates and infers. `gpt-6.1-terra` passed schema, tool-call,
multi-turn, streaming and identity probes. The frozen BEFORE arm was valid and
matched the oracle 3/3. The AFTER arm's raw verdicts also matched 3/3 but the
frozen validator rejected its check citations because the rendered bundle omits
the check id; no improvement is claimed and AFTER was not retried. Three native
runs (control, incomplete, missing-source) returned the expected verdicts. See
`REPORT-d12-b3-hardening.md` and `FREEZE-B3.json`.

The offline protocol still passes 14/14 tests and the frozen hashes still
verify. D4 remains `AWAITING_ILIYA_DECISION`.
