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

Live runs require an authorized credential in the shell. Do not paste a key into
chat or commit it. Set `OPENROUTER_API_KEY` and `OPENROUTER_BASE_URL` in the
environment, then:

```bash
node synthetic/runs/d12-direction-b/assess.mjs --arm before --live
node synthetic/runs/d12-direction-b/assess.mjs --arm after --live
```

Each command reserves USD 0.06104, sends one request, writes the raw reply before
parsing and does not retry. The two-arm reservation is USD 0.12208 against the
USD 0.15 ceiling.

## Current status

`DIRECTION_B_PARTIAL — OFFLINE_QUALIFIED; LIVE_BLOCKED`

The offline protocol passes 14/14 tests and is byte-reproducible. No live
request was made because no authorized provider credential is available; there
is no live verdict, accuracy, latency or cost result. The hidden evaluator was
not read, and the D4 architecture decision is unchanged.
