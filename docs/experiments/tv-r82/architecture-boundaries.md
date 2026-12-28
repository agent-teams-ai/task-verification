# TV-R82 architecture boundaries

`task-verification` owns collection utilities, bounded stream capture,
fixed-fixture supervision, synthetic fixtures/tests and evaluation reports.
The Requirements Investigator continues to reuse OCR's existing engine.
No OCR engine, application source or Go verification pipeline was duplicated.

The application-wide Managed OCR `verify` contract remains unchanged in
`open-code-review`. Python evaluation tests and the frozen configuration checker
do not replace or satisfy it. The canonical evaluation command is the existing
standard-library unittest discovery command documented in `tools/evaluation/README.md`;
no misleading generic `verify` or redundant wrapper was introduced.

One hosted Ubuntu workflow adds execution evidence, not a new runtime capability.
No Docker, cgroups, WSL changes, provider inference, Candidate/Canary execution,
private storage, artifacts, deployment or host modifications. No credentials
are needed. Only reviewed public-safe synthetic material belongs in logs.

Linux success would not prove verification quality, arbitrary-code security,
whole-tree containment, independent liveness, complete protection from blocking
syscalls or production readiness. `runtime enforcement = UNVERIFIED` remains.
