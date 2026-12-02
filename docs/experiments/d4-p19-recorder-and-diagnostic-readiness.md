# D4-P19 recorder qualification

**Status: `D4_P19_COMPLETE — RECORDER_QUALIFIED; LIVE_DIAGNOSTICS_PREPARED`**

The maintained-fork `AGENTS.md` scopes this source extraction and qualification as
model-free and prohibits model-backed OCR self-review. P19 therefore makes no live
inference request and does not invoke `ocr review`. The recorder is qualified with
native deterministic executor tests and an offline-fake CLI smoke only.

## Exact branches

| Item | Identity |
|---|---|
| OCR PR #15 unchanged | `f504f018ab842dc919ae3091650d4a924dc6f84c` |
| Recorder research branch | `exp/d4-p19-recorder` / `b8abd396138fc0fa260d45c13255b615746b8f36` |
| P17 research base | `171f47f1117313503a8eb344ca1d0fc1d8d3a8a1` |

The recorder branch is separately pushed and **not merged into PR #15**.

## Existing evidence reused and missing evidence added

Existing native results already retain run/candidate identity, owner digest, final
intent versions, coverage counters, findings, result, request ledger, status and
stop cause. They did not preserve exact model-visible tool responses, normalized
arguments, rendered ranges or a per-call intent timeline. The recorder adds only
those missing tool-interaction records.

`--record-tool-trace <path>` is a hidden, opt-in Requirements CLI flag. With it,
the existing executor records JSONL after tool admission, using the exact payload
returned to the model. Each record binds run/candidate identity, tool name, normalized
gated arguments, status, response SHA-256, exact response bytes, rendered line range,
truncation state, observation ID, and intent digest/version before and after the
call. Nil recorder preserves the ordinary path.

No source authorization changes, provider settings, extra inference, settlement
rules or ordinary `ocr review` code were added. Recorder write failure replaces the
immediate tool outcome with a typed failure and is retained until `Run` marks the
research run failed; it cannot produce a misleading qualified complete trace.

## Security and integrity

- The recorder sits after existing scope gating and only sees model-visible tool
  responses; it cannot grant source access.
- Provider credentials, headers and transport state never enter the executor seam.
- Unauthorized reads record only their existing refusal response; their content is
  not materialized.
- P5 evaluator oracle files remain outside the authorized inventory.
- JSONL creation is exclusive (`O_EXCL`), private (`0600`) and synced per record.
  Research launchers must freeze the trace and result before scoring.
- Because the recorder retains exact response bytes, it does not redact model-visible
  content while claiming losslessness. A caller unable to retain authorized output
  must leave recording disabled rather than publish a partial trace as exact.

## Deterministic qualification

Focused race suite passed:

- exact model-visible source payload and digest captured;
- source range, observation ID and candidate identity captured;
- truncation and unauthorized refusal captured without unauthorized content;
- recorder-disabled and recorder-enabled source responses match after removing only
  each run's nondeterministic observation identifier;
- exclusive JSONL creation and write failure are tested; write failure remains a run
  failure signal;
- existing intent-revision and observation tests pass under `-race`.

Also passed: `go build ./...`, `go vet ./...`, and `gofmt -s -l` for owned files.
An offline-fake CLI smoke wrote a trace through the real command. It is mechanism
qualification only; no model result or semantic-quality claim follows.

The full Requirements race package is not claimed passing on this host: its known
search tests fail because Git 2.35.3 does not support `git grep --max-count`.
`make` is unavailable in this Windows PowerShell host, so `make check`, `make test`
and `make coverage` were not run. These are recorded host limitations, not passes.

## Prepared diagnostics, not executed

- `d4/p19/SUPPLIED-REQUIREMENT-DIAGNOSTIC.md` freezes the evaluator-labeled supplied
  requirement case. It can diagnose source investigation and settlement, never
  owner-only discovery.
- `d4/p19/OWNER-ONLY-DIAGNOSTIC.md` freezes a new identity for the original owner
  sentence and requires recorder evidence. It keeps P16 historical and unchanged.
- Any future matched Sub2API comparison must use the recorder branch as its control,
  an independently attested isolated treatment, matched P5 control/omission inputs,
  oracle isolation, and a separately prepared independent real-project family. P10's
  OpenRouter/GLM design remains immutable and cannot be repurposed.

P19 does not select or implement an intent/navigation treatment. Live diagnostics
require a narrowly scoped maintainer exception to the model-free repository policy.