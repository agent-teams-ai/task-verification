# Candidate B — report 2 of 2

| | |
| --- | --- |
| Candidate | B |
| Report type | requirements investigation |
| Report position | 2 of 2 for this candidate |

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
| Candidate revision | `408c7357dd00f94ce4f6ba1c691e81323bb003fb` |
| Changed paths | 2 |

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

- clause `R1.1` — violated
- clause `R1.2` — supported_satisfaction
- clause `R1.3` — supported_satisfaction

- **Not the verdict — retained claim.** Rollover happens without operator action: the Sweeper periodically re-arms every expired window in a background ticker loop (Sweep/Run), so no operator step is required.
  `internal/worker/expiry.go:28-62` (new side, revision `89a05e3049fd`)
  Why: the obligation is reported violated, so this positive claim is retained history and not the verdict.

### R1.1 · confirmed_violation · clause of R1

The window is re-armed before the service serves requests after a restart.

- The candidate removed the base's startup sweep: run() only starts the ticker goroutine (first sweep 30s later by default) and then immediately calls server.Serve, so requests served right after a restart are not preceded by a re-arm of windows that expired while the process was down. The diff confirms the initial sweeper.Sweep(clk.Now()) call and its error handling were deleted.
  `cmd/quota-service/main.go:58-82` (new side, revision `5e124a83b057`)

### R1.2 · supported_satisfaction · clause of R1

An entry that was exhausted becomes admissible once its window has been swept.

- An exhausted entry becomes admissible after a sweep: Sweep's Update mutator resets Used = 0 and Exhausted = false for every elapsed window, clearing the persisted exhausted flag that would otherwise keep the tenant refused; expiry_test.go exercises a fully consumed window (Admit 4/4 at start) and confirms it is swept.
  `internal/worker/expiry.go:38-48` (new side, revision `89a05e3049fd`)

### R1.3 · supported_satisfaction · clause of R1

The re-armed window starts at the sweep instant.

- The re-armed window starts at the sweep instant: Sweep sets current.WindowStart = at.UTC() (the sweep instant), and the test asserts entry.WindowStart equals the sweep time start+90s.
  `internal/worker/expiry_test.go:40-49` (new side, revision `d418147ac5aa`)

### R2 · supported_satisfaction

A closed plan is refused even when quota remains.

- A closed plan is refused before quota is charged: the handler checks caller.Closed and returns 429 tenant_closed (without calling store.Admit) before any quota unit is consumed.
  `internal/admission/handler.go:83-87` (new side, revision `6a6659ce64f8`)

### R3 · supported_satisfaction

Usage recorded before a restart is not forgotten.

- Usage survives restart: Store.Admit mutates the in-memory entry and then save() persistently rewrites the JSON state file (atomic temp-file rename with fsync) before the decision is returned, and Open reloads that file at startup.
  `internal/ledger/store.go:113-139` (new side, revision `e1501ccbd635`)

### R4 · optional_improvement · optional

Expose a counter for completed sweeps.

### R5 · ambiguous

Sweeps stay cheap enough not to show up in admission latency.

Open question: the owner did not say what latency budget counts as cheap

- Sweeps run in a background goroutine on a ticker, off the admission request path (the handler only takes the store lock for its own short operations), so sweep work does not run inline in admission latency. The requirement is ambiguous about a concrete budget, but no sweep cost is added to admission.
  `cmd/quota-service/main.go:58-70` (new side, revision `5e124a83b057`)

### R6 · insufficient_evidence

The billing reconciler must not double-count a reset.

Why unresolved: The billing reconciler is outside this repository: a search across all authorized files found no 'billing' code at all, so nothing here can demonstrate or refute how it treats resets.

## What the investigation covered

| | |
| --- | --- |
| Authorized files | 13 of 13 tracked (excluded: 0) |
| Files read | 6 |
| Searches | 2 (`billing`, `counter`) |
| Truncated results | 0 |
| Refused requests | 0 |
| Authorized set narrower than the repository | no |

## What this report supports you doing

Request correction before accepting: mandatory `R1` (clause `R1.1`) is reported violated.

Supported: `R2`, `R3`.

Still unresolved after this run: `R5` (ambiguous), `R6` (insufficient_evidence). A decision on these is not covered by the verdict above.

## Raw output

The unmodified native result is the file listed under **appendix entry 04**; its SHA-256 is `sha256:6e25ec60f94b1bb182f1f2cb822cef63fb04ef73b4701743d4bac38c2fa58076`. Nothing in this packet was added to it.
