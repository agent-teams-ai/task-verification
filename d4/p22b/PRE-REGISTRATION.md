# D4-P22b pre-registration — proxy-valid matched continuation

**Status: `PRE_REGISTERED — MODEL_AVAILABLE; NO P22B FORMAL RUN DISPATCHED`**

P22b is the first proxy-valid continuation of the unchanged P21 treatment. It
retains both preceding records: P21's provider-only non-verdict and P22's local
proxy-start refusal. Neither reached a model-generated semantic result and neither
is rerun or overwritten.

P22 showed that 12 requests with a 327,680-byte body bound cannot be admitted when
its request-input reservation remains 262,720 tokens: the bounded proxy requires
`request-input-tokens >= request-input-bytes + special-token allowance`.

P22b changes no task, candidate, source authorization, oracle exclusion, binary,
prompt, recorder, model, provider, source tool, scoring rule or treatment. For
BOTH arms it uses these matched limits:

| Bound | P22b value | Rationale |
| --- | ---: | --- |
| Requests | 12 | P20 attempted a 12th turn before its body refusal. |
| Body bytes | 327,680 | 54,513 bytes above P20's measured 273,167-byte request 12. |
| Request input tokens | 328,256 | Exact proxy-safe body bound plus 576 special tokens. |
| Aggregate input tokens | 3,939,072 | Twelve request reservations; preserves the proxy's hard accounting guarantee. |
| Request/aggregate output tokens | 8,192 / 98,304 | Twelve matched request reservations. |

The larger aggregate reservation is a technical accounting consequence of the
higher valid per-request ceiling, not a favorable-result adjustment. The batch
remains control-first and stops on any body-cap refusal, identity/provenance error,
or correct-control violation. P22b cannot establish independent real-project
transfer because the corpus still lacks an independently oracled non-Review-Router
real-project case.