# D4-P3 execution card — six-run real-model comparison

Status: **offline launcher qualified; live execution not authorized.**
Owner: Iliya. Supersedes the planning-only card of 2026-11-29. No paid inference has
been run for this card and no live request has been dispatched.

## 1. Revisions

| Item | Value |
| --- | --- |
| OCR baseline (frozen P2b-R4) | `fdf4e4619ceaff723630ae84ef59f90a731df2b7` |
| OCR P0 integration | `84686b7` — loopback-only `--live` transport and `--max-completion-tokens` |
| Research | this commit (launcher, ledger, fake upstream, qualification receipts) |
| Draft PR | https://github.com/agent-teams-ai/open-code-review/pull/15 (Draft, unmerged) |
| Launcher | `d4/p3/launcher.mjs`; manifest `d4/p3/manifest.json` |
| Offline receipts | `d4/p3/runs/qualification/` |

P1 `c38a6be` and P2a `454d0ee` remain ancestors. The P0 integration adds one commit
on top of the P2b-R4 head; it rewrites nothing and changes no default behaviour.

**P0.1 audit corrections** (this commit): the input framing allowance was raised from
64 to 576 tokens and the body bound lowered from 28,672 to 28,160 bytes with the total
reservation unchanged; the launcher's baseline check was corrected to require the
frozen baseline as an ancestor *and* — for a live run — the reviewed integration
commit as HEAD, instead of rejecting the committed integration state; three adversarial
proxy tests were added. The arithmetic was recomputed independently of `limits.mjs`
and matched to the cent: 1.319808 + 1.319808 + 1.319808 + 2.237312 + 2.237312 +
2.237312 = 10.671360.

## 2. The comparator, corrected

The earlier card named `ocr review --analysis` as ordinary OCR. That command runs the
Review pipeline **and** a separate Behavior/Impact investigation whose budget applies
only to Analysis and can overshoot through an in-flight request or final submission.
It is not the agreed baseline.

The comparator is the ordinary Review pipeline alone:

```bash
ocr review --from <base> --to <head> --format json --output <run>/review.json \
           --timeout 10 --concurrency 1
```

Review's own lifecycle, inspected in `internal/reviewtask` and `internal/workflow`:
one task per changed-file group, up to `MAX_TOOL_REQUEST_TIMES` rounds, its own
compression policy at the soft context threshold, and a finalization round if the
round budget ends first. That is several model requests per file group, which is why
a per-run request ceiling is enforced at the proxy rather than in the engine.
Behavior/Impact Analysis stays available as a native alternative and is **excluded**
from this comparison by construction (the flag is never passed).

## 3. Model, endpoint, reasoning profile

| Item | Choice | Basis |
| --- | --- | --- |
| Model | `openai/gpt-5.2` (`gpt-5.2-2025-12-11`) | listed by the provider on 2026-11-29; still supported; ~6× cheaper input/output than the current flagship and adequate for a two-path usefulness comparison |
| Route | OpenRouter Responses API, `POST /api/v1/responses` | the dialect the existing bounded proxy was built and tested against; no adapter needed |
| Protocol | `openai-responses` | both native clients use it; the proxy refuses any other path |
| Reasoning effort | `medium` | maintainer preference; supported by the model (`none/low/medium/high/xhigh`); the proxy **injects** it when a client omits it and refuses a different explicit value, so both paths provably run the same profile |
| Service tier | `default` | pinned the same way |
| Reasoning billing | billed as output tokens, inside the per-request output ceiling | no separate reasoning budget is claimed |

**Availability is unverified.** No credential exists in this workspace and the brief
permits only a metadata lookup with an already-approved credential, so none was made.
A price list is not access. The live run must start with `GET /v1/models` (read-only)
and stop on the first 401/403/404.

## 4. Six native commands, frozen

Every run uses a detached worktree of its candidate repository at the candidate head.
Owner task text is `d4/tasks/quota-rollover.json` `owner_text`, passed verbatim; the
launcher records `sha256(trim(owner_text))` in every receipt.

Requirements (R-S1/S2/S3), 8 requests, output cap 8,192:

```bash
OCR_LLM_URL=http://127.0.0.1:<proxy>/responses OCR_LLM_PROTOCOL=openai-responses \
OCR_LLM_MODEL=openai/gpt-5.2 OCR_LLM_TOKEN=<capability> OCR_LLM_TIMEOUT=150 \
ocr requirements --repo <worktree> --base edca0d56d5364d91ba77e51f8976408ce472f1b0 \
  --head <head> --candidate <changed paths> --requirement R1=… --requirement R1.1=… \
  --max-requests 8 --max-completion-tokens 8192 --live \
  --llm-url http://127.0.0.1:<proxy>/responses --llm-token <capability> \
  --model openai/gpt-5.2 --out <run>/requirements
```

Ordinary review (O-S1/S2/S3), 8 forwarded requests, output cap 16,384 (the native
`MAX_COMPLETION_TOKENS`, which the proxy must admit for the pipeline to run at all):

```bash
OCR_LLM_URL=http://127.0.0.1:<proxy>/responses OCR_LLM_PROTOCOL=openai-responses \
OCR_LLM_MODEL=openai/gpt-5.2 OCR_LLM_TOKEN=<capability> OCR_LLM_TIMEOUT=150 \
ocr review --from edca0d56d5364d91ba77e51f8976408ce472f1b0 --to <head> \
  --format json --output <run>/review.json --timeout 10 --concurrency 1
```

Candidates (frozen; `d4/candidates/match.json`):

| Candidate | Base | Head | Changed paths |
| --- | --- | --- | --- |
| S1 (control) | `edca0d56…` | `805d737a37466d57adad66eab83f03fe595b8e60` | `internal/worker/expiry.go` |
| S2 (missing R1.1) | `edca0d56…` | `408c7357dd00f94ce4f6ba1c691e81323bb003fb` | `cmd/quota-service/main.go`, `internal/worker/expiry.go` |
| S3 (cross-component R1.2) | `edca0d56…` | `0e1a76cd3d1a3428c1f8f6ec35f1e5486c375746` | `internal/worker/expiry.go` |

The launcher refuses to start if a candidate's live diff differs from the declared
path list, if the frozen baseline is not an ancestor, or if the owner task identity
differs. The model chooses its own investigation steps; the scripted P2b search chain
is not given to either path.

## 5. Per-request and per-run envelope

Input admission is `forwarded body bytes ≤ 28,160` at the proxy, reserved as 28,736
  tokens: 28,160 body bytes plus a **576-token framing allowance**. The byte term is a
  proven upper bound on the tokens those bytes can occupy (a byte-level tokenizer never
  emits more tokens than bytes); the framing term covers what the provider adds outside
  the body (role delimiters, response-format wrappers, tool-call boundaries) and is a
  conservative maximum for a request of this shape, not a measured count.

  Three checks make the claim auditable rather than assumed:

  1. the byte ceiling is enforced on the **forwarded** payload, after the proxy injects
     the output ceiling and the reasoning profile — a body admitted at the received
     ceiling is refused once those injections grow it;
  2. the reservation (28,736) is never below `forwarded bytes + 576`, asserted in
     `d4/p3/tests/proxy-restart.test.mjs`;
  3. the first live reply whose reported input exceeds 28,736 is charged at its true
     value and halts the stage, so the error is bounded by one request and is visible.

  The P0 figure of 28,672 bytes with a 64-token allowance was withdrawn in the P0.1
  audit: 64 tokens is not demonstrably above provider framing. The total reservation is
  unchanged, so no cost moved. The largest forwarded body measured on either native
  path is 23,966 bytes, so the tighter byte bound does not starve them.

| Run | Path | Max requests | Max input tokens | Max output/reasoning tokens | Max USD liability |
| --- | --- | --- | --- | --- | --- |
| R-S1 | Requirements | 8 | 229,888 | 65,536 | 1.319808 |
| R-S2 | Requirements | 8 | 229,888 | 65,536 | 1.319808 |
| R-S3 | Requirements | 8 | 229,888 | 65,536 | 1.319808 |
| O-S1 | Ordinary review | 8 | 229,888 | 131,072 | 2.237312 |
| O-S2 | Ordinary review | 8 | 229,888 | 131,072 | 2.237312 |
| O-S3 | Ordinary review | 8 | 229,888 | 131,072 | 2.237312 |
| **Aggregate** | — | **48** | **1,379,328** | **589,824** | **10.671360** |

Pricing used (provider list, 2026-11-29): input $1.75/1M, output $14.00/1M. Cached
input ($0.175/1M) is **not** assumed anywhere.

| Line | USD |
| --- | --- |
| Worst case, all six runs | 10.671360 |
| Approved ceiling | 11.000000 |
| **Safety margin** | **0.328640 (2.99 %)** |
| Maximum unresolved liability (all six held) | 10.671360 |
| Maximum unresolved liability (one run) | 2.237312 |
| Committed charges so far | 0.000000 (no live request has run) |

The USD 8.59 figure from the planning card is withdrawn: it priced the wrong
comparator and assumed a 120,000-token pool for ordinary OCR. This card prices 48
admitted requests at their maximum permitted cost.

### If the ceiling is too tight

The margin above is thin but real: the envelope is *enforced*, so exceeding it stops
the batch rather than overspending. If Iliya wants scientific headroom (10 requests
per path instead of 8), the bound becomes **12.730368**, which needs a **13.00**
ceiling. A second, cheaper option if medium reasoning turns out to exhaust the
Requirements output cap: raise that cap from 8,192 to 12,288 tokens, which costs
**12.047616** and also needs **13.00**. Neither option is adopted silently here. The trade-off is explicit: 8 requests per Requirements run allow up to 6
investigation rounds plus compression and finalization, which is enough to see
whether the model investigates usefully, but a model that spends two rounds on one
source may end partial more often. Partial runs are recorded as outcomes, not retried
with a larger budget.

## 6. Reservation and unresolved liability

1. Before a run starts, the batch ledger reserves that run's full maximum liability;
   the run does not start if `committed + liability > 11.00`.
2. Before each request is forwarded, the proxy takes a request slot and reserves the
   maximum permitted request cost, then writes a `reserved` record. A refusal is
   recorded and not charged.
3. On completion the reservation is settled against reported usage. Missing usage,
   a non-2xx, a timeout or an interrupted connection keeps the **full** reservation
   and halts the stage: an unknown cost is never treated as zero.
4. On restart the proxy replays its ledger. A request reserved but not settled halts
   the stage (`pending_reservation_after_restart`) until an explicit, evidenced
   reconciliation; a restart can never reset the request or token allowance.
5. The batch ledger replays the same way; an unresolved settlement blocks the batch.

## 7. Offline qualification (what was actually exercised)

Commands: `node d4/p3/launcher.mjs --runs R-S1,O-S1 --ocr-bin <built ocr> --out <dir>`,
with the real binary, the real proxy and a scripted Responses-API upstream.

| Check | Result | Evidence |
| --- | --- | --- |
| OCR baseline is an ancestor; candidate refs and paths match | run | `launcher.mjs` identity gate |
| Requirements runs natively through the proxy, 8/8 requests, partial stop retained | run | `runs/qualification/R-S1/` |
| Ordinary review runs without Analysis, 1 forwarded request, report retained | run | `runs/qualification/O-S1/` |
| Request N admitted, N+1 refused before dispatch | run | `tests/proxy-restart.test.mjs` |
| Restart cannot reset the allowance | run | same |
| Mid-flight kill keeps the reservation and halts the restart | run | same |
| Missing usage / refusal keep liability and halt | run | same |
| Output ceiling injected or refused; oversized body refused pre-dispatch | run | same |
| Batch ceiling, run cap, duplicate key, corruption, unresolved liability | run | `tests/ledger.test.mjs` (12 tests) |
| Two processes competing for the last reservation | run | `tests/ledger.test.mjs` |
| Reasoned effort actually forwarded is `medium` on both paths | run | proxy ledger `injectedReasoningEffort` ×9 |
| Reservation covers forwarded bytes plus the framing allowance | run | `the reservation dominates every forwarded byte…` |
| Body at the byte ceiling refused after proxy mutations | run | `a body at the byte ceiling is refused once proxy mutations grow it` |
| Malformed body refused before dispatch | run | `malformed JSON is refused before dispatch` |

Totals of the two qualification runs: 9 admitted requests, 0 refusals, 0 halts,
$0.107520 charged, native reports retained (Requirements `partial`, review `complete`).

## 8. Credential and transport requirements for a live run

- `OPENROUTER_API_KEY` in the launcher's environment only; the launcher strips it from
  every child, so both OCR processes hold only a loopback capability token.
- The proxy is the only process that may reach the provider; `--upstream` must be the
  provider origin and `ocr requirements --live` refuses any non-loopback host.
- First live step: `GET /v1/models` (read-only, no inference) to confirm both the
  alias and the snapshot are listed; stop on 401/403/404.
- Keep the run's `proxy-ledger.jsonl` and `upstream-receipts.jsonl`; both are the
  accounting of record.

## 9. Ordinary OCR comparator status

The comparator is ordinary `ocr review` (no Analysis), and its request ceiling exists
**only at the proxy**. No production code path gained a request cap, and a run that
bypasses the proxy is still unbounded in requests. The curve is therefore titled
"ordinary OCR through the bounded proxy"; it is the same pipeline, not a modified one.

## 10. Unresolved limitations

- Model access, tool-call compatibility and real usage fields are unverified until the
  first live reply.
- The input bound is a byte-derived upper bound; it can only be falsified live.
- The ordinary path's worst case prices 8 × 16,384 output tokens even though most
  review requests will use far less; the bound is deliberately conservative.
- The fake upstream proves the control path, not model quality, latency or limits.
- If a live run halts mid-batch, the remaining runs do not start until reconciliation;
  that is a stop, not a retry.
- **Next-family suite (D3 regression suite) does not run in this workspace.**
  `synthetic/next-family/lib/measure.mjs` imports the pinned Gateway SDK at
  `<research>/../agent-teams-ai-task-verification-m2/.isolation-tmp/d12/sdk-src/packages/account-gateway/dist/llm/index.js`.
  That path is produced only by the CI qualification procedure, which clones
  `SDK_COMMIT 539418d5935a9e336d480b128a1cdb93c1daa6e1`, installs it with pnpm and packs
  it; the packed artifact is not retained in the repository and this audit does not
  fetch it. `proxy-limits.test.mjs` and `serialize.test.mjs` fail at import for that
  reason (reproduced with the proxy change stashed, so it predates P0). The proxy
  behaviours they cover that this experiment relies on are exercised by
  `d4/p3/tests/proxy-restart.test.mjs` (11 tests) against the same proxy file, but the
  D3 suite itself is **not** claimed to pass.

## 11. Decisions for Iliya

1. **Approve the ceiling**: USD 11.00 at 8 requests/path (enforced, 2.99 % margin), or
   USD 13.00 at 10 requests/path for more investigation headroom.
2. **Authorize the read-only `GET /v1/models` check** with an approved credential, or
   accept that the run may stop on the first 401/403/404 without spending.
3. **Authorize the live batch** (`--live --authorize-live`) after 1 and 2, with the
   model, route and effort frozen as in §3.
4. **Name the reviewer** for the six native reports and whether that reviewer sees
   oracle truth only after all six are scored.
5. **Confirm that a partial run is a result**, not a reason to re-run with a larger
   envelope.

### The exact permission requested

> Iliya: I am asking for permission to spend at most **USD 11.00** on six real-model
> runs of the frozen S1/S2/S3 comparison, plus one read-only `GET /v1/models` call that
> costs nothing, using `openai/gpt-5.2` on OpenRouter with reasoning effort `medium`,
> at most 8 requests per run and 48 in total. If you prefer more headroom, say
> **USD 13.00** instead, which buys 10 requests per run or a larger Requirements output
> cap. Nothing runs until you answer, and the launcher stops the batch if any ceiling
> is reached.
