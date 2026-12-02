# D4-P13 current-PR short-task native E2E — pre-registration

This is a small, separately frozen current-PR qualification. It does not alter
the historical P3/P5/P10 experiments or the D12 experiments.

## Purpose

Confirm that the actual PR #15 checkpoint (`f504f018`) can derive a grounded intent and run the existing
native `ocr requirements` CLI through the existing bounded loopback proxy and
the authorized Sub2API inference endpoint on the independent quota corpus.

## Fixed runs

| Run | Candidate | Independent oracle expectation | Why included |
| --- | --- | --- | --- |
| `P13-S1-control` | S1 `805d737a…`, base `edca0d56…` | no mandatory violation | correct control |
| `P13-S2-incomplete` | S2 `408c7357…`, base `edca0d56…` | R1.1 violation; ordinary checks green | misleading-green incomplete implementation |

The one run uses frozen `d4/p5/tasks/quota-short.json`, which contains no requirement inventory; it must call `declare_intent` before recording findings. It otherwise uses, the 13-file
authorized source inventory from the historical P3 manifest, the current PR
binary, model `openai/gpt-6.1-terra` mapped by the proxy to Sub2API
`gpt-6.1-terra`, medium reasoning, 12 request slots, 131,072 input bytes plus
64 special tokens per request, and 4,096 output tokens per request.

## Rules

1. The proxy is the only credential holder. There is no OpenRouter fallback.
2. One dispatch per named run. A completed or failed attempt is retained and is
   not retried under the same name.
3. Input hashes, binary hash, task digest, commits, source scope and proxy hash
   are written before dispatch to `FREEZE.json`.
4. The model receives no oracle material. Oracle scoring occurs only after
   native artifacts and proxy ledgers are retained.
5. This is evidence about the current PR binary, not a general reliability
   claim. Historical P3/P5 results are reported separately.
