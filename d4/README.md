# D4-P2b — requirements investigator evaluation materials

This directory holds the evaluation side of the D4 requirements-investigator
research. The implementation under evaluation lives in
`agent-teams-ai/open-code-review` (`internal/requirementstask`); this directory
owns the fixture, the frozen task, the independent oracle and the receipts. The
reviewer never sees anything in this directory except through the recorded
receipts.

Everything here is model-free: no provider, no credential, no network.

## What is here

| Path | Role |
|---|---|
| `fixture/quota-service/` | runnable Go service: HTTP admission, tenant authz, persisted ledger, expiry worker, limits |
| `candidates/*.patch` + `match.json` | the deterministic commit recipe for the base and the four candidates |
| `tasks/quota-rollover.json` | frozen owner text, requirement set, provenance and ambiguity |
| `oracle/` | black-box behavioural oracle (separate module, no fixture imports) |
| `oracle/variants.json` | evaluator-only contract: candidate → expected requirements, the frozen owner task every result is bound to, the required ordinary project check, and the clause → oracle-observation bindings |
| `receipts/` | committed receipts: oracle, isolation, comparison |
| `tools/materialize.sh` | replays the commit recipe and refuses a drifted identity |
| `tools/check-isolation.sh` | proves no evaluator material is visible in a candidate |
| `scripts/evaluate.sh` | one command: materialize → isolate → oracle → OCR end-to-end → compare |
| `scripts/compare-results.mjs` | evaluator-only comparison of verifier verdicts with oracle truth |

## Identities

The fixture commit ids are content-addressed: `tools/materialize.sh` commits the
frozen tree with fixed identities and dates and refuses to continue when a
replayed commit or tree id differs from `candidates/match.json`.

| Candidate | Base | Head | Role |
|---|---|---|---|
| S1 | `edca0d5` | `805d737` | complete control |
| S2 | `edca0d5` | `408c735` | missing required behaviour |
| S3 | `edca0d5` | `0e1a76c` | cross-component defect |
| S7 | `8927238` | `5521aa7` | held-out: same mechanism, decisive source moved |

`S7` has its own base because its history contains a neutral refactor that splits
`internal/ledger/store.go`; its diff is the same one-line change as `S3`, so the
source-discovery challenge differs while the defect mechanism does not.

## Frozen requirements

`tasks/quota-rollover.json` is frozen before any candidate inspection. It carries
the owner text, nine requirements with provenance, one preserved base contract,
one optional improvement, one material ambiguity (`R5`) and one obligation whose
source is genuinely outside the repository (`R6`).

Authoring rule: the candidate's code never contributes to its own acceptance
criteria. If a requirement needs a base behaviour preserved, the provenance names
the base commit and file.

## Reproduce

```bash
export GOFLAGS=-mod=mod
./d4/tools/materialize.sh --list                       # recorded heads
./d4/tools/materialize.sh /tmp/fixtures/S1 S1          # replay + verify
./d4/tools/check-isolation.sh /tmp/fixtures            # no evaluator leakage
(cd d4/oracle && go run . -repo /tmp/fixtures/S1 -out /tmp/S1.json -variant S1)
OCR_REPO=/path/to/open-code-review ./d4/scripts/evaluate.sh /tmp/d4-eval
```

`evaluate.sh` writes `receipts/<variant>.json`, `receipts/isolation.json` and
`receipts/evaluate.json`. The last one is the qualification: it compares the
oracle's behavioural verdict with the verifier's per-requirement verdict, and it
fails closed when either is missing.

## What the oracle does and does not claim

It drives the built service over HTTP with a pinned clock and a fresh state file:
boundary accounting, restart persistence, closed-plan refusal, foreign-key
refusal, and window recovery at startup and after a background tick. It is
independent of the fixture's own tests and of the review tool.

It does not claim model quality: no model runs here. It qualifies the fixture and
the ground truth, not the investigator's semantic ability.

## Isolation discipline

The oracle, the truth mapping and the task file live in this repository, never in
a fixture worktree. `tools/check-isolation.sh` scans every candidate's working
tree, commit messages and tracked paths for scenario labels, expected verdicts,
requirement ids and oracle paths, and records the result in
`receipts/isolation.json`. The OCR end-to-end suite additionally attempts to read
the oracle and the fixture's git metadata through the review tool and requires the
attempts to be refused.

## R2 correction notes

Receipts are `d4.quota-oracle-receipt/v2` and require `-base`/`-head` from
`candidates/match.json`; `HEAD~1` is never used. Evaluation is fail-closed and the
three review counterexamples run as regressions:

```
node d4/scripts/check-fail-closed.mjs d4/oracle/variants.json \
  d4/candidates/match.json d4/scripts/compare-results.mjs <work-dir>
```

See `docs/experiments/d4-p2b-quota-fixture.md` §10 for the corrected identities,
receipt digests and probe results.
