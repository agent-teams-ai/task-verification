# D4-P7 — independent validation, corpus expansion and a frozen BEFORE/AFTER design

OCR SHA: `54ba6ceccd2d7ddb0068e27d9483dfddde3f8941` (P6 `4835028` + the P7 CI fix)
Research SHA: the commit that adds this file (recorded in the plan's P7 row)
Status: `D4_P7_PARTIAL — OFFLINE_READY; PROVIDER_BUDGET_BLOCKED`

The provider workspace budget is still exhausted (USD 10.031942044 / 10.00, `reset_interval: null`,
`resets_at: null`), so no AFTER run exists. This report does not claim that the P6 prompt
improvement works. What it does claim is narrower and testable later: the corpus was validated and
repaired, the decisive P5 failure was reproduced with executable checks, a held-back analog case now
has frozen independent truth, and the comparison is frozen down to the requests, tokens, output caps,
model and endpoint it would run with.

## 1. Synchronisation and verification

| Item | Expected | Observed |
| --- | --- | --- |
| OCR P6 head | `48350281a84c…` | `48350281a84c390607e16157401f562033565f96` (worktree `D:/Project/_d4p1/ocr`, branch `d4-p6`) |
| Research P6 head | `8409e5693b1d…` | `8409e5693b1d96d47e23f27bb35a90b649b87006`, equal to `origin/exp/d4-requirements-investigator` |
| OCR P5 baseline | `e9aff150…` | present, untouched; `research/d4-p2a-source-lifecycle-scale` still at `e9aff15`, clean |
| PR #15 | Open, draft, unmerged | `OPEN`, `isDraft: true`, head `exp/d4-requirements-investigator`, `MERGEABLE` |
| Worktrees | no rewrite | `ocr` (d4-p6), `p1` (`c38a6be`), `p2a` (`e9aff15`); frozen P5/P6 evidence untouched |

**A real regression was found at the P6 head.** Managed OCR CI run
[46313375010](https://github.com/agent-teams-ai/open-code-review/actions/runs/46313375010) **failed**:
the P6 file split left `import ()` in `internal/requirementstask/tools_util.go`, `gofmt -s` rewrites
it, and `make check` + `git diff --exit-code` therefore failed on an otherwise clean tree. P6 had
been reported as qualified. Fixed in `54ba6ce` (one empty block removed, no behaviour change); Managed OCR CI
run [46315705087](https://github.com/agent-teams-ai/open-code-review/actions/runs/46315705087) then passed on that head.

Also corrected by this phase's independent checks: the P6 corpus registry was **not** a validated
corpus (see §2), and the P5 reconciliation gap is now explained (§5, prior liabilities).

## 2. Corpus — independent validation of `d4/corpus/registry.json`

The registry as P6 left it could not support the claim of "4 qualified cases": every entry carried
`"owner_task_hash": "sha256:pending"`, commits were abbreviated (`f69e348a`, `3439b317`), and no case
recorded an oracle path, an executable verification command, a frozen execution, an authorized
context scope or an exclusion rule. It also merged candidates and runs. It was replaced by
`d4.corpus/v2` and a validator, `d4/corpus/validate.mjs`, which recomputes each task digest from the
task file, refuses an abbreviated commit id, refuses a qualified case without independent oracle
evidence naming the revision it decided, refuses the same candidate+task pair twice, and recomputes
the published counts. It passes:

```
corpus ok: 7 qualified, 0 candidate, 3 correct controls, 4 incomplete, 4 real-project, 3 fixture
```

| Case | Revisions | Truth | Independent oracle (revalidated in P7) |
| --- | --- | --- | --- |
| `fixture-quota-s1-correct-control` | `edca0d5`→`805d737` | complete | black-box HTTP oracle: `violated []` |
| `fixture-quota-s2-missing-startup-rearm` | `edca0d5`→`408c735` | incomplete | oracle: `violated [R1.1]`; the fixture's own `go test ./...` is green |
| `fixture-quota-s3-cross-component-unchanged-file` | `edca0d5`→`0e1a76c` | incomplete | oracle: `violated [R1.2]`; decisive file unchanged; own checks green |
| `review-router-good-head-460ddc95` | `f69e348a`→`460ddc95` | correct | owner test 14/14 at the head |
| `review-router-omit-3439b317` | `f69e348a`→`3439b317` | incomplete | owner test 13/14 with the frozen oracle supplied |
| `review-router-good-head-755a6443` | `80c63cdb`→`755a6443` | correct | owner tests 108/108 |
| `review-router-omit-span-coverage-06941586` | `80c63cdb`→`06941586` | incomplete | owner tests 105/108, 3 failing |

Distinctions the registry now enforces:

- **Cases** are distinct task/candidate pairs: 7. **Executions** are runs of a case under a
  condition: 6 Requirements runs plus comparator runs. **Historical attempts** are recorded on the
  case they belong to and are not counted: `RR-good-C` attempt 1 (`intent_not_declared`),
  `RR-omit-C` (provider 403), the P3 supplied-requirement fixtures (same three candidates, different
  condition), and `RO-omit` (ordinary-review comparator, not a Requirements case).
- Two of the seven are the *same* omission mechanism as P5 and were not counted twice: `RB-S3` and
  `RC-S3` are one case under two access conditions.
- Nothing was downgraded: every previously registered case survived validation. Two new pairs were
  added, taking the count from 4 to 7; that is the small batch the phase allowed, not the 20–30 target.

**Coverage added:** correct controls 3, incomplete 4, real-project 4, passing-but-misleading checks
3 (S2, S3, held-back omission), output/artifact contracts 2 (different properties), one optional
suggestion that must not become a violation. **Still missing:** multi-component requirements beyond
one defect, ambiguity that must be surfaced as a question, unavailable evidence, lifecycle/truncation
properties, detailed non-terse tasks. `agent-teams-orchestrator` and `universal-agent-plugins` were
screened but not registered: the first had no locally pinned revision with an owner-authored
artifact oracle prepared, the second is not in the workspace. Registering either unverified would
have inflated the count, so both are recorded as rejected candidates.

## 3. The decisive real-project failure, revalidated

Independent executable checks (jest, `D:/Project/_d4p1/p5-real/repo`):

| Revision | Command | Result |
| --- | --- | --- |
| `460ddc95` good head | `npx jest __tests__/unit/review-orchestration/lifecycle-verification-invocation.test.ts` | **14 passed** |
| `3439b317` omission + the frozen owner test | same, after copying `d4/p5/oracle/review-router/lifecycle-verification-invocation.test.ts` into the tree | **13 passed, 1 failed**: *malformed history produces a bounded unavailable witness without invalid versions* (line 649) |
| `f69e348a` base | the same owner test | suite cannot run: the module has no exported member `lifecycleVerificationMode`; the behaviour and its API do not exist yet |

**A methodological trap in the P5 evidence, now documented.** The omission commit removes the test
the fix added, so running the omission alone reports *"No tests found, exiting with code 1"* — which
looks like a failure and proves nothing. The real oracle is the frozen copy, supplied by the
evaluator.

**Root cause (source-backed).** The omission reverts exactly one hunk in
`src/review-orchestration/infrastructure/lifecycle-verification-planning.ts`: `priorResolutionFact`
stops normalising `historyCut` and `guardVersion` and passes raw values into the fact that is
serialized into the published verification record (`historyCut: history?.historyCut?.activatedAt ??
'unavailable'`, `guardVersion: String(history?.version ?? 0)`). A malformed cut or a negative/
non-integer version therefore reaches a consumer that parses those fields as a timestamp and an
integer. The owner's test asserts a bounded `unavailable` witness with no invalid version. The
repository's own checks stay green: the base and the omission fail the same 11 pre-existing
environment-related tests, so the omission adds no failure.

**Which hypothesis the frozen record supports.** `RR-omit-B` declared three mandatory obligations
(`d4/p5/receipts` and the local run's `requirements/result.json`):

1. `R1` — a target whose prior history is unavailable must not be skipped; it must be planned and
   reported (`owner_stated`).
2. `R2` — with an unavailable witness, verification must run in report-only mode, never resolve mode
   (`implied`, cited to `plan-revalidation.ts:326-355`).
3. `R3` — targets in `previously_resolved`/`effect_unknown` are still skipped and resolve mode is
   still granted when every witness is qualified (`preserved_contract`).

All three are about **whether to report and in which mode**. None asks what the *reported fact must
contain*. The model therefore derived a plausible obligation set and investigated it correctly; the
failure is **`TASK_INTERPRETATION`**, exactly as P5 labelled it — but now verified rather than
asserted. The alternatives are excluded by the same record: the contract evidence *was* available
(the base declares the fact's field shapes and the consumers parse them), the decisive file *was*
authorized and the neighbouring module was read, and the completion verdict did not contradict any
observation it had made — it never made the observation.

**A provenance defect worth fixing later.** `R3`'s provenance names
`fabd8d2c4cc0d226b91da6e51db0c17a0f58b4ca`, which is a **blob** in that repository, not the base
commit `f69e348a`. The intent gate accepted a base-side citation that is not a base revision. This
did not produce the false completion, but it weakens the claim that "preserved_contract" always
carries a checkable base-side commit. Recorded, not repaired: repairing it would change evidence
behaviour between BEFORE and AFTER.

**Why the missing requirement is mandatory, not speculative.** The owner wrote both the change and
the test that rejects an invalid version; the published record is consumed as a timestamp and an
integer; and the defect is observable without reading the fix (the fact's fields are serialized
verbatim). None of that is evaluator-only reasoning about style.

## 4. The held-back analog case

Selection is deliberately mechanical and recorded in `d4/p7/oracle/heldback-span-coverage.json`:
owner-authored commits that change the content of a user-visible reported artifact, carry an
owner-authored test, and have a terse subject that names the concern but not the required property.
Excluded: `460ddc95` (already the P5 case) and `41c8d65d` (its subject names the exact property, so
it would test recognition rather than generalization). Selected: `755a6443`,
*"fix(review): explain unverified OCR span coverage (#369)"*, owner text
**"Explain unverified OCR span coverage to the user."**

It is the same *class* of requirement — a property of the reported artifact — and a different
property: the summary must disclose that quoted code could not be grounded to a unique span, that
affected findings stay at file level without inline anchors or suggested patches, that a fully
path-covered review is nonetheless `partial` and not all-clear, and it must not leak the internal
flag name. Nothing about `priorResolutionFact`, resolution history or lifecycle verification is
involved, and no wording from this case was added to the P6 prompt.

Truth was frozen and executed **before** any model could see it:

| Revision | Result |
| --- | --- |
| `80c63cdb` base | 2 suites, **106 passed** — nothing in the repository's own checks asks for the explanation |
| `755a6443` control | 2 suites, **108 passed** |
| `06941586` omission (`src` hunks reverted, owner tests kept) | **3 failed, 105 passed** — both new owner tests plus the strengthened existing expectation |

The omission is content-addressed and replayable: `d4/p7/candidates/heldback-omission.patch` applied
to `755a6443` with fixed identity and `2026-11-29T23:30:00 +0000` reproduces `06941586` (verified by
replaying it twice). Neither owner test file is in any authorized inventory.

## 5. Frozen BEFORE/AFTER design and the provider gate

`d4/p7/design.json`. BEFORE is the immutable P5 implementation (`e9aff15` / `a9767fa`) with its
historical measurements. AFTER is `54ba6ce`, whose only behavioural difference from P6 `4835028` is
the four prompt lines in `requirements_intent.md` (the P7 commit removes an empty import block).

Preserved variables: `z-ai/glm-5.3`, reasoning `medium`, service tier `default`, the provider's
responses protocol through the loopback proxy; request allowances 16 fixture / 24 real; 262,144 input
bytes; 8,192 output tokens (Requirements) and 16,384 (ordinary review); the same owner texts,
revisions and authorized scopes (9/13 fixture, 407/446 real); the same rubric and oracle exclusions;
reservations at 3× list as a bound, not a ceiling.

Provider gate, checked by metadata only (`GET /api/v1/key`, no inference):

| Gate | State | Evidence |
| --- | --- | --- |
| Workspace restriction lifted | **FAIL** | budget `7a996e92…`: limit 10, spend **10.031942044**, remaining **−0.031942044**, `reset_interval: null`, `resets_at: null` |
| Key allowance | pass, not authoritative | limit 10, spend 1.838382764, remaining 8.161617236 |
| Credential mechanism | pass | `OPENROUTER_API_KEY` held only by the launcher proxy; the child's environment is scrubbed |
| Model / endpoint | pass | `z-ai/glm-5.3`, responses protocol |
| Prior liabilities | reconciled | key spend rose by 0.009998176 after the P5 tally — the P5 report's unexplained 0.00999819 is this provider-billed spend |
| Frozen finite budget | pass (unused) | 8 runs, 24 requests each, USD 1.10 at the observed effective rate (0.004873/request) |

Bypassing the limit by changing key, account, provider or endpoint was not attempted and is excluded
by the brief. **No paid call was made in P7.**

## 6. BEFORE/AFTER

| Question | BEFORE (measured, P5) | AFTER | Classification |
| --- | --- | --- | --- |
| Real omission falsely accepted? | **Yes** — `RR-omit-B`, 12 req, all three obligations supported | Not executed | Not executed |
| Correct real control accepted? | Yes — `RR-good-C`, 19 req, no false violation | Not executed | Not executed |
| Fixture correct control free of false violations? | Yes — `RB-S1`, 7 req | Not executed | Not executed |
| Output-contract obligation inferred? | **No** — `R1`–`R3` concern reporting and mode, not the fact's values | Not executed | Not executed |
| Decisive source evidence discovered? | No — module read, the 14-line fallback not | Not executed | Not executed |
| Unsupported requirements introduced? | None observed on any case; the failure is a set that is too narrow, not too broad | Not executed | Not executed |
| Requests / tokens / cost | 7–19 req; 40,068–408,773 in, 1,602–10,735 out; USD 0.0128–0.0926 | Not executed | Not executed |
| New production-facing code | baseline `e9aff15` | +4 prompt lines, a 130-line guard, and a behaviour-preserving split (1,733 added / 1,467 deleted owned production lines, 856 added test lines) | Measured (engineering only) |

No row is classified *improved*: there is no AFTER observation, and P5's own data shows why a rerun
cannot be assumed favourable — at 16 requests the same omission produced a more cautious but still
wrong answer, and more budget made the wrong answer more confident. One successful run would be
evidence, not reliability; this phase has neither.

## 7. Engineering qualification

| Check | Result |
| --- | --- |
| Owned 400-line guard | pass — no `internal/requirementstask/**/*.go` or `cmd/opencodereview/requirements*.go` file exceeds 400 physical lines (guard runs as part of `go test`) |
| `go build ./...` | pass |
| `go vet` (owned packages) | pass |
| `gofmt -l` | clean (the P6 violation is fixed in `54ba6ce`) |
| Requirements + CLI tests | pass (`internal/requirementstask` 59.1 s, `cmd/opencodereview` 135.5 s) |
| Race (cgo, MinGW gcc) | pass (57.8 s / 121.6 s) |
| Ordinary OCR packages | `internal/reviewtask`, `internal/llmloop` and `internal/behaviortask` pass. `internal/tool` **fails on this host**: `managed_context_test.go:32` writes a path containing a literal newline (`line\nbreak`), which Windows rejects. **Pre-existing and unrelated** — the identical failure occurs at the untouched P5 baseline `e9aff15`; not caused by P6/P7 and not repaired, because the test exercises a POSIX-only filename. |
| Corpus validation | pass (7 qualified, 0 candidate) |
| P7 design tests | 9/9 pass |
| Secret scan | no provider key, token or credential in any changed file; the registry and design quote only public metadata |
| Shared upstream touchpoints | none added by P6/P7 — the diff `e9aff15..54ba6ce` touches only owned files (27 files, +2,593/−2,144) |
| CI | P6 run 46313375010 **failed**; fix pushed as `54ba6ce`, run [46315705087](https://github.com/agent-teams-ai/open-code-review/actions/runs/46315705087) **passed** |

## 8. Limitations

- No AFTER measurement. The prompt change is **unqualified**: neither retained nor rejected on evidence.
- One run per case would be insufficient anyway; the design declares repeat sampling as a requirement.
- The held-back case's truth is deterministic, but its model-visible difficulty is unmeasured: nobody
  yet knows whether a model can derive a summary-disclosure obligation from that sentence.
- The corpus is 7 cases, not 20–30; the mix still lacks ambiguity, unavailable evidence and
  multi-component requirements.
- The `preserved_contract` gate can accept a blob id as a "base revision" (§3). Not repaired.
- Ordinary review keeps its 16-request allowance; the real omission's comparator at 24 was never run,
  so the review-side comparison remains asymmetric and is disclosed, not fixed.

## 9. Recommendation

**Option 4 — stop further expansion pending provider access, and keep the prompt change unqualified.**
The P6 prompt edit costs four lines and has no measured harm, so there is no evidence to justify
reverting it; there is equally no evidence to justify a new mechanism. The next paid step is exactly
one frozen batch from `d4/p7/design.json` when the workspace allowance is legitimately restored, and
its first requirement is to reproduce the BEFORE measurements on the same inputs before any AFTER
claim. Do not build a deterministic contract-discovery aid on the current evidence: §3 shows the
existing tools exposed the contract and the model never asked about it.

### Handoff for Iliya

> The corpus is now real: seven cases, each with exact revisions, a recomputed task digest, an
> independent oracle and a command that reproduces the truth. Two of them are held back from the P6
> prompt work, so a later run can test generalization instead of recognition. We also found that P6's
> "qualified" CI was actually red, and fixed the one-line cause.
>
> The comparison is frozen but not run: your provider workspace budget is still at $10.03 of $10.00
> and does not reset, so no paid request was made. When that allowance is restored, one batch of eight
> runs at a ceiling of $1.10 will answer whether the four prompt lines actually prevent the
> review-router false completion, with the correct controls scored for new false violations. Until
> then the improvement stays unproven — the honest state, and one rerun will not prove it either.

## 10. Reproduce

```bash
# corpus integrity (recomputes digests, rejects short ids and unverifiable qualified cases)
node d4/corpus/validate.mjs --repo <p5-real/repo> --repo <fixtures/S1> --repo <fixtures/S2> --repo <fixtures/S3>

# frozen design and held-back truth
node --test d4/p7/tests/p7.test.mjs

# fixture truth, independent of the fixture's own tests
cd d4/oracle && go run . -repo <fixtures/S1> -base edca0d56… -head 805d737a… -variant S1 -out /tmp/S1.json

# real omission truth (the frozen oracle must be supplied: the omission deletes its own test)
cd <review-router clone> && git checkout 3439b317 \
  && cp <research>/d4/p5/oracle/review-router/lifecycle-verification-invocation.test.ts \
        __tests__/unit/review-orchestration/ \
  && npx jest __tests__/unit/review-orchestration/lifecycle-verification-invocation.test.ts

# held-back pair
cd <review-router clone> && git checkout 755a6443 \
  && npx jest __tests__/unit/review-orchestration/ocr-review-invocation-adapter.test.ts \
                __tests__/unit/review-orchestration/production-review-projection.test.ts
git checkout 755a6443 && git apply <research>/d4/p7/candidates/heldback-omission.patch
```

Artifacts: `d4/corpus/registry.json`, `d4/corpus/validate.mjs`, `d4/p7/design.json`,
`d4/p7/tasks/review-router-span-coverage-short.json`, `d4/p7/oracle/heldback-span-coverage.json`,
`d4/p7/candidates/heldback-omission.patch`, `d4/p7/tests/p7.test.mjs`, `d4/p7/freeze.sha256`.
