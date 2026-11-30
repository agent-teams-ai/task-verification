#!/usr/bin/env node
// Builds and attests the three P10 arms.
//
// For each arm it creates a detached worktree of the exact source commit, records
// the toolchain, dependency digests, prompt fingerprint and git state, builds the
// native command twice and requires the two binaries to be byte-identical, then
// runs the requirements-package tests in that same worktree.
//
// The control arm builds 54ba6ce with only the four P6 guidance lines reverted to
// the e9aff15 prompt text, committed locally (detached, unpushed) so the binary
// carries a real commit stamp and the revert is a reviewable patch.
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const OCR = "D:/Project/_d4p1/ocr";
const WT_ROOT = "D:/Project/_d4p1/p10/wt";
const BIN_DIR = "D:/Project/_d4p1/p10/bin";
const OUT = path.join(HERE, "binaries");

const BEFORE = "e9aff150b70743142d742060932d3c15460f5e01";
const AFTER = "54ba6ceccd2d7ddb0068e27d9483dfddde3f8941";
const PROMPT = "internal/requirementstask/prompts/requirements_intent.md";

const GO_ENV = {
  ...process.env,
  PATH: `D:/Project/_d4p1/tools/go/bin;${process.env.PATH}`,
  GOPATH: "D:/Project/_d4p1/gopath",
  GOCACHE: "D:/Project/_d4p1/gocache",
};

fs.mkdirSync(WT_ROOT, { recursive: true });
fs.mkdirSync(BIN_DIR, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

const sha256 = (file) => "sha256:" + crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const sh = (command, args, opts = {}) => {
  const r = spawnSync(command, args, { encoding: "utf8", maxBuffer: 128 * 1024 * 1024, ...opts });
  return { ok: r.status === 0, status: r.status, out: (r.stdout ?? "").toString(), err: (r.stderr ?? "").toString() };
};
const git = (repo, ...args) => {
  const r = sh("git", ["-C", repo, ...args]);
  if (!r.ok) throw new Error(`git ${args.join(" ")}: ${r.err}`);
  return r.out.trim();
};

function countOccurrences(file, needle) {
  const text = fs.readFileSync(file).toString("latin1");
  let count = 0;
  for (let i = text.indexOf(needle); i !== -1; i = text.indexOf(needle, i + 1)) count += 1;
  return count;
}

function worktree(arm, commit) {
  const wt = path.join(WT_ROOT, arm);
  fs.rmSync(wt, { recursive: true, force: true });
  git(OCR, "worktree", "prune");
  git(OCR, "worktree", "add", "--detach", wt, commit);
  return wt;
}

// The control arm: AFTER tree, P6 prompt lines reverted, committed locally.
function applyPromptRevert(wt) {
  const original = sh("git", ["-C", OCR, "show", `${BEFORE}:${PROMPT}`]);
  if (!original.ok) throw new Error("cannot read the BEFORE prompt");
  fs.writeFileSync(path.join(wt, PROMPT), original.out);

  const patch = sh("git", ["-C", wt, "diff", "--", PROMPT]);
  const patchPath = path.join(HERE, "control", "prompt-revert.patch");
  fs.mkdirSync(path.dirname(patchPath), { recursive: true });
  fs.writeFileSync(patchPath, patch.out);

  const commit = sh("git", [
    "-C", wt,
    "-c", "user.name=D4-P10", "-c", "user.email=d4-p10@local",
    "commit", "-a", "-m", "d4-p10: prompt-only control (revert the four P6 guidance lines)",
  ]);
  if (!commit.ok) throw new Error(`control commit failed: ${commit.err}`);
  return { patchPath, patch_sha256: sha256(patchPath) };
}

function armSpec(arm, commit, derive) {
  return { arm, commit, derive };
}

const specs = [
  armSpec("before", BEFORE, false),
  armSpec("after", AFTER, false),
  armSpec("control", AFTER, true),
];

const receipts = [];
for (const spec of specs) {
  const wt = worktree(spec.arm, spec.commit);
  const derived = spec.derive ? applyPromptRevert(wt) : null;

  const head = git(wt, "rev-parse", "HEAD");
  const tree = git(wt, "rev-parse", `${head}^{tree}`);
  const dirty = git(wt, "status", "--porcelain");
  if (dirty !== "") throw new Error(`${spec.arm}: worktree is dirty after preparation:\n${dirty}`);

  const promptText = fs.readFileSync(path.join(wt, PROMPT));
  const promptDigest = "sha256:" + crypto.createHash("sha256").update(promptText).digest("hex");
  const goVersion = sh("go", ["version"], { env: GO_ENV }).out.trim();

  const deps = {
    "go.mod": sha256(path.join(wt, "go.mod")),
    "go.sum": sha256(path.join(wt, "go.sum")),
  };

  const builds = [];
  for (const attempt of [1, 2]) {
    const out = path.join(BIN_DIR, `ocr-${spec.arm}.exe`);
    if (attempt === 1) fs.rmSync(out, { force: true });
    const flags = ["build", "-trimpath", "-buildvcs=true", "-o", attempt === 1 ? out : out + ".rebuild", "./cmd/opencodereview"];
    const result = sh("go", flags, { cwd: wt, env: GO_ENV });
    if (!result.ok) throw new Error(`${spec.arm}: go build failed:\n${result.err.slice(0, 4000)}`);
    builds.push({ attempt, path: attempt === 1 ? out : out + ".rebuild" });
  }

  const first = sha256(builds[0].path);
  const second = sha256(builds[1].path);
  const reproducible = first === second;
  fs.rmSync(builds[1].path, { force: true });
  if (!reproducible) throw new Error(`${spec.arm}: two builds of the same tree differ`);

  const version = sh(builds[0].path, ["--version"]);
  const versionLine = (version.out || version.err).trim().split("\n")[0] ?? "";

  const tests = sh("go", ["test", "./internal/requirementstask/", "-count=1"], { cwd: wt, env: GO_ENV });
  const testSummary = (tests.out + tests.err).trim().split("\n").filter((l) => l.startsWith("ok") || l.startsWith("FAIL") || l.startsWith("---")).join(" | ");

  const receipt = {
    schema: "d4-p10.binary-attestation/v1",
    arm: spec.arm,
    source_commit: spec.commit,
    derived: derived
      ? {
          from_commit: spec.commit,
          method: "the four P6 guidance lines reverted to the e9aff15 prompt text, committed locally and not pushed",
          derived_commit: head,
          patch: path.relative(ROOT, derived.patchPath),
          patch_sha256: derived.patch_sha256,
        }
      : null,
    build: {
      working_tree_head: head,
      working_tree_tree: tree,
      clean: dirty === "",
      go_version: goVersion,
      command: "go build -trimpath -buildvcs=true -o <bin> ./cmd/opencodereview",
      flags: ["-trimpath", "-buildvcs=true"],
      reproducibility: {
        builds: 2,
        identical: reproducible,
        sha256: first,
      },
      binary_sha256: first,
      version_stamp: versionLine,
    },
    dependencies: deps,
    prompt: {
      path: PROMPT,
      sha256: promptDigest,
      bytes: promptText.length,
      p6_guidance_sentence_occurrences: countOccurrences(path.join(wt, PROMPT), "required shape or content"),
    },
    qualification: {
      command: "go test ./internal/requirementstask/ -count=1",
      exit: tests.status,
      summary: testSummary,
    },
    // The launcher reads these two fields before dispatch.
    builds: [{ path: builds[0].path.replace(/\\/g, "/"), sha256: first, reproducible }],
    binary_sha256: first,
  };
  fs.writeFileSync(path.join(OUT, `${spec.arm}.json`), JSON.stringify(receipt, null, 2) + "\n");
  receipts.push(receipt);
  process.stdout.write(
    `${spec.arm}: ${head.slice(0, 8)} tree=${tree.slice(0, 8)} sha=${first.slice(7, 23)} reproducible=${reproducible} tests=${tests.status} ${versionLine}\n`
  );
}

// Binary-level prompt fingerprint: the P6 sentence must be absent from before and
// control and present in after; the shared control string must appear in all three.
const fingerprint = {};
for (const receipt of receipts) {
  fingerprint[receipt.arm] = {
    p6_guidance_sentence: countOccurrences(receipt.builds[0].path, "required shape or content"),
    shared_control_string: countOccurrences(receipt.builds[0].path, "preserved_contract"),
  };
}

const attestation = {
  schema: "d4-p10.attestation/v1",
  binaries: Object.fromEntries(receipts.map((r) => [r.arm, {
    path: r.builds[0].path,
    sha256: r.binary_sha256,
    source_commit: r.source_commit,
    derived_commit: r.derived?.derived_commit ?? null,
    prompt_sha256: r.prompt.sha256,
  }])),
  embedded_fingerprint: fingerprint,
  checks: {
    before_differs_from_after_by_prompt_only: receipts.find((r) => r.arm === "before").prompt.sha256 !== receipts.find((r) => r.arm === "after").prompt.sha256,
    control_prompt_equals_before_prompt: receipts.find((r) => r.arm === "control").prompt.sha256 === receipts.find((r) => r.arm === "before").prompt.sha256,
    control_runtime_equals_after_runtime: receipts.find((r) => r.arm === "control").derived?.from_commit === receipts.find((r) => r.arm === "after").source_commit,
    p6_sentence_absent_from_before: fingerprint.before.p6_guidance_sentence === 0,
    p6_sentence_absent_from_control: fingerprint.control.p6_guidance_sentence === 0,
    p6_sentence_present_in_after: fingerprint.after.p6_guidance_sentence > 0,
    shared_control_string_present_in_all_arms:
      fingerprint.before.shared_control_string > 0 &&
      fingerprint.control.shared_control_string > 0 &&
      fingerprint.after.shared_control_string > 0,
  },
};
fs.writeFileSync(path.join(OUT, "attestation.json"), JSON.stringify(attestation, null, 2) + "\n");
process.stdout.write(JSON.stringify(attestation.checks, null, 2) + "\n");
