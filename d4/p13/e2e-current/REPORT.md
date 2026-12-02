# D4-P13 E2E receipt index

- `P13-S1-control/receipt.json`: correct control, completed.
- `P13-S2-incomplete/receipt.json`: green ordinary checks but R1.1 correctly violated.
- `../e2e-short/runs/P13-S1-short-intent/receipt.json`: owner-only task, native intent derived.

Each run has frozen `FREEZE.json`, native `requirements/result.json`, proxy ledger, proxy log, stdout and stderr. Oracles were not supplied to the model.
