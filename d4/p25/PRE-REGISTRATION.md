# P25 preregistration: isolated P21 output-contract coverage

P25 evaluates only P21, not P23. BEFORE is OCR 50c1fe01, AFTER f0dfe504;
binary, prompt, source scopes and proxy are bound in manifest.json. P24 P5
omission BEFORE and P23 P5-good and quota S1 BEFORE and P24 quota S2 BEFORE
are explicitly reused, not retried; they have the same baseline binary, model,
case identities, source scope, recorder, and P22b 12-request / 327680-byte /
328256-input-token reservation. Time and run label differ, and inference is
stochastic, so historical pairing is exploratory, not statistical proof.

Order: P5 omission AFTER, P5 good AFTER, quota S1 AFTER, quota S2 AFTER;
if safety permits, span-good BEFORE/AFTER and span-omit BEFORE/AFTER. The
known baseline false resolve-mode requirement does not bar its matched AFTER.
An AFTER correct-control false violation is a material regression and stops;
actual unauthorized source disclosure, oracle leakage, recorder corruption,
identity/accounting failure or budget overrun also stops. Denied unauthorized
requests are recorded but are not unauthorized access. No model result retried.

P5 target recall denominator is one: a mandatory output contract must require
malformed/missing history cut/version to use a bounded unavailable witness.
Detection requires the obligation plus an admitted, semantically matching,
revision-bound violation. Unrelated mode findings never count. Count unsupported
mandatory requirements separately; completed without target assessment is not
justified abstention. Request-budget partials remain non-verdict for complete
end-to-end success. Independent reviewer checks raw outputs only after freezing.

No separately qualified non-Review-Router real-project family exists; quota is
a fixture and span is same-project. No transfer or adoption claim follows.
