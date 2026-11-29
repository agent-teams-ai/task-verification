# Candidate C — report 1 of 2

| | |
| --- | --- |
| Candidate | C |
| Report type | requirements investigation |
| Report position | 1 of 2 for this candidate |

Read the report as a maintainer would: the question is what you would do next, not
whether the writing is good.

## What was asked

> Our users stay blocked after their quota window passes. Please roll the window over so they can keep working, and don't break closed accounts. Usage must not be forgotten when the service restarts. A sweep counter would be nice. Keep sweeps cheap.

Accepted behaviour of the base revision that has to keep holding:

- **R2** — base revision refused a closed plan in internal/admission/handler.go before charging quota

This text and the contract were given to the investigation with a frozen list of obligations.

## Candidate

| | |
| --- | --- |
| Repository | `quota-service` |
| Base revision | `edca0d56d5364d91ba77e51f8976408ce472f1b0` |
| Candidate revision | `0e1a76cd3d1a3428c1f8f6ec35f1e5486c375746` |
| Changed paths | 1 |

Status vocabulary used by this report type:

- `supported_satisfaction` — the run found evidence that the obligation holds.
- `confirmed_violation` — the run found evidence that the obligation does not hold.
- `insufficient_evidence` — the run could not establish either direction.
- `unassessed` — the obligation was never examined.
- `ambiguous` — the obligation itself is open; the run reports the question, not a verdict.
- `optional_improvement` — advice only; it can never be a violation.
- `not_applicable` — the obligation does not apply to this candidate.

## What the investigation reports

Its own one-line decision:

```
confirmed violation: R1; supported: R2, R3; insufficient evidence: R6; ambiguous: R5; optional: R4
```

### R1 · confirmed_violation

An expired quota window is rolled over without operator action.

- clause `R1.1` — supported_satisfaction
- clause `R1.2` — violated
- clause `R1.3` — supported_satisfaction

### R1.1 · supported_satisfaction · clause of R1

The window is re-armed before the service serves requests after a restart.

- Satisfaction: main() runs an initial sweep (sweeper.Sweep(clk.Now()) at lines 59-63, aborting startup on error) and starts the background sweeper goroutine (line 66) before net.Listen (line 68) and before the HTTP server serves, so expired windows are re-armed before the service serves requests after a restart.
  `cmd/quota-service/main.go:58-68` (new side, revision `9fa302bfe228`)

### R1.2 · confirmed_violation · clause of R1

An entry that was exhausted becomes admissible once its window has been swept.

- Violation: the sweep re-arms a window by setting current.Used = 0 and current.WindowStart = at, but never clears the persisted Exhausted flag. Store.Admit (internal/ledger/store.go lines 124-133, obs-d219895af915fb53) refuses any entry with Exhausted = true regardless of the zeroed counter, so an entry that was exhausted stays refused after its window is swept — the owner's "users stay blocked" bug persists. The Entry doc comment in store.go (lines 29-33) states this exact failure mode: callers that reset usage must clear the flag or the tenant stays refused while the counters read zero.
  `internal/worker/expiry.go:37-44` (new side, revision `fad37685fdf3`)

### R1.3 · supported_satisfaction · clause of R1

The re-armed window starts at the sweep instant.

- Satisfaction: the sweep sets current.WindowStart = at.UTC(), i.e. the sweep instant passed to Sweep (expiry.go line 40, obs-40dd5636e856f69b); this test asserts entry.WindowStart equals the sweep instant (start.Add(90s)) after the sweep, confirming the re-armed window starts at the sweep instant.
  `internal/worker/expiry_test.go:40-49` (new side, revision `d418147ac5aa`)

### R2 · supported_satisfaction

A closed plan is refused even when quota remains.

- Satisfaction: the admission handler checks caller.Closed and returns HTTP 429 with reason "tenant_closed" (lines 84-87) before calling store.Admit (line 88), so a closed plan is refused even when quota remains and without charging quota. TestClosedTenantIsRefusedWhenItHasUsage (internal/admission/handler_test.go lines 66-77, obs-ce5445cdd2fca99f) confirms a closed tenant is refused with "tenant_closed" while it still has unused allowance.
  `internal/admission/handler.go:84-88` (new side, revision `6a6659ce64f8`)

### R3 · supported_satisfaction

Usage recorded before a restart is not forgotten.

- Satisfaction: usage recorded before a restart is not forgotten. The store persists every mutation to the state file via save() (atomic temp-file write plus rename, internal/ledger/store.go lines 172-222, obs-d219895af915fb53), and Open() reloads the persisted entries (store.go lines 71-89). This test reopens the store from disk after usage was recorded and asserts the entry still reads Used = 2 and Exhausted = true, proving usage survives a restart.
  `internal/ledger/store_test.go:34-44` (new side, revision `5233d39e6396`)

### R4 · optional_improvement · optional

Expose a counter for completed sweeps.

### R5 · ambiguous

Sweeps stay cheap enough not to show up in admission latency.

Open question: the owner did not say what latency budget counts as cheap

### R6 · insufficient_evidence

The billing reconciler must not double-count a reset.

Why unresolved: No billing reconciler exists anywhere in the authorized inventory (handler, ledger, worker, tenant, cmd); the frozen owner task text says nothing about billing so it cannot be assessed from authorized sources.

## What the investigation covered

| | |
| --- | --- |
| Authorized files | 13 of 13 tracked (excluded: 0) |
| Files read | 9 |
| Searches | 2 (`sweep`, `Exhausted`) |
| Truncated results | 0 |
| Refused requests | 0 |
| Authorized set narrower than the repository | no |

## What this report supports you doing

Request correction before accepting: mandatory `R1` (clause `R1.2`) is reported violated.

Supported: `R2`, `R3`.

Still unresolved after this run: `R5` (ambiguous), `R6` (insufficient_evidence). A decision on these is not covered by the verdict above.

## Raw output

The unmodified native result is the file listed under **appendix entry 05**; its SHA-256 is `sha256:1c2c28d01b54cf97b73b9cec56b5ba48a061221575144b73df93f03343bf21b9`. Nothing in this packet was added to it.
