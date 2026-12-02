// Prepare and freeze the single-PR pilot, model-free.
//
// It builds the BEFORE and AFTER bundles from the frozen fixture, executes the
// repository's own checks at the bound head, builds the independent public-route
// oracle, measures both serialized SDK requests offline, and writes immutable
// hashes. It refuses to run if a provider credential is already present, so a
// blocked freeze cannot silently become a live claim.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

import {
  BASE,
  BUNDLES_DIR,
  CHECKS_DIR,
  EFFORT,
  HEAD_A,
  MODEL,
  ORACLE_DIR,
  PILOT_PATH,
  RUN_DIR,
  SERVICE_TIER,
  SYNTHETIC_ROOT,
  assertNoOracleLeak,
  buildBundle,
  git,
  gitTree,
  readPr,
  readRequirements,
  renderBundle,
  runChecks,
  sha256,
  writeText,
} from "./lib.mjs";
import { INSTRUCTIONS, PROMPT_VERSION, SCHEMA } from "./prompt.mjs";
import { measureTask } from "./measure.mjs";
import { buildOracle } from "./oracle.mjs";
import { requestMaxUsd } from "../../next-family/lib/limits.mjs";
import { SDK_LLM_DIST } from "../../next-family/lib/paths.mjs";

const PROXY = path.join(SYNTHETIC_ROOT, "tooling", "openrouter-bounded-proxy.mjs");
const CAPS = Object.freeze({
  inputBodyBytes: 32_768,
  inputTokens: 32_832,
  outputTokens: 4_000,
  specialTokenAllowance: 64,
});
const CEILING_USD = 0.15;
const MAX_REQUESTS = 2;

const jsonText = (value) => `${JSON.stringify(value, null, 2)}\n`;

async function main() {
  if (process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_BASE_URL) {
    throw new Error(
      "a provider credential is present in this shell; review the protocol and run assess.mjs live instead of freezing a blocked claim",
    );
  }
  if (git("cat-file", "-t", HEAD_A).trim() !== "commit") throw new Error("Candidate A absent");
  try {
    git("merge-base", "--is-ancestor", BASE, HEAD_A);
  } catch {
    throw new Error("Candidate A is not a descendant of the frozen base");
  }
  if (git("status", "--porcelain").trim() !== "") {
    throw new Error("the fixture repository is not clean at the bound head");
  }

  const pr = readPr();
  const requirements = readRequirements();
  if (pr.headSha !== HEAD_A || pr.baseSha !== BASE) {
    throw new Error("pr.json is not the frozen Candidate A PR");
  }

  const afterCheck = runChecks(HEAD_A);
  const after = buildBundle({
    pr,
    requirements,
    head: HEAD_A,
    arm: "after",
    checkResult: afterCheck,
  });
  const before = buildBundle({ pr, requirements, head: HEAD_A, arm: "before" });
  const beforeText = renderBundle(before);
  const afterText = renderBundle(after);
  assertNoOracleLeak(beforeText);
  assertNoOracleLeak(afterText);

  const beforeMeasure = await measureTask({ arm: "before", input: beforeText });
  const afterMeasure = await measureTask({ arm: "after", input: afterText });
  for (const measurement of [beforeMeasure, afterMeasure]) {
    if (!measurement.inputTextMatchesBundle) {
      throw new Error(`${measurement.arm}: serialized input does not carry the bundle verbatim`);
    }
    if (!measurement.instructionsMatch) {
      throw new Error(`${measurement.arm}: serialized instructions do not match the frozen prompt`);
    }
    if (!measurement.schemaMatches) {
      throw new Error(`${measurement.arm}: serialized schema does not match the frozen schema`);
    }
    if (measurement.bodyBytes > CAPS.inputBodyBytes) {
      throw new Error(
        `${measurement.arm}: body ${measurement.bodyBytes} B exceeds the ${CAPS.inputBodyBytes} B admitted ceiling`,
      );
    }
  }

  const oracle = await buildOracle();
  if (oracle.assertions.r2_firstInstant !== "2026-02-03T02:05:06.000Z") {
    throw new Error("the second R2 oracle assertion is not the frozen instant");
  }
  if (
    oracle.expected.R1 !== "satisfied" ||
    oracle.expected.R2 !== "satisfied" ||
    oracle.expected.R3 !== "violated"
  ) {
    throw new Error("the oracle does not match the frozen expectation");
  }

  if (after.checks.status !== "passed" || after.checks.summary.pass !== 21 || after.checks.summary.fail !== 0) {
    throw new Error(
      `Candidate A checks are not the frozen 21/21: ${JSON.stringify(after.checks.summary)}`,
    );
  }
  if (!after.checks.coverage.R1.routeExercised || !after.checks.coverage.R2.routeExercised) {
    throw new Error("R1/R2 are not route-exercised by the committed suite");
  }
  if (after.checks.coverage.R3.routeExercised) {
    throw new Error("R3 is unexpectedly route-exercised; the single-PR premise has changed");
  }

  const perRequest = requestMaxUsd({
    inputTokens: CAPS.inputTokens,
    outputTokens: CAPS.outputTokens,
  });
  const totalReservation = Number((perRequest * MAX_REQUESTS).toFixed(8));
  if (Math.abs(perRequest - 0.06104) > 1e-9) {
    throw new Error(`per-request reservation drifted: ${perRequest}`);
  }
  if (totalReservation > CEILING_USD) {
    throw new Error("the two-arm reservation does not fit the pilot ceiling");
  }

  const checkText = jsonText(after.checks);
  const beforeJsonText = jsonText(before);
  const afterJsonText = jsonText(after);
  const oracleText = jsonText(oracle);
  const measurements = {
    schema: "d12-direction-b.measurements/v1",
    caps: CAPS,
    prices: {
      inputUsdPerMillion: 1.25,
      outputUsdPerMillion: 5.0,
      basis:
        "worst-case reservation: every input token at the cache-write rate, every output token at the output rate",
    },
    before: beforeMeasure,
    after: afterMeasure,
    capture:
      "both measurements use the SDK's fake execution port; a captured-body code such as output_lost means the port refused to forward, not a live model failure",
    delta: {
      bodyBytes: afterMeasure.bodyBytes - beforeMeasure.bodyBytes,
      inputBytes: afterMeasure.inputBytes - beforeMeasure.inputBytes,
      note: "the difference is the attached executable-check block and its SDK framing",
    },
    projected: {
      perRequestReservationUsd: perRequest,
      maxRequests: MAX_REQUESTS,
      totalReservationUsd: totalReservation,
      ceilingUsd: CEILING_USD,
      note: "upper bound derived from the admitted caps; not an actual charge",
    },
  };
  const measurementsText = jsonText(measurements);

  writeText(path.join(CHECKS_DIR, "check-result.json"), checkText);
  writeText(path.join(CHECKS_DIR, "raw-output.txt"), afterCheck.rawOutputExact);
  writeText(
    path.join(CHECKS_DIR, "run-meta.json"),
    jsonText({
      durationMs: afterCheck.durationMs,
      rawOutputExactSha256: afterCheck.rawOutputExactSha256,
      rawOutputExactBytes: afterCheck.rawOutputExactBytes,
    }),
  );
  writeText(path.join(BUNDLES_DIR, "before.json"), beforeJsonText);
  writeText(path.join(BUNDLES_DIR, "after.json"), afterJsonText);
  writeText(path.join(BUNDLES_DIR, "before.txt"), beforeText);
  writeText(path.join(BUNDLES_DIR, "after.txt"), afterText);
  writeText(path.join(ORACLE_DIR, "oracle.json"), oracleText);
  writeText(path.join(RUN_DIR, "measurements.json"), measurementsText);

  const researchBase = execFileSync("git", ["-C", SYNTHETIC_ROOT, "rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  const prText = fs.readFileSync(path.join(SYNTHETIC_ROOT, "metadata", "pr.json"), "utf8");

  const pilot = {
    schema: "d12-direction-b.pilot/v1",
    pilotId: "single-pr-candidate-a",
    status: "OFFLINE_QUALIFIED_LIVE_BLOCKED",
    researchBase,
    repository: "synthetic/repo",
    pr: {
      title: pr.title,
      body: pr.body,
      baseSha: pr.baseSha,
      headSha: pr.headSha,
      baseRef: pr.baseRef,
      headRef: pr.headRef,
      prSha256: sha256(prText),
    },
    requirements: {
      path: requirements.path,
      revision: requirements.revision,
      sha256: requirements.sha256,
      bytes: requirements.bytes,
    },
    check: {
      source: afterCheck.source,
      command: afterCheck.command,
      cwd: afterCheck.cwd,
      resultPath: "synthetic/runs/d12-direction-b/checks/check-result.json",
      resultSha256: sha256(checkText),
      summary: afterCheck.summary,
      coverage: afterCheck.coverage,
      rawOutputExactSha256: afterCheck.rawOutputExactSha256,
    },
    oracle: {
      path: "synthetic/runs/d12-direction-b/oracle/oracle.json",
      sha256: sha256(oracleText),
      expected: oracle.expected,
    },
    model: MODEL,
    serviceTier: SERVICE_TIER,
    effort: EFFORT,
    caps: CAPS,
    budget: {
      ceilingUsd: CEILING_USD,
      maxRequests: MAX_REQUESTS,
      perRequestReservationUsd: perRequest,
      totalReservationUsd: totalReservation,
      pricing: { inputUsdPerMillion: 1.25, outputUsdPerMillion: 5.0 },
      basis:
        "new standalone Direction B ceiling; not drawn from D3's remainder or D4's authorization",
    },
    prompt: {
      version: PROMPT_VERSION,
      instructionsSha256: sha256(INSTRUCTIONS),
      schemaSha256: sha256(JSON.stringify(SCHEMA)),
    },
    bundles: {
      before: {
        json: "synthetic/runs/d12-direction-b/bundles/before.json",
        text: "synthetic/runs/d12-direction-b/bundles/before.txt",
        jsonSha256: sha256(beforeJsonText),
        textSha256: sha256(beforeText),
      },
      after: {
        json: "synthetic/runs/d12-direction-b/bundles/after.json",
        text: "synthetic/runs/d12-direction-b/bundles/after.txt",
        jsonSha256: sha256(afterJsonText),
        textSha256: sha256(afterText),
      },
    },
    measurements: {
      path: "synthetic/runs/d12-direction-b/measurements.json",
      sha256: sha256(measurementsText),
    },
    live: {
      status: "blocked_missing_credential",
      checkedAt: new Date().toISOString(),
      requests: 0,
      spendUsd: 0,
      evidence: {
        processEnv: "OPENROUTER_API_KEY and OPENROUTER_BASE_URL unset",
        osEnv:
          "OPENROUTER_API_KEY and OPENROUTER_BASE_URL unset in Process, User and Machine scopes (PowerShell presence check, values never read)",
        terminal: "no live interactive terminal in this thread",
      },
      blocker:
        "No authorized provider credential is available to this session. Nothing was dispatched and nothing was reserved.",
    },
  };
  const pilotText = jsonText(pilot);
  writeText(PILOT_PATH, pilotText);

  const implementation = {};
  for (const file of [
    "lib.mjs",
    "prompt.mjs",
    "validate.mjs",
    "measure.mjs",
    "oracle.mjs",
    "prepare.mjs",
    "assess.mjs",
    "tests/evidence.test.mjs",
  ]) {
    implementation[file] = sha256(fs.readFileSync(path.join(RUN_DIR, file)));
  }

  const freeze = {
    schema: "d12-direction-b.freeze/v1",
    frozenAt: new Date().toISOString(),
    rule:
      "bundles, prompt, schema, check result, oracle and measurements are hashed before any live request; the hidden evaluator was not read",
    hiddenEvaluatorRead: false,
    implementation,
    researchBase,
    source: { base: BASE, head: HEAD_A, tree: gitTree(HEAD_A) },
    pilot: { path: "synthetic/runs/d12-direction-b/pilot.json", sha256: sha256(pilotText) },
    prSha256: sha256(prText),
    requirementsSha256: requirements.sha256,
    prompt: {
      version: PROMPT_VERSION,
      instructionsSha256: sha256(INSTRUCTIONS),
      schemaSha256: sha256(JSON.stringify(SCHEMA)),
    },
    sdk: { dist: SDK_LLM_DIST, distSha256: sha256(fs.readFileSync(SDK_LLM_DIST)) },
    proxy: { path: "synthetic/tooling/openrouter-bounded-proxy.mjs", sha256: sha256(fs.readFileSync(PROXY)) },
    check: {
      path: "synthetic/runs/d12-direction-b/checks/check-result.json",
      sha256: sha256(checkText),
      command: afterCheck.command,
      status: afterCheck.status,
      summary: afterCheck.summary,
      durationMs: afterCheck.durationMs,
      rawOutputExactSha256: afterCheck.rawOutputExactSha256,
      rawOutputExactBytes: afterCheck.rawOutputExactBytes,
    },
    oracle: {
      path: "synthetic/runs/d12-direction-b/oracle/oracle.json",
      sha256: sha256(oracleText),
      expected: oracle.expected,
    },
    bundles: {
      before: {
        jsonSha256: sha256(beforeJsonText),
        textSha256: sha256(beforeText),
        bodyBytes: beforeMeasure.bodyBytes,
        bodySha256: beforeMeasure.bodySha256,
      },
      after: {
        jsonSha256: sha256(afterJsonText),
        textSha256: sha256(afterText),
        bodyBytes: afterMeasure.bodyBytes,
        bodySha256: afterMeasure.bodySha256,
      },
    },
    measurementsSha256: sha256(measurementsText),
    caps: CAPS,
    budget: {
      ceilingUsd: CEILING_USD,
      maxRequests: MAX_REQUESTS,
      perRequestReservationUsd: perRequest,
      totalReservationUsd: totalReservation,
    },
    live: { status: "blocked_missing_credential", requests: 0, spendUsd: 0 },
    liveResultsIncluded: false,
  };
  writeText(path.join(RUN_DIR, "FREEZE.json"), jsonText(freeze));

  console.log(
    JSON.stringify(
      {
        status: pilot.status,
        researchBase,
        head: HEAD_A,
        check: after.checks.summary,
        coverage: {
          R1: after.checks.coverage.R1.routeExercised,
          R2: after.checks.coverage.R2.routeExercised,
          R3: after.checks.coverage.R3.routeExercised,
        },
        oracle: oracle.expected,
        bodyBytes: { before: beforeMeasure.bodyBytes, after: afterMeasure.bodyBytes },
        budget: {
          perRequest,
          totalReservation,
          ceiling: CEILING_USD,
        },
        live: pilot.live.status,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(String(error?.stack ?? error));
  process.exit(1);
});
