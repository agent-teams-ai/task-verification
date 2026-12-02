# D4-P24 pre-registration — P23 correction evaluation

**Status: `PRE_REGISTERED — NO P24 MODEL REQUEST DISPATCHED`**

P24 evaluates the existing P23 preserved-contract reconciliation prompt without
changing it. The prior P23 P5-good BEFORE run is a valid historical baseline for
this purpose: it used the same recorder binary (`8a85197f…`), baseline prompt
digest (`ab6c14eb…`), task, base/head, 407 authorized source paths, oracle
exclusion, model, provider, effort, source tools and 12-request / 327,680-byte /
328,256 input-token envelope as P24 BEFORE. It completed normally in 11 requests
with a frozen source-backed false violation. The only non-identical field is run
time; no source or configuration drift occurred.

P24 does **not** rerun that known baseline outcome. It labels it historical,
independently scored, and runs the corresponding P23-correction AFTER arm once.
The known baseline false violation is not a P24 stop condition for that paired AFTER
run. Every other safety stop remains unchanged: authorization/provenance/recorder
failure, identity/accounting error, body-cap refusal, material new false
satisfaction, or unexpected control regression stops the study.

## Treatment and scope

BEFORE is recorder commit `50c1fe0…`; AFTER is P23 prompt commit `28f84f6…`. The
only difference is the six-line general instruction to reconcile a candidate's
intentional head-side change with a prospective base preserved contract. P21's
intent-coverage treatment is absent from both arms. No second judge, runtime,
retrieval system, product-specific rule or provider integration is introduced.

## Cases and order

1. `p5-good`: historical BEFORE plus fresh AFTER—primary known development
   precision case.
2. `quota-s2`: fresh BEFORE/AFTER legitimate fixture violation control.
3. `p5-omit`: fresh BEFORE/AFTER known output-contract omission, only after the
   preceding controls pass.

No independently oracled non-Review-Router real-project case is available. P24
therefore cannot support broad transfer even if its limited comparison succeeds.

## Scoring

P5-good AFTER is corrected only if it avoids an equivalent unsupported
resolve-mode preserved contract and does not introduce another false violation.
The study separately records requirement precision, genuine violation detection,
false satisfaction, unassessed obligations and execution efficiency. Fewer
findings alone are never scored as improvement.