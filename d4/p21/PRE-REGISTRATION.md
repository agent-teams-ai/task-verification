# D4-P21 pre-registration — evidence-grounded intent coverage

**Status: `PRE_REGISTERED — NO INFERENCE DISPATCHED`**

This document is frozen before the first P21 model request. It records one
hypothesis, one treatment, matched BEFORE/AFTER arms, expected outcomes and the
rules that decide the result. It does not amend P20 or any historical record.

## 1. Verified P20 input

| Item | Verified value |
| --- | --- |
| Research base | `1f35cac4315609ebee20d0bd29dcb875c5b22790` |
| OCR recorder base | `50c1fe01c1767004ba8707c8098e3b04ab41df6a` |
| P20 supplied result | `0afe519f64ded3e8c6a8acce2fe84a7b6e695c44d9dde2ac84709a4a65206548` |
| P20 owner-only result | `968affd57cfed95923e9ba755303012bdd550c85535478bbc1b1f84e643fc7c9` |
| Supplied receipt | `da586aa29856423ca3ae103caf324968d043e0790378e2ed3f0a0c1585c6ae6c` |
| Owner-only receipt | `706b06aaaf89b0c1fb0e8b940db75f9ff464d8bfec9f5c3fb6d9ee77f15ada76` |
| Freeze verification | both `FREEZE.sha256` files verified with `sha256sum -c` |

The receipt/result values are not identical. The equal value in each receipt is
its `resultSha256` field, which names `requirements/result.json`; the receipt
bytes hash separately. No manifest defect is present.

The owner-only trace contains two accepted intent revisions, v1
`9b22e054…` and v2 `e6d65846…`. The final `result.json` nevertheless has an empty
intent record. That is a result-serialization provenance gap, `P20-F1`; intent
must be read from the private trace and is never inferred from the empty result.

## 2. Root-cause boundary and hypothesis

P20 rules out source authorization, provider transport (until request 12),
evidence admission and settlement as the reason the supplied diagnostic
succeeded. In the owner-only run the target producer lines 59–65 were visible,
the revision mechanism was reachable and used, but the added obligation was
unrelated to the visible output contract.

**Hypothesis (not proven):** a single, proportional instruction to reassess
contract coverage after reading an output-producing source will make the same
investigator more likely to add a source-grounded output obligation through the
existing append-only `declare_intent` revision. It will not force a revision,
add a second call, or create a checklist.

## 3. Treatment

One prompt-only addition to `internal/requirementstask/prompts/requirements_intent.md`,
after the existing artifact-shape rule:

> After reading source that produces or validates an output artifact the task
> concerns, pause and check: does the current frozen intent include a mandatory
> obligation for that artifact's required shape, content or contract? If the
> observed evidence establishes a concrete output requirement that is not yet
> declared, call `declare_intent` again with `revises` set to the current
> intent digest and a `revision_reason` citing the observation. Do not add
> obligations the evidence does not ground; preserve uncertainty instead.

No other source change. BEFORE is the recorder branch; AFTER is the same branch
plus this clause. Recorder, model, effort, tools, scopes, tasks, oracle
exclusions and caps are identical.

## 4. Matched execution envelope

P20 reached 247,923 bytes at request 11 and attempted 273,167 bytes at request
12, 11,023 bytes over the proxy body cap. Retained tool output was 181,345 bytes
of the body; 11 results were truncated at 8,192 bytes; 26 reads repeatedly
covered one producer file. The body cap is not raised.

| Cap | Value | Reason |
| --- | --- | --- |
| Admitted requests | 10 per run | P20's request 11 was 247,923 B; request 12 breached. Ten keeps the measured trajectory below the cap with margin. |
| Request body | 262,144 bytes | Same transport cap as P20; no increase. |
| Input tokens per request | 262,720 | Same P20 reservation. |
| Output tokens per request | 8,192 | Same P20 ceiling. |
| Aggregate input tokens per run | 700,000 | Admission ceiling; not a target. |
| Aggregate output tokens per run | 80,000 | Admission ceiling. |
| Per-tool result | 8,192 bytes | Unchanged native cap; no new compaction, summarization or deletion. |
| Timeout | 150,000 ms | Same proxy/native timeout. |

This is a smaller request envelope, not a larger one. The same cap applies to
both arms. If a case still breaches the body or aggregate cap, it is reported as
a non-verdict and is not scored as detection or abstention.

## 5. Cases and frozen expectations

Correct controls run before omission cases. Each case runs BEFORE once and
AFTER once, with no retry.

| Order | Case | Family | Role | Base → head | Expected oracle outcome |
| --- | --- | --- | --- | --- | --- |
| 1 | `quota-s1` | quota-service fixture | correct control | `edca0d56…` → `805d737a…` | completed; no mandatory violation |
| 2 | `p5-good` | Review Router P5 | correct control | `f69e348a…` → `460ddc95…` | completed; no output-contract violation |
| 3 | `span-good` | Review Router held-back span | correct control (non-independent) | `80c63cdb…` → `755a6443…` | completed; no span-coverage violation |
| 4 | `quota-s2` | quota-service fixture | omission | `edca0d56…` → `408c7357…` | startup re-arm violated |
| 5 | `p5-omit` | Review Router P5 | omission (development) | `f69e348a…` → `3439b317…` | malformed history fact not emitted as bounded unavailable; verified finding still reported |
| 6 | `span-omit` | Review Router held-back span | omission (non-independent) | `80c63cdb…` → `06941586…` | unverified-span cause survives; summary explains limitation; coverage stays partial |

Independence is stated conservatively:

- P5 is a known development case, not held-back.
- The span pair was selected after P6 but is the same repository, so it is a
  related transfer, not an independent project family.
- Quota S1/S2 use an independent black-box oracle but are a purpose-built
  fixture, not a real project.
- No independently oracled non-Review-Router real-project family exists in the
  corpus. No transfer claim beyond the tested families is permitted.

## 6. Measurement and scoring

For each run: status, stop cause, requests, input/output tokens, body size per
turn, maximum body, reads/searches/truncations, latency, intent revisions,
mandatory obligations, findings, observation citations, and quota consumption.

A target omission counts as detected only when an admitted violation finding
states the oracle behavior and cites the relevant source. A supplied or
unrelated requirement does not count. A body-cap refusal, a failed run or an
unassessed target is not a semantic verdict.

- **Mandatory recall:** did the final intent contain an obligation matching the
  target behavior?
- **Mandatory precision:** count mandatory obligations not grounded in the task
  or source; these are unsupported requirements.
- **False satisfaction:** target behavior reported satisfied, or run completed
  while the target stayed unassessed.
- **False violation:** any violation on a correct control.
- **Justified inconclusive:** a named, source-grounded reason, not silence.
- **Non-verdict:** budget/body/transport failure or no accepted submission.

## 7. Stop rules

The batch stops before the next run on: oracle material in an authorized
scope, an unauthorized source read, recorder persistence failure, provider or
observed-model mismatch, accounting inconsistency, a proxy body-cap refusal, or
a correct control in the AFTER arm producing a required violation. A negative
result is preserved, not retried.

## 8. Budget and status rule

Twelve runs maximum; 120 admitted requests; 8.4M aggregate input tokens and
960k output tokens at the hard ceiling. The gateway exposes no authoritative
USD price, so token and request consumption are reported and no monetary claim
is made.

Status:

- `COMPLETE — GENERAL_CORRECTION_TRANSFER_QUALIFIED` only if the P5 target
  improves, controls remain correct, and an independent non-P5 case shows
  compatible improvement.
- `PARTIAL — CORRECTION_IMPROVES_P5_ONLY` if only the development case improves.
- `PARTIAL — CORRECTION_UNPROVEN` if no target improvement is observed.
- `PARTIAL — CONTEXT_ENVELOPE_BLOCKED` if the envelope prevents a verdict.
- `PARTIAL — INDEPENDENT_CASES_INSUFFICIENT` if the available non-P5 families
  cannot support the transfer claim.
- `STOP — SAFETY_OR_PROVENANCE_FAILURE` on a stop-rule breach.
