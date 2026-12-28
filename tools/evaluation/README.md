# Synthetic evaluation tools

Canonical home: `agent-teams-ai/task-verification`. Python 3.10+ and its standard
library are sufficient; TV-R81 was executed with Python 3.12.0 on Windows.
No package installation, Docker, provider, credentials or application checkout
is needed. These are experimental tools, not an arbitrary-code execution API.

Run from the repository root:

```sh
python -E -s -B -m unittest discover -v -s tools/evaluation -p test_collector.py
python -E -s -B -m unittest discover -v -s tools/evaluation -p test_stream_capture.py
python -E -s -B -m unittest discover -v -s tools/evaluation -p test_stream_supervisor.py
python -E -s -B -m unittest discover -v -s tools/evaluation -p 'test_*.py'
python -I -B tools/evaluation/check_contract.py
```

The canonical full evaluation command is
`python -E -s -B -m unittest discover -v -s tools/evaluation -p 'test_*.py'`.
It returns nonzero on discovery errors or test failures; no wrapper or extra
dependencies are needed. The [Linux workflow](../../.github/workflows/evaluation-linux.yml)
uses Python 3.12 on `ubuntu-latest` for PRs and pushes to `main`. It deliberately
runs the focused suites and then the combined suite to provide the separate and
aggregate receipts requested by TV-R82. Future routine development can use just
the combined command locally.

The combined command executes all 81 migrated tests; the configuration checker
is additional and explicitly does **not** prove runtime enforcement. Tests use
temporary synthetic files, injected failures and a fixed sibling pipe producer.
The supervisor accepts only allowlisted modes for that fixture, which launches
no descendant processes and uses no network. Do not replace it with a Candidate.

## Modules and boundaries

- `collector.py`: Linux descriptor/mount-aware collection of a quiescent tree,
  capped at 64 MiB logical file payload, 4096 entries and depth 16. A trusted
  caller must establish mount identity, exclusive parent ownership and writer
  quiescence. The public `collect` entrypoint refuses Windows; Windows unit
  tests use the test-only `FixtureTree` adapter for internal collection logic.
- `stream_capture.py`: shared 1 MiB stdout/stderr budget; independently supplied
  readers, sticky failure, exact-byte/hash read-back and deterministic manifest.
  It does not own producer termination or interrupt a blocked reader.
- `stream_supervisor.py`: local fixed-fixture supervisor with two pipe readers,
  deadline polling, cooperative stdin-close shutdown, direct-child kill/reap,
  bounded joins and explicit incomplete-cleanup outcomes. TV-R76's tombstone
  recovery and guarded `owner.tmp` publication are retained unchanged.
- `synthetic_pipe_producer.py`: childless synthetic fixture, not a provider.
- `contract.json` and `check_contract.py`: preserved frozen configuration and
  exact-value checker. `image_reference: null` means no approved image identity.
  These settings do not configure or enable a runtime.

Successful API return is the completion evidence; finding a spool or parseable
manifest is not. Keep spools in a trusted, access-restricted temporary parent.
No automatic publication or upload is implemented. Only reviewed public-safe
synthetic material belongs in repository content, CI logs or artifacts.

## Important limitations

This is **not a secure sandbox**. Direct-child termination is not arbitrary
process-tree containment. `owner_stopped=True` is a caller assertion, not
independent liveness evidence; the tombstone lock serializes recoverers only.
Windows tests do not qualify Linux pipe/locking behavior or process containment.
Windows must close its lock before unlinking the tombstone, leaving a small
race window. An abrupt crash before marker publication can leave an unowned
attempt requiring trusted inspection/quarantine, not automatic promotion.

The supervisor assumes a healthy local filesystem and trusted parent. Path
replacement races under a hostile parent are not fully defended. Blocking OS
and filesystem calls (including launch, write, sync, close and deletion) have
no hard syscall deadline; wait/join timeouts do not preempt them. No CPU/memory,
PID, namespace, mount, network or whole-attempt isolation is implemented. No
power-loss durability or whole-tree shutdown guarantee is claimed.

## Verification ownership and provenance

The donor's Managed OCR `verify` job is an application-wide Go build, race test,
coverage, dependency and real-CLI loopback qualification contract. It remains
unchanged in its owning repository. It is not replaced by these Python commands
or by `check_contract.py`. Canonical default-branch base has no such job; TV-R81
does not import unrelated application code or create a reduced/static-only gate.
See [fresh test results](../../docs/experiments/tv-r81/test-results.md).

Imported Python files retain their Apache-2.0 SPDX and
`Copyright 2026 alibaba/open-code-review Contributors` notices. See the root
[LICENSE](../../LICENSE), [attribution](NOTICE), and
[source mapping](../../docs/experiments/tv-r81/source-mapping.md). This README is
new canonical documentation, not the donor's Draft-PR/private-retention proposal.
