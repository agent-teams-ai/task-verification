# D4-P3 execution card — real-model comparison, planning only

Status: **planning complete, not authorized for execution.** No inference has been
run for this card, and no request in this document has been dispatched.

Owner: Iliya. Prepared for D4-P2b-R4.

## 1. Question this run answers

For the same three candidate implementations, does Requirements Investigation
help the owner

1. request a useful code correction,
2. request the specific missing evidence,
3. reach a justified completion decision, and
4. spend less effort deciding whether the task is complete,

than ordinary OCR plus the checks the project already runs?

The unit of value is the owner action, not schema conformance. Ordinary OCR is
therefore not asked to emit the Requirements schema; its report, findings and
citations are scored by the same reviewer instructions.

## 2. Candidate set (frozen, no new fixture family)

| Run | Candidate | Role | Head |
| --- | --- | --- | --- |
| S1 | independently qualified correct control | control | `805d737a37466d57adad66eab83f03fe595b8e60` |
| S2 | missing required behaviour (R1.1) | defect | `408c7357dd00f94ce4f6ba1c691e81323bb003fb` |
| S3 | cross-component defect (R1.2) | defect | `0e1a76cd3d1a3428c1f8f6ec35f1e5486c375746` |

Bases come from `d4/candidates/match.json` (`edca0d56…` for all three). S7 stays
published stress material; it is not reused as an unseen holdout.

## 3. Frozen investigation paths

Both paths receive the same owner task text, the same authorized file set for the
candidate, the same model, and the same output format. They differ only in the
method under comparison.

| Setting | Requirements path | Ordinary OCR path |
| --- | --- | --- |
| Entry point | `requirementstask.Run` (investigation loop) | `opencodereview --analysis` (behavior task) |
| Owner task | `d4/tasks/quota-rollover.json` `owner_text` | same text |
| Acceptance context | frozen requirement set + base contract R2 | none (ordinary review instructions) |
| Permitted source scope | authorized inventory built from the head/base tree | the candidate worktree |
| Permitted tools | `file_read`, `file_find`, `code_search`, `file_read_diff`, `submit_finding`, `submit_result` | native `file_read`, `file_find`, `code_search`, `file_read_diff` |
| Model | `gpt-5.2` (snapshot `gpt-5.2-2025-12-11`) | same |
| Endpoint | `v1/chat/completions` route of the reviewed deployment | same |
| Reasoning effort | `none` (see §7 for the alternative) | `none` |
| Temperature | not set (provider default) | not set |
| Completion cap | 2,048 tokens/request (current code) | 16,384 tokens/request (`MAX_COMPLETION_TOKENS`) |
| Request allocation | 12 requests/case, final submission included | not hard-gated; see §6 |
| Aggregate token gate | context window 40,000 + request cap | `--analysis-max-tokens-budget 120000` |
| Scoring | §5 reviewer instructions | same |

The model chooses its own investigative steps. The deterministic scripted search
chain used by the end-to-end cases is **not** given to either path: it is fixture
behaviour, not a fair model opportunity.

Evaluator-only material (oracle receipts, `variants.json`, this card) is never
placed in either path's workspace or prompt.

## 4. Fairness statement, stated as a limitation

The two paths do not have equivalent natural purposes. Ordinary OCR reviews a diff
to find defects; the Requirements path investigates a frozen obligation set. Giving
both the same files does not make the tasks identical. The comparison is therefore
reported as "incremental usefulness over ordinary OCR", never as an equality test.

## 5. Reviewer measures (recorded separately)

Per run, the reviewer records:

- correct and actionable owner decision (correction requested, or completion accepted)
- correct specific evidence request (names the missing source)
- unsupported satisfaction
- unsupported violation
- false source-absence conclusion
- missing required defect (S2 R1.1, S3 R1.2)
- reviewer effort (minutes to decision)
- files and operations inspected
- requests and tokens consumed
- wall-clock latency
- incremental usefulness over the ordinary OCR run of the same candidate

One model, one configuration, no tuning after the first live outcome. A
configuration change requires a new frozen card.

## 6. Enforceable budget for all six runs

### What each path can actually enforce

| Control | Requirements path | Ordinary OCR path | Enforcement |
| --- | --- | --- | --- |
| Hard request cap | `MaxRequests` via `budgetClient`, which refuses before the transport | **none per run**; `MAX_TOOL_REQUEST_TIMES` caps rounds per task, not a run | partial |
| Hard aggregate token gate | none today (`llmloop.Task.MaxTokensBudget` is unset for this task) | `--analysis-max-tokens-budget`, checked before dispatch | ordinary only |
| Per-request input bound | `MaxContextTokens` window (default 200,000; pinned to 40,000 here) | `MAX_TOKENS` template window | both, approximate at admission |
| Per-request output bound | `MaxCompletionTokens` 2,048 | `MAX_COMPLETION_TOKENS` 16,384 | both |
| Tool-result bound | 8,192 bytes/result, file_read rendered ≤ 256 KiB pre-admission | native tool caps | both |

Two consequences are stated rather than glossed over:

1. Ordinary OCR has **no hard per-run request ceiling**. Three ordinary runs can be
   bounded in tokens and therefore in money, but not in request count, without a
   narrowly scoped harness. A request-count ceiling is not claimed for that path.
2. The Requirements path has **no aggregate token gate** today. Its money bound
   comes from `requests × per-request bounds`, which is a product bound, not a
   billed-token measurement.

Because of (1) and (2), the enforceable aggregate ceiling in this card is expressed
in tokens and USD, not in requests. Requests are recorded as an outcome measure.

### Allocation per run

| Run group | Requests | Input bound/run | Output bound/run |
| --- | --- | --- | --- |
| S1/S2/S3 Requirements | 12 each (hard) | 12 × 40,000 = 480,000 | 12 × 2,048 = 24,576 |
| S1/S2/S3 ordinary OCR | recorded, not gated | 120,000 token budget (input+output) | 16,384 per request |

### Worst-case tokens and USD

Rates from the official model page for `gpt-5.2` (retrieved 2026-11-29):
input $1.75 / 1M, cached input $0.175 / 1M, output $14 / 1M. Cached input is **not**
assumed anywhere below; every input token is priced at the full rate. Reasoning
tokens are billed as output tokens and are inside the completion caps.

| Line | Tokens | Rate | USD |
| --- | --- | --- | --- |
| Requirements input (3 × 480,000) | 1,440,000 | $1.75/1M | $2.52 |
| Requirements output (3 × 24,576) | 73,728 | $14/1M | $1.03 |
| Ordinary OCR (3 × 120,000, worst case billed as output) | 360,000 | $14/1M | $5.04 |
| **Worst case, all six runs** | 1,873,728 | — | **$8.59** |
| Retry/auxiliary reserve (20%) | — | — | $1.72 |
| **Proposed aggregate ceiling** | 1,873,728 hard tokens | — | **$11.00** |

The ordinary line is deliberately priced at the output rate: its 120,000-token
budget is a single pool, and pricing the pool at the most expensive rate it could
be spent at is the conservative bound. A realistic mix is well below $11.00; no
figure below the ceiling is promised.

The previous USD 4.00 proposal is superseded and was never approved.

### Stop conditions (all six runs)

- Any run reaches its own token gate or request cap: stop that run. Stop does **not**
  mean the case is retried with a larger budget. The stop is recorded as an outcome.
- One retry per run inside the existing caps only. No extra unbounded grace call.
- Aggregate tokens reach 1,873,728, or the aggregate charge reaches $11.00: stop all
  remaining runs and report what exists.
- Any provider 429 or 5xx beyond the retry allowance: stop the run, keep the partial
  outcome, do not convert it into a completion.
- The first live outcome is final for that configuration. No post-hoc prompt tuning.

## 7. Model, endpoint and settings — what is verified and what is not

Verified from official documentation (2026-11-29):

- model alias `gpt-5.2`, default snapshot `gpt-5.2-2025-12-11`
- 400,000 context window, 128,000 maximum output tokens
- input $1.75 / 1M, cached input $0.175 / 1M, output $14 / 1M
- reasoning tokens are billed as output tokens and still occupy the context window
- `v1/chat/completions` and `v1/responses` both supported
- reasoning effort values include `none` (default for 5.2), `low`, `medium`, `high`,
  `xhigh`; the managed OCR route allowlists `none|low|medium|high|xhigh`

**Not verified:** that this account and route can call `gpt-5.2`. A price list does
not establish access. No credential is present in this workspace, and a paid probe
is not authorized, so availability is **pending owner authorization**. The read-only
check to run first is `GET /v1/models` with the account key and a check that
`gpt-5.2` and `gpt-5.2-2025-12-11` are listed; it issues no billable inference.

**Completion-cap tension, stated plainly:** the Requirements runner pins
`MaxCompletionTokens` at 2,048 and reasoning tokens spend from that same cap. At
`reasoning.effort = none` a tool call fits; at `low` or above, a long reasoning turn
can consume the cap and produce an empty or truncated tool call, which the loop
retries and which spends a request. Two coherent options, owner's choice:

- **A (default in this card):** keep 2,048 and pin effort `none`. Cheapest, most
  predictable, least reasoning.
- **B:** raise the Requirements completion cap to 4,096 and pin effort `low`. This is
  a code change to `internal/requirementstask/runner.go` and needs its own review and
  CI run before execution.

The two paths cannot be compared fairly while they run different efforts, so one
option applies to both paths.

## 8. What this card does not authorize

- No inference is run by this card.
- No production ReviewRouter integration, no managed-credit integration.
- No ordinary-OCR harness is built to manufacture a request ceiling; if the owner
  wants a hard per-run request ceiling on that path, that harness is separate work
  and this comparison is blocked until it exists.
- No change to the frozen evaluator, the fixture family or the oracle.

## 9. Decisions for Iliya

1. **Fund the six runs at the $11.00 aggregate ceiling** (hard token gate
   1,873,728), or reduce the envelope and accept fewer runs.
2. **Choose option A or B** for the completion cap / reasoning effort pairing (§7).
3. **Authorize the read-only model availability check** (`GET /v1/models`), or accept
   that execution starts unverified and stops on the first 404/403.
4. **Decide whether the ordinary-OCR request ceiling matters enough** to block the
   comparison until a harness exists; the token ceiling stands either way.
5. **Confirm the reviewer**: who scores the six runs against §5, and whether that
   reviewer sees the oracle truth (recommended: not until all six are scored).
