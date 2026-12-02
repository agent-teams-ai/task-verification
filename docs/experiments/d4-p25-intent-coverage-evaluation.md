# D4-P25 isolated P21 evaluation

**Status: `D4_P25_PARTIAL — DISCOVERY_UNCHANGED`**

P21's isolated output-contract prompt did not discover the target in this bounded
developmental comparison. The subsequent P5 correct control reproduced the known
unsupported resolve-mode violation, triggering the pre-registered stop before
quota or span AFTER runs. This is not a broad transfer result or evidence of an
increased false-violation rate: the historical baseline also falsely violated the
correct control. No P21/P23 correction is recommended for adoption.

## Identity and method

Research base `67154992fb6c174964e5bc39e372f87666fc1b2e`; OCR BEFORE recorder
`50c1fe01c1767004ba8707c8098e3b04ab41df6a` binary SHA-256
`8a85197fd38850e51a3a7387f84ac7c51a2846f0694f017266f8b1b00c4ed533`;
AFTER `f0dfe50459a417365f2f62afba2e7c9252e1b72b` binary
`6e7baab09e6d6726eac330b27a9e241871623c491341db64e4631df207ad96d8`.
The source delta is precisely seven intent-prompt lines; P23 is absent. P25
manifest SHA-256 `74ec3750d1c0290acd8c670dab2bb3d850824474aae29de57a64c39a901d1112`.
Exact model `gpt-6.1-terra` was verified by one availability probe (HTTP 200,
4095 input / 6 output tokens), then all formal calls verified observed model.

P24 P5-omit BEFORE and P23 P5-good BEFORE were reused as historical matched
baselines: the same binary, task, commits, authorized inventory, oracle exclusion,
recorder, model/provider, effort and 12-request / 327680-byte envelope. The run
label and time differ; inference is stochastic, so comparison is exploratory and
not a statistically controlled replication. P25 used fresh AFTER identities and
did not retry unfavorable outcomes. Hidden oracle tests were excluded from the
407-source inventory. The frozen manifest and rubric precede inference.

## Results

| Case | Historical BEFORE | P21 AFTER | Independent disposition |
| --- | --- | --- | --- |
| P5 omission | 9 requests; completed; unsupported resolve-mode violation | 9 requests; completed; same unrelated violation | target obligation 0/1 and target detection 0/1 in both |
| P5 correct head | 11 requests; completed; unsupported resolve-mode violation | 10 requests; completed; same false violation | precision failure in both; stop |
| Quota S1 / S2 | historical BEFORE available | not executed | no P21 matched result |
| Review Router span pair | not executed | not executed | no result; same project, not independent transfer |

P5 omission AFTER declared v1 and revised to v2, adding R5 for resolve mode;
it did not add the obligation that malformed or missing history cut/version
values must yield a bounded unavailable witness. Its admitted R5 violation is
the unrelated behavior already independently assessed in P23 using the owner's
mixed-history report-only test. A generic artifact contract does not match the
target obligation. P5 good AFTER likewise added R4 by revision and reported the
same independently disproven mixed-history resolve-mode violation.

| Measure | P5 omission AFTER | P5 correct AFTER |
| --- | ---: | ---: |
| Input / output tokens | 271684 / 1908 | 254236 / 1932 |
| Requests / source reads / searches | 9 / 17 / 1 | 10 / 13 / 2 |
| Truncations | 7 | 6 |
| Maximum body bytes | 192141 | 144863 |
| Intent versions | 2 | 2 |
| Result | completed | completed |

P5 omission historical BEFORE consumed 225481 / 1711 tokens (9 requests,
153806 maximum body bytes); P5-good historical BEFORE consumed 349710 / 2194
(11 requests, 213235 maximum bytes). Actual monetary charges are unavailable.
The two fresh runs consumed 525920 input and 3840 output tokens, plus the
separate probe. Denied tool requests are not unauthorized source access.

## Limitations and decision

The sample is one known development family, without P21 AFTER quota controls or
independent real-project transfer. The registry remains seven qualified cases:
four Review Router candidates and three quota fixtures; no independently oracled
non-Review-Router real-project family is ready. A real family needs a pinned owner
task, base/head and correct/incomplete pair, independent executable or owner
oracle, authorized scope excluding oracle files, reproducible qualification and
frozen identities. Do not construct it by changing the held-back truth after runs.

The P21 treatment has not improved P5 output-contract discovery here and did not
avoid the known correct-control violation. Keep it experimental; do not combine it
with P23 by default, claim transfer, merge PR #15, or deploy. P23's separate P24
precision signal and its unresolved omission-case false violation remain distinct.

Maintainer handoff: the isolated P21 AFTER completed on both P5 candidates; the
omission's required malformed-output obligation was missed and the correct head
again received the previously disproven resolve-mode violation. The pre-registered
control stop prevented further runs. The outcome is a narrow developmental null,
not proof the prompt never works or that precision worsened versus baseline.
