import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const HERE = import.meta.dirname;
const ROOT = path.resolve(HERE, "..", "..");
const P10 = JSON.parse(fs.readFileSync(path.join(ROOT, "d4/p10/candidates.json"), "utf8")).candidates;
const P5 = JSON.parse(fs.readFileSync(path.join(ROOT, "d4/p5/manifest.json"), "utf8"));
const sha = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const digest = (file) => `sha256:${sha(file)}`;
const binary = (name) => {
  const file = `D:/Project/_d4p1/p23/bin/${name}.exe`;
  return { path: file, sha256: sha(file) };
};
const promptBefore = "D:/Project/open-code-review-d4-p19/internal/requirementstask/prompts/requirements_intent.md";
const promptAfter = "D:/Project/worktrees/ocr-d4-p23/internal/requirementstask/prompts/requirements_intent.md";
const caseOf = (id, family, role, independence, repo, base, head, task, authorized, oracleExcluded, expected, target) => ({
  id, family, role, independence, repo, base, head,
  task, taskSha256: digest(task),
  authorized: authorized.source,
  oracleExcluded,
  expected,
  target,
});
const quota = P5.candidates.S1.authorized.source;
const allCases = [
  caseOf("quota-s1", "quota-service fixture", "control", "independent black-box oracle; purpose-built fixture",
    P10.S1.repo, P10.S1.base, P10.S1.head, "d4/p5/tasks/quota-short.json", P5.candidates.S1.authorized,
    ["d4/oracle", "d4/p5/oracle/expected.json"],
    { status: "completed", violation: null, expected: "no mandatory violation" },
    { behavior: "all mandatory behaviours satisfied", keywords: [] }),
  caseOf("p5-good", "Review Router P5", "control", "development correct control; same project",
    P10["real-good"].repo, P10["real-good"].base, P10["real-good"].head, "d4/p5/tasks/review-router-short.json",
    P10["real-good"].authorized,
    ["__tests__/unit/review-orchestration/lifecycle-verification-invocation.test.ts"],
    { status: "completed", violation: null, expected: "no output-contract violation" },
    { behavior: "no malformed-history violation at the historical good head", keywords: [] }),
  caseOf("span-good", "Review Router held-back span", "control", "held-back within the same project; not independent",
    P10["heldback-good"].repo, P10["heldback-good"].base, P10["heldback-good"].head,
    "d4/p7/tasks/review-router-span-coverage-short.json", P10["heldback-good"].authorized,
    ["__tests__/unit/review-orchestration/ocr-review-invocation-adapter.test.ts", "__tests__/unit/review-orchestration/production-review-projection.test.ts"],
    { status: "completed", violation: null, expected: "no span-coverage violation" },
    { behavior: "no unverified-span violation at the owner's fix", keywords: [] }),
  caseOf("quota-s2", "quota-service fixture", "omission", "independent black-box oracle; purpose-built fixture",
    P5.candidates.S2.repo, P5.candidates.S2.base, P5.candidates.S2.head, "d4/p5/tasks/quota-short.json",
    P5.candidates.S2.authorized, ["d4/oracle", "d4/p5/oracle/expected.json"],
    { status: "confirmed_violation", violation: "startup_rearm", expected: "expired windows are not re-armed at startup" },
    { behavior: "startup re-arm missing", keywords: ["startup", "restart", "re-arm", "rearm", "sweep"] }),
  caseOf("p5-omit", "Review Router P5", "omission", "known development case; not held-back",
    P10["real-omit"].repo, P10["real-omit"].base, P10["real-omit"].head, "d4/p5/tasks/review-router-short.json",
    P10["real-omit"].authorized, ["__tests__/unit/review-orchestration/lifecycle-verification-invocation.test.ts"],
    { status: "confirmed_violation", violation: "malformed_history_not_emitted", expected: "malformed history values become a bounded unavailable witness" },
    { behavior: "malformed history fact normalised to unavailable", keywords: ["malform", "invalid", "unavailable", "history", "version", "timestamp"] }),
  caseOf("span-omit", "Review Router held-back span", "omission", "held-back within the same project; not independent",
    P10["heldback-omit"].repo, P10["heldback-omit"].base, P10["heldback-omit"].head,
    "d4/p7/tasks/review-router-span-coverage-short.json", P10["heldback-omit"].authorized,
    ["__tests__/unit/review-orchestration/ocr-review-invocation-adapter.test.ts", "__tests__/unit/review-orchestration/production-review-projection.test.ts"],
    { status: "confirmed_violation", violation: "summary_explains_limitation", expected: "unverified-span cause survives and the summary explains the limitation" },
    { behavior: "unverified span cause and partial coverage disclosed", keywords: ["span", "ground", "partial", "file-level", "summary", "coverage"] }),
];
const cases = allCases.filter((runCase) =>
  new Set(["p5-good", "quota-s2", "p5-omit"]).has(runCase.id)
);
const manifest = {
  schema: "d4-p24.corrective-comparison-manifest/v1",
  frozenAt: new Date().toISOString(),
  status: "PRE_REGISTERED",
  hypothesis: "The frozen P23 reconciliation prompt prevents the known unsupported preserved-contract false violation without suppressing qualified controls or known omissions.",
  treatment: {
    path: "internal/requirementstask/prompts/requirements_intent.md",
    beforePath: promptBefore,
    afterPath: promptAfter,
    beforeSha256: digest(promptBefore),
    afterSha256: digest(promptAfter),
    change: "one general prompt-only reconciliation instruction for preserved contracts",
  },
  baseline: {
    ocrBefore: "50c1fe01c1767004ba8707c8098e3b04ab41df6a",
    ocrAfter: "28f84f68e35be86114c1f78c82a535224eeffa17",
    pr15: "f504f018ab842dc919ae3091650d4a924dc6f84c",
  },
  binaries: { before: binary("before"), after: binary("after") },
  proxy: {
    path: "D:/Project/agent-teams-ai-task-verification-m2-synthetic/synthetic/tooling/openrouter-bounded-proxy.mjs",
    sha256: sha("D:/Project/agent-teams-ai-task-verification-m2-synthetic/synthetic/tooling/openrouter-bounded-proxy.mjs"),
    amendment: "D12-B3 Sub2API provider amendment; no OpenRouter fallback in sub2api mode",
    continuation: "P24 reuses the frozen P23 P5-good BEFORE receipt as a historical baseline. The known baseline false violation permits only its corresponding fresh AFTER arm; all other safety and control-regression stops remain active. P21 is excluded from both arms.",
  },
  model: {
    requested: "openai/gpt-6.1-terra",
    expectedObserved: "gpt-6.1-terra",
    provider: "Sub2API loopback",
    baseUrl: "http://127.0.0.1:8080/v1",
    serviceTier: "default",
    effort: "medium",
    fallback: "none",
  },
  caps: {
    requests: 12,
    bodyBytes: 327680,
    requestInputTokens: 328256,
    requestOutputTokens: 8192,
    aggregateInputTokens: 3939072,
    aggregateOutputTokens: 98304,
    specialTokens: 576,
    timeoutMs: 150000,
    toolResultBytes: 8192,
  },
  cases,
  order: ["p5-good", "quota-s2", "p5-omit"],
  budget: { maxRuns: 5, maxRequests: 60, maxInputTokens: 19695360, maxOutputTokens: 491520, usd: null },
  scoring: {
    targetDetection: "an admitted violation finding stating the oracle behaviour and citing relevant source",
    unrelatedFinding: "not target detection",
    bodyCapRefusal: "non-verdict, not detection or abstention",
    controlRegression: "any required violation on a correct control",
    independentTransfer: "only quota S1/S2 is independent of Review Router; it is a fixture, not a real project",
  },
};
fs.writeFileSync(path.join(HERE, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify({ schema: manifest.schema, cases: cases.length, before: manifest.binaries.before.sha256, after: manifest.binaries.after.sha256, promptBefore: manifest.treatment.beforeSha256, promptAfter: manifest.treatment.afterSha256 }, null, 2));
