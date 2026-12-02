# D12-B3 — evidence safety hardening and Sub2API live qualification

**Status: `D12_B3_COMPLETE — EVIDENCE_HARDENED; LIVE_QUALIFIED`.**

This stage corrected a confirmed evidence-sufficiency defect from D12-B2,
qualified the reinstalled local Sub2API gateway and `gpt-6.1-terra` with the
native OCR protocol, dispatched the frozen Direction B arms exactly once each,
and ran three pre-registered native assessments. It did not merge, deploy or
change PR #15.

## 1. Exact identities

| | |
| --- | --- |
| OCR repository | `agent-teams-ai/open-code-review` |
| OCR branch | `exp/d12-b2-evidence-assisted` |
| OCR base | `87816559a8f33c0f3558a461cf095b597eb52ba1` |
| OCR head | `cdc8ca923f1bb54c00de25c45b951daf8a5b880f` |
| Research branch | `exp/synthetic-live-pilot-01` |
| Research base | `bda5d5c7a6193377ed38a5c71ddfdf84d650bc42` |
| PR #15 head | `f504f018ab842dc919ae3091650d4a924dc6f84c` (unchanged, Draft, unmerged) |
| `main` | `5da4f4f9f2ef08a3a9f0f77a09e7252ab3647a54` (unchanged) |

The OCR change is one commit on the research branch; it does not touch
`exp/d4-requirements-investigator` or `main`.

## 2. Sub2API deployment and authentication

| | |
| --- | --- |
| Container | `sub2api` / `c2f47b68f609` |
| Image | `weishaw/sub2api:latest` (`0.2.26`) |
| Image digest | `sha256:2fae951d1050f0e0d4d62c1691af9ff919439201f3fec0b5ab7f4aefee83a8fa` |
| Created | `2026-12-02T12:35:01.965600982Z` |
| Health | `healthy` |
| Port | `0.0.0.0:8080->8080/tcp` |
| Compose file | `D:\Project\sub2api-standalone\sub2api\docker-compose.local.yml` |
| API base | `http://127.0.0.1:8080/v1` |
| Older deployment | `c19r1-sub2api` at `127.0.0.1:18081`, not used |

The previous `403 INSUFFICIENT_BALANCE` no longer occurs. Unauthenticated
`GET /v1/models` returns `401 API_KEY_REQUIRED`; the approved key from the
existing OpenCode Sub2API provider returns `200` with 31 models, including
`gpt-6.1-terra`. The key was read from a private temporary file by the proxy
only. It was never printed, logged, committed or placed in an artifact; a
byte-scan of both repositories found zero occurrences.

No balance, subscription, administrator, database or container record was read
or modified. The older deployment and other providers were left untouched.

## 3. Model and protocol qualification

Model: **`gpt-6.1-terra`**. Endpoint: **`POST /v1/responses`**. Five separately
recorded probes were made before any formal arm:

| Probe | Result |
| --- | --- |
| JSON-schema output | `200`, `{"ok":true}`, model `gpt-6.1-terra`, usage present |
| Function call | `200`, `submit({"answer":42})`, `call_id` present |
| Tool-result continuation | `200`, `function_call_output` accepted and answered |
| Streaming | `200 text/event-stream`, 14 SSE frames, `response.completed`, usage present |
| `reasoning.effort=low` | `200`; 0 reasoning tokens on the trivial prompt |

The gateway accepts `store:false`, `service_tier:"default"`, medium reasoning,
`instructions`, tools and `tool_choice:"required"`. The observed model identity
is the mapped provider id `gpt-6.1-terra`; no `provider` field is returned.

## 4. Evidence-sufficiency audit

D12-B2 admitted a check when the caller declared `exercises`, and
`CheckSet.Supports` accepted a passed check with that claim as satisfaction.
Answers to the required questions:

1. **Who assigns `exercises`?** The operator who supplies `CheckEvidence`. The
   engine does not derive it.
2. **Is the coverage claim independently validated?** No. Admission validates the
   enum, the requirement id and the status/count consistency, not the test body.
3. **Can a check incorrectly claim coverage?** Yes. A wrongly mapped note or a
   trivial test can declare `exercises` without asserting the behaviour.
4. **Can a passing test support a requirement its assertions do not establish?**
   In D12-B2, yes. That is the confirmed defect.
5. **Can a forged or stale check create satisfaction?** Stale revisions and
   foreign candidate digests are refused, and the digest is recomputed rather
   than trusted. A forged *coverage claim* was not detectable; it could create
   satisfaction because no independent source observation was required.
6. **Is source evidence required?** It is now required for satisfaction. A
   failing exercised check may still establish a violation on its own.
7. **Can a green suite override contradictory source evidence?** No. A verified
   violation outranks a check satisfaction, and contradictory exercised checks
   settle as inconclusive.
8. **Does native semantics preserve the frozen Direction B contract?** It now
   preserves the pilot's principle that an insufficient check result cannot
   satisfy a requirement. D12-B2 had weakened that principle; this stage restores
   it.

A revision-bound execution result is trustworthy as an execution fact. It is
not, by itself, evidence that the required behaviour is correct.

## 5. Confirmed defect and correction

**Defect.** Check-only satisfaction. A passed check plus the operator's own
`exercises` claim settled `supported_satisfaction` with no independent reading
of the behaviour.

**Correction (OCR `cdc8ca9`).**

- A check-cited satisfaction settles `supported_satisfaction` only when the same
  run also accepted a **source-cited satisfaction** for that requirement.
- A check-only satisfaction settles `insufficient_evidence` with
  `check evidence alone cannot establish satisfaction: no source observation of
  the required behaviour was recorded for <id>`.
- A failed exercised check still supports `confirmed_violation` alone.
- Conflicting exercised checks still settle as inconclusive ahead of both.
- `Supports` remains the structural predicate; corroboration is a settlement
  rule, so structural validation and semantic interpretation stay separate.

**Bounded mode.** A bounded run has no source tools, so the old prompt asked for
an observation that could not exist. `buildBundleSections` now performs the only
truncation, and `sealBundleSections` records each visible section as a real
observation at the candidate head with a `bundle:<digest>` content id. The
rendered header names `observation_id` and `lines 1-N`; bytes past a truncation
marker are not citable.

**Untrusted operator text.** Check id, command, environment, provenance, tested
paths, coverage notes, observed text and limitations are single-line and bounded
at admission (128/512/256/512 bytes; 64 files at 256 bytes; 32 notes at 300
bytes; 16 limitations at 300 bytes). An over-limit value refuses the check; the
rendered section is additionally cut at 65,536 bytes with an explicit marker.
Line breaks cannot introduce a second `status:` or `coverage:` line.

## 6. Adversarial regressions

`checks_adversarial_test.go` adds deterministic coverage for check-only
satisfaction, violation precedence, conflict precedence, optional/ambiguous
settlement, stale/foreign/missing identity, forged digest, unexecuted statuses,
bundle truncation, unobserved citations, source-plus-check corroboration, and
over-limit or multi-line operator text. The bounded AFTER test now cites the
bundle observation id for each file together with the exercising check.

## 7. Frozen Direction B live result

Both arms were dispatched exactly once through the amended bounded proxy, with
the same model, prompt, schema, bundle and request limits.

| | BEFORE | AFTER |
| --- | --- | --- |
| Attempt | `att-d12b-before-20261202T132027452Z-b0b057` | `att-d12b-after-20261202T132041444Z-71acd6` |
| Forwarded requests | 1 | 1 |
| Input / output tokens | 4,565 / 603 | 5,174 / 776 |
| Elapsed | 13,022 ms | 15,357 ms |
| Observed model | `gpt-6.1-terra` | `gpt-6.1-terra` |
| Validator | **valid** | **invalid** |
| Raw verdicts | R1 satisfied, R2 satisfied, R3 violated | R1 satisfied, R2 satisfied, R3 violated |

BEFORE matched the independent oracle 3/3. AFTER's raw verdicts also matched
3/3, but the frozen validator rejected its two check citations:

```
INVALID_EVIDENCE_REFERENCE R1 unknown check id: package.json#scripts.test
INVALID_EVIDENCE_REFERENCE R2 unknown check id: package.json#scripts.test
```

The cause is in the frozen harness, not the provider: `renderChecks` in
`synthetic/runs/d12-direction-b/lib.mjs` prints `Source: package.json#scripts.test`
but never prints the check id `ordinary-checks`, while `validate.mjs` requires
`entry.checkId === checks.id`. The model copied the only identifier it was shown.
The AFTER bundle therefore cannot produce a valid check citation as rendered.

**No improvement is claimed.** BEFORE was already correct, so there is no
accuracy gain to measure, and AFTER has no valid scored outcome. This is a
frozen-harness presentation defect that requires a separately versioned v2
harness and a new freeze; it was not retried, and the historical bundle was not
rewritten.

Notional settlement on the frozen OpenRouter price sheet was USD 0.00872125 for
BEFORE and USD 0.0103475 for AFTER (USD 0.01906875 total). Sub2API does not
expose a USD price, so these figures are a ceiling on the frozen budget, not the
gateway's charge.

## 8. Native D12-B2 qualification

Three pre-registered runs used the native `ocr requirements` task through the
same proxy. Each admitted one revision-bound check (`ordinary-checks`, passed)
at its head. All findings were source-cited; the model did not choose to cite a
check in these runs.

| Run | Candidate | Requests | Input / output | Outcome |
| --- | --- | --- | --- | --- |
| Control | `980a14c` (CSV export implemented) | 3 | 15,650 / 596 | R1, R2, R3 supported |
| Incomplete | `23864e3` (frozen Candidate A) | 3 | 11,759 / 553 | R1, R2 supported; R3 confirmed violation |
| Missing source | `980a14c`, only `README.md` authorized | 2 | 4,142 / 276 | R1, R2, R3 insufficient; 0 findings |

The missing-source run is the live form of the hardening: a green check covering
all three requirements did not become satisfaction when no source observation
could corroborate it. The result named the missing evidence per requirement.

Total formal inference: 10 forwarded requests, 41,290 input tokens and 2,804
output tokens across the frozen arms and native runs, plus five compatibility
probes. No retries were made; no prompt was tuned between runs.

## 9. Engineering verification

- `go test ./internal/requirementstask/` passes, including the new adversarial
  suite; `-race` passes.
- `go vet ./...` clean; `gofmt -s -l` empty; `go mod tidy -diff` empty.
- Owned Go files are all ≤400 physical lines.
- 14/14 frozen JS evidence tests pass; the proxy passes `node --check`.
- Frozen `FREEZE.json` hash and both bundle text hashes are unchanged. Timing
  files regenerated by `prepare.mjs` were reverted; no frozen record was
  rewritten.
- Secret scan across both repositories: 0 hits.
- PR #15 is still `f504f018`, Draft and unmerged; `main` is unchanged.
- Hosted CI was not triggered because this branch has no PR. Local equivalents
  are reported as local checks, not as CI success.

## 10. Limitations

- AFTER has no valid scored outcome because of the frozen renderer's missing
  check id. Do not read its raw verdicts as a qualified result.
- The native model preferred source citations and did not exercise the live
  check-citation path. That path is covered deterministically, not live.
- The native binary was built immediately before the final fail-closed check-text
  caps were added. Those caps reject malformed or oversized operator text and do
  not change the admitted evidence these runs used; they are covered by
  deterministic tests, not by a fifth live run.
- The gateway exposes no USD cost; only token counts are authoritative.
- One model, one small candidate set, one run per arm. No generalization.
- The clean-checkout `tools/managed/qualification` test builds a managed binary
  and was run separately; its result is recorded with this stage.
- No merge, deployment, production integration or adoption claim.

## 11. Recommendation for Iliya

1. **Adopt the rule, not the branch:** a check corroborates an independently
   observed behaviour; it never establishes satisfaction by itself. This is the
   smallest semantic change to the existing investigator and needs no second
   engine.
2. **Keep this research-only** until you confirm the architecture; D4 remains
   `AWAITING_ILIYA_DECISION`, PR #15 stays Draft.
3. **Before any accuracy claim,** version the Direction B harness as v2 so the
   check id is rendered, freeze it separately, and re-run both arms once. The
   current AFTER arm is a presentation failure, not evidence about check value.
4. **If adopted,** carry over the settlement rule, the bounded bundle
   observations and the fail-closed field caps; do not carry over a Sub2API
   dependency, a second verifier or any provider-specific semantics.

## 12. Evidence index

| Artifact | Purpose |
| --- | --- |
| `FREEZE-B3.json` | SHA-256 of every B3 artifact, both arms and all native runs |
| `sub2api/probe-b3.json` | Container identity, authentication, model list, protocol probes |
| `sub2api/checks-b3.json` | Measured control and incomplete check suites |
| `attempts/att-d12b-before-*` | BEFORE result, raw response, proxy ledger |
| `attempts/att-d12b-after-*` | AFTER result, raw response, proxy ledger |
| `native/control/` | Correct control result and ledger |
| `native/incomplete/` | Known-incomplete result and ledger |
| `native/missing-source/` | Missing-evidence result and ledger |
| `native/task.json` | Frozen requirement set used by all three native runs |
| `native/checks-control.json`, `native/checks-incomplete.json` | Admitted check evidence |
| `synthetic/tooling/openrouter-bounded-proxy.mjs` | Provider-neutral amendment |

OCR note: `docs/research/D12-B3-EVIDENCE-HARDENING.md` at `cdc8ca9`.
