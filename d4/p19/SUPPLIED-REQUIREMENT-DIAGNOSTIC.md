# D4-P19 supplied-requirement diagnostic manifest

**Label:** `SUPPLIED_REQUIREMENT_DIAGNOSTIC` — not autonomous discovery.

- **OCR recorder branch:** `exp/d4-p19-recorder` at
  `b8abd396138fc0fa260d45c13255b615746b8f36`.
- **Candidate:** Review Router base
  `f69e348a02984e3a1c3c7ac401a04c737065445b`; omission head
  `3439b3173f807043fab21f5add86bb1088a1e686`.
- **Scope:** the frozen P5 source-only inventory (407 authorized files); the owner
  oracle test is excluded.
- **Input mode:** the native supplied-requirements interface (`--task-file` with
  structured requirements), not `declare_intent`.
- **Supplied requirement:** the diagnostic requirement will state that a reported
  resolution-history fact must use a bounded unavailable representation when its
  required history fields are malformed or unavailable. It is evaluator-authorized
  diagnostic input, not owner-task text and not evidence of autonomous discovery.
- **Transport if later authorized:** bounded loopback Sub2API only,
  `gpt-6.1-terra`; no OpenRouter fallback.
- **Limits:** retain P5/P16 real-project bounds: 24 requests, 262,144 body bytes,
  262,720 input tokens and 8,192 output tokens per request.
- **Scoring:** source-backed violation of this supplied obligation is a source
  investigation/settlement result only. It must not be reported as owner-only
  requirement recall.
- **Retention:** use `--record-tool-trace`; freeze result, trace, proxy ledger and
  receipt before evaluator scoring. Do not dispatch in P19.