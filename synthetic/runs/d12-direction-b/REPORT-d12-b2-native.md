# D12-B2 — Evidence-assisted Requirements Assessment in the native OCR investigator

**Status: `D12_B2_PARTIAL — IMPLEMENTED; LIVE_ACCESS_BLOCKED`**

The Direction B evidence representation is now implemented inside the existing
adaptive Requirements investigator, behind its experimental command. Deterministic
verification passes. **No model ran**: the only reachable Sub2API endpoint still
refuses the authenticated model-list request with `403 INSUFFICIENT_BALANCE`, so
there is no live verdict, no accuracy estimate, no token count and no settled
cost. This report does not convert model-free tests into product evidence.

| | |
| --- | --- |
| Research branch | `exp/synthetic-live-pilot-01` @ `4577005` (`a3484f6` + this report) |
| OCR repository | `agent-teams-ai/open-code-review` |
| OCR branch | `exp/d12-b2-evidence-assisted` (new; PR #15 not modified) |
| OCR base | `exp/d4-requirements-investigator` @ `f504f018ab842dc919ae3091650d4a924dc6f84c` |
| OCR implementation | `452c0a1` — check evidence, sufficiency rules, bounded mode |
| OCR tests + doc | `8781655` — deterministic cases, native equivalence, research note |
| Draft PR #15 | unchanged, Draft, unmerged, still `f504f018` |
| D4 plan | `AWAITING_ILIYA_DECISION` — unchanged |
| Ordinary `ocr review` | untouched |
| Paid inference | **none**; 0 requests, 0 tokens, USD 0.00 |
| Reader | Iliya |

---

## 1. Authority and synchronization

| Check | Result |
| --- | --- |
| Research HEAD before this phase | `a3484f6ac8355a3d396ce1742cf7986b0ec83895` (= `origin/exp/synthetic-live-pilot-01`) |
| Newest PR #15 maintainer comment | 2026-11-29T14:19Z, P3-P0 loopback transport — nothing newer |
| Newest PR #15 commit | `f504f018`, 2026-11-30T17:24Z (provenance citation) |
| D4 decision status | `AWAITING_ILIYA_DECISION` in `synthetic/plans/D4-ADAPTIVE-OCR-QUALIFICATION.md` |
| OCR `main` | `5da4f4f`, untouched |
| D3 maintainer package | still untracked and excluded, as before |

Because the D4 architecture decision is still open, the implementation does not
modify the investigator branch or its Draft PR. It is a separate branch on top of
`f504f018`, reviewable on its own, and `main` is untouched.

---

## 2. Architecture reuse map

| Element named in the mission | Reused native surface | New code |
| --- | --- | --- |
| Native model loop | `internal/llmloop.Runner`, `Task`, `Grace`, compression | none |
| Evidence and observation structures | `Observation`, `ObservationLog`, `ObservationID` | `CheckEvidence` beside them, not replacing them |
| Source-provider authorization | `Inventory`, `gate`, `internal/tool` providers | none |
| Requirement provenance | `Requirement`, `IntentRecord`, `freezeIntent`, declare-intent versions | none |
| Intent declaration | `ToolIntent`, `derive_*`, short-owner-task path | unchanged |
| Native finding storage | `Finding`, `FindingStore`, run ids, `ListRun` | `EvidenceKind`, `CheckID`, `CheckDigest`, `CheckStatus` |
| Executable-check infrastructure | **none existed in the package** | `CheckEvidence`, `CheckSet`, admission, rendering |
| Bounded request admission | `Request.MaxRequests`, `budgetClient` | `Bounded` mode, submission-only tools |
| Final verdict representation | `RequirementStatus`, `finalizeStatuses`, `decisionText` | contradiction precedence |

No second model loop, retrieval engine, agent hierarchy, orchestration layer or
framework was added. `go.mod` and `go.sum` are unchanged.

### 2.1 Size

Owned handwritten Go files, all within the 400-line guard:

| File | Lines | Kind |
| --- | ---: | --- |
| `checks.go` | 144 | new — types and status/coverage vocabulary |
| `checks_admission.go` | 302 | new — admission, digest, claim rules |
| `checks_findings.go` | 155 | new — check-cited findings, conflicts |
| `checks_render.go` | 138 | new — deterministic rendering, bounded bundle |
| `findings_applicability.go` | 54 | new — freshness for both evidence kinds |
| `checks_test.go` | 331 | new — twelve deterministic cases |
| `checks_bounded_test.go` | 159 | new — one-request bounded runs |
| `directionb_equivalence_test.go` | 84 | new — versioned equivalence |
| `findings.go` | 351 | modified (+28/−2 in place, helpers split out) |
| `runner.go` | 320 | modified (+30/−8) |
| `semantics.go` | 391 | modified (+8/−1) |
| `tools_defs.go` | 240 | modified (+57/−28) |
| `tools_executor.go` | 276 | modified (+14) |
| `tools_state.go` | 64 | modified (+10/−1) |
| `tools_submit.go` | 110 | modified (+4/−1) |

Measured against `f504f018`: **16 files, 1,653 insertions, 86 deletions**. That is
1,367 new Go lines (793 production, 574 tests), 148 inserted and 86 deleted in
existing files, and a 138-line research note. No shared package, dependency or
managed-mode behaviour changed.

Owned-file guard result: the package's own `TestOwnedGoFileSizeGuardCurrentTree`
passes on the committed tree (largest owned file 391 lines; `findings.go` was
split at 399 to keep headroom).

---

## 3. CheckEvidence

```
CheckEvidence
  schema_version, id, command, status,
  exit_code + exit_code_known, passed/failed/skipped,
  revision (must equal the resolved head), candidate_digest,
  environment,
  files[],
  coverage[{requirement_id, coverage, observed}],
  limitations[],
  provenance,
  digest (computed at admission)
```

Statuses: `passed`, `failed`, `not_run`, `unavailable`, `execution_error`.
Coverage: `exercises`, `partial`, `none`, `unknown`.

Admission fails closed:

| Condition | Error |
| --- | --- |
| Revision is not the resolved head | `ErrStaleCheck` |
| Candidate digest names another candidate | `ErrForeignCheck` |
| Duplicate id, empty command, unknown status, negative count | `ErrInvalidCheck` |
| `passed` with zero executed assertions, or with a failure, or without exit 0 | `ErrInvalidCheck` |
| `not_run` / `unavailable` / `execution_error` reporting executed assertions or exit 0 | `ErrInvalidCheck` |
| Coverage naming an unknown requirement or duplicated | `ErrInvalidCheck` |

A zero-assertion run is `not_run`, never `passed`. Nothing in the representation
can turn an unexecuted status into evidence.

---

## 4. Satisfied / violated / inconclusive

| Verdict | Rule enforced in code |
| --- | --- |
| `supported_satisfaction` | A source observation covering the cited range, or an admitted `passed` check that records `exercises` for that requirement. A green check with `partial`, `none` or `unknown` coverage is refused. |
| `confirmed_violation` | A source observation that demonstrates the failure, or an admitted `failed` check that records `exercises`. A passing check cannot support a violation; an optional or ambiguous requirement cannot be violated. |
| `insufficient_evidence` | The run's own declaration with a reason, missing/contradictory check evidence, or a requirement left unresolved. A contradiction between a passing and a failing exercised check settles here, ahead of either claim. |
| `unassessed` | Never examined. Distinct from insufficient. |
| `ambiguous` / `optional_improvement` | Owner-open interpretation / advice. Never a violation. |

`CheckSet.Supports` is the single gate; there is no second verdict engine. The
validator is **structural**: it proves the citation exists, is revision-bound and
is scoped. It cannot prove the cited assertion semantically tests the requirement,
and this report does not claim otherwise.

---

## 5. Bounded assessment

`Request.Bounded` uses the same loop with `submit_finding` + `submit_result` only
(plus `declare_intent` for a short owner task). The bundle is the admitted check
section plus the diff `BuildDiffs` derives from the pinned commits through the
inventory gate, capped at 49,152 bytes by default with explicit truncation
markers. A model that submits in the first round costs exactly **one** request.

It does not replace autonomous investigation: the default path keeps every source
tool and the derive-intent flow. It is a bounded invocation for the case where the
evidence is already sufficient.

---

## 6. Deterministic verification

`go test ./internal/requirementstask/ -count=1` → **pass** (three runs: 12.2 s,
16.9 s, 22.6 s). `-race` on the package → **pass**. `go build` (package + CLI),
`go vet`, `gofmt -s -l` (empty), `go mod tidy -diff` (empty),
`scripts/verify-license.sh` and `scripts/verify-english-only.go` → **pass**.
`go test ./...` on the committed tree → **31 packages ok, 0 failures, exit 0**.

Covered cases, mapped to the mission's list:

| # | Case | Test |
| --- | --- | --- |
| 1 | Candidate A, 21 passing tests, missing CSV route | `TestDirectionBGreenSuiteCannotSatisfyMissingExport` |
| 2 | Correct implementation with exercised behaviour | `TestExercisedCheckSupportsOnlyItsOwnOutcome` |
| 3 | Relevant failing check | same test (violation branch) |
| 4 | Green checks that do not exercise a mandatory behaviour | `TestCheckClaimRequiresExercisedScope` |
| 5 | Zero tests executed | `TestCheckStatusNeverRepresentsExecutionAsPass` |
| 6 | Unavailable checks | `TestUnexecutedCheckSupportsNothing` |
| 7 | Wrong-revision results | `TestCheckAdmissionBindsRevisionAndCandidate` |
| 8 | Missing source context | `TestMissingSourceContextIsRefusedNotInvented` |
| 9 | Contradictory evidence | `TestCheckClaimConflictsForceInconclusive` |
| 10 | Optional or ambiguous requirements | `TestCheckCannotViolateOptionalOrAmbiguousRequirement` |
| 11 | Correct evidence citations | `TestSourceViolationSurvivesWithoutAnyCheck`, `TestUnknownCheckIDIsRejected` |
| 12 | Cross-run provenance contamination | foreign-candidate and duplicate-id branches |

Two end-to-end cases drive the real loop: one bounded run issues exactly one
request, is offered no source tool, and reports R3 `insufficient_evidence`; the
second observes the model attempting an out-of-scope satisfaction, sees the
executor reject it, and confirms no verdict follows from it.

### 6.1 Frozen Direction B semantics

`directionb_equivalence_test.go` is versioned
`d12-b2.native-equivalence/v1`. It does not reproduce the JavaScript pilot's
bytes. It asserts:

- the BEFORE message contains no check section;
- the AFTER message has the BEFORE message as a **byte prefix** — the source
  bundle is not rewritten;
- the check section states `R3: none` and the bound head;
- rendering is byte-stable across two assemblies;
- the AFTER arm's own evidence cannot support satisfying R3, while R1 remains
  supportable.

This preserves the pilot's essential BEFORE/AFTER intervention without claiming
identity with a harness that no longer runs in this repository.

---

## 7. Sub2API — replacement inference route only

| Check | Result |
| --- | --- |
| Container `sub2api` on `127.0.0.1:8080` | up, healthy |
| Unauthenticated `GET /v1/models` | `401 API_KEY_REQUIRED`, 3 ms |
| Authenticated `GET /v1/models` | **`403 INSUFFICIENT_BALANCE`**, 174 ms |
| Inference requests | **0** |
| Model id, structured output, reasoning, usage, errors | **unverified** — refused before model selection |
| Balance / subscription / credentials / database | untouched |

The credential is valid; the account is not funded. No gateway administration was
performed, no Sub2API package exists in the product, and OpenRouter was not tried
as a fallback. The other local deployment (`127.0.0.1:18081`) was not used.

Exact blocker: **the gateway refuses authenticated requests before any model is
selected**, so authentication-dependent compatibility (model identity, structured
output, reasoning settings, usage reporting) cannot be established.

---

## 8. Measurements

| Metric | Value |
| --- | --- |
| Live requests | **0** |
| Tokens | **0** |
| Settled cost | not applicable; **no billable inference** |
| Deterministic test functions added | 14 across 3 files, covering the 12 required scenarios |
| Package test result | pass (twice), `-race` pass |
| Owned files over 400 lines | 0 |
| Shared production delta | 0 files outside `internal/requirementstask` and one research note |
| Draft PR / deployment | none / none |

---

## 9. Limitations

1. **No live evidence.** Every claim about verdict quality, false completion or
   cost remains untested. The model-free tests qualify the protocol, not the model.
2. **One fixture family.** The Direction B candidate is correlated with the
   earlier A/B/C variants; nothing here is an accuracy estimate.
3. **Coverage is declared.** A check can claim `exercises` and still assert the
   wrong thing; the validator cannot detect that.
4. **Check freshness is recorded, not re-executed.** A check-cited finding proves
   which result it cited, not that the command still passes today.
5. **Bounded bundles are capped selections.** Truncation is marked, but an omitted
   file can still be decisive.
6. **Architecture is unconfirmed.** Iliya has not accepted the D4 direction, so
   this branch is a proposal on top of an unmerged proposal.

---

## 10. Recommendation

**Keep it research-only pending live evaluation.** The implementation is small,
reuses the native investigator, and its deterministic rules remove the specific
failure the pilot identified — a green suite cannot satisfy an unexercised
requirement. That is not yet product evidence.

Adoption would require, in order: (i) Iliya confirms the D4 architecture; (ii) a
funded, compatible endpoint; (iii) the pre-registered live qualification with a
correct control, the frozen incomplete candidate and a missing-evidence case;
(iv) independent oracle scoring of frozen raw outputs.

No merge, deployment or product claim is made.

---

## 11. Message for Iliya

> The Direction B evidence representation now lives inside the existing adaptive
> Requirements task rather than beside it: check results are admitted against the
> pinned head, cited by id, and can only support a requirement they explicitly
> exercise, so a green suite cannot satisfy an unexercised capability. A bounded
> mode reuses the same loop with a submission-only tool set and costs one request.
> Twelve deterministic cases pass, including the frozen CSV candidate; nothing is
> merged and PR #15 is untouched. I could not run the live comparison: Sub2API
> still returns `403 INSUFFICIENT_BALANCE` before model selection. The branch is
> ready for your architecture review; live qualification waits on access.
