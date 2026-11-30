import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");
const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));

const design = read("d4/p10/design-v2.json");
const p7 = read("d4/p7/design.json");
const p5 = read("d4/p5/manifest.json");
const registry = read("d4/corpus/registry.json");
const candidates = read("d4/p10/candidates.json").candidates;

const primary = design.runs.filter((r) => r.phase === "primary");

test("the P7 design is retained untouched and the successor states its digest", () => {
  const digest = crypto.createHash("sha256")
    .update(fs.readFileSync(path.join(ROOT, "d4/p7/design.json")))
    .digest("hex");
  assert.equal(design.supersedes.sha256, digest);
  assert.equal(p7.budget.planned_runs, 8, "the historical manifest keeps its own count");
});

test("the seven-versus-eight gap is explained by the uncontested repeat, not by a new case", () => {
  const resolution = design.discrepancy_resolution;
  assert.match(resolution.finding, /RR-omit-C/);
  assert.match(p7.unavoidable_differences[0].difference, /RR-omit-C/);
  assert.equal(p7.primary_cases.length, 7);
  // No eighth case was invented: every P10 case already exists in the corpus.
  const ids = new Set(registry.cases.map((c) => c.id));
  for (const c of design.primary_cases) assert.ok(ids.has(c.case), `unknown case ${c.case}`);
});

test("every causal case has one control run and one treatment run with identical identity", () => {
  const cases = design.primary_cases.map((c) => c.case);
  for (const id of cases) {
    const pair = primary.filter((r) => r.case === id);
    assert.equal(pair.length, 2, `${id} must have exactly two executions`);
    const [first, second] = pair;
    assert.notEqual(first.arm, second.arm);
    assert.deepEqual(
      [first.arm, second.arm].sort(),
      ["after", "control"],
      `${id} must pair the prompt-only control with the treatment`
    );
    for (const field of ["candidate", "project", "kind", "access", "requests"]) {
      assert.equal(first[field], second[field], `${id}: ${field} must match across the pair`);
    }
  }
});

test("the historical arm never enters the causal comparison", () => {
  for (const run of design.runs.filter((r) => r.arm === "before")) {
    assert.equal(run.phase, "historical-reproducibility");
  }
  const arms = design.arms.filter((a) => a.causal).map((a) => a.arm).sort();
  assert.deepEqual(arms, ["after", "control"]);
});

test("the candidate registry keeps every oracle out of the authorized inventory", () => {
  for (const entry of registry.cases) {
    if (!entry.scope?.oracle_excluded) continue;
    const candidate = Object.values(candidates).find((c) => c.head === entry.head_commit);
    if (!candidate) continue;
    for (const access of ["source", "source+tests"]) {
      for (const oracle of entry.scope.oracle_excluded) {
        assert.ok(!candidate.authorized[access].includes(oracle), `${entry.id}: oracle ${oracle} is authorized`);
      }
    }
  }
});

test("the owner task is the registered one and is shared by both arms", () => {
  for (const id of design.primary_cases.map((c) => c.case)) {
    const entry = registry.cases.find((c) => c.id === id);
    const run = primary.find((r) => r.case === id);
    const task = path.join(ROOT, entry.task.path);
    const digest = "sha256:" + crypto.createHash("sha256").update(fs.readFileSync(task)).digest("hex");
    assert.equal(digest, entry.task.digest, `${id}: task digest drifted`);
    assert.ok(candidates[run.candidate], `${id}: candidate ${run.candidate} is not frozen`);
  }
});

test("the reservation is a bound at the enforced caps, not a statistic", () => {
  const { request_input_tokens, request_output_tokens, request_input_bytes } = design.budget.enforced_caps;
  const { usd_per_input_token, usd_per_output_token } = design.budget.pricing;
  const bound = request_input_tokens * usd_per_input_token + request_output_tokens * usd_per_output_token;
  assert.ok(bound <= design.budget.request_reservation_usd, "the per-request reservation must dominate the cap-priced charge");
  assert.ok(request_input_bytes <= request_input_tokens, "the byte ceiling must be dominated by the token ceiling");
  for (const run of design.runs) {
    const perRun = run.requests === 16 ? design.budget.run_reservation_usd.fixture16 : design.budget.run_reservation_usd.real24;
    assert.ok(perRun >= run.requests * bound, `${run.run}: run reservation below the cap bound`);
  }
});

test("the frozen ceiling covers every principal and historical run", () => {
  const cost = (runs) => runs.reduce((sum, r) => sum + (r.requests === 16 ? design.budget.run_reservation_usd.fixture16 : design.budget.run_reservation_usd.real24), 0);
  const principal = cost(primary);
  const historical = cost(design.runs.filter((r) => r.phase === "historical-reproducibility"));
  assert.equal(Number(principal.toFixed(2)), design.budget.principal_reservation_usd);
  assert.equal(Number(historical.toFixed(2)), design.budget.historical_reservation_usd);
  assert.ok(principal + historical <= design.budget.batch_ceiling_usd, "the ceiling must cover the planned batch");
  assert.equal(primary.length, design.execution_plan.principal_runs);
});

test("the deferred runs are never part of the principal count or the frozen ceiling", () => {
  const deferred = design.runs.filter((r) => r.phase === "deferred");
  assert.equal(deferred.length, design.execution_plan.deferred_runs);
  assert.ok(!design.execution_plan.order.some((id) => deferred.some((r) => r.run === id)));
});

test("the v1 single-maximum budget is superseded rather than quietly kept", () => {
  assert.match(design.budget.refit_note, /superseded/);
  assert.equal(p5.limits.requestsByKind.R, 16, "the P5 envelope is unchanged");
});
