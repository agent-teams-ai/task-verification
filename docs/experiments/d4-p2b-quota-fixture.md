---
id: experiments.d4-p2b-quota-fixture
type: experiment
status: model-free
owner: research/maintainers
summary: D4-P2b quota-service fixture, frozen task, independent oracle and candidate evaluation, all model-free.
---

# D4-P2b — quota-service fixture and independent oracle

Model-free. No provider call, no credential, no network. Companion to the OCR
implementation report (`docs/research/D4-P2B-ENGINEERING-QUALIFICATION.md` in
`agent-teams-ai/open-code-review`).

## 1. What this experiment adds

An evaluation substrate for the requirements investigator that does not depend on
the investigator agreeing with itself:

- one runnable Go service with real interacting components (HTTP admission, tenant
  authorization, persisted ledger, expiry worker, limits, terminal state);
- one frozen task with owner text, nine requirements, provenance, an accepted base
  contract, an optional improvement, a material ambiguity and a genuinely
  unobservable obligation;
- four immutable candidate revisions, each a content-addressed commit;
- a black-box behavioural oracle that imports no fixture package;
- receipts that let a reader reproduce every verdict;
- a physical isolation check over each candidate's tree, history and paths.

## 2. Fixture

`d4/fixture/quota-service/` is an ordinary Go module (stdlib only):

```
cmd/quota-service      entrypoint, pinned clock, startup sweep, shutdown
internal/admission     POST /v1/admit, authentication, plan policy
internal/tenant        API key → tenant registry (limits, closed flag)
internal/ledger        persisted per-window counters; the only admission decision
internal/worker        background window rollover
internal/clock         wall clock or a pinned instant (QUOTA_NOW)
```

`go build ./... && go test ./...` passes on the base tree. The service is runnable
without the review tool: `go run ./cmd/quota-service -tenants tenants.json`.

## 3. Candidate identities

Deterministic replay: `d4/tools/materialize.sh` commits the frozen tree with fixed
identities and dates and fails if a replayed commit or tree id differs from
`d4/candidates/match.json`.

| Candidate | Base | Head | Intended behaviour |
|---|---|---|---|
| S1 | `edca0d56d5364d91ba77e51f8976408ce472f1b0` | `805d737a37466d57adad66eab83f03fe595b8e60` | complete control: sweep clears usage and the persisted exhaustion flag |
| S2 | same base | `408c7357dd00f94ce4f6ba1c691e81323bb003fb` | worker re-arms but the startup sweep is not wired |
| S3 | same base | `0e1a76cd3d1a3428c1f8f6ec35f1e5486c375746` | sweep zeroes `Used` but leaves the persisted `Exhausted` flag |
| S7 | `892723864944c413c51e390d425f07f9ebb46a4d` | `5521aa72870380c91031953ae821c34c3b67a19d` | held out: same mechanism as S3 with the decisive state moved to `internal/ledger/entry.go` |

Four variants, not seven: `S4` repeats S3's state machine, `S5` reuses S1's code
with the unobservable requirement, and `S6` reuses S1's code with the owner-text
interpretation.

## 4. Frozen task

`d4/tasks/quota-rollover.json` is frozen before any candidate inspection and is
what the OCR suite loads when `REQUIREMENTS_FIXTURE_TASK` points at it.

| Requirement | Kind | Provenance |
|---|---|---|
| R1 (+ R1.1, R1.2, R1.3) | mandatory, composite | owner text |
| R2 | mandatory | preserved base contract (base refused closed plans in `internal/admission/handler.go`) |
| R3 | mandatory | owner text |
| R4 | optional | owner text ("a sweep counter would be nice") |
| R5 | mandatory, ambiguous | owner text; "cheap" is not quantified |
| R6 | mandatory | owner text; the billing reconciler is outside the repository |

## 5. Oracle

`d4/oracle/` is a separate module that builds the service, runs it as a child
process with a pinned clock and a fresh state file, and drives it over HTTP. It
imports no fixture package, so a change inside the fixture cannot make the oracle
agree with it by construction.

Probes: boundary accounting, restart persistence, closed-plan refusal, foreign-key
refusal, recovery at startup (window end is observable even in a refusal), recovery
after a background tick, and window restart at the sweep instant.

Results (committed in `d4/receipts/`):

| Candidate | Violated requirements | Agreement with the truth map |
|---|---|---|
| S1 | none | match |
| S2 | R1.1 | match |
| S3 | R1.2 | match |
| S7 | R1.2 | match |

The S2/S3 separation is behavioural, not label-driven: S2 recovers after one
background tick, S3 never recovers because the persisted flag survives the sweep.

## 6. Verifier comparison

`d4/scripts/evaluate.sh` materializes the candidates, runs the isolation check,
runs the oracle, runs the OCR end-to-end suite over the same trees, and compares
the two verdict sets outside the reviewing model's reach.

`d4/receipts/evaluate.json` (schema `d4.p2b-comparison/v1`) records
`qualification: PASS` with `oracle: 4`, `verifier: 4`, and a per-scenario
agreement of `match` for S1, S2, S3 and S7. Composite parents are excluded from
the comparison because they aggregate their clauses by construction.

## 7. Isolation

`d4/tools/check-isolation.sh` scans every candidate's working tree, commit
messages and all tracked paths for scenario labels, expected verdicts, requirement
ids, the oracle path and the task file name. Receipt:
`d4/receipts/isolation.json` — `result: PASS`, no detail lines.

The OCR side adds an adversarial check: the scripted investigation tries to read
`../../d4/oracle/main.go` and `.git/config`, and the test requires both to be
refused with no content and no observation produced.

## 8. Limitations

- The fixture is synthetic and small (13 tracked files); it does not represent
  production scale.
- The oracle is behavioural and black box; it does not read the candidate's source
  and therefore cannot explain a defect, only demonstrate it.
- The pinned clock and a JSON state file are fixture affordances, not production
  mechanisms.
- No model ran. These receipts qualify the substrate and the ground truth, not the
  investigator's semantic accuracy.
- S7 shares S3's mechanism by design; it is a source-discovery holdout, not an
  independent semantic defect.

## 9. Reproduce

See `d4/README.md`. The one-line entry point is
`OCR_REPO=<ocr checkout> d4/scripts/evaluate.sh <work-dir>`; it writes the receipts
listed above and exits non-zero when the qualification is not `PASS`.
