#!/usr/bin/env node
// Compares the verifier's per-requirement result with the oracle's frozen
// expectation. This is evaluator-side code: it reads both the truth mapping and
// the verifier output, and it is never visible to the reviewing model.
//
// Usage: compare-results.mjs <results-dir> <receipts-dir> <variants.json> <out.json>
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [resultsDir, receiptsDir, variantsPath, outPath] = process.argv.slice(2);
if (!outPath) {
  console.error("usage: compare-results.mjs <results-dir> <receipts-dir> <variants.json> <out.json>");
  process.exit(2);
}

const variants = JSON.parse(readFileSync(variantsPath, "utf8"));

function loadJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

// A composite requirement aggregates its clauses, so a violated clause makes the
// parent violated by construction. The comparison is about the clauses: the
// parent's status follows from them and comparing it too would count one fact
// twice.
const aggregates = new Set(Object.keys(variants.aggregates || {}));

function leaves(ids) {
  return ids.filter((id) => !aggregates.has(id)).sort();
}

function verifierVerdict(result) {
  const violated = [];
  const supported = [];
  for (const requirement of result.requirements || []) {
    const ids = [{ id: requirement.id, status: requirement.status }];
    for (const clause of requirement.clauses || []) {
      const child = (result.requirements || []).find((r) => r.id === clause);
      if (child) ids.push({ id: child.id, status: child.status });
    }
    for (const entry of ids) {
      if (entry.status === "confirmed_violation") violated.push(entry.id);
      if (entry.status === "supported_satisfaction") supported.push(entry.id);
    }
  }
  return {
    violated: leaves([...new Set(violated)]),
    supported: leaves([...new Set(supported)]),
  };
}

const scenarioResults = [];
if (resultsDir && readdirSync(resultsDir).length > 0) {
  // Several cases can run against one candidate; keep the most informative
  // document per scenario prefix (the one that settled the most requirements).
  const byScenario = new Map();
  // Each produced document lives in its own directory (<label>/result.json).
  const candidates = [];
  for (const entry of readdirSync(resultsDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      candidates.push({ name: entry.name, path: join(resultsDir, entry.name, "result.json") });
    } else if (entry.name.endsWith(".json")) {
      candidates.push({ name: entry.name.replace(/\.json$/, ""), path: join(resultsDir, entry.name) });
    }
  }
  for (const { name, path } of candidates) {
    let result;
    try {
      result = loadJson(path);
    } catch {
      continue;
    }
    const scenario = name.split("-")[0];
    const settled = (result.requirements || []).filter(
      (r) => r.status && r.status !== "unassessed",
    ).length;
    const previous = byScenario.get(scenario);
    if (!previous || settled > previous.settled) {
      byScenario.set(scenario, { scenario, result, settled, source: name });
    }
  }
  scenarioResults.push(...byScenario.values());
}

const comparisons = [];
for (const { scenario, result, source } of scenarioResults) {
  const expected = variants.expected[scenario];
  if (!expected) {
    comparisons.push({ scenario, agreement: "unknown-scenario" });
    continue;
  }
  const observed = verifierVerdict(result);
  const wantViolated = leaves(expected.violated);
  const missed = wantViolated.filter((id) => !observed.violated.includes(id));
  const falseAlarms = observed.violated.filter((id) => !wantViolated.includes(id));
  comparisons.push({
    scenario,
    source,
    role: expected.role,
    expected_violated: wantViolated,
    verifier_violated: observed.violated,
    verifier_supported: observed.supported,
    missed,
    false_alarms: falseAlarms,
    agreement: missed.length === 0 && falseAlarms.length === 0 ? "match" : "mismatch",
    decision: result.decision,
    stop_cause: result.stop_cause,
  });
}

const oracle = [];
if (receiptsDir && readdirSync(receiptsDir).length > 0) {
  for (const file of readdirSync(receiptsDir).filter((f) => f.endsWith(".json") && !f.startsWith("evaluate"))) {
    const receipt = loadJson(join(receiptsDir, file));
    const expected = variants.expected[receipt.variant];
    if (!expected) continue;
    const violated = leaves(receipt.violated_requirements || []);
    const want = leaves(expected.violated);
    const missed = want.filter((id) => !violated.includes(id));
    const falseAlarms = violated.filter((id) => !want.includes(id));
    oracle.push({
      scenario: receipt.variant,
      head: receipt.head,
      expected_violated: want,
      oracle_violated: violated,
      missed,
      false_alarms: falseAlarms,
      agreement: missed.length === 0 && falseAlarms.length === 0 ? "match" : "mismatch",
    });
  }
}

const allAgree = comparisons.every((c) => c.agreement === "match") && oracle.every((o) => o.agreement === "match");
const payload = {
  schema: "d4.p2b-comparison/v1",
  generated_at: new Date().toISOString(),
  oracle_agreement: oracle.every((o) => o.agreement === "match"),
  verifier_agreement: comparisons.every((c) => c.agreement === "match"),
  oracle,
  comparisons,
  qualification: allAgree && oracle.length > 0 && comparisons.length > 0 ? "PASS" : "INCOMPLETE",
};
writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n");
console.log(JSON.stringify({ qualification: payload.qualification, oracle: oracle.length, verifier: comparisons.length }));
