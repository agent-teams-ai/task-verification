# Candidate A — report 1 of 2

| | |
| --- | --- |
| Candidate | A |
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
| Candidate revision | `805d737a37466d57adad66eab83f03fe595b8e60` |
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
supported: R1, R2, R3; insufficient evidence: R6; ambiguous: R5; optional: R4
```

### R1 · supported_satisfaction

An expired quota window is rolled over without operator action.

- clause `R1.1` — supported_satisfaction
- clause `R1.2` — supported_satisfaction
- clause `R1.3` — supported_satisfaction

- Startup sweep runs before the HTTP server starts listening: main.go re-arms expired windows via sweeper.Sweep(clk.Now()) at lines 58-63, before net.Listen and server.Serve, and the Sweeper.Sweep re-arms every expired window (Used=0, Exhausted=false, WindowStart=sweep instant) without operator action.
  `cmd/quota-service/main.go:58-63` (new side, revision `9fa302bfe228`)

### R1.1 · supported_satisfaction · clause of R1

The window is re-armed before the service serves requests after a restart.

- R1.1: The initial sweep runs before the listener is bound, so windows are re-armed before the service serves requests after a restart.
  `cmd/quota-service/main.go:58-76` (new side, revision `9fa302bfe228`)

### R1.2 · supported_satisfaction · clause of R1

An entry that was exhausted becomes admissible once its window has been swept.

- R1.2: Sweep clears Exhausted=false and Used=0, so an exhausted entry becomes admissible once swept.
  `internal/worker/expiry.go:38-45` (new side, revision `89a05e3049fd`)

### R1.3 · supported_satisfaction · clause of R1

The re-armed window starts at the sweep instant.

- R1.3: WindowStart is set to the sweep instant (current.WindowStart = at.UTC()), where 'at' is the Sweep time parameter.
  `internal/worker/expiry.go:38-42` (new side, revision `89a05e3049fd`)

### R2 · supported_satisfaction

A closed plan is refused even when quota remains.

- R2: A closed plan is refused before quota is charged: handler checks caller.Closed and returns 429 "tenant_closed" before calling store.Admit.
  `internal/admission/handler.go:84-87` (new side, revision `6a6659ce64f8`)

### R3 · supported_satisfaction

Usage recorded before a restart is not forgotten.

- R3: Store.Open loads persisted entry state from disk at startup; usage (Used) is persisted via save() on every mutation, so usage survives restart.
  `internal/ledger/store.go:71-88` (new side, revision `e1501ccbd635`)

### R4 · optional_improvement · optional

Expose a counter for completed sweeps.

- R4 (optional advice): Sweeper.Sweep returns a swept count and main logs it at startup; Run's ticker discards the count (line 59 `_, _ = s.Sweep(...)`), so no cumulative completed-sweep counter is exposed. The advice is not implemented, but as an optional requirement this is not a violation.
  `internal/worker/expiry.go:50-60` (new side, revision `89a05e3049fd`)

### R5 · ambiguous

Sweeps stay cheap enough not to show up in admission latency.

Open question: the owner did not say what latency budget counts as cheap

### R6 · insufficient_evidence

The billing reconciler must not double-count a reset.

Why unresolved: No billing reconciler exists in the authorized sources (search for 'reconcil' returned no matches); the reconciler is outside this repository, so double-counting cannot be assessed from authorized source.

## What the investigation covered

| | |
| --- | --- |
| Authorized files | 13 of 13 tracked (excluded: 0) |
| Files read | 4 |
| Searches | 2 (`metric`, `reconcil`) |
| Truncated results | 0 |
| Refused requests | 0 |
| Authorized set narrower than the repository | no |

## What this report supports you doing

No mandatory obligation is reported violated.

Supported: `R1`, `R2`, `R3`.

Still unresolved after this run: `R5` (ambiguous), `R6` (insufficient_evidence). A decision on these is not covered by the verdict above.

## Raw output

The unmodified native result is the file listed under **appendix entry 01**; its SHA-256 is `sha256:ef6c77c5514fdc3a90c9339093ca529b0851e05ffe051162498499e8189a58d1`. Nothing in this packet was added to it.
