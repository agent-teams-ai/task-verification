#!/usr/bin/env node
// Builds d4/p5/manifest.json from the frozen P3 identities plus the real-project
// pair. The authorized inventories are read from git, so the manifest cannot
// quietly claim a scope the repository does not have, and no decisive file is
// hand-picked: a run gets the whole tracked source of the change (and, in the
// contract condition, the repository's own tests).
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const p3 = JSON.parse(fs.readFileSync(path.join(ROOT, "d4/p3/manifest.json"), "utf8"));

const files = (repo, commit) =>
  execFileSync("git", ["-C", repo, "ls-tree", "-r", "--name-only", commit], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean);

const isTest = (name) => name.endsWith("_test.go") || name.includes("__tests__/");

const fixtures = {};
for (const key of ["S1", "S2", "S3"]) {
  const entry = p3.candidates[key];
  const tracked = files(entry.repo, entry.head);
  fixtures[key] = {
    repo: entry.repo,
    base: entry.base,
    head: entry.head,
    authorized: {
      source: tracked.filter((name) => !isTest(name)),
      "source+tests": tracked,
    },
  };
}

const realRepo = "D:/Project/_d4p1/p5-real/repo";
const REAL_GOOD = "460ddc958d4e2894ed4bce6d46b17536527f9945";
const REAL_OMIT = "3439b3173f807043fab21f5add86bb1088a1e686";
const REAL_BASE = "f69e348a02984e3a1c3c7ac401a04c737065445b";
const realTracked = files(realRepo, REAL_GOOD);
const realSource = realTracked.filter((name) => name.startsWith("src/"));
// The test the fix added is the evaluator's oracle. Authorizing it would hand the
// expected behaviour to the run, so it is excluded even though it is a genuine
// test of the repository.
const ORACLE_TEST = "__tests__/unit/review-orchestration/lifecycle-verification-invocation.test.ts";
const realTests = realTracked.filter(
  (name) =>
    (name.startsWith("__tests__/unit/review-orchestration/") || name.startsWith("__tests__/unit/finding-revalidation/")) &&
    name !== ORACLE_TEST,
);

const realAuthorized = {
  source: realSource,
  "source+tests": [...realSource, ...realTests],
};

const candidates = {
  ...fixtures,
  "real-good": { repo: realRepo, base: REAL_BASE, head: REAL_GOOD, authorized: realAuthorized },
  "real-omit": { repo: realRepo, base: REAL_BASE, head: REAL_OMIT, authorized: realAuthorized },
};

const digest = (rel) => {
  const file = path.join(ROOT, rel);
  return "sha256:" + crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
};

const manifest = {
  schema: "d4-p5.manifest/v1",
  phase: "P5-autonomous-and-real-project",
  model: {
    id: "z-ai/glm-5.3",
    reasoningEffort: "medium",
    serviceTier: "default",
    upstream: "openrouter",
    pricing: { usdPerInputToken: 0.0000000699, usdPerOutputToken: 0.0000014 },
  },
  limits: {
    // Same request allowance the frozen P3 comparison used: 16 for the
    // investigation, 12 for ordinary review. Ten was not enough for a 447-file
    // repository and produced a budget stop rather than a verdict on that path.
    requests: 24,
    requestsByKind: { R: 16, O: 16 },
    // The real repository needed more than 16 before the run could even state
    // its interpretation (RR-good-C spent all 16 exploring). Both methods get 24
    // on that project, so the comparison stays equal within it.
    requestsByProject: { quota: { R: 16, O: 16 }, real: { R: 24, O: 24 } },
    requestInputBytes: 262144,
    requestInputTokens: 262720,
    requestOutputTokens: 16384,
    outputTokensByKind: { R: 8192, O: 16384 },
    observedMultiplier: 3,
    usdPerInputToken: 0.0000000699,
    usdPerOutputToken: 0.0000014,
    note: "The dollar reservation is priced at 3x list, the observed P4 median effective rate, so it is a conservative bound rather than a list-price claim. The provider key's own limit is the hard ceiling.",
  },
  tasks: {
    quota: "d4/p5/tasks/quota-short.json",
    real: "d4/p5/tasks/review-router-short.json",
  },
  task_digests: {
    quota: digest("d4/p5/tasks/quota-short.json"),
    real: digest("d4/p5/tasks/review-router-short.json"),
  },
  candidates,
  runs: [
    { run: "RB-S1", project: "quota", candidate: "S1", kind: "R", access: "source" },
    { run: "RB-S2", project: "quota", candidate: "S2", kind: "R", access: "source" },
    { run: "RB-S3", project: "quota", candidate: "S3", kind: "R", access: "source" },
    { run: "RC-S3", project: "quota", candidate: "S3", kind: "R", access: "source+tests" },
    { run: "OB-S2", project: "quota", candidate: "S2", kind: "O", access: "source" },
    { run: "OB-S3", project: "quota", candidate: "S3", kind: "O", access: "source" },
    { run: "RR-good-C", project: "real", candidate: "real-good", kind: "R", access: "source+tests" },
    { run: "RR-omit-B", project: "real", candidate: "real-omit", kind: "R", access: "source" },
    { run: "RR-omit-C", project: "real", candidate: "real-omit", kind: "R", access: "source+tests" },
    { run: "RO-omit", project: "real", candidate: "real-omit", kind: "O", access: "source" },
  ],
};

fs.writeFileSync(path.join(HERE, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(
  `manifest: ${manifest.runs.length} runs; fixture S1=${fixtures.S1.authorized.source.length} files, real src=${realSource.length}, real tests=${realTests.length}`,
);
