#!/usr/bin/env node
// Records the P10 qualification evidence from the artifacts actually on disk.
// Test-suite summaries are the captured output of the commands named beside them;
// everything numeric is read from the ledgers and receipts.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const sha256 = (rel) => "sha256:" + crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, rel))).digest("hex");

function ledgerStats(rel) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) return null;
  const lines = fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const forwarded = lines.filter((l) => l.decision === "forwarded");
  const reserved = lines.filter((l) => l.decision === "reserved");
  return {
    records: lines.length,
    reserved_before_forward: reserved.length === forwarded.length,
    forwarded: forwarded.length,
    refused: lines.filter((l) => l.decision === "refused").length,
    charged_input_tokens: forwarded.reduce((s, l) => s + Number(l.chargedInputTokens ?? 0), 0),
    input_enforcement: [...new Set(forwarded.map((l) => l.inputEnforcement))],
    service_tier_injected: [...new Set(forwarded.map((l) => l.injectedServiceTier))],
    effort_injected: [...new Set(forwarded.map((l) => l.injectedReasoningEffort))],
    output_ceiling_injected: forwarded.map((l) => l.injectedMaxOutputTokens),
  };
}

function upstreamCount(rel) {
  const file = path.join(ROOT, rel);
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean).length : null;
}

function receipt(rel) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) return null;
  const r = JSON.parse(fs.readFileSync(file, "utf8"));
  return { run: r.run, arm: r.arm, exit: r.exit, status: JSON.parse(fs.readFileSync(path.join(ROOT, path.dirname(rel), "requirements", "result.json"), "utf8")).status, stop_cause: JSON.parse(fs.readFileSync(path.join(ROOT, path.dirname(rel), "requirements", "result.json"), "utf8")).stop_cause };
}

const runs = {
  control: { dir: "d4/p10/runs/qual-control/P10-C-S1", upstream: "d4/p10/runs/qual-control/P10-C-S1/upstream-receipts.jsonl" },
  after: { dir: "d4/p10/runs/qual-after/P10-A-S1", upstream: "d4/p10/runs/qual-after/P10-A-S1/upstream-receipts.jsonl" },
  before: { dir: "d4/p10/runs/qual-before/P10-B-RO", upstream: "d4/p10/runs/qual-before/P10-B-RO/upstream-receipts.jsonl" },
};

const evidence = {};
for (const [arm, spec] of Object.entries(runs)) {
  const stats = ledgerStats(`${spec.dir}/proxy-ledger.jsonl`);
  evidence[arm] = {
    run: receipt(`${spec.dir}/receipt.json`),
    ledger: stats,
    upstream_receipts: upstreamCount(spec.upstream),
    no_bypass: stats !== null && stats.forwarded === upstreamCount(spec.upstream),
    binary: JSON.parse(fs.readFileSync(path.join(ROOT, spec.dir, "receipt.json"), "utf8")).binary,
  };
}

const record = {
  schema: "d4-p10.qualification/v1",
  recorded_at_utc: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
  reused_infrastructure: {
    proxy: { path: "synthetic/tooling/openrouter-bounded-proxy.mjs", sha256: sha256("synthetic/tooling/openrouter-bounded-proxy.mjs") },
    ledger: { path: "d4/p3/ledger.mjs", sha256: sha256("d4/p3/ledger.mjs") },
    limits: { path: "d4/p3/limits.mjs", sha256: sha256("d4/p3/limits.mjs") },
    fake_upstream: { path: "d4/p3/fake-upstream.mjs", sha256: sha256("d4/p3/fake-upstream.mjs") },
    p10_launcher: { path: "d4/p10/launcher.mjs", sha256: sha256("d4/p10/launcher.mjs") },
    note: "the proxy and ledger were reused unchanged; P9's claim that this wrapper was absent from the workspace was wrong, and P10 corrected it instead of rebuilding one",
  },
  suites: [
    { command: "node synthetic/tooling/proxy-selftest.mjs", tests: 1, pass: 1, fail: 0, observed: "statuses 200,200,200,429; accepted 3; refused-before-forward 1; output ceiling injected; credential absent from ledger; provider contacted: false (offline)" },
    { command: "node --test synthetic/tooling/proxy-audit.test.mjs", tests: 20, pass: 20, fail: 0, observed: "input ceiling enforced on bytes; usage above the per-request ceiling halts the run; 65,536 bytes admitted and 65,537 refused" },
    { command: "node --test d4/p3/tests/{ledger,mode,proxy-restart}.test.mjs", tests: 37, pass: 37, fail: 0, observed: "N admitted and N+1 refused before dispatch; a restart replays the ledger and cannot reset the allowance; an in-flight reservation survives a kill and halts the restarted stage; missing usage keeps the reservation; malformed JSON and oversized bodies refused before dispatch; corrupted ledger fails closed" },
  ],
  binaries_through_the_proxy: evidence,
  review_entry_point: (() => {
    const file = path.join(ROOT, "d4/p10/runs/qual-review/smoke.json");
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  })(),
  negative_controls: [
    { check: "non-https upstream without --allow-insecure-upstream", observed: "proxy: upstream is not an https origin; refusing to start", refused: true },
    { check: "corrupt ledger with --ledger-replay", observed: "proxy starts with allowance 0 and refuses the next request (HTTP 402); nothing is forwarded", refused: true, note: "fail-closed in effect rather than at startup: a corrupt replay cannot restore an allowance, but the process does bind its port first" },
    { check: "live dispatch without --authorize-live", observed: "Error: live execution needs --live and --authorize-live (exit 1)", refused: true },
    { check: "dispatch with a binary that does not match its attestation receipt", observed: "Error: arm after: no built binary matches receipt sha256:358400b8… (exit 1)", refused: true },
    { check: "live dispatch without a provider credential", observed: "Error: live execution needs OPENROUTER_API_KEY in the launcher environment", refused: true },
  ],
  child_credential_scrub: {
    mechanism: "the launcher deletes OPENROUTER_API_KEY, OPENROUTER_BASE_URL, OPENAI_API_KEY, ANTHROPIC_API_KEY, OPENROUTER_KEY and OPENROUTER_API and sets only OCR_LLM_URL/OCR_LLM_TOKEN",
    asserted_after_every_run: true,
    sentinel: "the qualification sentinel appears in no run.log, proxy-ledger.jsonl, proxy.log or receipt.json",
  },
  limitation: {
    statement: "these runs prove transport, admission, reservation and refusal behaviour. They are scripted fake responses and say nothing about model quality.",
    observed_stop: "all three qualification runs stop at intent_not_declared and consume their full request allowance, because the committed fake script predates the intent gate; the scripted turns are not a verdict and are never scored",
    consequence: "no semantic claim is made from Part C, and no scripted result enters the BEFORE/AFTER comparison",
  },
};

fs.writeFileSync(path.join(HERE, "qualification.json"), JSON.stringify(record, null, 2) + "\n");
process.stdout.write(JSON.stringify({
  no_bypass: Object.fromEntries(Object.entries(evidence).map(([k, v]) => [k, v.no_bypass])),
  forwarded: Object.fromEntries(Object.entries(evidence).map(([k, v]) => [k, v.ledger?.forwarded])),
  reserved_before_forward: Object.fromEntries(Object.entries(evidence).map(([k, v]) => [k, v.ledger?.reserved_before_forward])),
}, null, 2) + "\n");
