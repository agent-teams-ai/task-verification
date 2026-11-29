# Runs

`runs/qualification/` holds the offline qualification against the scripted upstream;
`runs/live-v6/` holds the executed live batch (see
`docs/experiments/d4-p3-live-comparison.md`). No provider was contacted for the offline
receipts and no credential was used there.

## Offline qualification runs

Produced by `node d4/p3/launcher.mjs --runs R-S1,O-S1 --ocr-bin <built ocr> --out <dir>`
against the scripted upstream. No provider was contacted and no credential was used.
The receipts are copied verbatim; `<dir>` was a scratch directory outside the repo.

| Run | Path | Admitted | Refused | Halted | Charged USD | Native outcome |
| --- | --- | --- | --- | --- | --- | --- |
| R-S1 | Requirements | 8 | 0 | none | 0.094976 | `partial`, 8/8 requests, 0 findings |
| O-S1 | Ordinary review | 1 | 0 | none | 0.012544 | `complete`, review.json written |
| **Total** | — | **9** | **0** | — | **0.107520** | — |

What each receipt proves:

- `command.txt` — the exact native command line, including `--live` for Requirements
  and the absence of `--analysis` for review.
- `environment.json` — the child saw only the loopback URL, model, protocol and
  capability token; `provider_credential_present` is false.
- `proxy-ledger.jsonl` — a `reserved` record before every `forwarded` record, the
  injected output ceiling, the injected `medium` reasoning effort, reported usage and
  the charged tokens.
- `run.log` — the native diagnostics: Requirements reports `Max tool requests reached
  for requirements`, 8/8 requests and `REQUIREMENTS_STATUS: partial`; review reports
  the group, its round and the written report path.
- `receipt.json` — the run identity, the owner-task digest, the envelope, the charge
  and the native outcome.

The launcher stops the batch after a halt or a refusal and writes
`result-manifest.json`; it never starts another candidate after a budget breach.
