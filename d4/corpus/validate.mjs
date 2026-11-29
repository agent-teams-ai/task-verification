#!/usr/bin/env node
// Validates d4/corpus/registry.json against the frozen artifacts it points at.
//
// It recomputes every owner-task digest from the task file, insists on full
// commit ids, rejects a qualified case without independent oracle evidence,
// rejects the same candidate being counted twice under a different run id, and
// recomputes the published counts. With --repo it also proves each recorded
// commit object exists in the local clone.
//
// usage: node d4/corpus/validate.mjs [--repo <path> ...] [--quiet]
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");

const args = process.argv.slice(2);
const repos = [];
for (let i = 0; i < args.length; i += 1) if (args[i] === "--repo") repos.push(args[i + 1]);
const quiet = args.includes("--quiet");

const problems = [];
const fail = (message) => problems.push(message);
const sha = (file) => "sha256:" + crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const isFullSha = (value) => typeof value === "string" && /^[0-9a-f]{40}$/.test(value);

const registryPath = path.join(ROOT, "d4/corpus/registry.json");
const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));

if (registry.schema !== "d4.corpus/v2") fail(`unexpected schema ${registry.schema}`);
if (!Array.isArray(registry.cases) || registry.cases.length === 0) fail("no cases");

const ids = new Set();
const candidates = new Map();
let qualified = 0;
let candidate = 0;

for (const entry of registry.cases) {
  const where = entry.id ?? "<no id>";
  if (!entry.id) fail(`${where}: missing id`);
  if (ids.has(entry.id)) fail(`${where}: duplicate id`);
  ids.add(entry.id);

  if (!["qualified", "candidate"].includes(entry.status)) fail(`${where}: status must be qualified or candidate`);
  if (entry.status === "qualified") qualified += 1;
  if (entry.status === "candidate") candidate += 1;

  for (const field of ["base_commit", "head_commit"]) {
    if (!isFullSha(entry[field])) fail(`${where}: ${field} must be a 40-character commit id, got ${entry[field]}`);
  }
  if (!["correct", "incomplete"].includes(entry.classification)) fail(`${where}: classification must be correct or incomplete`);
  if (!["short", "detailed"].includes(entry.task_complexity)) fail(`${where}: task_complexity must be short or detailed`);
  if (!["small", "medium", "large"].includes(entry.repository_complexity)) fail(`${where}: repository_complexity must be small, medium or large`);

  // The task digest is recomputed from the frozen file, never copied from a result.
  const taskPath = path.join(ROOT, entry.task?.path ?? "");
  if (!entry.task?.path || !fs.existsSync(taskPath)) {
    fail(`${where}: task file ${entry.task?.path} is missing`);
  } else {
    const actual = sha(taskPath);
    if (entry.task.digest !== actual) fail(`${where}: task digest drifted (${entry.task.digest} != ${actual})`);
    const task = JSON.parse(fs.readFileSync(taskPath, "utf8"));
    if (typeof task.owner_text !== "string" || task.owner_text.trim() === "") fail(`${where}: task has no verbatim owner_text`);
    if (task.owner_text !== entry.task.owner_text) fail(`${where}: registry owner_text is not the task file's owner_text`);
    if (task.requirements !== undefined) fail(`${where}: a short task must not ship a requirement list`);
    if (task.base_contracts !== undefined) fail(`${where}: a short task must not ship contract hints`);
  }

  // A run is not a case: one candidate+task pair may appear exactly once.
  const key = `${entry.project}|${entry.head_commit}|${entry.task?.digest}`;
  if (candidates.has(key)) fail(`${where}: same candidate and task as ${candidates.get(key)}; repeated runs are executions, not cases`);
  candidates.set(key, entry.id);

  const oracle = entry.oracle;
  if (!oracle?.path) fail(`${where}: no oracle path`);
  else {
    const oraclePath = path.join(ROOT, oracle.path);
    if (!fs.existsSync(oraclePath)) fail(`${where}: oracle path ${oracle.path} is missing`);
  }
  if (entry.status === "qualified") {
    if (oracle?.independent_of_candidate !== true) fail(`${where}: qualified case needs an oracle independent of the candidate`);
    if (typeof oracle?.evidence?.observed !== "string" || oracle.evidence.observed.trim() === "") {
      fail(`${where}: qualified case needs recorded oracle evidence`);
    } else if (!isFullSha(`${oracle.evidence?.observed.match(/\b[0-9a-f]{40}\b/)?.[0] ?? ""}`)) {
      // The evidence must name the revision it decided, not describe it loosely.
      fail(`${where}: oracle evidence must name the decided revision`);
    }
  }

  for (const run of entry.executions ?? []) {
    if (!run.run_id) fail(`${where}: execution without run_id`);
    if (!(run.requests > 0)) fail(`${where}: execution ${run.run_id} has no request count`);
    if (!(run.usd > 0)) fail(`${where}: execution ${run.run_id} has no provider-reported cost`);
    if (!["matched", "false completion", "false violation", "unassessed"].includes(run.against_truth)) {
      fail(`${where}: execution ${run.run_id} has an unknown against_truth ${run.against_truth}`);
    }
  }
}

const coverage = registry.coverage ?? {};
const recount = {
  total: registry.cases.length,
  qualified,
  candidate,
  correct_controls: registry.cases.filter((c) => c.classification === "correct").length,
  incomplete: registry.cases.filter((c) => c.classification === "incomplete").length,
  real_project: registry.cases.filter((c) => c.project !== "quota-service").length,
  fixture: registry.cases.filter((c) => c.project === "quota-service").length,
};
for (const [field, value] of Object.entries(recount)) {
  if (coverage[field] !== value) fail(`coverage.${field} says ${coverage[field]} but the cases give ${value}`);
}

if (repos.length > 0) {
  for (const entry of registry.cases) {
    for (const commit of [entry.base_commit, entry.head_commit]) {
      let found = false;
      for (const repo of repos) {
        try {
          execFileSync("git", ["-C", repo, "cat-file", "-e", `${commit}^{commit}`], { stdio: "ignore" });
          found = true;
          break;
        } catch {
          // try the next repository
        }
      }
      if (!found) fail(`${entry.id}: commit ${commit} does not exist in any supplied repository`);
    }
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`FAIL ${problem}`);
  console.error(`\n${problems.length} corpus problem(s)`);
  process.exit(1);
}

if (!quiet) {
  console.log(`corpus ok: ${recount.qualified} qualified, ${recount.candidate} candidate, ` +
    `${recount.correct_controls} correct controls, ${recount.incomplete} incomplete, ` +
    `${recount.real_project} real-project, ${recount.fixture} fixture`);
}
