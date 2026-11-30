#!/usr/bin/env node
// Appends the D4-P11 row and section to the living plan, preserving CRLF, and corrects
// the P10 cumulative figure from 18.03 to the arithmetic value. Idempotent: a second
// run changes nothing.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const PLAN = path.join(ROOT, "synthetic", "plans", "D4-ADAPTIVE-OCR-QUALIFICATION.md");

let text = fs.readFileSync(PLAN, "utf8");
if (text.includes("| P11 — controlled live qualification")) {
  process.stdout.write("plan already carries the P11 row; nothing written\n");
  process.exit(0);
}

// P10 recorded 18.03; 10.03 + 8.20 is 18.23. Correct the arithmetic, keep the record.
const before = "at least **USD 18.03** (already spent ≈ USD 10.03 + ceiling USD 8.20)";
const after = "at least **USD 18.23** (already spent ≈ USD 10.03 + ceiling USD 8.20)";
if (text.includes(before)) text = text.replace(before, after);

const row = [
  "| P11 — controlled live qualification attempt | **Blocked — `D4_P11_BLOCKED`; approved credential missing** |",
  "[P11 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p11-controlled-live-qualification.md):",
  "the prompt-only identity is now proven rather than asserted — `54ba6ce..6ec1d436` is **one file, four deletions**, the control prompt blob equals the `e9aff15` blob (`8da13605`),",
  "and applying the committed patch `sha256:1c81f2e5…` to a fresh `54ba6ce` worktree reproduces the attested control tree `eb8d6686` exactly, with no local file needed.",
  "All three executables re-hash to their receipts (`1dfa44de…` control, `358400b8…` after, `4c7f1ea7…` before), and a new `--preflight` prints the live dispatch shape from the dispatching code path:",
  "`https://openrouter.ai/api/v1`, no fake upstream, no insecure-upstream flag, no provider credential in the child, loopback proxy only, USD 0.72 reserved for the decisive run.",
  "Budget audit: **USD 0.029833/request**, 8.16 reserved for the twelve frozen runs, ceiling 8.20, **cumulative requirement USD 18.19** (18.23 at the ceiling); P5 receipts show 117 forwarded requests, USD 0.41689525 charged and **0 unresolved**.",
  "Freeze and integrity re-verified (P7 7/7, P8 3/3, P9 2/2, corpus 7 qualified, P10 tests 10/10) and a qualification run re-executed after the launcher refactor (16 forwarded, 0 refused).",
  "**Nothing spent:** no `OPENROUTER_API_KEY` is reachable, the workspace state is unknown rather than asserted, and no matched pair ran — every run is *not executed*. |",
].join(" ");

const lines = text.split("\r\n");
const p10 = lines.findIndex((l) => l.startsWith("| P10 — frozen experiment repair"));
if (p10 === -1) throw new Error("P10 row not found; refusing to guess where P11 belongs");
lines.splice(p10 + 1, 0, row);

const section = [
  "",
  "## P11 — controlled live qualification attempt (2026-11-30)",
  "",
  "**Status `D4_P11_BLOCKED — APPROVED_PROVIDER_CREDENTIAL_MISSING`.** The experiment is ready to dispatch and nothing was spent; the blocker is access, not the design.",
  "",
  "- **Identity proven.** CONTROL and AFTER are the same tree except the four P6 lines; the control tree reproduces from the committed patch alone; binary hashes match the attestation receipts on disk.",
  "- **Matrix frozen and untouched.** Five matched pairs (10 executions), two historical reproducibility runs kept separate, four deferred; no subset amendment and no outcome-driven choice.",
  "- **Live preflight.** `--preflight` reports the endpoint, the absence of a fake upstream and of the insecure-upstream flag, the scrubbed child environment, the ledger replay flags and the per-run reservation.",
  "- **Budget.** USD 0.029833/request; 8.16 reserved for 12 runs; ceiling 8.20; cumulative **18.19** (18.23 at ceiling). A provider-side cap is still required, because a list-price model is not a measurement of provider billing.",
  "- **Access.** No approved credential; workspace state unreadable and therefore unknown. Supply `OPENROUTER_API_KEY` in the launcher environment only.",
  "- **Results.** None. Every run is *not executed*; no causal claim, no keep/revert decision, no pooled historical effect.",
  "- **Next.** Restore the credential and a provider-side cap of at least USD 18.23, then dispatch the ten principal pairs unchanged. One sample per arm stays exploratory evidence by the pre-registered rubric.",
  "",
].join("\r\n");

fs.writeFileSync(PLAN, lines.join("\r\n") + section);
process.stdout.write("plan updated: P10 cumulative figure corrected, P11 row inserted and section appended\n");
