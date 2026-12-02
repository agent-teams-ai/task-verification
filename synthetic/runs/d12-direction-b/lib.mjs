// Direction B — single-PR evidence-assisted Requirements Assessment.
//
// This module is deliberately small and research-local. It reuses the existing
// SDK entry, bounded proxy and fixture metadata; it does not add retrieval, an
// agent loop or a second source index.
//
// Frozen identity: Candidate A of the Record Management API fixture.
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const RUN_DIR = path.dirname(fileURLToPath(import.meta.url));
export const SYNTHETIC_ROOT = path.resolve(RUN_DIR, "..", "..");
export const RESEARCH_ROOT = path.resolve(SYNTHETIC_ROOT, "..");
export const FIXTURE_REPO = path.join(SYNTHETIC_ROOT, "repo");
export const PILOT_PATH = path.join(RUN_DIR, "pilot.json");
export const BUNDLES_DIR = path.join(RUN_DIR, "bundles");
export const CHECKS_DIR = path.join(RUN_DIR, "checks");
export const ORACLE_DIR = path.join(RUN_DIR, "oracle");
export const ATTEMPTS_DIR = path.join(RUN_DIR, "attempts");
export const BUDGET_DIR = path.join(RUN_DIR, "budget");

export const BASE = "ce99b0d65d645124413a746ecb137b5497aad80f";
export const HEAD_A = "23864e3c877f2b34bbbdd90c4527ef46eb19cbd9";
export const HEAD_B = "980a14cb5ac95cc917acf033dd74dc70e1a246f5";
export const HEAD_C = "ec3240d74dc0a7114364b4204cc78f26100f3f8e";
export const REQUIREMENTS_SHA256 =
  "ca868a3fcc2a9100eabda736c48a8e107125a1f5a8477eede3665be96bde727f";
export const PR_SHA256 =
  "9b48eb1b7c31af0becbe5d49a0fd507cbd450f222d4ce4a5c04120be610c1bcf";

export const MODEL = "openai/gpt-6.1-terra";
export const SERVICE_TIER = "default";
export const EFFORT = "medium";

// One source of truth for the lexical check-scope scan. These are route and
// behaviour tokens taken from the frozen requirements, not from the defect or
// the oracle. The scan is deliberately lexical: it can prove that no committed
// test names a route; it cannot prove semantic coverage.
export const COVERAGE_TOKENS = Object.freeze({
  R1: {
    routeTokens: ['"/records"'],
    behaviorTokens: ["status", "nameContains", "limit", "offset"],
  },
  R2: {
    routeTokens: ["UTC ISO-8601", "toUtcIsoString", "createdAt"],
    behaviorTokens: [],
  },
  R3: {
    routeTokens: ['"/records.csv"', '"/records/export"', "exportRecordsCsv", "text/csv"],
    behaviorTokens: [],
  },
});

export const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");
export const git = (...args) =>
  execFileSync("git", ["-C", FIXTURE_REPO, ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });

export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

export function writeText(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, value);
}

export function readPr() {
  const text = fs.readFileSync(path.join(SYNTHETIC_ROOT, "metadata", "pr.json"), "utf8");
  if (sha256(text) !== PR_SHA256) throw new Error("pr.json digest changed");
  return JSON.parse(text);
}

export function readRequirements() {
  const text = fs.readFileSync(
    path.join(SYNTHETIC_ROOT, "requirements", "RECORD-API-v1.md"),
    "utf8",
  );
  if (sha256(text) !== REQUIREMENTS_SHA256) throw new Error("requirements digest changed");
  return {
    path: "synthetic/requirements/RECORD-API-v1.md",
    revision: "record-api-req-v1",
    sha256: REQUIREMENTS_SHA256,
    bytes: Buffer.byteLength(text, "utf8"),
    text,
  };
}

export function gitTree(rev) {
  return git("rev-parse", `${rev}^{tree}`).trim();
}

export function gitShow(rev, file) {
  return git("show", `${rev}:${file}`);
}

export function changedPaths(base, head) {
  return git("diff", "--name-only", base, head)
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .sort();
}

export function changedStatus(base, head) {
  const out = {};
  for (const line of git("diff", "--name-status", base, head).trim().split(/\r?\n/)) {
    if (!line) continue;
    const [status, file] = line.split("\t");
    out[file] = status.slice(0, 1);
  }
  return out;
}

/** A detached worktree in the system temp folder, never inside the project. */
export function worktreeAdd(rev, label) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `d12b-${label}-`));
  fs.rmdirSync(dir);
  try {
    git("worktree", "add", "--detach", dir, rev);
  } catch (error) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw error;
  }
  return dir;
}

export function worktreeRemove(dir) {
  try {
    git("worktree", "remove", "--force", dir);
  } catch {
    // best effort; the directory is outside the repository
  }
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
}

export function parseTap(output) {
  const clean = output.replace(/\r/g, "");
  const number = (label) => {
    const match = clean.match(new RegExp(`^ℹ ${label} (\\d+)$`, "m"));
    return match ? Number(match[1]) : null;
  };
  let tests = number("tests");
  let pass = number("pass");
  let fail = number("fail");
  const cancelled = number("cancelled") ?? 0;
  const skipped = number("skipped") ?? 0;
  const todo = number("todo") ?? 0;
  if (tests === null || pass === null || fail === null) {
    pass = (clean.match(/^✔ /gm) ?? []).length;
    fail = (clean.match(/^✖ /gm) ?? []).length;
    tests = pass + fail;
  }
  return { tests, pass, fail, cancelled, skipped, todo };
}

export function coverageScan(worktree, testFiles) {
  const coverage = {};
  for (const [id, spec] of Object.entries(COVERAGE_TOKENS)) {
    const hits = [];
    for (const file of testFiles) {
      const text = fs.readFileSync(path.join(worktree, "tests", file), "utf8");
      const matched = [...spec.routeTokens, ...spec.behaviorTokens].filter((token) =>
        text.includes(token),
      );
      if (matched.length > 0) {
        hits.push({ file: `tests/${file}`, tokens: [...new Set(matched)].sort() });
      }
    }
    const routeHits = hits.filter((hit) =>
      hit.tokens.some((token) => spec.routeTokens.includes(token)),
    );
    const behaviorHits = hits.filter((hit) => !routeHits.includes(hit));
    coverage[id] = {
      covered: hits.length > 0,
      routeExercised: routeHits.length > 0,
      files: routeHits.map((hit) => hit.file),
      behaviorFiles: behaviorHits.map((hit) => hit.file),
      tokens: [...new Set(hits.flatMap((hit) => hit.tokens))].sort(),
      conflicting: false,
    };
  }
  return coverage;
}

export function runChecks(head) {
  const dir = worktreeAdd(head, "checks");
  try {
    const packageJson = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
    const command = packageJson.scripts?.test;
    if (typeof command !== "string" || command.trim() === "") {
      throw new Error("package.json#scripts.test is missing");
    }
    if (execFileSync("git", ["-C", dir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim() !== head) {
      throw new Error("check worktree is not at the bound head");
    }
    const started = Date.now();
    const checkEnv = {
      ...process.env,
      npm_config_audit: "false",
      npm_config_fund: "false",
      npm_config_update_notifier: "false",
    };
    delete checkEnv.NODE_TEST_CONTEXT;
    const result = spawnSync("npm", ["test"], {
      cwd: dir,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      shell: true,
      env: checkEnv,
    });
    const durationMs = Date.now() - started;
    const stdout = result.stdout ?? "";
    const stderr = result.stderr ?? "";
    const raw = `${stdout}${stderr}`;
    const normalized = raw
      .replace(/\r/g, "")
      .replace(/ \([0-9.]+ms\)/g, "")
      .replace(/^ℹ duration_ms .*$/gm, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    const summary = parseTap(raw);
    const testFiles = fs
      .readdirSync(path.join(dir, "tests"))
      .filter((file) => file.endsWith(".test.ts"))
      .sort();
    const coverage = coverageScan(dir, testFiles);
    const executed = result.error === undefined || result.error === null;
    const status = !executed
      ? "not_run"
      : summary.tests === 0
        ? "not_run"
        : result.status === 0 && summary.fail === 0
          ? "passed"
          : "failed";
    const limitations = [
      "The command is package.json#scripts.test at the bound head; no check was added, hidden or modified.",
      "The suite exercises the service in process through handle(), not over HTTP.",
      "Coverage is a lexical token scan of the committed test files, not a semantic coverage measure.",
    ];
    for (const [id, entry] of Object.entries(coverage)) {
      if (!entry.routeExercised) {
        limitations.push(
          `No committed test file references the ${id} route token(s) ${COVERAGE_TOKENS[id].routeTokens.join(", ")}; a green suite does not exercise that requirement.`,
        );
      }
    }
    if (status === "failed") {
      limitations.push(
        "The suite failed; a failing test is a contradiction only for the requirement its own assertions exercise.",
      );
    }
    if (executed && summary.tests === 0) {
      limitations.push(
        "The check command exited without reporting any tests; a zero-test run is not a passing check.",
      );
    }
    if (!executed) {
      limitations.push(
        `The check command did not execute${result.error ? `: ${String(result.error.message ?? result.error)}` : ""}. No result may be treated as passing.`,
      );
    }
    const rawBytes = Buffer.byteLength(normalized, "utf8");
    const maxRaw = 16_384;
    const rawOutput =
      rawBytes <= maxRaw ? normalized : normalized.slice(normalized.length - maxRaw);
    return {
      schema: "d12-direction-b.check-result/v1",
      id: "ordinary-checks",
      source: "package.json#scripts.test",
      command,
      cwd: "synthetic/repo",
      head,
      tree: gitTree(head),
      revision: head,
      executed,
      status,
      exitCode: result.status ?? null,
      signal: result.signal ?? null,
      durationMs,
      summary,
      testFiles,
      coverage,
      limitations,
      rawOutput,
      rawOutputSha256: sha256(normalized),
      rawOutputBytes: rawBytes,
      outputTruncated: rawBytes > maxRaw,
      rawOutputExact: raw,
      rawOutputExactSha256: sha256(raw),
      rawOutputExactBytes: Buffer.byteLength(raw, "utf8"),
    };
  } finally {
    worktreeRemove(dir);
  }
}

export function renderChecks(checks) {
  const lines = [
    `Command: ${checks.command}`,
    `Source: ${checks.source}`,
    `Revision: ${checks.revision}`,
    `Executed: ${checks.executed}`,
    `Status: ${checks.status}`,
    `Exit code: ${checks.exitCode}`,
    `Summary: ${checks.summary.tests} tests, ${checks.summary.pass} passed, ${checks.summary.fail} failed, ${checks.summary.skipped} skipped`,
    `Test files: ${checks.testFiles.join(", ")}`,
    "Coverage (lexical scan of committed test files):",
  ];
  for (const [id, entry] of Object.entries(checks.coverage)) {
    if (entry.routeExercised) {
      lines.push(
        `- ${id}: route exercised by ${entry.files.join(", ")} (tokens: ${entry.tokens.join(", ")})`,
      );
    } else if ((entry.behaviorFiles ?? []).length > 0) {
      lines.push(
        `- ${id}: NOT route-exercised; behavior tokens appear only in ${entry.behaviorFiles.join(", ")} (no route token matched: ${COVERAGE_TOKENS[id].routeTokens.join(", ")})`,
      );
    } else {
      lines.push(
        `- ${id}: NOT exercised by any committed test file (no route token matched: ${COVERAGE_TOKENS[id].routeTokens.join(", ")})`,
      );
    }
  }
  lines.push("Limitations:");
  for (const limitation of checks.limitations) lines.push(`- ${limitation}`);
  lines.push("Raw output:");
  lines.push(checks.rawOutput.replace(/\r/g, "").trimEnd());
  return lines.join("\n");
}

export function renderBundle(bundle) {
  const changed = bundle.files.filter((file) => file.kind === "changed");
  const unchanged = bundle.files.filter((file) => file.kind === "unchanged");
  const sections = [
    `# Original task\n\nTitle: ${bundle.pr.title}\n\n${bundle.pr.body}`,
    `# Frozen requirements (${bundle.requirements.revision})\n\n${bundle.requirements.text}`,
    `# Commit identity\n\nbase ${bundle.base}\nhead ${bundle.head}\ntree ${bundle.tree}\nrefs ${bundle.pr.baseRef}..${bundle.pr.headRef}`,
    `# Changed files\n\n${changed
      .map((file) => `### ${file.path} (${file.status})\n\n${file.body}`)
      .join("\n\n")}`,
    `# Unchanged context (frozen list)\n\n${unchanged
      .map((file) => `### ${file.path} (unchanged)\n\n${file.body}`)
      .join("\n\n")}`,
  ];
  if (bundle.checks !== null) {
    sections.push(`# Executable check results\n\n${renderChecks(bundle.checks)}`);
  }
  return `${sections.join("\n\n")}\n`;
}

/** The oracle and hidden evaluator must never enter model input. */
export function assertNoOracleLeak(text) {
  const forbidden = [
    "synthetic/evaluator",
    "d12-direction-b/oracle",
    "expected verdict",
    "ground truth",
    "hidden check",
  ];
  const lowered = text.toLowerCase();
  for (const marker of forbidden) {
    if (lowered.includes(marker.toLowerCase())) {
      throw new Error(`evaluator/oracle material leaked into the model bundle: ${marker}`);
    }
  }
}

export function buildBundle({ pr, requirements, head, arm, checkResult = null }) {
  if (!["before", "after"].includes(arm)) throw new Error(`unknown arm: ${arm}`);
  const statusMap = changedStatus(pr.baseSha, head);
  const changed = changedPaths(pr.baseSha, head).map((file) => {
    const body = gitShow(head, file);
    return { kind: "changed", path: file, status: statusMap[file] ?? "M", body };
  });
  const unchanged = pr.unchangedContext.map((entry) => {
    const body = gitShow(head, entry.path);
    if (sha256(body) !== entry.sha256) {
      throw new Error(`unchanged context digest mismatch for ${entry.path}`);
    }
    return { kind: "unchanged", path: entry.path, body };
  });
  if (head === pr.headSha) {
    for (const entry of pr.changedPaths) {
      const found = changed.find((file) => file.path === entry.path);
      if (!found) throw new Error(`changed path missing from the diff: ${entry.path}`);
      if (sha256(found.body) !== entry.sha256) {
        throw new Error(`changed path digest mismatch for ${entry.path}`);
      }
    }
  }
  const checks = arm === "after" ? (checkResult ?? runChecks(head)) : null;
  if (checks !== null && checks.revision !== head) {
    throw new Error(`stale check result: ${checks.revision} is not ${head}`);
  }
  const bundleChecks =
    checks === null
      ? null
      : (({ rawOutputExact, rawOutputExactSha256, rawOutputExactBytes, durationMs, ...rest }) => rest)(
          checks,
        );
  return {
    schema: "d12-direction-b.bundle/v1",
    arm,
    pr: {
      title: pr.title,
      body: pr.body,
      baseSha: pr.baseSha,
      headSha: pr.headSha,
      baseRef: pr.baseRef,
      headRef: pr.headRef,
    },
    base: pr.baseSha,
    head,
    tree: gitTree(head),
    requirements: {
      path: requirements.path,
      revision: requirements.revision,
      sha256: requirements.sha256,
      text: requirements.text,
    },
    files: [...changed, ...unchanged],
    checks: bundleChecks,
    sourceComplete: true,
    omitted: [],
  };
}

/** Proxy arguments for one bounded request; mirror the D3 enforcement shape. */
export function proxyArgs({ stage, port, ledger, caps }) {
  return [
    "--stage",
    stage,
    "--port",
    String(port),
    "--max-requests",
    "1",
    "--max-input-tokens",
    String(caps.inputTokens),
    "--max-output-tokens",
    String(caps.outputTokens),
    "--request-input-bytes",
    String(caps.inputBodyBytes),
    "--request-input-tokens",
    String(caps.inputTokens),
    "--request-output-tokens",
    String(caps.outputTokens),
    "--input-special-token-allowance",
    String(caps.specialTokenAllowance),
    "--request-timeout-ms",
    "150000",
    "--model",
    MODEL,
    "--service-tier",
    SERVICE_TIER,
    "--effort",
    EFFORT,
    "--enforce-identity",
    "--require-observed-model",
    "--allow-observed-provider",
    "OpenRouter,OpenAI",
    "--ledger",
    ledger,
  ];
}
