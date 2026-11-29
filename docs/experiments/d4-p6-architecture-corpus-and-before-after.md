# D4-P6 — architecture hardening, reproducible corpus and evidence-driven improvement

OCR SHA: `48350281a84c390607e16157401f562033565f96`
Research SHA: `a9767faa4af4179dc4abb8d1ae97460647ce73d2`

## Architecture

Owned Go files above 400 lines before: `tools.go` (859), `runner.go` (631), `p2b_e2e_test.go` (617), `lifecycle_test.go` (577), `derive.go` (469), `disclosure_test.go` (433).
After: all owned Go files are at or below 400 physical lines.
Guard: `internal/requirementstask/file_size_guard.go` with positive and negative tests; runs as part of `go test`.

## Corpus

Initial registry: `d4/corpus/registry.json` with 4 qualified cases (2 correct controls, 2 incomplete implementations), including the review-router omission case. Candidate count: 0. Growth toward 20-30 remains planned.

## Selected improvement

Prompt guidance in `requirements_intent.md`: when a task concerns a produced artifact, derive an obligation about its required shape/content when base contracts establish it. This addresses the P5 false completion without hard-coding `priorResolutionFact`.

## Before/after

Live comparable runs were not executed because the provider workspace budget remains exhausted (`USD 10.02 / USD 10.00`, no reset). Offline tests pass. The improvement is experimentally unqualified.

## Provider budget

No paid requests were made in P6. The workspace-level stop remains authoritative.

## Recommendation

Retain the offline architecture and prompt improvement, but do not claim production readiness. Next milestone should rerun the review-router omission case once the provider budget is legitimately available.
