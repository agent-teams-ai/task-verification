# D12-B3 — independent verification addendum

**Status: `D12_B3_COMPLETE — EVIDENCE_HARDENED; LIVE_QUALIFIED`** (unchanged).

This addendum records a fresh, read-only re-verification of the committed D12-B3
work. It does not re-run the frozen arms, retry the AFTER arm, change a prompt,
rewrite a frozen artifact, modify the OCR engine, or repeat any formal inference.
No credential value appears in this document or in any repository file.

Verified at `2026-12-02T14:45:50Z`.

## 1. Source identities and ancestry

| Item | Observed |
| --- | --- |
| Research repo | `D:\Project\agent-teams-ai-task-verification-m2-synthetic` |
| Research branch | `exp/synthetic-live-pilot-01` @ `1c41fd860d7bc4bf4fb9a0ce66f7f9c808cfa12f` |
| Research remote | `origin` at the same SHA; clean except the pre-existing untracked D3 package |
| Research base | `bda5d5c7a6193377ed38a5c71ddfdf84d650bc42` is an ancestor (merge-base check 0) |
| OCR repo | `D:\Project\open-code-review` |
| OCR branch | `exp/d12-b2-evidence-assisted` @ `cdc8ca923f1bb54c00de25c45b951daf8a5b880f` |
| OCR remote | `origin` at the same SHA; working tree clean |
| OCR base | `87816559a8f33c0f3558a461cf095b597eb52ba1` is an ancestor |
| Parent research baseline | `f504f018ab842dc919ae3091650d4a924dc6f84c` |
| Draft PR #15 | `OPEN`, `isDraft=true`, head `f504f018…`, unchanged |
| No PR / CI for research branch | `gh pr list --head exp/d12-b2-evidence-assisted` → none; `gh run list --branch exp/d12-b2-evidence-assisted` → none |
| Newest maintainer comment | `hassanbht`, `2026-11-30T17:36:45Z`, D4-P8; nothing newer |
| D4 plan | still `AWAITING_ILIYA_DECISION` |

No rebase, force-push, PR modification, merge, deployment or worktree cleanup was
performed.

## 2. Sub2API rechecked from scratch

| Check | Fresh observation |
| --- | --- |
| Port owner | container `sub2api`, id `c2f47b68f609`, `weishaw/sub2api:latest`, healthy, `0.0.0.0:8080->8080/tcp` |
| Image digest | `sha256:2fae951d1050f0e0d4d62c1691af9ff919439201f3fec0b5ab7f4aefee83a8fa` |
| Image version | `0.2.26`, revision `9494105c7e350937a61bd78b3f913a5a10867f58` |
| Unauthenticated `GET /v1/models` | `401 API_KEY_REQUIRED` |
| Authenticated `GET /v1/models` | `200`, 31 models; `gpt-6.1-terra` present |
| Fresh `POST /v1/responses` probe | `200`, model `gpt-6.1-terra`, text `ok`, response `resp_0c120e2ac651dd29016b1027408dfc87d285175e8114cc22aa` |
| Probe usage | 4,094 input tokens, 5 output tokens; 4,746 ms |
| Insufficient balance today | not observed; authenticated inference succeeded |
| Other deployment | `c19r1-sub2api` at `127.0.0.1:18081` not used |
| Gateway administration | none; no balance, subscription, admin, database or container record touched |

The credential was read from the approved local OpenCode Sub2API provider into a
private temporary file, used only in an Authorization header, and deleted after
verification. An exact-byte scan of both repositories found **0** occurrences.
No OpenRouter fallback was used.

## 3. Evidence and protocol audit

The D12-B2 defect and its correction were re-read in the committed code:

- `CheckSet.Supports` remains a structural predicate; it refuses a claim unless
  the check is admitted, revision-bound, executed, exercises the requirement and
  has the status matching the claim.
- `Executor.finalize` adds the semantic rule: a check-cited satisfaction without
  a source-cited satisfaction for the same requirement settles
  `insufficient_evidence` with an explicit reason. A verified violation still
  outranks it, and conflicting exercised checks settle inconclusive first.
- Source observations in bounded mode are sealed from the exact rendered bundle
  bytes, so truncation cannot create a citable range past what was shown.
- Operator text is normalized to one line and capped per field at admission;
  the rendered check section has a separate 65,536-byte aggregate cap.
- Bounded mode receives only `submit_finding` and `submit_result` (plus
  `declare_intent` for the short-owner-task path). `llmloop.executeTool` admits a
  call only if its name is in the active tool definitions, so a model cannot
  reach source tools by emitting an unadvertised call.

This is a corroboration rule, not a categorical ban on check evidence, and no
CSV-specific or second-engine rule was added.

## 4. Frozen artifacts and raw evidence

A fresh SHA-256 audit of `FREEZE-B3.json`, `FREEZE.json`, both frozen bundles,
the frozen prompt/schema exports, the check result, the oracle, both formal
attempt results and raw responses, all three native results and ledgers, and both
provider receipts returned **25/25 matches, 0 failures**.

The single frozen call per arm was left untouched. BEFORE remains validator-valid
and its raw verdicts match the independent oracle 3/3 (R1 satisfied, R2
satisfied, R3 violated). AFTER's raw verdicts also match 3/3, but the frozen
validator still rejects two check citations
(`unknown check id: package.json#scripts.test`) because `renderChecks` in the
frozen harness never printed the check id. No improvement is claimed for AFTER
and it was not retried.

The three committed native runs were re-read: control (3 requests, R1/R2/R3
source-cited satisfaction), incomplete Candidate A (3 requests, R1/R2
satisfaction, R3 confirmed violation), and missing-source (2 requests, all three
insufficient, zero findings despite one passing exercised check).

## 5. Engineering verification in this session

| Check | Result |
| --- | --- |
| Frozen JS evidence tests | 14/14 pass |
| Bounded proxy audit tests | 20/20 pass |
| Proxy syntax (`node --check`) | pass |
| `go test ./internal/requirementstask/ -count=1` | pass (22.0 s) |
| `go test -race ./internal/requirementstask/ -count=1` | pass (25.6 s) |
| `go build ./...` | pass |
| `go vet ./...` | pass |
| `gofmt -s -l internal/requirementstask` | empty |
| Owned Go 400-line guard | pass; largest owned file 398 lines |
| Exact credential scan, both repos | 0 hits |
| Hosted CI | none configured for this branch; local checks are not CI |

A full `go test ./...` under the host's default Git 2.35.3 failed in unrelated
packages with `unknown option --attr-source` and `git grep --max-count`. A newer
local Git 2.56.0 was found; a targeted previously failing `internal/tool` test
passed with it. The full-suite re-run with that Git was interrupted and is **not**
claimed here. The relevant D12-B3 package suites, build, vet and formatting all
pass, and no D12-B3-attributable regression was observed.

## 6. Decision

The evidence-hardening rule, the provider-only Sub2API usage and the live
qualification all remain supported. The AFTER validation defect is a limitation
of the frozen harness presentation, not a reason to re-run or to claim accuracy
improvement. Iliya's architecture decision remains open; nothing in this addendum
changes PR #15, D4 status, ownership or deployment.
