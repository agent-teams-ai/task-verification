# Native check-citation evaluation — outcome and limitation

The single pre-registered native run was dispatched at 2026-12-02T15:05:04Z
against the frozen control task and admitted `ordinary-checks` evidence. It did
**not** complete the pre-registered protocol:

- Native exit code `1`; `forwardedRequests: 1`; `observedModels: ["gpt-6.1-terra"]`.
- Charged 1,900 input / 132 output tokens on the one forwarded request.
- The second request was refused by the proxy with `429 request_cap` because the
  launcher reused the V1 `proxyArgs` hard-coded `--max-requests 1` instead of
  the pre-registered cap of 3. This is a launcher/configuration defect, not a
  model verdict, a check-citation failure or a provider failure.
- Statuses are `unassessed` for R1/R2/R3 and there are zero findings. The run is
  explicitly `execution_failed`; it is **not** evidence that a source-only
  decision occurred and **not** evidence about native check citation.

No retry was made: the pre-registration fixes one run with no retry. The
launcher is left unchanged so its hash continues to match `FREEZE-NATIVE.json`.
Consequently live native check citation remains **unmeasured** in D12-B4. The
native check-citation path is still covered only by deterministic Go tests, as
it was in B3. This does not affect the V2 BEFORE/AFTER comparison, which used
the frozen research harness and completed validly.

Deterministic native safety evidence is retained in the frozen B3 native runs
and re-verified here through `internal/requirementstask` tests.
