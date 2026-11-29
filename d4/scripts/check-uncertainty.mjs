#!/usr/bin/env node
// Regressions for justified uncertainty. A frozen expectation may legitimately be
// "not established": insufficient evidence, an obligation nobody assessed, or a
// case stopped by its budget with its facts kept. Those must pass. Presenting
// them as settled verdicts, or presenting a partial run as completion, must fail.
//
// Usage: check-uncertainty.mjs <compare-results.mjs> <work-dir>
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const [compareScript, workArg] = process.argv.slice(2);
if (!compareScript) {
  console.error("usage: check-uncertainty.mjs <compare-results.mjs> [work-dir]");
  process.exit(2);
}
const root = workArg || mkdtempSync(join(tmpdir(), "d4-uncertainty-"));

const sha = (seed) => seed.repeat(40).slice(0, 40);
const manifest = {
  base: { sha: sha("a"), tree: sha("b") },
  variants: {
    U1: { base: sha("a"), head: sha("c"), tree: sha("d") },
    U2: { base: sha("a"), head: sha("e"), tree: sha("f") },
    U3: { base: sha("a"), head: sha("1"), tree: sha("2") },
  },
};

// U1: a requirement whose source is outside the repository must end insufficient.
// U2: an obligation nobody assessed must stay unassessed.
// U3: a case stopped by its request budget keeps its facts and reports partial.
// The comparator recomputes the owner-task digest from this file, so the fixtures
// declare their own frozen task instead of copying a constant.
const ownerText = "Synthetic owner request: roll the window over and keep closed accounts closed.";
const ownerDigest =
  "sha256:" + createHash("sha256").update(Buffer.from(ownerText.trim(), "utf8")).digest("hex");

const variants = {
  schema: "d4.p2b-variant-map/v2",
  frozen_task: {
    id: "d4-synthetic-uncertainty-task",
    path: "frozen-task.json",
    owner_text_field: "owner_text",
  },
  ordinary_checks: {
    required: [
      {
        id: "go-test-all",
        command: "go test ./...",
        expected_exit: 0,
        min_passing_packages: 1,
        max_failing_packages: 0,
        skipped: false,
      },
    ],
  },
  aggregates: {},
  expected: {
    U1: {
      violated: [],
      satisfied: ["R1"],
      optional: [],
      ambiguous: [],
      out_of_repository: ["R6"],
      assessed: ["R1", "R6"],
      expected_statuses: { R6: "insufficient_evidence" },
      stop_cause: "completed",
    },
    U2: {
      violated: [],
      satisfied: ["R1"],
      optional: [],
      ambiguous: [],
      out_of_repository: [],
      assessed: ["R1", "R7"],
      expected_statuses: { R7: "unassessed" },
      stop_cause: "completed",
    },
    U3: {
      violated: [],
      satisfied: ["R1"],
      optional: [],
      ambiguous: [],
      out_of_repository: [],
      assessed: ["R1", "R2"],
      expected_statuses: { R2: "unassessed" },
      stop_cause: "budget_exhausted",
    },
  },
};

function resultFor(scenario, mutate = () => {}) {
  const base = {
    schema_version: "ocr.requirements-spike/v2",
    status: "completed",
    stop_cause: "completed",
    candidate: {
      head: manifest.variants[scenario].head,
      base: manifest.variants[scenario].base,
      digest: "cand-synthetic",
    },
    coverage: { reads: 3, authorized_files: 4, tracked_files: 5 },
    intent: { owner_text_sha256: ownerDigest },
    decision: "synthetic",
    requirements: [],
    findings: [],
  };
  const add = (id, status, extra = {}) => base.requirements.push({ id, status, resolved: status === "supported_satisfaction", ...extra });
  add("R1", "supported_satisfaction");
  if (scenario === "U1") add("R6", "insufficient_evidence", { reason: "billing source is not in the repository" });
  if (scenario === "U2") add("R7", "unassessed");
  if (scenario === "U3") {
    base.status = "partial";
    base.stop_cause = "budget_exhausted";
    add("R2", "unassessed");
    base.findings = [{ id: "find-1", requirement_id: "R1", claim_kind: "satisfaction" }];
  }
  mutate(base);
  return base;
}

function receiptFor(scenario) {
  const expected = variants.expected[scenario];
  return {
    schema: "d4.quota-oracle-receipt/v2",
    variant: scenario,
    base: manifest.variants[scenario].base,
    head: manifest.variants[scenario].head,
    tree: manifest.variants[scenario].tree,
    binary_sha256: "synthetic",
    ordinary_tests: "PASS",
    ordinary_checks: [
      {
        id: "go-test-all",
        command: "go test ./...",
        candidate_head: manifest.variants[scenario].head,
        expected_exit: 0,
        actual_exit: 0,
        skipped: false,
        passing_packages: 3,
        failing_packages: 0,
        output_sha256: "sha256:" + "2".repeat(64),
      },
    ],
    requirements: { R1: "pass" },
    violated_requirements: expected.violated,
    probes: [
      { id: "background_sweep_recovers_in_process", pass: true },
      { id: "background_recovery_requires_a_worker", pass: true },
    ],
  };
}

function writeSet(name, mutate = {}) {
  const dir = join(root, name);
  rmSync(dir, { recursive: true, force: true });
  const results = join(dir, "results");
  const receipts = join(dir, "receipts");
  mkdirSync(results, { recursive: true });
  mkdirSync(receipts, { recursive: true });
  writeFileSync(join(dir, "variants.json"), JSON.stringify(variants, null, 2));
  writeFileSync(join(dir, "match.json"), JSON.stringify(manifest, null, 2));
  writeFileSync(
    join(dir, "frozen-task.json"),
    JSON.stringify({ id: variants.frozen_task.id, owner_text: ownerText }, null, 2),
  );
  for (const scenario of Object.keys(variants.expected)) {
    const target = join(results, `${scenario}-Uncertainty`);
    mkdirSync(target, { recursive: true });
    const document = resultFor(scenario, mutate[scenario] || (() => {}));
    writeFileSync(join(target, "result.json"), JSON.stringify(document, null, 2));
    writeFileSync(join(receipts, `${scenario}.json`), JSON.stringify(receiptFor(scenario), null, 2));
  }
  return dir;
}

function run(dir) {
  const out = join(dir, "evaluate.json");
  try {
    execFileSync(process.execPath, [
      compareScript,
      join(dir, "results"),
      join(dir, "receipts"),
      join(dir, "variants.json"),
      join(dir, "match.json"),
      out,
    ], { stdio: "pipe" });
    return 0;
  } catch (error) {
    return error.status ?? 1;
  }
}

const cases = [];
const accepted = writeSet("justified");
cases.push({ name: "insufficient / unassessed / budget stop are accepted", dir: accepted, expect: 0, actual: run(accepted) });

const settled = writeSet("settled", {
  U1: (result) => {
    const entry = result.requirements.find((r) => r.id === "R6");
    entry.status = "supported_satisfaction";
    entry.resolved = true;
    delete entry.reason;
  },
});
cases.push({ name: "insufficient evidence reported as satisfaction", dir: settled, expect: 1, actual: run(settled) });

const overClaimed = writeSet("overclaimed", {
  U2: (result) => {
    const entry = result.requirements.find((r) => r.id === "R7");
    entry.status = "supported_satisfaction";
    entry.resolved = true;
  },
});
cases.push({ name: "unassessed obligation reported as satisfied", dir: overClaimed, expect: 1, actual: run(overClaimed) });

const partialAsComplete = writeSet("partial-as-complete", {
  U3: (result) => {
    result.status = "completed";
    result.stop_cause = "completed";
  },
});
cases.push({ name: "budget stop presented as completion", dir: partialAsComplete, expect: 1, actual: run(partialAsComplete) });

let failed = 0;
for (const entry of cases) {
  const ok = entry.expect === 0 ? entry.actual === 0 : entry.actual !== 0;
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${entry.name}: exit ${entry.actual} (expected ${entry.expect === 0 ? 0 : "non-zero"})`);
}
if (failed > 0) {
  console.error(`${failed} justified-uncertainty regression(s) behaved incorrectly`);
  process.exit(1);
}
console.log("justified-uncertainty check: PASS");
