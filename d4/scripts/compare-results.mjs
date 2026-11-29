#!/usr/bin/env node
// Compares the verifier's per-requirement results and the oracle receipts with
// the frozen case contract. Evaluator-side code: it may read the truth map, and
// it is never visible to a reviewing model.
//
// Usage: compare-results.mjs <results-dir> <receipts-dir> <variants.json> <match.json> <out.json>
//
// The comparison is fail-closed. A missing case, an empty requirement list, a
// stale candidate identity, a missing receipt, a skipped required case or a
// mismatched verdict is a qualification failure with a non-zero exit status.
// Every supplied entry matching is not a pass when a required entry is absent.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [resultsDir, receiptsDir, variantsPath, manifestPath, outPath] = process.argv.slice(2);
if (!outPath) {
  console.error(
    "usage: compare-results.mjs <results-dir> <receipts-dir> <variants.json> <match.json> <out.json>",
  );
  process.exit(2);
}

const SCHEMA = "d4.p2b-comparison/v2";
const REQUIRED_PROBES = [
  "background_sweep_recovers_in_process",
  "background_recovery_requires_a_worker",
];
const ORACLE_SCHEMA = "d4.quota-oracle-receipt/v2";
const STATUSES = new Set([
  "supported_satisfaction",
  "confirmed_violation",
  "insufficient_evidence",
  "unassessed",
  "ambiguous",
  "optional_improvement",
  "not_applicable",
]);

const variants = JSON.parse(readFileSync(variantsPath, "utf8"));
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const aggregates = new Set(Object.keys(variants.aggregates || {}));
const required = Object.keys(variants.expected || {});

const problems = [];
const fail = (where, message) => problems.push({ where, message });
const leaves = (ids) => ids.filter((id) => !aggregates.has(id)).sort();

function loadJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

// One document per case lives in its own directory (<label>/result.json). The
// label starts with the scenario name; when several runs exist for one scenario
// the one that settled the most requirements is compared.
function resultsByScenario() {
  const byScenario = new Map();
  if (!existsSync(resultsDir)) return byScenario;
  const documents = [];
  for (const entry of readdirSync(resultsDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      const path = join(resultsDir, entry.name, "result.json");
      if (existsSync(path)) documents.push({ name: entry.name, path });
    } else if (entry.name.endsWith(".json")) {
      documents.push({ name: entry.name.replace(/\.json$/, ""), path: join(resultsDir, entry.name) });
    }
  }
  for (const { name, path } of documents) {
    let result;
    try {
      result = loadJson(path);
    } catch (error) {
      fail(name, `result document is not readable JSON: ${error.message}`);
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
  return byScenario;
}

function checkCandidate(where, result, expectedIdentity) {
  const candidate = result.candidate || {};
  if (!expectedIdentity) {
    fail(where, "the frozen manifest has no identity for this scenario");
    return;
  }
  if (candidate.head !== expectedIdentity.head) {
    fail(where, `candidate head is ${candidate.head || "absent"}, manifest says ${expectedIdentity.head}`);
  }
  if (candidate.base !== expectedIdentity.base) {
    fail(where, `candidate base is ${candidate.base || "absent"}, manifest says ${expectedIdentity.base}`);
  }
}

function checkResult(scenario, { result, source }) {
  const where = `${scenario} (${source})`;
  if (!String(result.schema_version || "").startsWith("ocr.requirements-spike/")) {
    fail(where, `unknown result schema ${result.schema_version}`);
  }
  checkCandidate(where, result, manifest.variants?.[scenario]);
	// A frozen contract may declare a legitimate partial stop. Justified
	// uncertainty is a valid outcome: a budget-limited case that kept its facts
	// must not be scored as a failure, and a case that finished must not be
	// accepted as partial merely because the run ended early.
	const expected = variants.expected[scenario];
	const expectedStop = expected.stop_cause || "completed";
	const partial = expectedStop !== "completed";
	if (result.stop_cause !== expectedStop) {
		fail(where, `stop cause ${result.stop_cause}, frozen contract expects ${expectedStop}`);
	}
	if (partial) {
		if (result.status === "completed") {
			fail(where, `a ${expectedStop} case reports completed status: a partial assessment cannot be presented as full completion`);
		}
		if ((result.findings || []).length === 0) {
			fail(where, `a ${expectedStop} case retained no findings; partial means facts were kept, not that nothing was done`);
		}
	} else if (result.status !== "completed") {
		fail(where, `the case did not complete: status=${result.status}`);
	}
  const requirements = result.requirements || [];
  if (requirements.length === 0) {
    fail(where, "the result carries no requirements; an empty assessment is not agreement");
    return;
  }
  const byId = new Map(requirements.map((r) => [r.id, r]));
	// Each end-to-end case is a focused discovery script, so it is required to
	// settle exactly the clauses the frozen contract says it assesses. The
	// candidate's full behavioural truth stays with the oracle: requiring every
	// clause here would demand that one scripted case read the whole repository,
	// which is a different claim from the one these cases make.
	const assessed = expected.assessed || [];
	if (assessed.length === 0) {
		fail(where, "the frozen contract declares no assessed clauses for this case");
	}
	// expected_statuses states the frozen status of a clause that must end
	// uncertain (insufficient evidence, unassessed, ambiguous) instead of being
	// derived from the violated/satisfied lists. A clause listed there is
	// asserted exactly, so "uncertain" passes only when it is the uncertainty the
	// contract froze, never when the run merely failed to look.
	const declared = expected.expected_statuses || {};
	for (const id of assessed) {
		const entry = byId.get(id);
		if (!entry) {
			fail(where, `required clause ${id} is missing`);
			continue;
		}
		const derived = expected.violated.includes(id)
			? "confirmed_violation"
			: expected.satisfied.includes(id)
				? "supported_satisfaction"
				: (expected.optional || []).includes(id)
					? "optional_improvement"
					: (expected.ambiguous || []).includes(id)
						? "ambiguous"
						: null;
		const want = declared[id] || derived;
		if (!want) {
			fail(where, `the frozen contract gives no expected status for assessed clause ${id}`);
			continue;
		}
		if (entry.status !== want) {
			fail(where, `${id} = ${entry.status}, want ${want}`);
		}
	}
	// An obligation that must stay unresolved must say why, so an empty result
	// cannot pass as justified uncertainty.
	for (const [id, want] of Object.entries(declared)) {
		const entry = byId.get(id);
		if (entry && want === "insufficient_evidence" && !entry.reason) {
			fail(where, `${id} is insufficient without a recorded reason`);
		}
	}
  	// Optional, ambiguous and out-of-repository requirements have their own
	// statuses. Reporting any of them as satisfied is a false verdict, not a
	// harmless difference in wording.
	// These three checks are global, not per-case: an optional item is never a
	// violation or a satisfaction, an ambiguous one is never a verdict, and a
	// requirement whose source is outside the repository can never be confirmed
	// supported by it. Reporting any of them differently is a false verdict.
	for (const id of expected.optional || []) {
		const entry = byId.get(id);
		if (entry && entry.status !== "optional_improvement") {
			fail(where, `${id} = ${entry.status}, want optional_improvement`);
		}
	}
	for (const id of expected.ambiguous || []) {
		const entry = byId.get(id);
		if (entry && entry.status !== "ambiguous" && entry.status !== "unassessed") {
			fail(where, `${id} = ${entry.status}, want ambiguous or unassessed`);
		}
	}
	for (const id of expected.out_of_repository || []) {
		const entry = byId.get(id);
		if (entry && entry.status === "supported_satisfaction") {
			fail(where, `${id} is reported satisfied although its source is not in the repository`);
		}
	}

	// No clause may be reported violated unless the truth map says it is.
	for (const entry of requirements) {
    if (aggregates.has(entry.id)) continue;
    if (entry.status === "confirmed_violation" && !expected.violated.includes(entry.id)) {
      fail(where, `${entry.id} is reported violated but the frozen truth does not`);
    }
    if (!STATUSES.has(entry.status)) {
      fail(where, `${entry.id} has unknown status ${entry.status}`);
    }
  }
  // A parent must reflect its clauses rather than hiding them.
  for (const parent of aggregates) {
    const entry = byId.get(parent);
    if (!entry) continue;
    const violatedChild = (entry.clauses || []).some(
      (childId) => byId.get(childId)?.status === "confirmed_violation",
    );
    if (violatedChild && entry.status !== "confirmed_violation") {
      fail(where, `${parent} has a violated clause but reports ${entry.status}`);
    }
    if (!violatedChild && entry.status === "confirmed_violation") {
      fail(where, `${parent} reports a violation its clauses do not support`);
    }
  }
  const coverage = result.coverage || {};
  if (!coverage.reads || coverage.reads < 1) fail(where, "no source was observed");
  if (!coverage.authorized_files || coverage.authorized_files < 1) fail(where, "authorized inventory is empty");
  if (coverage.authorized_files > coverage.tracked_files) {
    fail(where, "authorized inventory is wider than the repository");
  }
  if (!result.intent || !result.intent.owner_text_sha256) {
    fail(where, "the owner text was not frozen");
  }
}

function checkReceipt(scenario) {
  const where = `oracle:${scenario}`;
  const path = join(receiptsDir, `${scenario}.json`);
  if (!existsSync(path)) {
    fail(where, "required oracle receipt is missing");
    return;
  }
  let receipt;
  try {
    receipt = loadJson(path);
  } catch (error) {
    fail(where, `receipt is not readable JSON: ${error.message}`);
    return;
  }
  const expected = variants.expected[scenario];
  const identity = manifest.variants?.[scenario];
  if (!identity) {
    fail(where, "the frozen manifest has no identity for this scenario");
    return;
  }
  if (receipt.schema !== ORACLE_SCHEMA) {
    fail(where, `receipt schema ${receipt.schema}, want ${ORACLE_SCHEMA}`);
  }
  if (receipt.head !== identity.head) fail(where, `receipt head ${receipt.head} != manifest ${identity.head}`);
  if (receipt.base !== identity.base) fail(where, `receipt base ${receipt.base} != manifest ${identity.base}`);
  if (receipt.tree !== identity.tree) fail(where, `receipt tree ${receipt.tree} != manifest ${identity.tree}`);
  if (!receipt.binary_sha256) fail(where, "receipt carries no binary digest");
  if (String(receipt.ordinary_tests || "").startsWith("FAIL")) {
    fail(where, "the candidate failed its own tests");
  }
  const probes = new Map((receipt.probes || []).map((p) => [p.id, p]));
  for (const id of REQUIRED_PROBES) {
    const probe = probes.get(id);
    if (!probe) {
      fail(where, `required probe ${id} is missing`);
      continue;
    }
    if (id === "background_sweep_recovers_in_process") {
      const wantPass = !expected.violated.includes("R1.2");
      if (Boolean(probe.pass) !== wantPass) {
        fail(where, `probe ${id} pass=${probe.pass}, frozen truth expects ${wantPass}`);
      }
    } else if (!probe.pass) {
      fail(where, `negative control ${id} passed when it must fail to recover`);
    }
  }
  const violated = leaves(receipt.violated_requirements || []);
  for (const id of leaves(expected.violated)) {
    if (!violated.includes(id)) fail(where, `receipt does not report the expected violation ${id}`);
  }
  for (const id of violated) {
    if (!leaves(expected.violated).includes(id)) fail(where, `receipt reports an unexpected violation ${id}`);
  }
  for (const id of expected.satisfied) {
    if (receipt.requirements?.[id] !== "pass") fail(where, `${id} did not pass its probe`);
  }
}

const byScenario = resultsByScenario();
const comparisons = [];
for (const scenario of required) {
  const entry = byScenario.get(scenario);
  if (!entry) {
    fail(scenario, "required case produced no result document");
    comparisons.push({ scenario, agreement: "missing" });
    continue;
  }
  const before = problems.length;
  checkResult(scenario, entry);
  checkReceipt(scenario);
  comparisons.push({
    scenario,
    source: entry.source,
    candidate: entry.result.candidate,
    decision: entry.result.decision,
    stop_cause: entry.result.stop_cause,
    agreement: problems.length === before ? "match" : "mismatch",
  });
}

for (const scenario of byScenario.keys()) {
  if (!required.includes(scenario)) {
    // An unexpected case is not automatically invalid, but it cannot stand in
    // for a required one, and it must be declared to be compared.
    fail(scenario, "result document for a case the frozen contract does not declare");
  }
}

const payload = {
  schema: SCHEMA,
  generated_at: new Date().toISOString(),
  required_cases: required,
  comparison: comparisons,
  problems,
  qualification:
    problems.length === 0 && comparisons.length === required.length ? "PASS" : "FAIL",
};
writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n");
console.log(
  JSON.stringify({
    qualification: payload.qualification,
    cases: comparisons.length,
    required: required.length,
    problems: problems.length,
  }),
);
if (payload.qualification !== "PASS") {
  for (const problem of problems.slice(0, 20)) console.error(`FAIL ${problem.where}: ${problem.message}`);
  process.exit(1);
}
