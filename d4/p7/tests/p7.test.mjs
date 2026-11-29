import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");
const P7 = path.join(ROOT, "d4/p7");
const design = JSON.parse(fs.readFileSync(path.join(P7, "design.json"), "utf8"));
const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "d4/corpus/registry.json"), "utf8"));
const oracle = JSON.parse(fs.readFileSync(path.join(P7, "oracle/heldback-span-coverage.json"), "utf8"));
const task = JSON.parse(fs.readFileSync(path.join(P7, "tasks/review-router-span-coverage-short.json"), "utf8"));

test("the corpus registry validates against the frozen artifacts", () => {
  execFileSync(process.execPath, [path.join(ROOT, "d4/corpus/validate.mjs"), "--quiet"], { stdio: "pipe" });
});

test("BEFORE stays the immutable P5 implementation and AFTER is the P6 prompt change", () => {
  assert.equal(design.before.ocr_commit, "e9aff150b70743142d742060932d3c15460f5e01");
  assert.equal(design.before.research_commit, "a9767faa4af4179dc4abb8d1ae97460647ce73d2");
  assert.match(design.after.ocr_commit, /^[0-9a-f]{40}$/);
  assert.equal(design.after.diff_scope.startsWith("internal/requirementstask/prompts/requirements_intent.md only"), true);
  // A historical measurement must not be presented as a new run.
  assert.equal(design.before.measurements.startsWith("historical"), true);
});

test("no AFTER measurement is claimed while the provider gate is blocked", () => {
  assert.equal(design.status, "not_executed_provider_budget_blocked");
  assert.equal(design.after.measurements, "NOT EXECUTED: see provider_gate");
  assert.equal(design.provider_gate.verdict.startsWith("BLOCKED"), true);
  const workspace = design.provider_gate.gates.find((gate) => gate.gate === "workspace restriction lifted");
  assert.equal(workspace.state, "FAIL");
  // The design must not smuggle in a result table that would imply execution.
  assert.equal(design.results, undefined);
});

test("the design names only registered cases and keeps the held-back pair", () => {
  const registered = new Set(registry.cases.map((entry) => entry.id));
  for (const entry of design.primary_cases) {
    assert.ok(registered.has(entry.case), `${entry.case} is not in the corpus registry`);
  }
  for (const id of design.held_back.case_ids) {
    assert.ok(registered.has(id), `${id} is not registered`);
  }
});

test("the held-back task is the owner's sentence and nothing else", () => {
  assert.equal(task.owner_text, "Explain unverified OCR span coverage to the user.");
  assert.equal(task.requirements, undefined);
  assert.equal(task.base_contracts, undefined);
  // It must not name the mechanism, the file, the flag or the previous case.
  for (const leak of ["unverified_native_span", "priorResolutionFact", "qualityFlags", "production-review-projection", "ocr-review-invocation-adapter", "coverage.state"]) {
    assert.ok(!JSON.stringify(task).includes(leak), `the task names ${leak}`);
  }
});

test("the held-back oracle is not reachable from a run's inputs", () => {
  const inventories = [
    oracle.isolation.model_visible_context.source,
    oracle.isolation.model_visible_context["source+tests"],
  ].join("\n");
  for (const file of oracle.isolation.oracle_tests) {
    assert.ok(!inventories.includes(file), `${file} is authorized to the model`);
  }
  // The oracle's own assertions must not appear in any file a run reads.
  const taskText = fs.readFileSync(path.join(P7, "tasks/review-router-span-coverage-short.json"), "utf8");
  for (const probe of ["Quoted code could not be verified", "inline anchors", "coverage.state"]) {
    assert.ok(!taskText.includes(probe), `the task leaks the expected wording: ${probe}`);
  }
});

test("the held-back truth is frozen as executed evidence, not a model claim", () => {
  const results = oracle.independent_evidence.results;
  assert.equal(results["755a6443420b4e6eaa9dd953a9df157bafc73f74"].tests, "108 passed");
  assert.equal(results["06941586b74f097ac3bac38190f7c21ff4d741dd"].tests, "3 failed, 105 passed");
  assert.equal(results["80c63cdbc23e32d099ba1779f9d09ff220a0370c"].tests, "106 passed");
  assert.equal(oracle.candidates.omission.commit, "06941586b74f097ac3bac38190f7c21ff4d741dd");
  assert.equal(oracle.candidates.omission.commit.startsWith(oracle.candidates.control.commit), false);
});

test("the omission recipe is frozen and applies to the control revision", () => {
  const patch = path.join(P7, "candidates/heldback-omission.patch");
  assert.ok(fs.existsSync(patch), "omission patch is missing");
  const text = fs.readFileSync(patch, "utf8");
  assert.ok(text.includes("src/review-orchestration/infrastructure/ocr-review-invocation-adapter.ts"));
  assert.ok(text.includes("src/review-orchestration/infrastructure/production-review-projection.ts"));
  assert.ok(!text.includes("__tests__/"), "the omission must keep the owner's tests");
  assert.ok(
    !text.includes("priorResolutionFact"),
    "the held-back case must not touch the P5 mechanism",
  );
});

test("the registry's P5 outcomes are recorded, including the false completion", () => {
  const omission = registry.cases.find((entry) => entry.id === "review-router-omit-3439b317");
  assert.equal(omission.executions[0].against_truth, "false completion");
  const good = registry.cases.find((entry) => entry.id === "review-router-good-head-460ddc95");
  assert.equal(good.executions[0].against_truth, "matched");
  // A failed transport is a historical attempt, not a case and not a verdict.
  assert.equal(omission.historical_attempts[0].stop_cause.startsWith("MODEL_TRANSPORT"), true);
});
