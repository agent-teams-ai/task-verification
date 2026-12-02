# D12-B4 — Evidence Reference Contract Repair, Valid Live Comparison and Maintainer Decision

**Status: `D12_B4_COMPLETE — VALID_V2_COMPARISON_MEASURED`**
**Interpretation: `NO_MEASURED_ACCURACY_GAIN`. No accuracy improvement is claimed.**

This stage repaired a renderer/validator identity mismatch, froze a separately
versioned Direction B V2 experiment, and ran exactly one formal BEFORE and one
formal AFTER request through the existing bounded research proxy and the local
Sub2API inference endpoint. Both V2 arms are valid and both match the
independent oracle 3/3. The native check-citation path remains unmeasured live;
the B3 safety rule and all frozen V1 evidence remain intact.

## 1. Exact identities and state

| | |
| --- | --- |
| OCR repository | `agent-teams-ai/open-code-review` — `D:\Project\open-code-review` |
| OCR experimental branch | `exp/d12-b2-evidence-assisted` @ `cdc8ca923f1bb54c00de25c45b951daf8a5b880f` (B3 implementation checkpoint) |
| D4 checkpoint / PR #15 head | `f504f018ab842dc919ae3091650d4a924dc6f84c` — Draft, unmerged, untouched |
| OCR `main` | `5da4f4f9f2ef08a3a9f0f77a09e7252ab3647a54` — untouched |
| Research repository | `agent-teams-ai/task-verification` — `D:\Project\agent-teams-ai-task-verification-m2-synthetic` |
| Research branch | `exp/synthetic-live-pilot-01` |
| B3 research checkpoint | `1c41fd860d7bc4bf4fb9a0ce66f7f9c808cfa12f` (freeze base for V2) |
| Later B3 verification commit | `2ca9d5f7c0f4a160f2a57d76853a61d6300cded0` — read-only addendum, already on the branch before V2 dispatch; no frozen artifact changed |
| D12-B4 implementation commit | `2a2d01bf15a0abcf0ebfb4cb9977d7c4b8f54e8d` on `exp/synthetic-live-pilot-01` (43 files; V2 harness, freeze, raw responses, scoring, plan cross-references) |
| Worktrees | OCR clean; research clean apart from this D12-B4 addition and the pre-existing untracked `D3-MAINTAINER-DECISION-PACKAGE.md`; fixture `synthetic/repo` clean |
| Latest owner instruction on record | `hassanbht` PR/maintainer comment `2026-11-30T17:36:45Z` (D4-P8); no newer instruction supersedes it. D4 remains `AWAITING_ILIYA_DECISION` |

All frozen V1 hashes verify: `FREEZE.json` and `FREEZE-B3.json` manifests, both
bundle texts, both raw responses, pilot, proxy, check result and oracle. The
V1 original invalid AFTER result remains invalid. No V1 raw output was edited.

## 2. Root-cause analysis — confirmed, not assumed

Frozen V1 (`synthetic/runs/d12-direction-b/`):

- `runChecks()` creates `id: "ordinary-checks"` and `source: "package.json#scripts.test"`.
- `renderChecks()` (`lib.mjs` lines 309–341) prints `Command:`, `Source:`,
  `Revision:`, `Executed:`, `Status:`, `Exit code:`, `Summary:`, `Test files:`,
  coverage, limitations and raw output — but **never prints `checks.id`**.
- `prompt.mjs` evidence schema requires a `checkId` string.
- `validate.mjs::checkEvidence()` requires `entry.checkId === checks.id`.

The B3 live AFTER reply cited `checkId: "package.json#scripts.test"` — the only
identifier rendered — and the validator rejected it for R1 and R2 with
`INVALID_EVIDENCE_REFERENCE`. The model copied what it could see; it did not
invent an identifier. The renderer violated its own declared output-reference
contract. The native renderer (`internal/requirementstask/checks_render.go`
line 67) already prints `[check.ID]`, so the defect is confined to the frozen
research harness.

## 3. Minimal correction and regressions

V2 adds a canonical, digest-bound registry and renders each admitted check with
explicit, distinct fields:

```
checkId: ordinary-checks
source: package.json#scripts.test
command: node --experimental-strip-types --test --test-concurrency=1 tests/*.test.ts
revision: 23864e3c...
status: passed
scope: {"R1":{...},"R2":{...},"R3":{...}}
limitations: ...
digest: 1eac7a46...
```

Only a listed `checkId` is admitted; `source` and `command` are descriptive
metadata. The validator still requires `entry.checkId === checks.id`, checks the
bound revision, refuses unexecuted checks and keeps every V1 sufficiency rule.
No allowlist was widened; V2 declares zero aliases.

`tests/contract.test.mjs` — **12/12 pass**, mapping one test to each required
regression: (1) exact canonical id in rendered input, (2) schema/validator round
trip using the frozen B3 reply with only its ids corrected, (3) source distinct
from id, (4) unknown id rejected, (5) aliases/case/whitespace rejected and
undeclared alias map rejected, (6) wrong-revision citation rejected, (7) foreign
candidate id rejected, (8) digest mismatch rejected, (9) reordered registry
retains stable identity, (10) duplicate ids fail closed, (11) unavailable check
cannot support satisfaction, (12) frozen original invalid AFTER remains invalid.

## 4. V1 evidence preserved

`FREEZE.json` (frozen 2026-12-02T09:24:47.692Z), `FREEZE-B3.json`,
`bundles/{before,after}.{json,txt}`, `checks/check-result.json`, `oracle/`,
`prompt.mjs`, `validate.mjs`, both B3 attempts and native runs are unchanged.
`verify-freeze.mjs` verifies **19/19** V1 and V2 hashes.

## 5. V2 manifest and freeze hashes

`FREEZE-V2.json` — schema `d12-direction-b-v2.freeze/v1`, frozen
`2026-12-02T14:49:26.264Z`, `researchBase bda5d5c7…`, `v1Checkpoint 1c41fd86…`,
`ocrCheckpoint cdc8ca9…`, `hiddenEvaluatorRead: false`.

| Artifact | SHA-256 |
| --- | --- |
| `lib.mjs` | `4bf894a61dc0a3d3e8ffb07300221b45bf68d1bc1428ea01d2bda6df802448ed` |
| `validate.mjs` | `022c347558262c9caa13bc281724c2a86269f10e16a89be3e0ab19685f08facc` |
| `prepare.mjs` | `86a9432ecfd4dbd50b564621f2ce47e0c686a328aa86dd63f3e488cacfe8e2b2` |
| `assess.mjs` | `d126b93fec9fa7c860a7ab55f00ae030d658594de0a64c7442b5cf532397ba21` |
| `score.mjs` | `cfa603ed697c007fc95f578e8670e109897e38598e6a34274236d5e3cba3c063` |
| `tests/contract.test.mjs` | `960805e643c72005e0f8c463f1a58acc1f6030111c642fc39fe5346b63f44c37` |
| V2 BEFORE text | `3a00078146fc81abce18faa8da6d2efc0a98726169daa3cb4576c75995de2109` |
| V2 AFTER text | `e2998a066416b479f4628c6a9d7e928d283118020bfae20e76d0c163057d0d1c` |
| V2 BEFORE request body | `8e63cd7c6f1a55381030f2fd02c70a664494dcad1054356d203937195c29d040` (19,421 B) |
| V2 AFTER request body | `de1d43f44cd6eb6b07a0f6a7c754322d0ce1488b3d9d2b14d90b1b03fc0ebd92` (23,463 B) |
| Check registry | `5ebf265eb4b2d5d1cf9caf1fe7560dc26a4c91e619a9435472ca191ea7d984a8` |
| Canonical check digest | `1eac7a467b4158f4f0885b4b4a6aa807386e78c29086c27c27e917ad109b44f7` |
| Proxy | `8cb15e377ca7ba76774ad4388be4228632c82b01031f705f8a84d8cbe6fb8698` |
| Oracle (reused V1) | `02097224915665afd080cfffb7e5260a256d7a19e6726c047e672fc9b5b0d1b5` |
| Check result (reused V1) | `3d77a4ac17e6f02351eca88e01b4a25f5537cc9905304ef0501c5ab7e678cdbb` |

Experimental control: V2 BEFORE is byte-identical to V1 BEFORE (same body hash).
Both arms reuse the same candidate, base/head, frozen requirements, source
inventory, check execution result, oracle, prompt (`d12-direction-b.prompt/v1`),
schema, model and settings. The only delta is the explicit canonical check
identity block in AFTER. Prompt and scoring rules were not tuned after any call.

## 6. Provider and model identity

Sub2API container `sub2api` healthy at `http://127.0.0.1:8080/v1`; unauthenticated
`GET /v1/models` → `401`, authenticated → `200` with **31** models including
`gpt-6.1-terra`. Service root → `200`. `POST /v1/responses` was used through the
existing provider-neutral bounded proxy. The credential stayed in the approved
private local secret file consumed only by the proxy; it was never printed,
logged or committed (byte-scan: **0 hits / 2,086 files** across both repos).
No balance, subscription, admin credential, OAuth account, database or routing
record was changed. No OpenRouter fallback, reinstall, product integration or
provisioning change occurred. The older 18081 deployment was not used.

## 7. BEFORE and AFTER raw responses and validator results

| | BEFORE | AFTER |
| --- | --- | --- |
| Attempt | `att-d12b-v2-before-20261202T144926562Z-04f559` | `att-d12b-v2-after-20261202T144946633Z-df4f6a` |
| Raw response SHA-256 | `e753fc68eed4de156628cf2ab3bdd8d914a2c709b20b1ee039eaad46c4bee576` | `71b95147d211f8c4be7a71b880db7511f068a71eef85d6bc2cc210155f771501` |
| Result SHA-256 | `0ddeef85d39f73fbd3d7c64d69d8b4c0a90acbef4432ec88fc781cd3f196c7c1` | `c12ccd93a6020ecab36734453dd5625a9b880075c2bbbf1f6eb8c0afe1988e61` |
| Validator | **valid**, 0 errors | **valid**, 0 errors |
| Raw / validated verdicts | R1 satisfied, R2 satisfied, R3 violated | R1 satisfied, R2 satisfied, R3 violated |
| Check citations | none (no check section) | `ordinary-checks` on R1 and R2 |
| Source citations valid | yes (R1/R2/R3) | yes (R1/R2/R3) |

The V2 AFTER reply explicitly cites `checkId: "ordinary-checks"` with the bound
revision; it no longer cites `package.json#scripts.test`. The contract repair is
therefore demonstrated live, not only offline.

## 8. Independent oracle scoring

Oracle (frozen, model-free): R1 satisfied, R2 satisfied, R3 violated.

| | BEFORE | AFTER |
| --- | --- | --- |
| R1 | satisfied, correct | satisfied, correct (check scope: route exercised) |
| R2 | satisfied, correct | satisfied, correct (check scope: route exercised) |
| R3 | violated, correct | violated, correct (check scope: not exercised; source-only) |
| Correct / 3 | **3** | **3** |
| Unsupported satisfaction | 0 | 0 |
| Unsupported violation | 0 | 0 |
| Appropriate inconclusive | n/a | n/a |

`SCORING.json` classifies the comparison `NO_MEASURED_ACCURACY_GAIN`
(delta 0). V1 BEFORE, V1 native control and V2 BEFORE already reached the
correct decisions without executable-check evidence. A correctly rendered
reference proves protocol correctness, **not** better semantic reasoning.

## 9. Requests, tokens, quota and latency

| | BEFORE | AFTER |
| --- | --- | --- |
| Forwarded requests | 1 | 1 |
| Input / output tokens | 4,565 / 661 | 5,564 / 953 |
| Latency | 14,267 ms | 18,278 ms |
| Nominal USD (frozen price sheet, not a gateway charge) | 0.00901125 | 0.01172000 |
| Observed model | `gpt-6.1-terra` | `gpt-6.1-terra` |
| Provider-reported USD | not available | not available |

Two durable reservations of USD 0.06104 each; total nominal settlement
USD 0.02073125 against a USD 0.15 ceiling. Sub2API exposes no authoritative USD
price, so no provider charge is asserted. No retries, no partial responses
counted as verdicts, no automatic fallback.

## 10. Native check-citation qualification and native safety

A separately pre-registered bounded native evaluation (`native/`) froze the B3
control task, its admitted `ordinary-checks` evidence, the built OCR binary and
the proxy before dispatch. The single run used the loopback bounded proxy and
`gpt-6.1-terra`. It did **not** complete the protocol: the launcher reused the
V1 `proxyArgs` hard-coded 1-request cap, so the native run's second request was
refused `429 request_cap`, leaving all requirements `unassessed` with zero
findings. No retry was made and the launcher was left unchanged to preserve its
frozen hash. Therefore **live native check citation remains unmeasured**; see
`native/STATUS.md`. This is a launcher-configuration limitation, not a model or
provider failure and not evidence about check citation.

Native safety is re-verified deterministically. The D12-B3 rule is preserved in
`tools_state.go`: a passing check may corroborate an independently source-backed
satisfaction but cannot settle it alone; check-only satisfaction is
`insufficient_evidence`; a failed exercised check supports a violation;
conflicting exercised checks settle inconclusive; stale, foreign, unexecuted and
over-limit check text fail closed. Frozen B3 control, incomplete and
missing-source results were not rewritten.

## 11. Engineering verification (all local unless stated)

- V2 contract regressions: **12/12**; V1 evidence suite: **14/14**; proxy audit: **20/20**.
- Freeze verification: **19/19** (V1 + V2).
- `go test ./internal/requirementstask/` — all tests pass when four pre-existing,
  git-version-dependent search tests are excluded. Those four
  (`TestG2CodeSearchIsScopedWithoutPatterns`, `TestG8LargeSearchIsTruncatedNotAbsent`,
  `TestConcurrentSearchIsScoped`, `TestDisclosureSearchAndFindExcludeOutsideScope`)
  fail because local git 2.35.3 does not support `git grep --max-count`; this is
  an environment limitation, not a D12 change. The targeted safety subset
  (check-only satisfaction, corroboration, conflict precedence, unexecuted
  check, Direction B equivalence, green-suite insufficiency, bounded scope)
  passes **-count=1**.
- `go vet` clean; `gofmt -s -l` empty; `go build ./cmd/opencodereview` succeeds.
- Owned Go 400-line guard: zero `internal/requirementstask` files exceed 400 lines.
- `-race` passes on the targeted check-safety subset with `CGO_ENABLED=1` and the local mingw toolchain at `D:\Project\_d4p1\mingw\mingw64\bin`.
- Secret scan: 0 hits across 2,086 files in both repositories.
- **Hosted CI was not triggered** — no research PR was opened for this change.
  The checks above are local and are not reported as hosted CI.
- OCR PR #15 remains Draft and unmerged; no deployment or production integration.

## 12. Remaining scientific limitations

- One case, one model, one request per arm; the case was selected with prior
  knowledge of the R3 defect. No population-level reliability claim.
- BEFORE was already correct without checks, so there was no headroom for an
  accuracy gain; the added evidence only changed citation behavior.
- AFTER's valid citations are structural (resolved ids, revisions and scope),
  not proof that the model reasoned more accurately because of them.
- Live native check citation is unmeasured (launcher cap defect, no retry).
- Four git-version-dependent source-search tests were unavailable under host git 2.35.3; a newer 2.56.0 toolchain reported in the B3 addendum could not be located in this session. Race detection was available and passed on the targeted safety subset.
- Sub2API provides token counts but no authoritative monetary cost.
- No hosted CI; no independent evaluator was read at any point.

## 13. Recommendation for Iliya

**Option 3 — retain the architecture but defer adoption pending independent
cases.** Keep the D12-B3 evidence-safety rule as a research-only correction to
the existing adaptive Requirements Investigator: a check corroborates an
independently observed behaviour and never establishes satisfaction by itself.
Do not adopt the full check-evidence representation as a production feature on
this evidence. It adds registry, digest, provenance and rendering complexity,
the model already reached correct decisions without it, it preferred source
citations, and the paired comparison shows no accuracy gain. Before adoption,
run independent cases where source context alone is genuinely ambiguous and a
check's scope/provenance can change a decision, and complete a native
check-citation evaluation. Keep the sole architecture as the existing adaptive
investigator; do not create a second verifier, merge PR #15 or deploy.

## 14. Artifact index

`FREEZE-V2.json`, `pilot-v2.json`, `lib.mjs`, `validate.mjs`, `prepare.mjs`,
`assess.mjs`, `score.mjs`, `verify-freeze.mjs`, `measurements.json`,
`tests/contract.test.mjs`, `bundles/`, `checks/check-registry.json`,
`attempts/att-d12b-v2-*/`, `budget/ledger.json`, `SCORING.json`,
`native/PRE-REGISTRATION.md`, `native/FREEZE-NATIVE.json`,
`native/run-native.mjs`, `native/STATUS.md`, `REPORT-d12-b4.md`,
`HANDOFF-d12-b4.md`. Plan cross-reference: `synthetic/plans/D12-DIRECTION-B-PILOT.md`
section 15 (appended; earlier sections frozen).
