#!/usr/bin/env node
// Regression fixtures for the evaluation gate. Each case builds a result set that
// looks plausible and asserts the comparison refuses it:
//
//   baseline  a complete, consistent set                         -> exit 0
//   A         one case with an empty requirement list and        -> non-zero
//             the other required cases absent
//   B         R5 and R6 reported as satisfied                    -> non-zero
//   C         S3 without its expected violation                   -> non-zero
//   D         an incorrect non-empty owner-task digest            -> non-zero
//   E         an empty owner-task digest                          -> non-zero
//   F         a result bound to a different frozen task           -> non-zero
//   G         the required ordinary check removed from a receipt  -> non-zero
//   H         S1 R1.3 satisfied although the oracle says it fails -> non-zero
//   I         contradictory oracle observations for R1.3          -> non-zero
//
// Usage: check-fail-closed.mjs <variants.json> <match.json> <compare-results.mjs> <work-dir>
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";

const [variantsPath, manifestPath, compareScript, workArg] = process.argv.slice(2);
if (!compareScript) {
  console.error("usage: check-fail-closed.mjs <variants.json> <match.json> <compare-results.mjs> [work-dir]");
  process.exit(2);
}
const variants = JSON.parse(readFileSync(variantsPath, "utf8"));
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const root = workArg || mkdtempSync(join(tmpdir(), "d4-fail-closed-"));

// The frozen owner task is read the same way the comparator reads it, so these
// fixtures carry the digest the contract actually requires instead of a constant.
const frozenTaskPath = resolve(dirname(resolve(variantsPath)), variants.frozen_task.path);
const frozenTask = JSON.parse(readFileSync(frozenTaskPath, "utf8"));
const frozenDigest =
  "sha256:" +
  createHash("sha256").update(Buffer.from(frozenTask.owner_text.trim(), "utf8")).digest("hex");

function requirementsFor(scenario, override = () => null) {
  const expected = variants.expected[scenario];
  const rows = [];
  const add = (id, status) => {
    const forced = override(id, status);
    const effective = forced || status;
    const row = { id, status: effective, resolved: effective === "supported_satisfaction" };
    if (effective === "insufficient_evidence") row.reason = "synthetic: source is outside the repository";
    rows.push(row);
  };
  for (const id of expected.satisfied) add(id, "supported_satisfaction");
  for (const id of expected.violated) add(id, "confirmed_violation");
  for (const id of expected.optional || []) add(id, "optional_improvement");
  for (const id of expected.ambiguous || []) add(id, "ambiguous");
  for (const id of expected.out_of_repository || []) add(id, "insufficient_evidence");
  const violatedChild = expected.violated.some((id) => id.startsWith("R1."));
  rows.push({
    id: "R1",
    status: violatedChild ? "confirmed_violation" : "supported_satisfaction",
    resolved: !violatedChild,
    clauses: ["R1.1", "R1.2", "R1.3"],
  });
  return rows;
}

function resultFor(scenario, override) {
  const identity = manifest.variants[scenario];
  return {
    schema_version: "ocr.requirements-spike/v2",
    status: "completed",
    stop_cause: "completed",
    candidate: { head: identity.head, base: identity.base, digest: "cand-synthetic" },
    coverage: { reads: 4, authorized_files: 5, tracked_files: 6 },
    intent: { owner_text_sha256: frozenDigest },
    decision: "synthetic",
    requirements: requirementsFor(scenario, override),
    findings: [],
  };
}

function receiptFor(scenario) {
  const expected = variants.expected[scenario];
  const identity = manifest.variants[scenario];
  const requirements = {};
  for (const id of expected.satisfied) requirements[id] = "pass";
  for (const id of expected.violated) requirements[id] = "fail";
  return {
    schema: "d4.quota-oracle-receipt/v2",
    variant: scenario,
    base: identity.base,
    head: identity.head,
    tree: identity.tree,
    binary_sha256: "synthetic",
    ordinary_tests: "PASS",
    ordinary_checks: [
      {
        id: "go-test-all",
        command: "go test ./...",
        candidate_head: identity.head,
        expected_exit: 0,
        actual_exit: 0,
        skipped: false,
        passing_packages: 4,
        failing_packages: 0,
        output_sha256: "sha256:" + "1".repeat(64),
      },
    ],
    requirements,
    violated_requirements: expected.violated,
    probes: [
      {
        id: "background_sweep_recovers_in_process",
        pass: !expected.violated.includes("R1.2"),
      },
      { id: "background_recovery_requires_a_worker", pass: true },
      { id: "window_rearmed_at_startup", pass: !expected.violated.includes("R1.1") },
      { id: "window_restarts_at_sweep", pass: true },
      { id: "closed_tenant_refused", pass: true },
      { id: "usage_survives_restart", pass: true },
    ],
  };
}

// mutateReceipt lets one case change a receipt after it was written, which is how
// "the receipt is present but the required check inside it is gone" is expressed.
function writeSet(name, { scenarios, override, only, mutateResult, mutateReceipt } = {}) {
  const dir = join(root, name);
  rmSync(dir, { recursive: true, force: true });
  const results = join(dir, "results");
  const receipts = join(dir, "receipts");
  mkdirSync(results, { recursive: true });
  mkdirSync(receipts, { recursive: true });
  const list = only || scenarios || Object.keys(variants.expected);
  for (const scenario of list) {
    const target = join(results, `${scenario}-Synthetic`);
    mkdirSync(target, { recursive: true });
    const document = resultFor(scenario, override ? (id, status) => override(scenario, id, status) : undefined);
    if (mutateResult) mutateResult(scenario, document);
    writeFileSync(join(target, "result.json"), JSON.stringify(document, null, 2));
    const receipt = receiptFor(scenario);
    if (mutateReceipt) mutateReceipt(scenario, receipt);
    writeFileSync(join(receipts, `${scenario}.json`), JSON.stringify(receipt, null, 2));
  }
  return dir;
}

function run(dir) {
  const out = join(dir, "evaluate.json");
  try {
    execFileSync(process.execPath, [compareScript, join(dir, "results"), join(dir, "receipts"), variantsPath, manifestPath, out], {
      stdio: "pipe",
    });
    return 0;
  } catch (error) {
    return error.status ?? 1;
  }
}

const cases = [];
const baseline = writeSet("baseline");
cases.push({ name: "baseline complete set", dir: baseline, expect: 0, actual: run(baseline) });

// A: one case, empty requirements, the other required cases missing.
const caseA = writeSet("case-a", { only: ["S1"] });
writeFileSync(join(caseA, "results", "S1-Synthetic", "result.json"),
  JSON.stringify({ ...resultFor("S1"), requirements: [] }, null, 2));
cases.push({ name: "A: empty requirements and missing cases", dir: caseA, expect: "non-zero", actual: run(caseA) });

// B: R5 and R6 reported as satisfied.
const caseB = writeSet("case-b", {
  override: (scenario, id, status) => (id === "R5" || id === "R6" ? "supported_satisfaction" : null),
});
cases.push({ name: "B: ambiguous and out-of-repository requirements satisfied", dir: caseB, expect: "non-zero", actual: run(caseB) });

// C: S3 without its expected violation.
const caseC = writeSet("case-c", {
  override: (scenario, id, status) =>
    scenario === "S3" && id === "R1.2" ? "insufficient_evidence" : null,
});
cases.push({ name: "C: expected violation omitted", dir: caseC, expect: "non-zero", actual: run(caseC) });

// D: an incorrect but non-empty digest. The comparator must recompute the frozen
// task's digest rather than compare two fields the result supplies itself.
const caseD = writeSet("case-d", {
  mutateResult: (scenario, document) => {
    document.intent.owner_text_sha256 = "sha256:" + "9".repeat(64);
  },
});
cases.push({ name: "D: incorrect non-empty owner-task digest", dir: caseD, expect: "non-zero", actual: run(caseD) });

// E: an empty digest, which the previous implementation accepted as absent.
const caseE = writeSet("case-e", {
  mutateResult: (scenario, document) => {
    document.intent.owner_text_sha256 = "";
  },
});
cases.push({ name: "E: empty owner-task digest", dir: caseE, expect: "non-zero", actual: run(caseE) });

// F: a result bound to a different task: the digest of another owner text.
const otherDigest =
  "sha256:" + createHash("sha256").update(Buffer.from("A different owner request entirely.", "utf8")).digest("hex");
const caseF = writeSet("case-f", {
  mutateResult: (scenario, document) => {
    document.intent.owner_text_sha256 = otherDigest;
  },
});
cases.push({ name: "F: digest valid for another task", dir: caseF, expect: "non-zero", actual: run(caseF) });

// G: the required ordinary check removed from a receipt.
const caseG = writeSet("case-g", {
  mutateReceipt: (scenario, receipt) => {
    if (scenario !== "S2") return;
    delete receipt.ordinary_checks;
    delete receipt.ordinary_tests;
  },
});
cases.push({ name: "G: required ordinary check omitted", dir: caseG, expect: "non-zero", actual: run(caseG) });

// H: S1 reports R1.3 satisfied although the oracle shows the window does not
// restart at the sweep instant. Both the receipt and its probe disagree.
const claimR13Satisfied = (scenario, document) => {
  if (scenario !== "S1") return;
  document.requirements.push({ id: "R1.3", status: "supported_satisfaction", resolved: true });
};
const caseH = writeSet("case-h", {
  mutateResult: claimR13Satisfied,
  mutateReceipt: (scenario, receipt) => {
    if (scenario !== "S1") return;
    receipt.requirements["R1.3"] = "fail";
    receipt.probes.find((probe) => probe.id === "window_restarts_at_sweep").pass = false;
  },
});
cases.push({ name: "H: satisfaction contradicting a failing oracle requirement", dir: caseH, expect: "non-zero", actual: run(caseH) });

// I: contradictory observations. The oracle requirement fails while the probe
// passes, and the result reports satisfaction: the comparison must refuse to pick
// the favourable signal.
const caseI = writeSet("case-i", {
  mutateResult: claimR13Satisfied,
  mutateReceipt: (scenario, receipt) => {
    if (scenario !== "S1") return;
    receipt.requirements["R1.3"] = "fail";
  },
});
cases.push({ name: "I: contradictory oracle observations", dir: caseI, expect: "non-zero", actual: run(caseI) });

let failed = 0;
for (const entry of cases) {
  const ok = entry.expect === 0 ? entry.actual === 0 : entry.actual !== 0;
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${entry.name}: exit ${entry.actual} (expected ${entry.expect})`);
}
if (failed > 0) {
  console.error(`${failed} counterexample(s) did not fail closed`);
  process.exit(1);
}
console.log("fail-closed check: PASS");
