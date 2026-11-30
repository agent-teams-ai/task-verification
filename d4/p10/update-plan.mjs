#!/usr/bin/env node
// Appends the D4-P10 phase row and section to the living plan, preserving CRLF.
// It refuses to write twice, and it never edits a P7/P8/P9 row or document.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const PLAN = path.join(ROOT, "synthetic", "plans", "D4-ADAPTIVE-OCR-QUALIFICATION.md");

const text = fs.readFileSync(PLAN, "utf8");
if (text.includes("| P10 — frozen experiment repair")) {
  process.stdout.write("plan already carries the P10 row; nothing written\n");
  process.exit(0);
}

const row = [
  "| P10 — frozen experiment repair, reproducible binaries and credential gate | **Offline ready — `D4_P10_OFFLINE_READY`; awaiting approved provider access** |",
  "[P10 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p10-frozen-experiment-repair.md)",
  "with `d4/p10/design-v2.json` and `d4/p10/qualification.json`: the 8-versus-7 gap is `RR-omit-C`, the source+tests repeat of the real omission that was budgeted in `ceiling_basis`",
  "but produced no verdict, so no eighth case was invented. The successor design replaces fresh-AFTER-versus-historical-BEFORE with **five matched pairs (ten executions)** and a prompt-only `control` arm,",
  "because `e9aff15..54ba6ce` is also a 27-file refactor: only control-versus-after isolates the four guidance lines. Three arms build reproducibly in clean worktrees",
  "(`4c7f1ea7…` before, `358400b8…` after, `1dfa44de…` control; two identical builds each, package tests pass, P6 sentence 0/0/1), and the launcher refuses any binary whose receipt does not match.",
  "P9's claim that the proxy wrapper was gone is **wrong**: it was present and is reused unchanged — suites `1/1`, `20/20`, `37/37`, all three binaries driven through it to the fake upstream with reserved-before-forward and no bypass,",
  "the `review` entry point exercised, and five negative controls refused. The budget is now a bound at the enforced caps (**USD 0.029833 per request**, USD 0.48/0.72 per run, **USD 8.20** for the twelve planned runs), not the USD 1.50 figure.",
  "**No run executed:** no `OPENROUTER_API_KEY` is reachable, so no metadata read and no inference, USD 0.00 spent, and no claim is made from scripted traffic. |",
].join(" ");

const lines = text.split("\r\n");
const p9 = lines.findIndex((l) => l.startsWith("| P9 — frozen BEFORE/AFTER preflight"));
if (p9 === -1) throw new Error("P9 row not found; refusing to guess where P10 belongs");
lines.splice(p9 + 1, 0, row);

const section = [
  "",
  "## P10 — frozen experiment repair (2026-11-30)",
  "",
  "**Status `D4_P10_OFFLINE_READY — AWAITING_APPROVED_PROVIDER_ACCESS`.** P9's three readiness defects are closed and the bounded mechanism is qualified; the comparison itself was not executed because no approved credential exists here.",
  "",
  "- **P9 blockers, resolved.** The eighth run is `RR-omit-C` (recorded as not executed, never a run-table entry) and is excluded rather than invented; `ocr-p5.exe` stays evidence but is not the controlled BEFORE binary; the proxy was present all along and is re-qualified, not rebuilt.",
  "- **Corrected matrix.** `P10-C-S1`/`P10-A-S1`, `P10-C-RG`/`P10-A-RG`, `P10-C-HG`/`P10-A-HG`, `P10-C-HO`/`P10-A-HO`, `P10-C-RO`/`P10-A-RO`, plus `P10-B-RG`/`P10-B-RO` as historical reproducibility only, and four deferred fixture runs behind a separate amendment.",
  "- **Frozen successor design.** `d4/p10/design-v2.json`, superseding `d4/p7/design.json` by digest without editing it: three arms, prompt-only causal pair, ordering, stop rules, per-run retention contract, pre-registered rubric.",
  "- **Clean identities.** `d4/p10/binaries/{before,after,control}.json` with commit, tree, `go1.27.4`, flags, `go.mod`/`go.sum` digests, prompt digest, two identical builds, package tests, and the embedded-prompt fingerprint.",
  "- **Restored proxy qualification.** `d4/p10/qualification.json`: reused proxy and ledger, 58 upstream tests passing, three attested binaries through the proxy, five negative controls refused, credential scrub asserted after every run.",
  "- **Provider status.** `D4_P10_ACCESS_BLOCKED — APPROVED_PROVIDER_CREDENTIAL_MISSING`; workspace state unknown, not asserted. Supply `OPENROUTER_API_KEY` in the launcher environment only.",
  "- **Results.** None. No matched pair ran; every run is *not executed*; no improvement, regression or unchanged verdict is claimed.",
  "- **Limitations.** One sample per pair is still one sample; the control arm is an author-derived revert; a corrupt ledger binds its port before refusing; the fake script predates the intent gate, so qualification runs stop at `intent_not_declared`.",
  "- **Recommendation.** Keep PR #15 Draft. Restore the credential and a workspace limit of at least **USD 18.03** (already spent ≈ USD 10.03 + ceiling USD 8.20), then dispatch the twelve frozen runs; no result exists until they do.",
  "",
].join("\r\n");

const out = lines.join("\r\n") + section;
fs.writeFileSync(PLAN, out);
process.stdout.write("plan updated: P10 row inserted and section appended\n");
