# D4-P5 — autonomous-understanding harness

Ten measured runs of one adaptive task: the native Requirements Investigator launched with the
owner's sentence and no requirement inventory, and ordinary OCR Review on the same revisions.

The result of record is [`docs/experiments/d4-p5-autonomous-and-real-project.md`](../../docs/experiments/d4-p5-autonomous-and-real-project.md).

## What is here

| Path | Role |
| --- | --- |
| `tasks/*.json` | the frozen short tasks: `owner_text` only, no requirement list, no contract hint |
| `oracle/expected.json` | evaluator-only statement of the behaviour each candidate requires, in behavioural terms |
| `oracle/review-router/` | the real project's oracle: the owner's own test, copied from the good head |
| `build-manifest.mjs` | derives `manifest.json` — identities from the frozen P3 manifest, authorized inventories from `git ls-tree` |
| `launcher.mjs` | runs one native command per case behind the bounded proxy, with a per-run dollar reservation at 3× list |
| `evaluate.mjs` | one factual matrix from the run artifacts; it scores nothing |
| `receipts/` | copies of the matrix and the spend reconciliation (the full run directories stay local) |
| `tests/p5.test.mjs` | frozen identities, no answer leakage, reservation policy, receipt arithmetic |

## Reproduce

```bash
node d4/p5/build-manifest.mjs                       # rewrite the manifest from git
node d4/p5/launcher.mjs --ocr-bin <ocr> --dry-run   # verify identities, start nothing
OPENROUTER_API_KEY=… node d4/p5/launcher.mjs \
  --live --authorize-live --ceiling-usd 3 --ocr-bin <ocr> --out <runs-dir>
node d4/p5/evaluate.mjs --runs-dir <runs-dir>
node --test d4/p5/tests/p5.test.mjs
```

The child process never holds a provider credential: the launcher deletes every provider key from
its environment and points the native command at the loopback proxy, which is the only component
that can read `OPENROUTER_API_KEY`.

## Conditions

- **B** — the owner's sentence plus the changed source (fixture: 9 files; real: 407 `src/` files).
- **C** — the same sentence plus the repository's own tests (fixture: 13 files; real: 447 files).
- **A** — a supplied requirement set; the frozen P3 comparison, unchanged, used only as a
  diagnostic reference.

The model decides what to inspect. Nothing in a task file, a manifest or an allowed path names the
decisive file or the missing behaviour, and `tests/p5.test.mjs` fails if the expected-behaviour file
becomes reachable from a run's inputs.
