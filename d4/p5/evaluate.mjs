#!/usr/bin/env node
// Summarises the P5 runs into one factual matrix. It does not score anything:
// interpretation and verdict quality are judged against the frozen oracle in the
// report, and keeping the mechanical summary free of judgement is what makes that
// comparison reviewable.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const index = argv.indexOf(`--${name}`);
  return index === -1 ? fallback : argv[index + 1];
};
const RUNS_DIR = path.resolve(flag("runs-dir", path.join(HERE, "runs")));
const manifest = JSON.parse(fs.readFileSync(path.join(HERE, "manifest.json"), "utf8"));

const out = { schema: "d4-p5.summary/v1", runs: [] };

for (const entry of manifest.runs) {
  const dir = path.join(RUNS_DIR, entry.run);
  if (!fs.existsSync(dir)) {
    out.runs.push({ run: entry.run, kind: entry.kind, status: "missing" });
    continue;
  }
  const receiptPath = path.join(dir, "receipt.json");
  const receipt = fs.existsSync(receiptPath) ? JSON.parse(fs.readFileSync(receiptPath, "utf8")) : null;
  const row = {
    run: entry.run,
    kind: entry.kind,
    access: entry.access,
    project: entry.project,
    candidate: entry.candidate,
    exit: receipt?.exit ?? null,
    requests: receipt?.requests ?? null,
    usd: receipt?.charged?.usd ?? null,
    input_tokens: receipt?.charged?.input_tokens ?? null,
    output_tokens: receipt?.charged?.output_tokens ?? null,
    elapsed_ms: receipt?.elapsed_ms ?? null,
    unresolved_requests: receipt?.charged?.unresolved_requests ?? null,
  };

  if (entry.kind === "R") {
    const resultPath = path.join(dir, "requirements", "result.json");
    if (fs.existsSync(resultPath)) {
      const result = JSON.parse(fs.readFileSync(resultPath, "utf8"));
      row.status = result.status;
      row.stop_cause = result.stop_cause;
      row.decision = result.decision;
      row.intent_versions = (result.intent.versions ?? []).map((version) => ({
        version: version.version,
        digest: version.digest,
        reason: version.reason ?? null,
        revoked: version.revises ?? null,
        requirements: version.requirements.map((req) => ({
          id: req.id,
          kind: req.kind ?? "mandatory",
          source: req.source ?? null,
          clause_of: req.clause_of ?? null,
          ambiguity: req.ambiguity ?? null,
          text: req.text,
        })),
      }));
      row.requirements = result.requirements.map((status) => ({
        id: status.id,
        status: status.status,
        clause_of: status.clause_of ?? null,
        reason: status.reason ?? null,
        findings: status.findings ?? [],
      }));
      row.findings = result.findings.map((finding) => ({
        requirement_id: finding.requirement_id,
        claim_kind: finding.claim_kind,
        path: finding.path,
        side: finding.side,
        lines: [finding.start_line, finding.end_line],
        claim: finding.claim,
      }));
      row.coverage = result.coverage;
      row.rejected = result.rejected ?? [];
    } else {
      row.status = "no-result";
    }
  } else {
    const reviewPath = path.join(dir, "review.json");
    if (fs.existsSync(reviewPath)) {
      const review = JSON.parse(fs.readFileSync(reviewPath, "utf8"));
      const comments = review.comments ?? [];
      row.status = review.status ?? "reviewed";
      row.comments = comments.length;
      row.review = comments.map((comment) => ({
        path: comment.path,
        lines: [comment.start_line, comment.end_line],
        body: String(comment.body ?? comment.content ?? "").slice(0, 400),
      }));
    } else {
      row.status = "no-review";
    }
  }
  out.runs.push(row);
}

fs.writeFileSync(path.join(RUNS_DIR, "summary.json"), JSON.stringify(out, null, 2) + "\n");

const lines = ["# P5 run matrix", ""];
lines.push("| run | kind | access | status | requests | USD | intent versions | mandatory | verdicts |");
lines.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
for (const row of out.runs) {
  const mandatory = row.intent_versions?.[row.intent_versions.length - 1]?.requirements.filter((r) => r.kind === "mandatory").length ?? "–";
  const verdicts = row.requirements
    ? row.requirements.filter((r) => !r.clause_of).map((r) => `${r.id}:${r.status}`).join(", ")
    : row.comments !== undefined
      ? `${row.comments} comments`
      : "";
  lines.push(
    `| ${row.run} | ${row.kind} | ${row.access} | ${row.status ?? ""} | ${row.requests ?? "–"} | ${row.usd ?? "–"} | ${row.intent_versions?.length ?? "–"} | ${mandatory} | ${verdicts} |`,
  );
}
lines.push("");
fs.writeFileSync(path.join(RUNS_DIR, "summary.md"), lines.join("\n"));
console.log(lines.join("\n"));
