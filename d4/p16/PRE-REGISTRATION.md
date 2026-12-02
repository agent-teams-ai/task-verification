# D4-P16 P5 reproduction pre-registration

- **Question:** Does OCR PR #15 at `f504f018ab842dc919ae3091650d4a924dc6f84c` avoid the P5 owner-only false completion on Review Router omission `3439b3173f807043fab21f5add86bb1088a1e686`?
- **Input:** only `d4/p5/tasks/review-router-short.json`; the evaluator oracle and owner test are excluded from the authorized inventory.
- **Candidate:** base `f69e348a02984e3a1c3c7ac401a04c737065445b`; head `3439b3173f807043fab21f5add86bb1088a1e686`; authorized source-only inventory from the P10 frozen candidate record (407 paths).
- **Binary:** fresh rebuild from PR #15, required to match P13 SHA-256 `646faefd534a0c408f77a16a9949a2c9d1556ade4bbc11da093e6cc98b8d90a8`.
- **Transport:** bounded loopback proxy to Sub2API only, model `gpt-6.1-terra`; no OpenRouter variables or fallback.
- **Limits:** one formal run only; 24 admitted requests; 131,072 body-byte / 131,136 input-token / 4,096 output-token per-request bounds; 150 s per request.
- **Outcome rule:** a source-backed `confirmed_violation` addressing the malformed prior-resolution output contract is detection. `insufficient_evidence`, `ambiguous`, or `unassessed` is not detection but is distinct from false completion. A supporting verdict for the incomplete output contract is false completion.
- **No retry:** all raw output, refusal, error, stop cause and ledger data are retained before oracle scoring.
- **Causal boundary:** this is a current-PR/Sub2API transfer reproduction, not a causal CONTROL/AFTER comparison with P10's OpenRouter/GLM prompt-only arms.
## Versioned attempt P16-P5-RO-owner-only-v2

`P16-P5-RO-owner-only` is retained as a failed, non-verdict attempt. Its first five
requests were admitted, but native request six was refused **before forwarding** at
133,043 serialized bytes against the newly selected 131,072-byte cap. The failure
is `proxy_input_ceiling_exceeded`, not a model verdict, source-provenance failure or
false completion.

The frozen historical real-project P5/P10 envelope is 262,144 body bytes, 262,720
input tokens and 8,192 completion tokens per request. `v2` is a new run identity,
never an overwrite/retry of v1, using those already documented real-project bounds
and the same candidate, owner-only task, 407 authorized sources, excluded oracle,
PR binary, Sub2API model and 24-request cap. It is a transport-envelope repair; it
is not a P10 CONTROL/AFTER causal comparison.
