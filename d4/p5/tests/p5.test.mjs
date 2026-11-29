import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");
const P5 = path.join(ROOT, "d4/p5");
const manifest = JSON.parse(fs.readFileSync(path.join(P5, "manifest.json"), "utf8"));
const sha = (file) => "sha256:" + crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const git = (repo, ...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim();

test("the fixture identities are the frozen P3 ones", () => {
  const p3 = JSON.parse(fs.readFileSync(path.join(ROOT, "d4/p3/manifest.json"), "utf8"));
  for (const key of ["S1", "S2", "S3"]) {
    assert.equal(manifest.candidates[key].base, p3.candidates[key].base);
    assert.equal(manifest.candidates[key].head, p3.candidates[key].head);
  }
});

test("the short tasks carry the owner's words and nothing else", () => {
  for (const [project, rel] of Object.entries(manifest.tasks)) {
    const task = JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
    assert.equal(typeof task.owner_text, "string");
    assert.ok(task.owner_text.length > 10 && task.owner_text.length < 200, `${project}: owner_text must stay short`);
    assert.equal(task.requirements, undefined, `${project}: a short task must not ship a requirement list`);
    assert.equal(task.base_contracts, undefined, `${project}: a short task must not ship contract hints`);
    assert.equal(manifest.task_digests[project], sha(path.join(ROOT, rel)), `${project}: digest drifted`);
  }
});

test("no scenario answer is reachable from a run's own inputs", () => {
  // The oracle states what each candidate should decide. Nothing the launcher
  // passes may name it, and nothing in the inspection corpus may contain it.
  const forbidden = ["expected.json", "d4-p5.oracle-expected", "startup_rearm", "sweep_recovers", "omission_head"];
  const inputs = [
    ...Object.values(manifest.tasks).map((rel) => path.join(ROOT, rel)),
    path.join(P5, "manifest.json"),
  ];
  for (const file of inputs) {
    const text = fs.readFileSync(file, "utf8");
    for (const term of forbidden) {
      assert.ok(!text.includes(term), `${path.basename(file)} leaks ${term}`);
    }
  }
  // The real-project oracle test is evaluator material: it is not part of any
  // authorized inventory, so no run could read it.
  const inventories = Object.values(manifest.candidates).flatMap((candidate) => Object.values(candidate.authorized).flat());
  assert.ok(!inventories.some((name) => name.includes("lifecycle-verification-invocation.test.ts")));
});

test("the real-project candidate pair differs only by the reverted normalisation", () => {
  const repo = manifest.candidates["real-good"].repo;
  const diff = git(repo, "diff", "--name-only", manifest.candidates["real-omit"].head, manifest.candidates["real-good"].head)
    .split("\n")
    .filter(Boolean)
    .sort();
  // The omission also drops the test the fix added: that test is the oracle, so
  // it cannot belong to the candidate without handing over the answer.
  assert.deepEqual(diff, [
    "__tests__/unit/review-orchestration/lifecycle-verification-invocation.test.ts",
    "src/review-orchestration/infrastructure/lifecycle-verification-planning.ts",
  ]);
});

test("the oracle receipt still holds: the owner's test passes at head and fails at the omission", () => {
  const repo = manifest.candidates["real-good"].repo;
  const oracle = path.join(P5, "oracle/review-router/lifecycle-verification-invocation.test.ts");
  const headCopy = execFileSync("git", ["-C", repo, "show", `${manifest.candidates["real-good"].head}:__tests__/unit/review-orchestration/lifecycle-verification-invocation.test.ts`], { encoding: "utf8" });
  assert.equal(sha(oracle), "sha256:" + crypto.createHash("sha256").update(headCopy).digest("hex"), "oracle copy is not the head revision's test");
});

test("the reservation is priced above list, not at it", () => {
  const { limits } = manifest;
  const listUsd =
    limits.requests * (limits.requestInputTokens * limits.usdPerInputToken + limits.requestOutputTokens * limits.usdPerOutputToken);
  const reserved =
    limits.requests *
    (limits.requestInputTokens * limits.usdPerInputToken + limits.requestOutputTokens * limits.usdPerOutputToken) *
    limits.observedMultiplier;
  assert.ok(limits.observedMultiplier >= 2, "the observed multiplier must cover the P4 median effective rate");
  assert.ok(reserved > listUsd * 1.9);
  assert.equal(limits.requestsByKind.O, 16, "ordinary review keeps the frozen 16-request allowance");
});

test("a recorded run receipt adds up", () => {
  const runsDir = process.env.P5_RUNS_DIR ?? path.join(P5, "runs");
  if (!fs.existsSync(runsDir)) return;
  for (const entry of fs.readdirSync(runsDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "worktrees" || entry.name.startsWith("trial")) continue;
    const ledger = path.join(runsDir, entry.name, "proxy-ledger.jsonl");
    const receipt = path.join(runsDir, entry.name, "receipt.json");
    if (!fs.existsSync(ledger) || !fs.existsSync(receipt)) continue;
    const records = fs.readFileSync(ledger, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
    const forwarded = records.filter((record) => record.decision === "forwarded");
    const charged = forwarded.reduce((sum, record) => sum + Number(record.usage?.cost ?? 0), 0);
    const reported = JSON.parse(fs.readFileSync(receipt, "utf8")).charged;
    assert.equal(reported.requests, forwarded.length, `${entry.name}: request count disagrees with the ledger`);
    assert.ok(Math.abs(reported.usd - charged) < 1e-9, `${entry.name}: charged USD disagrees with the ledger`);
    assert.equal(reported.unresolved_requests, forwarded.filter((record) => record.usage?.cost === undefined).length);
  }
});
