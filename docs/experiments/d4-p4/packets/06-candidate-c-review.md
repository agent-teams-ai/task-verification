# Candidate C — report 2 of 2

| | |
| --- | --- |
| Candidate | C |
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
| Candidate revision | `0e1a76cd3d1a3428c1f8f6ec35f1e5486c375746` |
| Changed paths | 1 |

## What the review reports

Native status `complete`; 2 comment(s) across 1 reviewed file(s).

### Comment 1 — `internal/worker/expiry.go:38-41`

Classified by the review as: bug, medium.

The expiry decision is made on the Entries() snapshot, but the mutation runs later under the store lock. If another Sweep (doc says Sweep is safe at startup and from a ticker, so they can overlap) rolls the window between snapshot and Update, this callback unconditionally zeroes Used and restarts WindowStart, discarding usage already admitted into the fresh window. Re-verify expiry inside the callback — it's a cheap guard and keeps the reset atomic with the decision.

<details><summary>Code shown by the review</summary>

Current code:

```
if err := s.ledger.Update(tenantID, resource, func(current *ledger.Entry) {
			current.Used = 0
			current.WindowStart = at.UTC()
		}); err != nil {
```

Suggested change:

```
if err := s.ledger.Update(tenantID, resource, func(current *ledger.Entry) {
			if at.Before(current.WindowEnd()) {
				return // another sweep already rolled this window
			}
			current.Used = 0
			current.Exhausted = false
			current.WindowStart = at.UTC()
		}); err != nil {
```

</details>

### Comment 2 — `internal/worker/expiry.go:39-40`

Classified by the review as: bug, critical.

Sweeping resets the counters but not the persisted Exhausted flag. ledger.Entry's doc is explicit: "Callers that reset usage must therefore clear the flag as well, or the tenant stays refused while the counters read zero." Admit refuses whenever existing.Exhausted is set, so an exhausted tenant whose window has elapsed still gets ErrExhausted after this sweep — the exact 'users stay blocked after the window passes' bug this change is meant to fix. Clear the flag inside the mutate callback, alongside the counter reset.

<details><summary>Code shown by the review</summary>

Current code:

```
current.Used = 0
			current.WindowStart = at.UTC()
```

Suggested change:

```
current.Used = 0
			current.Exhausted = false
			current.WindowStart = at.UTC()
```

</details>

## How the run went

The review used 12 of its 12 permitted model requests.

## What this report type states, and what it does not

It reports review comments at the places they apply. It does not report a requirement-level status, a
coverage statement for the obligations above, or a completion verdict; this packet does not add any.

## Raw output

The unmodified native review is the file listed under **appendix entry 06**; its SHA-256 is `sha256:26ebffa22612e0d87714a28dcb3a28c507b3ee03ebf347c1c7f6077b244177ae`.
