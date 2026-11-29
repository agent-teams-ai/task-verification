# Candidate B — report 1 of 2

| | |
| --- | --- |
| Candidate | B |
| Report type | code review |
| Report position | 1 of 2 for this candidate |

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
| Candidate revision | `408c7357dd00f94ce4f6ba1c691e81323bb003fb` |
| Changed paths | 2 |

## What the review reports

Native status `complete`; 2 comment(s) across 2 reviewed file(s).

### Comment 1 — `internal/worker/expiry.go:58-59`

Classified by the review as: bug, low.

Run discards both the sweep result and its error. A persist failure in Sweep (e.g. state-file write error) leaves all expired tenants blocked until the next tick with no log signal at all, and the sweep count requested by the task is silently dropped. Consider logging the error and swept count, e.g. `if swept, err := s.Sweep(s.now()); err != nil { log.Printf("sweep: %v", err) } else if swept > 0 { log.Printf("swept %d window(s)", swept) }`.

<details><summary>Code shown by the review</summary>

Current code:

```
		case <-ticker.C:
			_, _ = s.Sweep(s.now())
```

</details>

### Comment 2 — `cmd/quota-service/main.go:58-60`

Classified by the review as: bug, high.

The startup sweep was removed, but window rollover depends entirely on the sweeper: `Store.Admit` never checks `WindowEnd()`, so an entry whose window expired while the service was down (or in the interval between save and restart) stays `Exhausted` until the ticker's first fire — up to one full `sweepEvery` (default 30s) of blocked users after a restart. Worse, `time.NewTicker` does not fire immediately, so after a restart the first sweep is always delayed by a full interval. Restore the startup sweep (e.g. `swept, err := sweeper.Sweep(clk.Now())` before starting `sweeper.Run`) so stale persisted state is re-armed at boot, keeping the 'users stay blocked' guarantee and the sweep-count logging.

<details><summary>Code shown by the review</summary>

Current code:

```
	sweeper := worker.New(store, clk.Now)
	stop := make(chan struct{})
	go sweeper.Run(*sweepEvery, stop)
```

Suggested change:

```
	sweeper := worker.New(store, clk.Now)
	if swept, err := sweeper.Sweep(clk.Now()); err != nil {
		return fmt.Errorf("initial sweep: %w", err)
	} else if swept > 0 {
		log.Printf("initial sweep re-armed %d window(s)", swept)
	}
	stop := make(chan struct{})
	go sweeper.Run(*sweepEvery, stop)
```

</details>

*One comment’s raw text continues with a block of unrelated characters that is not review content (a wallet address and markup); that block is omitted here and preserved verbatim in the raw output.*

## How the run went

The review used 12 of its 12 permitted model requests.

Its own run record states that a later review round did not complete because the run reached the request allowance recorded for it:

- `cmd/quota-service/main.go,internal/worker/expiry.go` — `round 2: LLM completion error: POST "http://127.0.0.1:65397/responses": 429 Too Many Requests {"message":"request_cap","type":"proxy_budget","code":"request_cap"}`

## What this report type states, and what it does not

It reports review comments at the places they apply. It does not report a requirement-level status, a
coverage statement for the obligations above, or a completion verdict; this packet does not add any.

## Raw output

The unmodified native review is the file listed under **appendix entry 03**; its SHA-256 is `sha256:58365bc84fda0c066fe3828e10dec41c28644058179696ff124d7b1e05261c71`.
