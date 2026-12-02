# D4-P19 owner-only diagnostic manifest

**Label:** `OWNER_ONLY_AUTONOMOUS_DISCOVERY`.

- **Owner task:** `d4/p5/tasks/review-router-short.json`, SHA-256
  `2f823a5d16ea85cddf493b94564c48730f87f337e411f48c269639783afd3387`;
  no requirement list or evaluator description is permitted in model input.
- **Candidate/scope:** same P5 base/head and 407-file source-only inventory as the
  supplied diagnostic; oracle test excluded.
- **OCR branch:** recorder branch `b8abd396138fc0fa260d45c13255b615746b8f36`.
- **Provider if later authorized:** bounded loopback Sub2API only,
  `gpt-6.1-terra`; same P5/P16 real-project limits.
- **Run identity:** a new versioned identity, never P16's identity. P16 remains
  historical evidence and is not retried.
- **Recorder:** `--record-tool-trace <private research artifact>` is mandatory.
  Freeze exact model-visible tool responses, normalized gated arguments, rendered
  ranges, truncation state, observation IDs and intent versions before scoring.
- **Scoring:** determine whether the output contract was reached, truncated,
  recognized, added through intent revision, or omitted. Unknown stays unknown.
- **Policy:** no live dispatch occurs in P19 under the maintained-fork model-free
  qualification instruction.