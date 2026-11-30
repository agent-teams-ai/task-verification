# D4-P8 — provenance integrity, frozen evaluation readiness and controlled continuation

**Status: `D4_P8_PARTIAL — PROVENANCE_FIXED; LIVE_BUDGET_BLOCKED`**

P8 repaired the one integrity defect P7 left open, proved the repair against Git's own objects,
revalidated the seven-case corpus and the frozen comparison, and did not send a single inference
request. The measured AFTER result still does not exist, so nothing here is a statement about
model quality.

| Item | Value |
| --- | --- |
| OCR tip (P8 commit) | [`f504f01`](https://github.com/agent-teams-ai/open-code-review/commit/f504f018ab842dc919ae3091650d4a924dc6f84c) |
| OCR measured AFTER (unchanged) | `54ba6ceccd2d7ddb0068e27d9483dfde3f8941` |
| OCR measured BEFORE (unchanged) | `e9aff150b70743142d742060932d3c15460f5e01` |
| Research tip | `52334fe` + the P8 commit that adds `d4/p8/` and this report |
| Active plan | [`D4-ADAPTIVE-OCR-QUALIFICATION.md`](../../synthetic/plans/D4-ADAPTIVE-OCR-QUALIFICATION.md) |
| Pull request | [#15](https://github.com/agent-teams-ai/open-code-review/pull/15) — still **Draft**, still unmerged |
| Provider workspace | still exhausted, `resets_at: null`; not re-auditable in this session (see §7) |
| Paid inference in P8 | **none** |

---

## 1. What was verified before anything was changed

| Check | Result |
| --- | --- |
| OCR local and remote at the P7 correction | `54ba6ceccd2d7ddb0068e27d9483dfde3f8941`, clean worktree, `origin/exp/d4-requirements-investigator` equal |
| Research local and remote at the P7 checkpoint | `52334fe372e801a74e52069ea3ca210d20ced9df`, clean worktree |
| Registry commit | `e524051` present in the history |
| Draft PR #15 | `OPEN`, `isDraft: true`, `mergeable: MERGEABLE`, `mergedAt: null`, head `54ba6ce` |
| P7 CI | run `46315705087` at `54ba6ce`: **success** |
| Frozen design | `d4/p7/design.json`, sha256 `079c7b53…`, matches `d4/p7/freeze.sha256` |
| Frozen evidence | `d4/p7/oracle/`, `d4/p7/tasks/`, `d4/p7/candidates/` unchanged; `freeze.sha256` verified |
| Provider limitation | unchanged (see §7) |

No force-push, no rewrite, no merge. P5 and P6 ancestry is intact: `e9aff15` is an ancestor of
`54ba6ce`, and `54ba6ce` is an ancestor of the P8 commit.

---

## 2. The historical provenance defect

### 2.1 What it was

A `preserved_contract` obligation cites the base behaviour it must not break. The citation was
rendered as:

```
base revision <sha> at <path> lines <a>-<b>, observed as <obs>
```

`<sha>` was `Observation.Revision`, which is the object id of the path at that commit — a **blob**.
The revision, `Identity.Base`, appeared nowhere. So the record named a content object while claiming
a revision, and named no revision at all.

### 2.2 Why the code accepted it

- `Requirement.Provenance` was free text. Nothing parsed it; nothing checked an object type.
- `Observation` carried side, path, blob, range and content hash — but not the commit.
- `Finding.Validate` compared a model-supplied `draft.Revision` to `observation.Revision`. Both are
  blobs, so the comparison was consistent and silent about what a "revision" is.
- `blobSHA` (`git rev-parse <commit>:<path>`) returns whatever object sits at that path. For a normal
  file that is a blob; for a gitlink it is a commit; for a subtree it is a tree. Nothing distinguished
  them, because `git cat-file -t` was never called anywhere in the package.

### 2.3 How large it was

Every frozen P5 result document was scanned: **9 of 9** `preserved_contract` citations name a blob,
**0** name a commit.

The decisive example is the real omission:

```
RR-omit-B  R3  cited fabd8d2c4cc0d226b91da6e51db0c17a0f58b4ca  →  git cat-file -t: blob
                                              candidate base: f69e348a02984e3a1c3c7ac401a04c737065445b
```

### 2.4 Blast radius: metadata, not verdicts

This is the part that matters for the research, and it comes out in favour of the earlier phase:

- A requirement's status is decided from **accepted findings**. A finding is bound to the candidate
  digest, the path, the side and the revision map by `Validate` and re-checked by `CheckApplicable`.
  The provenance string is written at declaration time and is never read by a decision path.
- In `RR-omit-B`, `R3` was decided from two **head-side** findings
  (`find-828ed8ab39cf77cfd101`, `find-a3a9c3153b15b57de2fb`, `side: new`). The base-side citation
  explains why the obligation exists; it did not decide the verdict.
- P7's classification of the P5 failure as `TASK_INTERPRETATION` therefore stands unchanged: the run
  declared obligations about *whether* and *in which mode* to report, not about what the reported
  fact must carry.

What was genuinely damaged:

- the citation could not be resolved to the candidate it claims to be evidence about;
- the base commit was recoverable only from the result's `candidate` block, never from the citation;
- a consumer trusting the label would attribute content to a revision on the strength of a content id;
- an observation recorded no commit, so identical content at two commits was indistinguishable.

**The frozen P5 documents were not rewritten.** The defect is recorded, the correction is published
separately, and the historical citation stays exactly as the run produced it.

---

## 3. The correction

Commit [`f504f01`](https://github.com/agent-teams-ai/open-code-review/commit/f504f018ab842dc919ae3091650d4a924dc6f84c),
`internal/requirementstask/` only:

| Change | Effect |
| --- | --- |
| `Observation.Commit` (new) | an observation names the pinned commit it was read from, and the observation id covers it |
| `Finding.Commit` (new, `omitempty`) | a stored finding names its revision and its bytes separately |
| `provenance_identity.go` (new, 154 lines) | the gate below, plus `ErrSourceUnavailable` / `ErrSourceMisattributed` |
| `derive_provenance.go` | the citation is verified, then rendered as `base commit <c> at <path> lines a-b, blob <b>, observed as <obs>` |
| `findings.go` | `Validate` and `CheckApplicable` reject an observation or finding bound to the wrong commit |
| `git.go` | `gitObjectType` via `git cat-file -t` |
| `evidence.go`, `tools_observe.go`, `derive_declare.go`, `tools_executor.go` | commit recorded at read time; `ctx` threaded to the declaration |

The gate, in order, failing closed at each step:

1. the side must map to the pinned commit (`Identity.Base` for `old`, `Identity.Head` for `new`);
2. that commit object must be a **commit** (`git cat-file -t`);
3. the path must resolve to the **cited** object at that commit;
4. the cited object must be a **blob**;
5. the observation id must still match its own identity payload.

Three outcomes are kept distinct, because conflating them is how a broken citation would come to look
like an absent file:

- `ErrSourceUnavailable` — the path has no source at the pinned revision (missing evidence);
- `ErrSourceMisattributed` — the citation, side, object or object type does not belong to the candidate;
- a raw Git error — the read failed, so nothing is concluded about the source.

### 3.1 Regressions (all passing)

`internal/requirementstask/provenance_identity_test.go`, 9 tests / 12 subtests, against real Git
objects:

correct base citation ✓ · correct head citation ✓ · blob supplied as the revision ✗ · candidate
pinned to a blob id ✗ ("a blob, not a commit") · candidate pinned to a tree id ✗ ("a tree, not a
commit") · unrelated commit ✗ · correct commit with another path's object ✗ · prefix-related path
(`src/a.go` vs `src/a.go2`) ✗ · wrong side ✗ · pinned commit absent ✗ (execution failure, not
"absent") · corrupt object ✗ (unreadable) · another run's observation ✗ · spaced, double-spaced,
single-quoted and non-ASCII paths ✓ · deleted source ✓ at base and ✗ absent at head · a stored finding
rebound to the other side ✗ stale.

One platform note: a tab or a double quote cannot exist in a path here — Windows rejects both at the
filesystem and Git itself refuses a control character — so those two documented tolerances are not
exercised on this host. Every other unusual-path case is.

---

## 4. Comparability was preserved, not redefined

Option A was taken: the frozen BEFORE/AFTER revisions stand, and the correction lives after them.

| Condition | Revision | State |
| --- | --- | --- |
| BEFORE | `e9aff15` | frozen P5 measurements, untouched |
| AFTER | `54ba6ce` | prompt `+4 lines` only; **not executed** |
| P8 correction | `f504f01` | separate commit, **excluded from the measured condition** |

Evidence that the exclusion is real, not asserted:

- the design's prompt file (`requirements_intent.md`) is **byte-identical** between `54ba6ce` and
  `f504f01`, so the P8 commit cannot change what the model is told;
- `e9aff15 → 54ba6ce` on that file is exactly `4 insertions(+)`, and the P6 guidance is still present
  at the tip;
- `d4/p8/experiment-integrity.json` records that a future AFTER run is launched from `54ba6ce`, never
  from the branch tip.

The design file itself was not modified; its sha256 still matches the P7 freeze manifest.

The model-visible input was re-checked: the held-back task file contains the owner's one sentence and
a note about what is deliberately absent, the evaluator truth lives only in `d4/p7/oracle/`, and oracle
tests are in the registry's exclusion list for every case. No leak found.

---

## 5. Corpus revalidation

Counts recomputed from `d4/corpus/registry.json` and re-derived by `d4/corpus/validate.mjs`:

```
corpus ok: 7 qualified, 0 candidate, 3 correct controls, 4 incomplete, 4 real-project, 3 fixture
```

Commit objects verified for every case (`--repo` against the review-router clone and the three quota
fixtures). Task digests are recomputed by the validator, not trusted from the file.

The independent oracles were **re-executed**, not quoted:

| Case | Command | Observed now |
| --- | --- | --- |
| `review-router-good-head-755a6443` (held-back control) | `npx jest ocr-review-invocation-adapter production-review-projection` | **108 passed / 108** |
| `review-router-omit-span-coverage-06941586` (held-back omission) | same two suites | **3 failed / 105 passed / 108** |

This reproduces the P7 numbers exactly and confirms the two suites are the only ones that change
between the held-back pair.

Preserved P5 facts, unchanged: correct head `460ddc95` 14/14; omission `3439b317` 13/14 **only when
the frozen owner oracle is supplied** (the omission deletes its own test, so running it alone yields
"no tests found", which is not a pass); held-back base `80c63cdb` 106/106. Ordinary repository checks
and independent oracle checks remain different things and are not merged.

**No case was added.** The seven stand because each already had an owner-authored oracle. A case with
a schema-valid record but no independent truth would have lowered the corpus, not grown it, and this
phase had no economic way to establish a new oracle under the access block. The goal of 20–30 cases
remains open and is stated as a limitation, not met by re-running existing ones.

---

## 6. Engineering verification

| Check | Result |
| --- | --- |
| `go build ./...` | pass |
| `go vet ./...` | pass |
| `gofmt -s -l internal cmd` | clean |
| 400-line owned Go files | max owned file 384 lines (`semantics.go`); new files 154 and 352 |
| Owned-file size guard (`TestOwnedGoFileSizeGuard*`) | 6/6 pass, including the current tree |
| `internal/requirementstask` | pass (44.7 s) |
| `internal/llmloop` | pass |
| `cmd/opencodereview` | pass (85.6 s) |
| `-race`, `CGO_ENABLED=1` | pass (69.6 s) |
| Native Requirements E2E (`TestP2B*`, frozen P2b inputs) | **9/9 pass** |
| Derived-intent E2E (`TestD6`) | pass |
| `internal/tool` | **fails** — `TestManagedContextTools`, the pre-existing Windows newline-filename failure documented in P7; identical at `e9aff15` |
| Corpus validator | pass |
| P7 research tests (`d4/p7/tests/p7.test.mjs`) | 9/9 pass |
| CI at `f504f01` | run `46473171543` (`verify`) **pass**, 3m44s |
| Secret scan of changed files | clean |

The P2b E2E cases are exit-gated on `REQUIREMENTS_FIXTURE_ROOT` + `REQUIREMENTS_FIXTURE_MANIFEST` +
`REQUIREMENTS_FIXTURE_TASK`. Without them they skip silently; with the P5 task file they fail on a
shape mismatch that has nothing to do with the engine. They are reported as **passing only because
they were executed with `d4/candidates/match.json` and `d4/tasks/quota-rollover.json`** — the run
above. A skipped suite is not a passing suite.

---

## 7. Provider gate

The workspace restriction was **not re-audited**, and this is a limitation rather than a result:

- `OPENROUTER_API_KEY` is not present in this session's environment; the P5/P7 launcher held it and
  scrubbed the child;
- no account-status script exists anywhere in the workspace;
- there is no public, credential-free way to read the workspace budget.

The last authoritative reading therefore stands: workspace `USD 10.031942044 / 10.00`,
`reset_interval: null`, `resets_at: null`, key-remaining `USD 8.16` not authoritative. It is treated
as **still blocking**. No inference request was sent, no key, account, provider or endpoint was
changed, no batch was created, and no retry was attempted. If the owner has raised the budget, the
P7 gate table must be re-run before anything is dispatched.

---

## 8. Experiment outcome

**Not executed.** No AFTER run, no request, no token, no cost. Nothing in this report is evidence
about model quality, and no improvement is claimed. `d4/p7/design.json` remains the frozen plan: 8
runs, USD 1.10 reservation, the same model, reasoning effort, allowances and rubric.

---

## 9. Files changed and upstream impact

OCR (`f504f01`, `internal/requirementstask/` only, no shared package): 8 files modified
(+76/−24), 2 files added (154 production lines, 352 test lines).

Research: `d4/p8/provenance-audit.json`, `d4/p8/experiment-integrity.json`, `d4/p8/freeze.sha256`,
this report, and the plan row/section.

Upstream isolation holds: no file outside `internal/requirementstask/` and `cmd/opencodereview`
test fixtures was touched, and no upstream `internal/tool`, `internal/llm` or `internal/session`
code changed.

---

## 10. Remaining limitations

1. **The scientific question is still unmeasured.** The P6 prompt change has no AFTER result.
2. **The provider gate could not be re-read here.** Treat it as blocking until someone with the
   credential re-runs `GET /api/v1/key` and the workspace budget check.
3. **Corpus size is 7, not 20–30.** Coverage gaps: ambiguity, unavailable evidence, multi-component
   real tasks, detailed (non-short) owner tasks.
4. **Two path classes are untestable on Windows** (tab, double quote), so those tolerances rest on
   review rather than execution.
5. **`internal/tool` has one pre-existing Windows failure**, identical at the BEFORE baseline and not
   caused by this work; it is not repaired here.
6. **P8's gate is deterministic only.** It proves attribution, not that a cited obligation is the
   right obligation. It cannot make the P5 failure disappear.
7. **One P2b-adjacent risk remains recorded, not fixed:** the fixture E2E cases skip unless three
   environment variables are supplied, so a plain `go test ./...` under-reports them.

---

## 11. Next milestone

**One decision, in order:**

1. **Owner: restore or confirm the workspace budget.** Until then nothing paid runs, and no amount of
   offline work can substitute for the measurement.
2. **Then: run the frozen batch exactly as designed** — reproduce the BEFORE measurements on the same
   inputs first, then the AFTER — and repeat-sample before calling any difference an effect.
3. **Do not add a contract-discovery mechanism** on current evidence. The P5 file was found in 8–12
   reads; the missing thing was the question, not the navigation.
4. **Grow the corpus only through independently oracle-backed cases**, preferring real-project
   diversity and correct controls. Ambiguity and unavailable-evidence cases are the largest gaps.

---

## 12. Discord-ready message for Iliya

> D4-P8 done, offline. `D4_P8_PARTIAL — PROVENANCE_FIXED; LIVE_BUDGET_BLOCKED`.
>
> The P7 provenance defect was real and systematic: all 9 frozen `preserved_contract` citations named
> a **blob** as the "base revision" and none named the commit. Fixed in OCR `f504f01` — a citation is
> now checked against Git's objects (commit type, path-at-commit, blob type, pinned side) and fails
> closed. Verdicts were never affected: statuses come from accepted findings, not from that string.
>
> Corpus revalidated at 7 qualified cases with oracles **re-executed**: held-back control 108/108,
> omission 3 failed/105 passed. Frozen comparison untouched — AFTER is still `54ba6ce`, and the fix
> is a separate commit excluded from it.
>
> No paid call: the workspace budget still can't be re-read from here (no credential in this session),
> so it stays blocking. Nothing is claimed about model quality.
>
> Next: you restore the budget, then I run the frozen 8-run batch — BEFORE reproduced first, no
> single-run claims. PR #15 still Draft, still unmerged.
