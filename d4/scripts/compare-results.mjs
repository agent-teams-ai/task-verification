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
//
// Three bindings keep the comparison to evidence rather than to the document it
// is comparing:
//   * the owner-task digest is recomputed from the frozen task file, so a result
//     cannot qualify itself by carrying any non-empty digest;
//   * the ordinary project check is a required, structured receipt, so an omitted
//     check is a failure instead of an implicit pass;
//   * a clause asserted satisfied must not contradict the oracle observations the
//     frozen contract binds to it.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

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
const SHA256 = /^sha256:[0-9a-f]{64}$/;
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

// The canonical form is the frozen rule, not a local convenience: the Go side
// trims surrounding whitespace (strings.TrimSpace) and hashes the UTF-8 bytes,
// and it records the result as "sha256:<lowercase hex>". The evaluator recomputes
// that digest from the task file, so a result cannot satisfy this check by
// carrying a digest of its own.
function canonicalOwnerDigest(text) {
  return "sha256:" + createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex");
}

const frozenTaskCache = new Map();

function frozenTaskFor(scenario) {
  if (frozenTaskCache.has(scenario)) return frozenTaskCache.get(scenario);
  const declared = (variants.expected?.[scenario] || {}).frozen_task || variants.frozen_task;
  let outcome;
  if (!declared || !declared.path) {
    outcome = { error: "the frozen contract declares no owner task for this case" };
  } else {
    const path = resolve(dirname(resolve(variantsPath)), declared.path);
    if (!existsSync(path)) {
      outcome = { error: `the frozen owner task ${declared.path} is missing` };
    } else {
      let task;
      try {
        task = loadJson(path);
      } catch (error) {
        outcome = { error: `the frozen owner task is not readable JSON: ${error.message}` };
      }
      if (!outcome) {
        const text = task?.[declared.owner_text_field || "owner_text"];
        if (typeof text !== "string" || text.trim() === "") {
          outcome = { error: "the frozen owner task carries no owner text" };
        } else if (declared.id && task.id !== declared.id) {
          outcome = {
            error: `the frozen owner task is ${task.id || "unidentified"}, the contract declares ${declared.id}`,
          };
        } else {
          outcome = { id: task.id, path, digest: canonicalOwnerDigest(text.trim()) };
        }
      }
    }
  }
  frozenTaskCache.set(scenario, outcome);
  return outcome;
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

// A clause the result settles must agree with the oracle observations the frozen
// contract binds to it. Only signals that actually exist count: evidence that the
// receipt does not carry binds nothing, so a genuine gap is neither forced into
// satisfaction nor into a violation. Signals that disagree with each other are a
// contradictory receipt, and picking the favourable one is exactly what this
// check refuses.
function checkBinding(where, id, asserted, receipt) {
  const binding = variants.oracle_bindings?.[id];
  if (!binding || !asserted) return;
  const signals = [];
  for (const requirementID of binding.requirements || []) {
    const value = receipt.requirements?.[requirementID];
    if (value === "pass" || value === "fail") signals.push(value === "pass");
  }
  const probes = new Map((receipt.probes || []).map((probe) => [probe.id, probe]));
  for (const probeID of binding.probes || []) {
    const probe = probes.get(probeID);
    if (probe) signals.push(Boolean(probe.pass));
  }
  if (signals.length === 0) return;
  const anyPass = signals.some(Boolean);
  const anyFail = signals.some((signal) => !signal);
  if (anyPass && anyFail) {
    fail(where, `${id} is bound to contradictory oracle observations, so no verdict is admissible`);
    return;
  }
  if (asserted === "supported_satisfaction" && anyFail) {
    fail(where, `${id} is reported satisfied although every bound oracle observation fails`);
  }
  if (asserted === "confirmed_violation" && anyPass) {
    fail(where, `${id} is reported violated although every bound oracle observation passes`);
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
	// The result must be about the frozen owner task, and the evaluator proves
	// that by hashing the frozen file itself. An absent, empty, malformed or
	// merely different digest is a failure: a digest the result supplies about
	// itself is not evidence that it investigated the frozen task.
	const frozenTask = frozenTaskFor(scenario);
	if (frozenTask.error) {
		fail(where, frozenTask.error);
	} else {
		const declared = result.intent?.owner_text_sha256;
		if (typeof declared !== "string" || declared.trim() === "") {
			fail(where, "the result carries no owner-text digest, so it is not bound to the frozen task");
		} else if (!SHA256.test(declared)) {
			fail(where, `owner-text digest ${declared} is not a sha256 digest`);
		} else if (declared !== frozenTask.digest) {
			fail(where, `owner-text digest ${declared} is not the frozen task's ${frozenTask.digest}`);
		}
	}
}

// The ordinary project check is required evidence, not a summary string. A
// receipt that omits it, runs a different command, skips it, or reports a failure
// cannot qualify a candidate, and an omitted field is never read as a pass.
function checkOrdinaryChecks(where, receipt) {
  const requiredChecks = variants.ordinary_checks?.required || [];
  if (requiredChecks.length === 0) {
    fail(where, "the frozen contract declares no required ordinary project check");
    return;
  }
  const supplied = Array.isArray(receipt.ordinary_checks) ? receipt.ordinary_checks : [];
  if (supplied.length === 0) {
    fail(where, "the receipt carries no structured ordinary-check evidence");
    return;
  }
  for (const want of requiredChecks) {
    const got = supplied.find((check) => check.id === want.id);
    if (!got) {
      fail(where, `required ordinary check ${want.id} has no receipt`);
      continue;
    }
    if (got.command !== want.command) {
      fail(where, `ordinary check ${want.id} ran ${JSON.stringify(got.command)}, want ${JSON.stringify(want.command)}`);
    }
    if (got.candidate_head !== receipt.head) {
      fail(where, `ordinary check ${want.id} is about ${got.candidate_head || "no candidate"}, the receipt is about ${receipt.head}`);
    }
    if (got.expected_exit !== want.expected_exit) {
      fail(where, `ordinary check ${want.id} expected exit ${got.expected_exit}, contract says ${want.expected_exit}`);
    }
    if (got.actual_exit !== want.expected_exit) {
      fail(where, `ordinary check ${want.id} exited ${got.actual_exit}, want ${want.expected_exit}`);
    }
    if (Boolean(got.skipped) !== Boolean(want.skipped)) {
      fail(where, `ordinary check ${want.id} skipped=${Boolean(got.skipped)}, contract says ${Boolean(want.skipped)}`);
    }
    if (!(Number(got.passing_packages) >= Number(want.min_passing_packages))) {
      fail(where, `ordinary check ${want.id} passed ${got.passing_packages ?? 0} package(s), want at least ${want.min_passing_packages}`);
    }
    if (Number(got.failing_packages || 0) > Number(want.max_failing_packages)) {
      fail(where, `ordinary check ${want.id} reports ${got.failing_packages} failing package(s)`);
    }
    if (!SHA256.test(String(got.output_sha256 || ""))) {
      fail(where, `ordinary check ${want.id} carries no digest of the captured output`);
    }
  }
  for (const extra of supplied) {
    if (!requiredChecks.some((want) => want.id === extra.id)) {
      fail(where, `receipt claims an ordinary check ${extra.id} the frozen contract does not declare`);
    }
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
  checkOrdinaryChecks(where, receipt);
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
  return receipt;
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
  const receipt = checkReceipt(scenario);
  if (receipt) {
    const where = `${scenario} (${entry.source})`;
    for (const row of entry.result.requirements || []) {
      if (aggregates.has(row.id)) continue;
      checkBinding(where, row.id, row.status, receipt);
    }
  }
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
  frozen_task: frozenTaskFor(required[0] || "").digest || null,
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
