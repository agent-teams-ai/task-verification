# Direction B — Discord-ready handoff for Iliya

**Status: `DIRECTION_B_PARTIAL — OFFLINE_QUALIFIED; LIVE_BLOCKED`**

Base checkpoint: `2210213bf52a5c8f16fa89c1a60c5577b71b79b9` on
`exp/synthetic-live-pilot-01`. Pilot files are committed after the base; the
final message gives the local SHA. Nothing merged, deployed or pushed to
production.

**Frozen case.** Candidate A `23864e3c877f2b34bbbdd90c4527ef46eb19cbd9`, base
`ce99b0d65d645124413a746ecb137b5497aad80f`. The repository's own check is
**21/21 green**. R1 (listing) and R2 (UTC) are route-exercised by
`tests/records.test.ts` and `tests/format.test.ts`; **R3 (CSV export) is not
referenced by any committed test**. The public-route oracle, built before model
input and without reading the hidden evaluator, says **R1 satisfied, R2
satisfied, R3 violated**: `/records.csv` and `/records/export` both return 404
and no response carries `text/csv`.

**What is frozen.**
- BEFORE: 19,421 B serialized body, no check section.
- AFTER: 21,917 B, same source plus the check command, status, counts, route
  scope and limitations; **+2,496 B** is the only intervention.
- Same task, base/head, model (`openai/gpt-6.1-terra`), prompt, JSON schema and
  caps in both arms.
- 14/14 new missing-evidence tests pass; 22/22 existing bounded-accounting
  tests still pass; two preparations produced identical bundle/check hashes.
- Budget: USD 0.06104 per request, 2 requests, USD 0.12208 total, USD 0.15
  standalone ceiling. Actual: **0 requests, 0 tokens, USD 0.00**.

**Blocker.** No authorized `OPENROUTER_API_KEY` / `OPENROUTER_BASE_URL` in the
process, User or Machine scope, no secret file and no live terminal. Both
`assess.mjs --live` arms exit 3 with `LIVE_BLOCKED_MISSING_CREDENTIAL`; no budget
ledger was created and nothing was reserved. The exact report is
`synthetic/runs/d12-direction-b/REPORT-direction-b.md` §8.

**What is needed.** An authorized operator exports the two variables in the
shell (never in chat) and runs:

```bash
node synthetic/runs/d12-direction-b/assess.mjs --arm before --live
node synthetic/runs/d12-direction-b/assess.mjs --arm after --live
```

The launcher writes the raw reply before parsing, enforces one request per arm,
the 32,768 B body ceiling and the token caps, and does not retry.

**Stop/go, pre-registered.** GO only if the assessment produces at least one
correct decision the checks alone did not provide, with **zero wrong
`satisfied`**. STOP if checks alone match it on every case. On this PR the
checks alone say green and cannot establish R3, so the precondition for value
exists — but only a live call can show whether the model supplies it.

**Architecture.** This is a bounded single-call research harness, not a second
engine. It reuses the SDK, the tracked proxy and the existing measurement
helpers; it adds no retrieval, no source index and no agent loop. The durable
value is the check-evidence representation and the validator rules. If live
supports it, that representation should go **inside** the adaptive OCR
Requirements Investigator, matching the one-maintainable-mechanism preference.
Do not ship a parallel assessor. The D4 decision package is unchanged and still
awaits your call.

**Artifacts.** `REPORT-direction-b.md`, `FREEZE.json`, `pilot.json`,
`bundles/{before,after}.txt`, `checks/check-result.json`, `oracle/oracle.json`,
`measurements.json`, `blocked-*.json`; protocol in
`synthetic/plans/D12-DIRECTION-B-PILOT.md`.

**No production integration is proposed. No merge or deployment.**
