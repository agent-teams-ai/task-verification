# D4-P3 offline launcher

One bounded launcher for the frozen S1/S2/S3 comparison, plus the shared admission
it relies on. This directory is the P0 deliverable: it qualifies the two native OCR
paths offline against a fake upstream. It authorizes no paid inference.

## What runs

| Path | Native command | Notes |
| --- | --- | --- |
| R | `ocr requirements --live …` | investigation loop; request budget is native (`budgetClient`), output cap from `--max-completion-tokens` |
| O | `ocr review --from <base> --to <head>` | ordinary Review pipeline, **no `--analysis`** |

Both commands point `OCR_LLM_URL` at the loopback proxy. The child environment
carries no provider credential, so a direct provider call has nothing to authenticate
with. `ocr requirements --live` additionally refuses any non-loopback host.

## Usage

```bash
# 1. Verify the frozen identities, the candidate refs and the owner task; no process starts.
node d4/p3/launcher.mjs --dry-run --out /tmp/d4p3

# 2. Offline qualification of both native paths (fake upstream, no credential, no spend).
node d4/p3/launcher.mjs --runs R-S1,O-S1 --ocr-bin /path/to/ocr --out /tmp/d4p3

# 3. A live run (NOT authorized by this directory; needs the owner's ceiling approval).
OPENROUTER_API_KEY=… node d4/p3/launcher.mjs --live --authorize-live --ceiling-usd 11 --ocr-bin /path/to/ocr
```

Artifacts per run: `command.txt`, `environment.json`, `run.log`, `proxy.log`,
`proxy-ledger.jsonl`, `upstream-receipts.jsonl`, `receipt.json`, and the native
report (`review.json` or `requirements/result.json`). The batch state is
`ledger/batch-ledger.jsonl`; `result-manifest.json` summarises the batch.

## Enforcement, tier by tier

1. **Batch (USD).** `ledger.mjs` reserves each run's maximum liability before the run
   starts, refuses when `committed + liability` exceeds the approved ceiling, and
   replays the append-only log on every start. An unresolved settlement keeps its
   full liability and blocks the batch.
2. **Per request (requests, input bytes, output cap).** The proxy takes a request
   slot and reserves the maximum permitted request cost before forwarding. It
   refuses an oversized body or a declared output ceiling above the cap, injects the
   capped output ceiling when absent, and pins the reasoning effort and service tier.
3. **Evidence.** Every admission, refusal and settlement is a ledger record. A
   request reserved but never settled is what a kill leaves behind; the proxy halts
   on replay (`pending_reservation_after_restart`) instead of forgetting it.

## What is proven, and what is not

Proven offline (see `RUNS.md`, `runs/qualification/`):

- both native entry points run through the proxy; the fake upstream receives every
  request and no direct call exists;
- request N admitted, N+1 refused, before dispatch;
- the Requirements run stops partial at its native 8/8 budget, findings retained;
- restart replays the ledger and cannot reset the allowance;
- missing usage, refusals and mid-flight kills keep their reservations and halt;
- the reasoning effort actually forwarded is the pinned one for both paths.

Not proven:

- **Model availability.** No credential exists in this workspace and a paid probe is
  not authorized. `openai/gpt-5.2` is listed by the provider at the prices used here;
  that does not establish account access.
- **Exact billed input tokens.** The admission bound is
  `forwarded body bytes (≤ 28,160) + 576 framing tokens`, a proven upper bound for the
  byte term and a conservative maximum for the framing term, not a token count. It is falsified on the first live reply if reported input exceeds the
  ceiling; the proxy then charges the truth and halts.
- **Live provider behaviour.** The fake upstream is not a provider: it proves the
  control path, not model quality, latency, rate limits or the real usage fields.
- **Per-request request caps on the ordinary path inside OCR.** The cap is enforced at
  the proxy boundary, not by a change to the review engine; a non-proxy run has no cap.
