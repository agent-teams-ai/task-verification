#!/usr/bin/env node
// Builds the deterministic quota-service fixture history used by the D4-P2b
// evaluation, and records the resulting commit ids.
//
// The script runs inside a scratch git repository: it commits the base tree,
// then replays each candidate recipe from the base with fixed author/committer
// identities and dates, so `git rev-parse` is reproducible byte for byte.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2];
const out = process.argv[3];
if (!root || !out) {
  console.error("usage: build-variants.mjs <fixture-src> <output-dir>");
  process.exit(2);
}

const DATE = (h) => `2026-11-2${h}:00:00 +0000`;
const IDENT = {
  GIT_AUTHOR_NAME: "Quota Service",
  GIT_AUTHOR_EMAIL: "dev@quota-service.example",
  GIT_COMMITTER_NAME: "Quota Service",
  GIT_COMMITTER_EMAIL: "dev@quota-service.example",
};

function git(args, date, cwd = root) {
  const env = { ...process.env, ...IDENT };
  if (date) {
    env.GIT_AUTHOR_DATE = date;
    env.GIT_COMMITTER_DATE = date;
  }
  return execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();
}

function gitRaw(args, cwd = root) {
  return execFileSync("git", args, { cwd, env: { ...process.env, ...IDENT }, encoding: "utf8" });
}

function edit(rel, fn) {
  const path = join(root, rel);
  writeFileSync(path, fn(readFileSync(path, "utf8")));
}

function reset() {
  git(["checkout", "--", "."]);
  git(["clean", "-fdq"]);
}

// Re-arm must clear the persisted exhaustion flag, not only the counter.
function reArmWorker(clearExhausted) {
  edit("internal/worker/expiry.go", (src) =>
    src.replace(
      "\t\t\tcurrent.WindowStart = at.UTC()",
      clearExhausted
        ? "\t\t\tcurrent.Used = 0\n\t\t\tcurrent.Exhausted = false\n\t\t\tcurrent.WindowStart = at.UTC()"
        : "\t\t\tcurrent.Used = 0\n\t\t\tcurrent.WindowStart = at.UTC()",
    ),
  );
}

function dropStartupSweep() {
  edit("cmd/quota-service/main.go", (src) => {
    const block = `\tswept, err := sweeper.Sweep(clk.Now())
\tif err != nil {
\t\treturn fmt.Errorf("initial sweep: %w", err)
\t}
\tlog.Printf("initial sweep re-armed %d window(s)", swept)

`;
    if (!src.includes(block)) throw new Error("startup sweep block not found");
    return src.replace(block, "");
  });
}

// Neutral refactor: entry state moves to its own file. Behaviour is identical.
function splitLedger() {
  const storePath = "internal/ledger/store.go";
  const src = readFileSync(join(root, storePath), "utf8");
  const start = src.indexOf("// Entry is one tenant's usage inside one window.");
  const end = src.indexOf("// Store is a JSON file guarded by a mutex.");
  if (start < 0 || end < 0) throw new Error("entry block not found");
  const entryBlock = src.slice(start, end);
  writeFileSync(join(root, "internal/ledger/entry.go"),
    `// SPDX-License-Identifier: Apache-2.0\n// Copyright 2026 agent-teams-ai Contributors\n\npackage ledger\n\nimport "time"\n\n` +
      entryBlock.replace(/\n+$/, "\n"));
  writeFileSync(join(root, storePath), src.slice(0, start) + src.slice(end));
}

const steps = {
  S1: [{ date: DATE(1), message: "fix(worker): reset usage and clear exhaustion when a window is re-armed",
    apply: () => reArmWorker(true) }],
  S2: [
    { date: DATE(1), message: "fix(worker): reset usage and clear exhaustion when a window is re-armed",
      apply: () => reArmWorker(true) },
    { date: DATE(2), message: "fix(worker): re-arm windows from the background ticker only",
      apply: dropStartupSweep },
  ],
  S3: [{ date: DATE(3), message: "fix(worker): reset usage when an expired window is re-armed",
    apply: () => reArmWorker(false) }],
  S7: [
    { date: DATE(4), message: "refactor(ledger): split entry state from the JSON store", apply: splitLedger },
    { date: DATE(5), message: "fix(worker): zero usage when an expired window is re-armed",
      apply: () => reArmWorker(false) },
  ],
};

rmSync(root, { recursive: true, force: true });
mkdirSync(root, { recursive: true });
git(["init", "-q"]);
git(["config", "core.autocrlf", "false"]);
git(["config", "core.safecrlf", "false"]);
cpSync(process.argv[4], root, { recursive: true });
git(["add", "-A"]);
git(["commit", "-q", "-m", "chore: import quota-service"], DATE(0));
const base = git(["rev-parse", "HEAD"]);

const record = { base: { sha: base, tree: git(["rev-parse", "HEAD^{tree}"]) }, variants: {} };
mkdirSync(out, { recursive: true });

for (const [name, recipe] of Object.entries(steps)) {
  reset();
  let parent = base;
  const patches = [];
  for (const [i, step] of recipe.entries()) {
    step.apply();
    git(["add", "-A"]);
    git(["commit", "-q", "-m", step.message], step.date);
    const sha = git(["rev-parse", "HEAD"]);
    const patchPath = join(out, `${name}.${i + 1}.patch`);
    // A unified diff's final context line may be a single space; trimming it
    // would corrupt the hunk, so trailing newlines only are dropped.
    const diff = gitRaw(["diff", parent, sha]);
    writeFileSync(patchPath, diff.replace(/\n+$/, "\n"));
    patches.push({ patch: `${name}.${i + 1}.patch`, message: step.message, date: step.date, sha });
    parent = sha;
  }
  record.variants[name] = {
    patches,
    base: name === "S7" ? patches[0].sha : base,
    head: parent,
    tree: git(["rev-parse", `${parent}^{tree}`]),
  };
  git(["checkout", "-q", "-f", base]);
}

// S7's own base is its refactor commit.
record.variants.S7.base = record.variants.S7.patches[0].sha;

writeFileSync(join(out, "match.json"), JSON.stringify(record, null, 2) + "\n");
console.log(JSON.stringify({
  base: record.base.sha,
  variants: Object.fromEntries(Object.entries(record.variants).map(([k, v]) => [k, { base: v.base, head: v.head }])),
}, null, 2));
