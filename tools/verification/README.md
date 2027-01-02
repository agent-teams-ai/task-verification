# Task Verification engine core (experimental)

Canonical home: `agent-teams-ai/task-verification`. This is the TV-R85 minimal
independent, provider-neutral, read-only assessment core. Python 3.10+ and its
standard library are sufficient; no package installation, network, provider,
credential, container or OCR checkout is needed. These tools do not execute
snapshot code and are not a hardened sandbox. See the
[architecture and boundary document](../../docs/architecture/task-verification-engine.md)
before using or extending them.

## Run contract tests

From the repository root:

```sh
python -E -s -B -m unittest discover -v -s tools/verification -p 'test_*.py'
```

Tests are deterministic and offline, use only synthetic temporary fixtures and
a synthetic contract-test fake backend, and never use real evaluation snapshots,
OCR source, oracle labels or provider credentials. The fake backend's output is
marked `synthetic: true` and is not semantic verification. On Linux CI the same
command runs as an additional step in `.github/workflows/evaluation-linux.yml`.

## TV-R86A-R9 thin-bridge backend (offline contract)

The optional `BridgeAssessmentBackend` (`bridge_backend.py`) talks to the
Agent Teams app-owned thin bridge over a private newline-JSON stdio channel
using the TV-R86A-R8 wire contract. It adds no Sub2API/HTTP client, credential
store or retry framework. `bridge_broker.py` is the host-owned Navigator Tool
Broker: only `list_files`, `search`, `read_file`, `find_symbol` and
`diff_files` exist, every call is correlated to the active criterion and
snapshot, and path/byte/search/diff limits stay in the existing `Navigator`.

Usage honesty contract (R8 gap correction): a missing `usage` object or
missing counter is normalised to `null` plus `usage_completeness`
(`complete|partial|unknown`), never to zero. The engine keeps known integer
sums and an explicit unknown set; unknown request/attempt/token counters fail
closed under a positive budget instead of being treated as zero. Authoritative
`cost_micros` is unavailable on the bridge route (`null` / `NOT_AVAILABLE`);
cost caps must be enforced by the upstream gateway/account quota, and the
engine records `cost_budget_unverifiable_not_available` rather than inventing
a cost. Run the deterministic contract tests with the command above;
`test_bridge_r9.py` uses a fake bridge and a real local subprocess frame echo
only. A passing offline suite is not live-provider qualification.

## CLI

```sh
python -E -s -B tools/verification/task_verify.py assess \
  --task task.json \
  --criteria criteria.json \
  --snapshot /path/to/one/immutable/source-tree \
  --manifest manifest.json \
  --config limits.json \
  --output /path/outside/snapshot/output
```

Exactly one `--snapshot` may be supplied. Missing inputs, duplicate snapshot
arguments, invalid schemas, `.git`/custodian material, symlinks, traversal,
changed bytes, missing/extra files or an output inside the snapshot fail closed
with exit `2` and write no result. Read `--help` for the concise flag list.

Without a configured backend the built-in `UnavailableBackend` returns every
criterion as `not_assessed` (`assessment_backend_unavailable`), `confidence:
none`, no evidence. The CLI has no option to configure a provider or model and
the config schema rejects `provider`/`model` fields with
`provider_not_authorized`.

Exit codes: `0` completed, `2` input/snapshot rejection, `3` wall-clock deadline
exceeded, `4` cancelled, `5` budget exhausted, `1` unexpected internal failure.
Deadline, cancellation and budget stops still write partial output with explicit
`not_assessed` rows and `limit_events`.

## Input files

`task.json` (neutral, no oracle/defect location):

```json
{
  "schema": 1,
  "version": "task-v1",
  "statement": "Outcome-neutral description of the task."
}
```

`criteria.json` (approved structured criteria; optional `observable`,
`evidence_requirements` and `scope_limits` are allowed per criterion):

```json
{
  "schema": 1,
  "version": "criteria-v1",
  "criteria": [
    {
      "id": "C-1",
      "requirement": "Stable requirement text.",
      "observable": "Optional observable pass/fail condition.",
      "evidence_requirements": ["Optional evidence expectation."],
      "scope_limits": "Optional scope limit."
    }
  ]
}
```

`manifest.json` lists every file in the single snapshot; the snapshot must have
exactly this file set and directory layout, no symlinks/reparse points and no
extra metadata:

```json
{
  "schema": 1,
  "files": [
    {"path": "src/example.py", "bytes": 123, "sha256": "<64 lowercase hex>"}
  ]
}
```

`limits.json` defines every limit and optionally narrows scope to read-only
tools and snapshot path prefixes:

```json
{
  "schema": 1,
  "limits": {
    "max_files": 5000,
    "max_file_bytes": 1048576,
    "max_bytes_read": 8388608,
    "max_search_count": 64,
    "max_search_results": 100,
    "max_diff_lines": 200,
    "max_assessment_steps": 32,
    "wall_clock_seconds": 120,
    "max_concurrency": 1,
    "max_requests": 0,
    "max_tokens": 0,
    "max_cost_micros": 0
  },
  "allowed_paths": ["src", "tests", "docs", "README.md"],
  "allowed_tools": ["list_files", "search", "read_file", "find_symbol", "diff_files"]
}
```

`allowed_paths` and `allowed_tools` are optional; omitting them allows every
manifest file and all five tools. Limits are always explicit (no silent partial
map). Zero provider budgets authorize no capable backend call; the shipped
unavailable backend still reports `not_assessed`. For a synthetic test run
configure positive request/token/cost budgets as `fixtures.py` does.

## Outputs

Written under `--output` outside the snapshot:

- `result.json` — machine-readable schema, provenance, execution metadata,
  summary counts and criterion-ordered findings with stable IDs `F-<criterion>`.
- `report.md` — human-readable assessment table and per-finding evidence,
  limitations, recommended next step and execution metadata.
- `evidence-index.json` — validated citations grouped by finding.
- `navigation-log.jsonl` — redacted tool calls, paths/queries and outcomes
  (matched text and read content are not copied into the log).
- `provenance.json` — engine/build/config/source-commit/task/criteria/snapshot
  hashes, UTC timing and exit status.

Credential-shaped strings are redacted from all outputs and logs. Cost is
recorded as `NOT_AVAILABLE` because no provider adapter or cost telemetry exists.

## Navigation and citations

`Navigator` implements `list_files`, `search`, `read_file`, `find_symbol` and
`diff_files` within the single snapshot and policy scope. Each returns explicit
statuses (`ok`, `no_match`, `no_difference`, `truncated`, `limit_exceeded`,
`unavailable_file`, `invalid_argument`, `invalid_query`, `invalid_range`,
`not_text`, `path_not_allowed`, `tool_not_allowed`, `error`, `deadline_exceeded`,
`cancelled`). A failed, missing or truncated search is not proof of absence.

Evidence citations require `path`, `evidence_type` (`source`, `test`,
`documentation`, `configuration`, `observed_output`), `context` (`primary` or
`explanatory`), `description`, and a 1-based inclusive `line_start`/`line_end`
range and/or `symbol`. The citation must resolve to current bytes in the same
snapshot and within `allowed_paths`; stale, missing, out-of-scope, out-of-range
or unknown-symbol citations invalidate the backend claim.

## Backend contract (future work only)

A backend supplies identity metadata (`name`, `version`, `kind`, `synthetic`,
optional `provider`/`model`) and `assess_criterion(request)` returning a mapping
with `status` (`satisfied`, `violated`, `partial`, `insufficient_evidence`,
`not_assessed`, `error`), `confidence` (`low`, `medium`, `high`, `none`),
`confidence_basis`, `observed_facts`, `inference`, `evidence`,
`recommended_action`, `limitations`, optional `reason` and optional `usage`
(`requests`, `attempts`, `input_tokens`, `output_tokens`, `cost_micros`).
Positive statuses with no evidence are downgraded to `insufficient_evidence`;
invalid mappings or citations become `error`; backend exceptions are recorded
without silently continuing as success. See `fixtures.py` `FakeBackend` for a
synthetic contract-test example only.

TV-R85 does **not** provide or authorize a real provider/model adapter, network
request, credential handling or inference. Independent review, an approved
execution envelope and explicit TV-R83 authorization remain prerequisites before
any real assessment.

## Important limitations

- No OS-level isolation, arbitrary-code containment, namespace, container or
  process sandbox is implemented or claimed. Snapshot code is simply never run.
- Validation plus post-run re-hashing detects ordinary changes, but does not
  fully defend against a hostile concurrent filesystem writer.
- Deadline/cancellation and limits are cooperative; a blocked backend call is
  not forcibly interrupted. Token/cost usage is known only after a backend call
  reports it; no real provider exists in this build.
- Symbol lookup and custodian filename screening are best-effort deterministic
  checks, not semantic truth or a complete sensitive-content detector.
- No real TV-R83 snapshot, OCR source, oracle or historical D4/TV-R42/TV-R45
  material was used to implement or test this core. TV-R83 is not ready.
