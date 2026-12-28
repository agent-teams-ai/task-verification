---
id: architecture.task-verification-engine
type: architecture
status: experimental
owner: research/maintainers
summary: Read-only, provider-neutral Task Verification engine core and its explicit limits.
---

# Task Verification engine core

**Status:** experimental, TV-R85 implementation. **Outcome:**
`TV_R85_ARM_B_CORE_IMPLEMENTED_PROVIDER_UNQUALIFIED`. This is a minimal
independent engine core, not a qualified semantic verifier and not a TV-R83
execution authorization.

The engine lives in [`tools/verification/`](../../tools/verification/README.md).
It is separate from any evaluated subject: it can read one supplied source
snapshot, but it is not embedded in Managed OCR, does not call the OCR
Requirements Investigator, does not modify OCR and does not execute snapshot
code. Python 3.10+ and the standard library are sufficient. No provider SDK,
network client, credential loader, container or sandbox is included.

## Boundary and data flow

```
neutral task + approved criteria + limits/policy
                    |
one snapshot + operator manifest
                    |
        strict validation (fail closed) ---- no output on rejection
                    |
   read-only navigator + citation validator
                    |
   configured assessment backend (none in TV-R85)
                    |
  post-run snapshot re-verification (fail closed)
                    |
 result.json / report.md / evidence-index.json / navigation-log.jsonl / provenance.json
```

The shipped default backend is `UnavailableBackend`. It returns every criterion
as `not_assessed` with `confidence: none`, no evidence and the precise reason
`assessment_backend_unavailable` (or `provider_not_authorized` if selected by
the caller). It never converts a missing capability into `satisfied`. A
synthetic contract-test backend exists only in tests and fixtures; its output is
marked `synthetic: true` and cannot be represented as real semantic
verification.

## Inputs and fail-closed validation

`task-verify assess` requires exactly one `--snapshot` root, a neutral task JSON,
structured criteria JSON, a snapshot manifest JSON, a limits/config JSON and an
output directory outside the snapshot. Missing inputs, duplicate flags or more
than one snapshot are rejected before assessment.

- **Task:** schema `1`, non-empty `version` and outcome-neutral `statement`; file
  SHA-256 is recorded.
- **Criteria:** schema `1`, non-empty `criteria` list; stable IDs matching
  `[A-Za-z0-9][A-Za-z0-9_.-]{0,63}`, unique IDs, requirement text, and optional
  `observable`, `evidence_requirements`, `scope_limits`; file SHA-256 recorded.
- **Manifest:** schema `1`, sorted/unique canonical POSIX relative paths with
  exact byte counts and lowercase SHA-256 values. The manifest digest and
  computed snapshot digest are recorded.
- **Snapshot:** one real directory, no symlink or reparse point anywhere. Every
  file must be regular, match an allowed path, match its manifest size and hash,
  and the directory tree must contain no extra/missing/empty directories. Paths
  with traversal, absolute roots, backslashes, colons, control characters or
  non-canonical segments are rejected. VCS metadata (`.git`, `.hg`, `.svn`) and
  known custodian/oracle/mapping/hidden-history filename patterns (including
  `tv-r83/` and `tv-r84/` material) are rejected.
- **Config:** schema `1` with every limit defined explicitly. Optional
  `allowed_paths` (canonical prefixes) and `allowed_tools` restrict navigation
  and admissible evidence; default is all manifest paths and all five read-only
  tools. A `provider` or `model` field is rejected with
  `provider_not_authorized` because TV-R85 ships no approved provider envelope.
- **Output:** must be a directory outside the snapshot; otherwise rejected
  without writing.

Rejections print a stable code and exit `2`. No assessment output is written.
After the backend run, the engine re-hashes every manifest file and checks the
directory layout again; any change fails closed with `snapshot_changed` and no
result output.

## Read-only navigation

`Navigator` exposes five bounded tools: `list_files`, `search`, `read_file`,
`find_symbol` and `diff_files` (unified diff between two files in the same
snapshot). It never imports, invokes or writes snapshot content. Every call is
recorded in the navigation log with sequence, tool, arguments, status and bounded
metadata; matched text and read content are not copied into the log. Raw search
queries are redacted before logging.

Outcomes are explicit: `ok`, `no_match`, `no_difference`, `truncated`,
`limit_exceeded`, `unavailable_file`, `invalid_argument`, `invalid_query`,
`invalid_range`, `not_text`, `path_not_allowed`, `tool_not_allowed`, `error`,
`deadline_exceeded` and `cancelled`. A truncated, unavailable or failed search is
never silently reported as proof of absence. `find_symbol` is a deterministic
best-effort definition-line search for common languages, not a compiler.

## Assessment backend contract

A backend supplies identity metadata (`name`, `version`, `kind`, `synthetic`,
optional but unqualified `provider`/`model`) and one synchronous method,
`assess_criterion(request)`. The request contains the neutral task, approved
criteria, current criterion, snapshot digest/counts, limits, navigator and run
control. Backends must not execute snapshot code, write to the snapshot or use
the network. TV-R85 supplies no provider adapter and performs no inference.

Each returned mapping must contain `status`, `confidence`,
`confidence_basis`, `observed_facts`, `inference`, `evidence`,
`recommended_action`, `limitations`, optional `reason` and optional `usage`.
Allowed statuses are `satisfied`, `violated`, `partial`,
`insufficient_evidence`, `not_assessed` and `error`. `satisfied`, `violated`
and `partial` require non-`none` confidence, inference and at least one valid
citation; a claim without citations is downgraded to
`insufficient_evidence` (`missing_evidence_citation`). Invalid backend output
becomes a per-criterion `error` (`invalid_backend_result`), an exception becomes
`error` (`backend_exception`), and a backend-unavailable exception leaves prior
rows intact and marks remaining rows `not_assessed`.

## Citation validation

Every citation is resolved against the same validated snapshot and the
configured `allowed_paths` scope. A citation requires a manifest path,
`evidence_type` (`source`, `test`, `documentation`, `configuration`,
`observed_output`), `context` (`primary` or `explanatory`), a bounded
description, and either a 1-based inclusive line range, a simple `symbol`
occurring in the cited file/range, or both. Missing/stale/out-of-scope paths,
invalid ranges, unknown symbols, binary files and malformed objects are
rejected. Any invalid citation invalidates the backend's claim for that
criterion (`error`, reason `invalid_citation`); the raw text is not accepted as
evidence.

## Limits, cancellation and exit status

Limits are explicit in config: `max_files`, `max_file_bytes`, `max_bytes_read`,
`max_search_count`, `max_search_results`, `max_diff_lines`,
`max_assessment_steps`, `wall_clock_seconds`, `max_concurrency`,
`max_requests`, `max_tokens` and `max_cost_micros`. Execution is sequential
(effective concurrency 1, within `max_concurrency >= 1`). There are no implicit
retries.

- Before a backend call other than `UnavailableBackend`, the engine refuses to
  continue if cumulative reported requests/attempts, tokens or cost have reached
  their limits. With zero request/token/cost budget, no such call is started.
- Reported usage over a limit stops the run immediately after that row; the
  remaining criteria are `not_assessed` with the precise budget reason. Token
  and cost usage is reported by the backend after a call, so a single call can
  overshoot before the stop; no real provider adapter exists in TV-R85.
- Step, search, diff, file and byte limits return explicit limit statuses.
- `wall_clock_seconds` is a cooperative run deadline. `SIGINT` sets a cooperative
  cancel event. Calls already in progress are not forcibly preempted; limits do
  not provide OS-level interruption or containment.

Exit status is recorded in `provenance.exit_status`: `completed` (exit 0),
`deadline_exceeded` (3), `cancelled` (4), `budget_exhausted` (5), validation
rejection (2) and unexpected internal failure (1). Deadline, cancellation and
budget partial results are written with `not_assessed` rows and `limit_events`.

## Outputs and provenance

Outputs are deterministic JSON/Markdown under the operator output directory:
`result.json` (schema, provenance, execution metadata, summary, ordered
`results`), `report.md` (human assessment table plus per-finding detail),
`evidence-index.json` (validated citations by finding), `navigation-log.jsonl`
(one redacted event per line) and `provenance.json`.

Findings have stable IDs `F-<criterion_id>` and preserve criteria order. JSON is
ASCII, sorted-key, two-space indented; reports use fixed section order. Each
finding includes status, confidence and basis, observed facts separated from
inference, evidence citations, scope/uncertainty limitations and a bounded
recommended next step. Provenance records engine name/version, build digest
(SHA-256 over ordered engine modules), configuration digest, optional source
commit, task/criteria SHA-256, manifest/snapshot digests, UTC start/end, duration
and exit status. Execution records backend identity, configured provider/model
(null in TV-R85), request/attempt/token usage, cost as `NOT_AVAILABLE`, errors,
limit events, steps, limits, policy and navigation metadata. Credential-shaped
strings are defensively redacted from outputs, logs and diagnostics.

The invocation block records only the command name, entry point and input base
names; it does not copy environment variables or credentials.

## Explicit limitations and non-claims

- **No qualified semantic backend or provider.** No model inference, external
  request, credential access, paid cost, provider adapter or live qualification
  occurred. A synthetic fake backend qualifies protocol/schema only.
- **No OS isolation or arbitrary-code containment.** Snapshot code is never
  executed by this core, and no Docker/cgroups/WSL/sandbox claim is made. A
  backend supplied by a future phase would need its own authorization and
  execution envelope.
- **No hostile-filesystem guarantee.** Validation and post-run re-hashing detect
  ordinary changes and symlink/reparse entries, but a hostile concurrent writer
  could race individual reads; this is not a hardened sandbox.
- **Cooperative control only.** Wall-clock and cancellation checks do not
  interrupt blocked backend or filesystem calls.
- **Custodian detection is pattern-based.** The engine rejects known metadata
  and custodian filename patterns, not adversarially renamed or secret-bearing
  content.
- **Not TV-R83-ready.** TV-R83 remains blocked on independent engine review, an
  authorized execution envelope, pinned criteria/task handling and explicit
  execution authorization. No real TV-R83 snapshot, OCR source or RA-01–RA-09
  oracle was used to build or test this core.
