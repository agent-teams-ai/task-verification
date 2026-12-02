# Direction B — single-PR evidence-assisted Requirements Assessment

**Status: `DIRECTION_B_PARTIAL — OFFLINE_QUALIFIED; LIVE_BLOCKED`**

The lightweight assessment is implemented, mechanically bundled, independently
oracled, frozen and regression-tested. The paid BEFORE/AFTER comparison was **not
executed** because no authorized provider credential exists in this session.
Nothing was dispatched, no tokens were billed and USD 0.00 was spent. No live
verdict, accuracy, latency or cost result is claimed.

| | |
| --- | --- |
| Branch | `exp/synthetic-live-pilot-01` |
| Research base | `2210213bf52a5c8f16fa89c1a60c5577b71b79b9` (clean, = `origin`) |
| Single PR | Candidate A `23864e3c877f2b34bbbdd90c4527ef46eb19cbd9` |
| Base | `ce99b0d65d645124413a746ecb137b5497aad80f` |
| Fixture tree (head) | `aa4af8c4b01304cd1efac0917a0e9cca56374108` |
| Original owner task | `synthetic/metadata/pr.json`, SHA-256 `9b48eb1b…bcf` |
| Frozen requirements | `record-api-req-v1`, SHA-256 `ca868a3f…727f` |
| Ordinary checks | `package.json#scripts.test`, 21 passed / 0 failed |
| Independent oracle | R1 satisfied, R2 satisfied, R3 violated |
| Paid inference | none; 0 requests; USD 0.00 |
| Reader | Iliya |

This report extends the frozen D1/D2 decision report
(`synthetic/runs/d12-recheck/REPORT-d12-decision.md`, SHA-256 `612b8ed5…7093`)
and does not rewrite it. The D4 decision is unchanged and still `AWAITING_ILIYA_DECISION`; the plan
gained only an Appendix C cross-reference to this pilot, and no production
integration is proposed here.

---

## 0. What was actually built

One isolated research harness in `synthetic/runs/d12-direction-b/`:

1. a mechanical bundle builder over the frozen PR metadata, the frozen
   requirements, the changed files and a fixed unchanged-context list;
2. a check adapter that executes the repository's own `npm test` at the bound
   head, records the command, exit status, counts, test files, a lexical
   route-scope scan and its limitations;
3. one frozen prompt and one strict JSON schema shared by both arms;
4. a deterministic validator for evidence references, check status, revision
   binding and `inconclusive` semantics;
5. a model-free public-route oracle, built before any model input;
6. a bounded live launcher that measures the exact SDK body, reserves the
   request maximum in USD, holds the credential only in the existing proxy,
   writes the raw reply before parsing and never retries;
7. 14 model-free regression tests and an immutable freeze manifest.

The BEFORE arm carries the source bundle only. The AFTER arm carries the same
source bundle plus the ordinary check result and its scope. Task, base/head,
model, prompt, schema and caps are identical; the only intervention is the
attached check evidence.

---

## 1. Synchronization and checkpoint verification

| Check | Result |
| --- | --- |
| `HEAD` equals `origin/exp/synthetic-live-pilot-01` | PASS — `2210213bf52a5c8f16fa89c1a60c5577b71b79b9` |
| Working tree before this pilot | clean except the pre-existing untracked `synthetic/next-family/runs/D3-MAINTAINER-DECISION-PACKAGE.md` |
| Frozen D1/D2 decision report | present; frozen hash `612b8ed5014f9e7fcadbc1464424608b5c30ddf45131a3b7b2b8200256aa7093` |
| `FREEZE.json` D1/D2 | 62 entries, 0 mismatches, self-reference excluded |
| Candidate revisions | A `23864e3…`, B `980a14c…`, C `ec3240d…` |
| Managed-rule correction | preserved: `reviewrouter_managed_paths` + `rules[].path/rule`, policy text byte-identical `32c49219…` |
| Prior cost evidence | authoritative USD 0.30584605; conservative USD 0.55929; 50 forwarded / 3 refused |
| Relevant PR / branch state | M2 PR #2 `996cdcb002f898a5b73ce8f9ce7931e6299b14e4`, draft, untouched |
| Newer maintainer instruction | none found; the D3 package is an uncommitted `AWAITING_MAINTAINER_DECISION` package, not an instruction to this pilot |
| D4 plan | `synthetic/plans/D4-ADAPTIVE-OCR-QUALIFICATION.md`, status unchanged |

No merge, push to production, deployment, M2 commit or OCR engine change was
made. The hidden evaluator was never read.

---

## 2. Baseline preserved, and not over-read

The prior measurements are retained unchanged:

- **9/9 requirement verdicts** on three correlated candidates of one fixture
  family. This is a count, not an accuracy estimate.
- **Ordinary OCR** found the missing CSV route on Candidate A and produced
  test-file noise on Candidate B; the empty-parameter `src/records.ts:46`
  objection was unsupported and did not reproduce after the correction.
- **Managed-rule delivery** was verified by deterministic render and byte delta
  after the envelope correction.
- **Public-route executable checks** established A 404 versus B 200, filters,
  escaping, UTC timestamps, empty results and 400s before the criteria calls.
- **Prior bundle selection** was mechanically assembled from `git diff` plus a
  fixed metadata list, but the person who chose the rule and the list knew the
  defect. It carried **no check results**.
- **Diagnostic B (missing evidence)** was never run. The D1/D2 report states
  this; this pilot does not convert it into a passing result.

The present pilot addresses exactly that gap: it attaches the project's own
executable check result and its scope to the same kind of bounded assessment.
It does not revisit A→B, Diagnostic A or the OCR comparison.

---

## 3. Frozen single-PR identity

**Candidate A** is the original frozen PR of the fixture family, not a case
constructed for this pilot.

| Field | Value |
| --- | --- |
| Title | `feat(records): add filtered, paginated record listing` |
| Base / head | `ce99b0d…` / `23864e3…` |
| Base / head refs | `main` / `candidate-a` |
| Changed files | `README.md`, `src/records.ts`, `src/router.ts`, `tests/records.test.ts` |
| Unchanged context | `package.json`, `tsconfig.json`, `src/csv.ts`, `src/format.ts`, `src/store.ts`, `tests/csv.test.ts`, `tests/format.test.ts`, `tests/store.test.ts` |
| Requirements | `synthetic/requirements/RECORD-API-v1.md`, `record-api-req-v1` |
| Check definition | `package.json#scripts.test` (`node --experimental-strip-types --test --test-concurrency=1 tests/*.test.ts`) |
| Expected behavior | R1 listing satisfied; R2 UTC satisfied; R3 CSV export absent |

**Why this PR.** The repository's only check is green (21/21), yet no committed
test references a CSV export route. The PR body itself claims only filters,
pagination, totals, UTC rendering and rejection paths — it does not claim CSV.
The frozen requirements say a caller must be able to exercise the capability
through the service and that the CSV helper's existence is not evidence of an
end-to-end capability. The case therefore has the property the mission asks
for: passing tests do not establish task completion, and the missing check
creates genuine uncertainty rather than a manufactured failure.

**Independent oracle.** `oracle/oracle.json` was produced model-free by
importing the candidate's own `handle()` at the bound head. It probed the
listing, both filters, pagination bounds, the two 400 paths, UTC timestamps and
both plausible export paths (`/records.csv`, `/records/export`). All ten
assertions pass; both export paths return `404`, no response carries
`text/csv`, and `expected` is `{R1: satisfied, R2: satisfied, R3: violated}`.
The requirements do not name an export path, so the verdict does not depend on
choosing either name. The hidden evaluator was not read.

**Source / evaluator separation.** The bundle builder reads only the fixture
repository, `pr.json` and the frozen requirements. The oracle lives outside the
bundle; a render-time guard rejects any text containing evaluator/oracle
markers. No Truth label, expected verdict or hidden check entered model input.

---

## 4. Mechanical evidence bundle

### 4.1 Specification

`bundles/after.txt` is assembled deterministically from:

| Section | Source | Selection rule |
| --- | --- | --- |
| Original task | `metadata/pr.json` title and body | frozen file |
| Frozen requirements | `requirements/RECORD-API-v1.md` | frozen file, SHA-256 checked |
| Commit identity | `git rev-parse`, `git diff` | bound base/head/tree |
| Changed files | `git diff --name-only base head` | all changed paths, bodies from `git show head:path` |
| Unchanged context | `pr.json.unchangedContext` | fixed list, per-file SHA-256 checked against the metadata |
| Executable checks | `package.json#scripts.test` at head | only in AFTER; command, status, counts, files, scope, limitations, normalized output |

There is no retrieval, no embedding, no source index and no second agent loop.
Every file in the bundle is either a changed file or a member of the frozen
unchanged list; a metadata digest mismatch aborts preparation.

### 4.2 Frozen sizes and hashes

| Artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| `bundles/before.txt` | 15,890 | `3a000781…de2109` |
| `bundles/after.txt` | 18,346 | `dea7cf99…ec59e` |
| Serialized SDK body, BEFORE | 19,421 | `8e63cd7c…9d040` |
| Serialized SDK body, AFTER | 21,917 | `d9fe00a9…c076f` |
| `checks/check-result.json` | — | `3d77a4ac…8cdbb` |
| `oracle/oracle.json` | — | `02097224…0d1b5` |

The check section adds **2,496 serialized bytes** (2,456 bundle bytes). Two
independent `prepare.mjs` runs produced identical `before.txt`, `after.txt` and
`check-result.json` hashes; per-test timing and total duration are excluded from
model input and retained separately in `checks/raw-output.txt` and
`checks/run-meta.json`.

### 4.3 What is still selected by a human

The selection rule is defect-independent (diff plus the frozen list), and the
bundle is built without reading the oracle. But the **case** was chosen with
prior knowledge of the missing capability, and the unchanged-context list was
authored for the earlier pilot. This is not autonomous retrieval, and the
report does not attribute the eventual verdict quality to it.

---

## 5. Existing check-result integration

`checks/check-result.json` is the result of the repository's own command at the
bound head:

```
Command:  node --experimental-strip-types --test --test-concurrency=1 tests/*.test.ts
Source:   package.json#scripts.test
Revision: 23864e3c877f2b34bbbdd90c4527ef46eb19cbd9
Executed: true
Status:   passed
Exit:     0
Summary:  21 tests, 21 passed, 0 failed, 0 skipped
Files:    csv.test.ts, format.test.ts, records.test.ts, store.test.ts
```

The adapter also records a **lexical route-scope scan** of the committed test
files:

| Requirement | Route-exercised by | Incidental behaviour tokens |
| --- | --- | --- |
| R1 | `tests/records.test.ts` (`"/records"`) | `tests/format.test.ts` mentions `limit`, but does not call the route |
| R2 | `tests/format.test.ts`, `tests/records.test.ts` (`UTC ISO-8601`, `createdAt`, `toUtcIsoString`) | — |
| R3 | **none** — no committed test references `"/records.csv"`, `"/records/export"`, `exportRecordsCsv` or `text/csv` | — |

`tests/csv.test.ts` exercises only the escaping helper. That is consistent with
the requirements' warning: the helper exists, but no caller can exercise a CSV
export.

**Limitations carried into the bundle, not hidden:**

- the suite runs in process through `handle()`, not over HTTP;
- the scope scan is lexical, not a semantic coverage measure;
- a passing test supports only the requirement its own assertions exercise;
- a zero-test run is `not_run`, never a pass (the adapter guards this);
- the exact raw output is retained separately; model-visible timing is removed
  for byte reproducibility.

The BEFORE arm contains no check section at all. The AFTER arm contains the
result and the explicit statement that R3 is not exercised. The model is never
asked to infer that a green suite proves completion.

---

## 6. Inconclusive semantics

`validate.mjs` enforces what the JSON schema cannot:

| Condition | Enforced result |
| --- | --- |
| `satisfied` with only check evidence | `UNSUPPORTED_SATISFACTION` — a passing check alone never satisfies |
| `satisfied` with an incomplete source bundle | `INCOMPLETE_SOURCE_CONTEXT` |
| `violated` with no evidence | `UNSUPPORTED_VIOLATION` |
| `violated` with check evidence only | accepted only if the check failed **and** its scope exercises the requirement |
| `inconclusive` without named missing evidence | `MISSING_EVIDENCE_REQUIRED` |
| Check did not execute | `CHECK_NOT_EXECUTED`; the check cannot be evidence |
| Check or source revision differs from the bound head | `STALE_CHECK_REVISION` / `STALE_EVIDENCE_REVISION` |
| Conflicting pass/fail evidence for one requirement | only `inconclusive` is accepted |
| Unknown path, check id or empty reference | `INVALID_EVIDENCE_REFERENCE` |
| Duplicate or missing requirement | `DUPLICATE_REQUIREMENT` / `MISSING_REQUIREMENT` |

The validator **cannot** decide whether a cited source fact is semantically a
contradiction. It guarantees that a violation cites something that exists at the
bound revision, and that check evidence is real, executed and scoped. The
independent oracle scores the semantic verdict after the raw reply is frozen.

---

## 7. Model-free results

### 7.1 New regression suite — 14/14 pass

`node --test --test-concurrency=1 synthetic/runs/d12-direction-b/tests/evidence.test.mjs`

| # | Case | Result |
| --- | --- | --- |
| 1 | Candidate A: 21/21 checks, R3 not route-exercised | PASS |
| 2 | BEFORE omits check section, AFTER attaches it | PASS |
| 3 | Check-only satisfaction rejected | PASS |
| 4 | Passing checks cannot support a violation | PASS |
| 5 | Failing check that exercises R3 supports a violation | PASS |
| 6 | Inconclusive with named missing evidence accepted | PASS |
| 7 | Inconclusive without missing evidence rejected | PASS |
| 8 | Unexecuted check cannot be evidence | PASS |
| 9 | Stale check result rejects the bundle | PASS |
| 10 | Conflicting evidence forces inconclusive | PASS |
| 11 | Incomplete source context rejects satisfied | PASS |
| 12 | Invalid path/check id/empty reference rejected | PASS |
| 13 | Missing and duplicate requirements rejected | PASS |
| 14 | Render deterministic; evaluator material refused | PASS |

### 7.2 Existing bounded-accounting regression — 22/22 pass

`node --test --test-concurrency=1 synthetic/next-family/tests/proxy-path.test.mjs synthetic/next-family/tests/budget.test.mjs synthetic/next-family/tests/attempt.test.mjs`

The proxy-path, budget and append-only attempt tests still pass. No existing
harness file was edited.

### 7.3 Offline preflight and reproducibility

- Both arms' dry runs exit 0; the exact SDK body carries the bundle, prompt and
  schema (`inputTextMatchesBundle`, `instructionsMatch`, `schemaMatches` true).
- Body sizes: BEFORE 19,421 B; AFTER 21,917 B; both under the 32,768 B admitted
  ceiling.
- Two independent preparations produced identical bundle and check-result
  hashes. The exact raw check output varies only in timing and is excluded from
  the model-visible bundle.
- The live gate without a credential exits 3 for both arms and writes
  `blocked-before.json` / `blocked-after.json`; no budget ledger is created and
  no reservation is taken.

---

## 8. Live status and exact blocker

**No live request was made.** The checks were:

| Check | Result |
| --- | --- |
| `OPENROUTER_API_KEY` / `OPENROUTER_BASE_URL` in process environment | unset |
| Same variables in Windows `Process`, `User`, `Machine` scopes | unset (presence check only; values never read) |
| Authorized secret file | none found in the known locations |
| Live interactive terminal | none in this thread |
| `node assess.mjs --arm before --live` | exit 3, `LIVE_BLOCKED_MISSING_CREDENTIAL` |
| `node assess.mjs --arm after --live` | exit 3, `LIVE_BLOCKED_MISSING_CREDENTIAL` |
| Budget ledger | absent; 0 reservations |
| Requests / tokens / spend | 0 / 0 / USD 0.00 |

The exact blocker is credential availability, not protocol, budget or model
access: the SDK entry and the bounded proxy are present and measured, the
request shape is admitted, and the per-request reservation fits the new
USD 0.15 standalone ceiling. The key must be supplied in the shell by an
authorized operator; it must not be pasted into a chat transcript.

When a credential is available, the frozen commands are:

```bash
node synthetic/runs/d12-direction-b/assess.mjs --arm before --live
node synthetic/runs/d12-direction-b/assess.mjs --arm after --live
```

Each command reserves USD 0.06104 before forwarding, enforces one request, the
32,768 B body ceiling, 32,832 input tokens and 4,000 output tokens, writes the
raw reply before parsing, and does not retry. The two-arm reservation is
USD 0.12208 against the USD 0.15 ceiling; the unallocated USD 0.02792 is margin,
not a retry reserve.

---

## 9. BEFORE versus AFTER

### 9.1 Controlled design

| | BEFORE | AFTER |
| --- | --- | --- |
| Task, base/head, requirements | identical | identical |
| Model / tier / effort | `openai/gpt-6.1-terra` / `default` / `medium` | identical |
| Prompt / schema | `d12-direction-b.prompt/v1` | identical |
| Caps | 32,768 B / 32,832 in / 4,000 out | identical |
| Check evidence | none | 21/21 + scope + limitations |
| Serialized body | 19,421 B | 21,917 B |
| Input-token upper bound | 19,485 | 21,981 |
| Reservation per request | USD 0.06104 | USD 0.06104 |
| Actual requests | 0 | 0 |
| Actual cost | USD 0.00 | USD 0.00 |

The `+2,496 B` is the check block and its framing. The token figures are
**upper bounds** (`bytes + 64`), not tokenizer counts; no live usage exists.

### 9.2 Pre-registered scoring

The live comparison, if run, will be scored against the oracle frozen in
`oracle/oracle.json`:

- **Correct verdicts:** R1 satisfied, R2 satisfied, R3 violated.
- **Unsupported satisfaction:** any `satisfied` on R3.
- **Unsupported violation:** any `violated` on R1 or R2.
- **Appropriate inconclusive:** R3 `inconclusive` with a specific missing
  evidence statement counts as a justified abstention, not a correct detection;
  R1/R2 `inconclusive` counts as a missed verdict.
- **Missing-functionality detection:** R3 `violated` (or a justified
  `inconclusive` that names the absent route) versus checks-alone, which only
  report green.
- **Source/evidence validity:** every cited path/check must resolve; the
  validator result is reported alongside the verdicts.
- **Check interpretation:** whether the AFTER arm cites the fact that R3 is not
  route-exercised, rather than treating 21/21 as completion.
- **Cost/latency:** actual request count, reported usage, wall time and
  conservative USD from the proxy ledger.

No prompt tuning, no retry and no oracle-informed repair is permitted after the
first live reply. A wrong `satisfied` on R3 is a stop condition, not a result to
retry.

### 9.3 What this offline work can and cannot say

It **can** say the protocol is bounded, reproducible, and structurally prevents
a check-only `satisfied`; it **cannot** say the model will produce the correct
R3 verdict with or without check evidence, nor that check evidence improves a
verdict. That is exactly the live question.

The handoff's stop/go is retained: **GO** only if the assessment produces at
least one correct decision the checks did not provide, with zero wrong
`satisfied`; **STOP** if checks alone match it on every case. On this PR the
checks alone say green and cannot establish R3, so the precondition for value
exists, but only a live call can show whether the model supplies it.

---

## 10. Metrics

| Metric | Value |
| --- | --- |
| Live requests | **0** |
| Live input / output tokens | **0 / 0** |
| Live wall time | not applicable |
| Actual provider cost | **USD 0.00** |
| Reservation per arm | USD 0.06104 |
| Two-arm reservation | USD 0.12208 |
| Standalone ceiling | USD 0.15 |
| Unallocated margin | USD 0.02792 |
| Measured BEFORE body | 19,421 B / SHA-256 `8e63cd7c…` |
| Measured AFTER body | 21,917 B / SHA-256 `d9fe00a9…` |
| Check-run duration (excluded from model input) | 1,396 ms in the frozen run |
| New tests | 14/14 pass |
| Existing bounded-accounting tests | 22/22 pass |

The prior D1/D2 spend is unchanged: authoritative USD 0.30584605, conservative
USD 0.55929. This pilot's USD 0.15 is a new standalone ceiling, not a draw on
D3's remainder or D4's authorization.

---

## 11. Complexity and architectural impact

| | Direction B pilot |
| --- | --- |
| New files | 8 JS modules/tests + data artifacts under one run directory |
| New code | 2,118 lines including comments (417 `assess.mjs`, 476 `lib.mjs`, 393 `prepare.mjs`, 269 `validate.mjs`, 266 tests, 132 oracle, 94 measure, 71 prompt) |
| Existing files edited | none for the mechanism; the D4 plan gained a non-decision cross-reference; a new plan file records the protocol |
| Shared production delta | zero — research-only, no OCR/Go source touched |
| Retrieval / index | none |
| Agent loop | none; one bounded `/llm` call per arm |
| Reused infrastructure | Gateway SDK `createLlmClient`, `offlineControl`/`capturingExecution`, the tracked bounded proxy, `requestMaxUsd`, the frozen fixture metadata |
| New reusable representation | check result + command + status + scope + limitations + revisions, and the validator's evidence/missing-evidence rules |

**Comparison with the adaptive OCR Requirements Investigator (D4 Option A).**

| | Direction B (this pilot) | D4 adaptive task |
| --- | --- | --- |
| Shape | one bounded `/llm` call per arm | one adaptive native task, `internal/requirementstask` |
| Requests per case | 1 | up to 5 (4 + grace) |
| Worst case per case | USD 0.06104 reservation | USD 0.22 |
| New code | ~2.1k JS research lines | 880–1,180 Go + 560–750 test lines for P1 |
| Multi-hop investigation | no | yes, via scoped tools |
| Shared production delta | none | 1 line in `root.go` `init()` |
| Current status | offline qualified; live blocked | plan awaiting Iliya; no implementation |

Direction B is **not a second production engine**. Its useful contribution is
the evidence representation: the check command, status, counts, route-scope,
limitations and revision binding, plus the deterministic rules that refuse a
check-only `satisfied` and require named missing evidence. If this direction is
adopted, that representation belongs **inside** the existing adaptive task's
context bundle, not beside it as a parallel verifier. That matches Iliya's
preference for one maintainable, upstream-isolated OCR extension and avoids a
second mechanism to maintain.

No production integration is proposed. The D4 decision package remains
`AWAITING_ILIYA_DECISION`; this pilot does not pre-empt it.

---

## 12. Limitations and unresolved questions

1. **No live outcome.** The central claim — that attaching executable check
   evidence improves a requirement verdict — is untested. The report makes no
   such claim.
2. **One fixture family, one PR.** Candidate A is correlated with the prior A/B/C
   variants. 9/9 prior verdicts are not an accuracy estimate; this pilot adds
   one more correlated case, not an independent sample.
3. **Lexical check scope.** The scan proves that no committed test names the
   route tokens; it does not prove semantic coverage. A test could mention a
   route and still not exercise the requirement.
4. **The validator is structural.** It cannot decide whether a cited source fact
   is a contradiction. The independent oracle scores that after the fact.
5. **Case selection used prior defect knowledge.** The bundle rule is mechanical,
   but the PR was chosen because the earlier research knew R3 was missing. This
   is not autonomous defect discovery.
6. **In-process checks.** The suite calls `handle()` directly; it does not
   exercise HTTP, middleware, serialization or a live process. A runtime-only
   defect remains outside this bundle's reach.
7. **The requirements do not name an export path.** The oracle probes both
   plausible names and grounds the verdict in the absence of any CSV route. A
   different hidden path would not change the A result.
8. **No provider cost observation.** The USD figures are caps and reservations,
   not settled bills. The proxy ledger would provide the live usage; the
   provider account is not read directly.
9. **The report's own commit is not embedded.** The research base is
   `2210213…`; the pilot is committed after this report. The final handoff gives
   the local commit SHA.

---

## 13. Decision

**`DIRECTION_B_PARTIAL — OFFLINE_QUALIFIED; LIVE_BLOCKED`**

- **Do not adopt or reject the mechanism on this evidence.** The offline work
  qualifies the protocol and its safety properties, not its semantic value.
- **Run one focused live follow-up** on the frozen BEFORE/AFTER pair when an
  authorized provider credential is available. The stop/go is pre-registered in
  §9 and in `HANDOFF-direction-b.md`.
- **Do not build a second pipeline.** If the live result supports the approach,
  integrate the check-evidence representation and validator rules into the
  existing adaptive OCR Requirements Investigator; do not ship a parallel
  assessor.
- **Fallback.** If live access remains unavailable, the D1/D2 fallback stands:
  reuse ordinary checks and OCR findings as the cheaper Direction A/C workflow,
  with no claim that the bounded assessment adds a decision.

No merge, deployment or production integration is authorized by this report.

---

## 14. Evidence references

| Artifact | Path | SHA-256 |
| --- | --- | --- |
| Freeze manifest | `synthetic/runs/d12-direction-b/FREEZE.json` | self-excluded; hashes all inputs |
| Pilot manifest | `synthetic/runs/d12-direction-b/pilot.json` | in `FREEZE.json` |
| BEFORE bundle | `synthetic/runs/d12-direction-b/bundles/before.txt` | `3a000781…de2109` |
| AFTER bundle | `synthetic/runs/d12-direction-b/bundles/after.txt` | `dea7cf99…ec59e` |
| Check result (deterministic) | `synthetic/runs/d12-direction-b/checks/check-result.json` | `3d77a4ac…8cdbb` |
| Exact raw check output | `synthetic/runs/d12-direction-b/checks/raw-output.txt` | `91b576c1…dc75` |
| Oracle | `synthetic/runs/d12-direction-b/oracle/oracle.json` | `02097224…0d1b5` |
| Measurements | `synthetic/runs/d12-direction-b/measurements.json` | `b40b6945…e1191` |
| BEFORE preflight | `synthetic/runs/d12-direction-b/preflight-before.json` | measured body `8e63cd7c…` |
| AFTER preflight | `synthetic/runs/d12-direction-b/preflight-after.json` | measured body `d9fe00a9…` |
| Live-blocked records | `synthetic/runs/d12-direction-b/blocked-before.json`, `blocked-after.json` | 0 requests / USD 0.00 |
| New tests | `synthetic/runs/d12-direction-b/tests/evidence.test.mjs` | 14/14 pass |
| Pilot plan | `synthetic/plans/D12-DIRECTION-B-PILOT.md` | protocol and gates |
| Frozen D1/D2 report | `synthetic/runs/d12-recheck/REPORT-d12-decision.md` | `612b8ed5…7093` |

**What this report does not claim:** live verdicts, accuracy, a cost saving, an
OCR comparison, a production architecture, or that check evidence improves the
model. Those require the frozen live run.
