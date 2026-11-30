#!/usr/bin/env node
// Builds d4/p10/candidates.json: the frozen candidate inventory the P10 launcher
// dispatches. Fixture and P5 real candidates are copied verbatim from
// d4/p5/manifest.json so no historical identity is retyped. The held-back pair
// (755a6443 / 06941586) is derived from the tracked tree at each head, with the
// oracle files excluded, because those runs never had a P9/P10 candidate entry.
//
// Run from the research repo root:  node d4/p10/build-candidates.mjs
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const OUT = path.join(HERE, "candidates.json");

const p5 = JSON.parse(fs.readFileSync(path.join(ROOT, "d4", "p5", "manifest.json"), "utf8"));
const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "d4", "corpus", "registry.json"), "utf8"));

const REPO = "D:/Project/_d4p1/p5-real/repo";

function git(...args) {
  const result = spawnSync("git", ["-C", REPO, ...args], { maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr?.toString()}`);
  return result.stdout.toString("utf8");
}

function tracked(head) {
  return git("ls-tree", "-r", "--name-only", head).split("\n").filter(Boolean);
}

function heldback(id) {
  const entry = registry.cases.find((c) => c.id === id);
  if (!entry) throw new Error(`registry case missing: ${id}`);
  const files = tracked(entry.head_commit);
  const excluded = new Set(entry.scope.oracle_excluded);
  const source = files.filter((f) => f.startsWith("src/"));
  const sourceTests = files.filter(
    (f) => (f.startsWith("src/") || f.startsWith("__tests__/")) && !excluded.has(f)
  );
  return {
    repo: REPO,
    base: entry.base_commit,
    head: entry.head_commit,
    task: entry.task.path,
    corpus_case: entry.id,
    oracle: entry.oracle.path,
    authorized: {
      source,
      "source+tests": sourceTests,
    },
    scope_counts: { source: source.length, "source+tests": sourceTests.length },
  };
}

const candidates = {
  S1: p5.candidates.S1,
  "real-good": p5.candidates["real-good"],
  "real-omit": p5.candidates["real-omit"],
  "heldback-good": heldback("review-router-good-head-755a6443"),
  "heldback-omit": heldback("review-router-omit-span-coverage-06941586"),
};

const payload = {
  schema: "d4-p10.candidates/v1",
  derived_from: [
    { path: "d4/p5/manifest.json", sha256: "sha256:" + crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "d4", "p5", "manifest.json"))).digest("hex") },
    { path: "d4/corpus/registry.json", sha256: "sha256:" + crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "d4", "corpus", "registry.json"))).digest("hex") },
  ],
  candidates,
};

fs.writeFileSync(OUT, JSON.stringify(payload, null, 2) + "\n");
for (const [id, c] of Object.entries(candidates)) {
  process.stdout.write(
    `${id}: ${c.base.slice(0, 8)}..${c.head.slice(0, 8)} source=${c.authorized.source.length} source+tests=${c.authorized["source+tests"].length}\n`
  );
}
process.stdout.write(`wrote ${path.relative(ROOT, OUT)}\n`);
