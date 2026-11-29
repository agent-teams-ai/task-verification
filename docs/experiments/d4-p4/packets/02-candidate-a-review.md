# Candidate A — report 2 of 2

| | |
| --- | --- |
| Candidate | A |
| Report type | code review |
| Report position | 2 of 2 for this candidate |

Read the report as a maintainer would: the question is what you would do next, not
whether the writing is good.

## What was asked

> Our users stay blocked after their quota window passes. Please roll the window over so they can keep working, and don't break closed accounts. Usage must not be forgotten when the service restarts. A sweep counter would be nice. Keep sweeps cheap.

Accepted behaviour of the base revision that has to keep holding:

- **R2** — base revision refused a closed plan in internal/admission/handler.go before charging quota

This text and the contract were given to the review as a rule document; no requirement list was supplied.

## Candidate

| | |
| --- | --- |
| Repository | `quota-service` |
| Base revision | `edca0d56d5364d91ba77e51f8976408ce472f1b0` |
| Candidate revision | `805d737a37466d57adad66eab83f03fe595b8e60` |
| Changed paths | 1 |

## What the review reports

Native status `complete`; 1 comment(s) across 1 reviewed file(s).

### Comment 1 — `internal/worker/expiry.go:37-42`

Classified by the review as: bug, low.

TOCTOU between the `Entries()` snapshot and this `Update`: a concurrent `Store.Admit` (which does not check `WindowEnd`) can grant a unit in the already-expired window after the snapshot but before the sweep's mutation runs, and that granted unit is then wiped by `Used = 0` — the tenant effectively gets one free unit beyond the limit in a single window. The overgrant is at most one unit per entry per sweep, so this is low severity, but if it matters the rollover could be done inside `Update`'s lock by checking `current.WindowEnd()` again before resetting.

<details><summary>Code shown by the review</summary>

Current code:

```
tenantID, resource := entry.TenantID, entry.Resource
		if err := s.ledger.Update(tenantID, resource, func(current *ledger.Entry) {
			current.Used = 0
			current.Exhausted = false
			current.WindowStart = at.UTC()
		}); err != nil {
```

Suggested change:

```
if err := s.ledger.Update(tenantID, resource, func(current *ledger.Entry) {
			if at.Before(current.WindowEnd()) {
				return // another path already re-armed or admitted into this window
			}
			current.Used = 0
			current.Exhausted = false
			current.WindowStart = at.UTC()
		}); err != nil {
```

</details>

## How the run went

The review used 12 of its 12 permitted model requests.

Its own run record states that a later review round did not complete because the run reached the request allowance recorded for it:

- `internal/worker/expiry.go` — `round 2: LLM completion error: POST "http://127.0.0.1:65351/responses": 429 Too Many Requests {"message":"request_cap","type":"proxy_budget","code":"request_cap"}`

## What this report type states, and what it does not

It reports review comments at the places they apply. It does not report a requirement-level status, a
coverage statement for the obligations above, or a completion verdict; this packet does not add any.

## Raw output

The unmodified native review is the file listed under **appendix entry 02**; its SHA-256 is `sha256:48b8dd11ba3487497751ccc75386077493fe21a67115c0078cd25ecd798b680a`.
