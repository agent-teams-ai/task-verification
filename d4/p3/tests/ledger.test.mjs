// The shared batch ledger is the only thing between a six-run plan and the
// approved USD 11.00. These tests pin pre-dispatch admission, per-run request
// caps, restart reconstruction, concurrency and fail-closed behaviour.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  APPROVED_CEILING_USD,
  INPUT_TOKEN_CEILING,
  PATHS,
  RUN_MATRIX,
  batchAllocation,
  marginUsd,
  runLiabilityUsd,
} from "../limits.mjs";
import {
  LedgerError,
  ledgerPaths,
  readState,
  replay,
  reserveRequest,
  reserveRun,
  settleRequest,
  settleRun,
  totals,
} from "../ledger.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LEDGER_MODULE = pathToFileURL(path.join(HERE, "..", "ledger.mjs")).href;
const execFileAsync = promisify(execFile);
const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), "d4-p3-ledger-"));

test("the frozen allocation fits the approved ceiling and keeps a stated margin", () => {
  const allocation = batchAllocation();
  assert.equal(allocation.requests, 48);
  assert.equal(allocation.inputTokens, 48 * INPUT_TOKEN_CEILING);
  assert.equal(allocation.outputTokens, 3 * 8 * 8192 + 3 * 8 * 16384);
  assert.equal(allocation.usd, 10.67136);
  assert.ok(allocation.usd <= APPROVED_CEILING_USD);
  assert.equal(marginUsd(allocation), 0.32864);
  assert.equal(runLiabilityUsd("R"), 1.319808);
  assert.equal(runLiabilityUsd("O"), 2.237312);
});

test("a run reservation is written before the run and blocks the aggregate when it does not fit", () => {
  const dir = tempDir();
  const first = reserveRun({ dir, run: "R-S1" });
  assert.equal(first.admitted, true);
  assert.equal(first.liabilityUsd, runLiabilityUsd("R"));
  const state = readState(dir);
  assert.equal(state.reservedUsd, runLiabilityUsd("R"));
  assert.equal(state.requests["R-S1"] ?? 0, 0, "a run reservation is not a request");
  // All six runs fit; the remaining margin admits exactly one more request.
  for (const run of ["R-S2", "R-S3", "O-S1", "O-S2", "O-S3"]) {
    assert.equal(reserveRun({ dir, run }).admitted, true, run);
  }
  assert.equal(reserveRequest({ dir, run: "O-S3", requestKey: "last" }).admitted, true);
  const over = reserveRequest({ dir, run: "O-S3", requestKey: "over" });
  assert.equal(over.admitted, false);
  assert.equal(over.reason, "aggregate_ceiling");
  assert.ok(totals(replay(dir)).remainingUsd >= 0);
});

test("an unknown run id, a duplicate run and a restarted run are all refused", () => {
  const dir = tempDir();
  assert.throws(() => reserveRun({ dir, run: "X-S1" }), (error) => error instanceof LedgerError && error.code === "unknown_run");
  assert.equal(reserveRun({ dir, run: "R-S1" }).admitted, true);
  assert.throws(() => reserveRun({ dir, run: "R-S1" }), (error) => error.code === "run_already_started");
});

test("per-request reservations stop at the run's request cap before any dispatch", () => {
  const dir = tempDir();
  reserveRun({ dir, run: "R-S1" });
  const cap = PATHS.R.requests;
  for (let index = 0; index < cap; index += 1) {
    const admitted = reserveRequest({ dir, run: "R-S1", requestKey: `R-S1:${index}` });
    assert.equal(admitted.admitted, true, `request ${index + 1} should be admitted`);
  }
  const over = reserveRequest({ dir, run: "R-S1", requestKey: "R-S1:over" });
  assert.equal(over.admitted, false);
  assert.equal(over.reason, "run_request_cap");
  // A refusal is recorded but not charged a request slot.
  const state = replay(dir);
  assert.equal(state.requests["R-S1"], cap);
  const log = fs.readFileSync(ledgerPaths(dir).log, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(log.filter((entry) => entry.type === "refuse").length, 1);
});

test("duplicate request keys are refused so a retry cannot reuse an allowance", () => {
  const dir = tempDir();
  reserveRun({ dir, run: "R-S1" });
  assert.equal(reserveRequest({ dir, run: "R-S1", requestKey: "k1" }).admitted, true);
  const duplicate = reserveRequest({ dir, run: "R-S1", requestKey: "k1" });
  assert.equal(duplicate.admitted, false);
  assert.equal(duplicate.reason, "duplicate_request_key");
});

test("a settled request releases the reservation and charges the reported amount", () => {
  const dir = tempDir();
  reserveRun({ dir, run: "O-S1" });
  reserveRequest({ dir, run: "O-S1", requestKey: "k1" });
  const before = totals(replay(dir));
  const after = settleRequest({ dir, requestKey: "k1", outcome: "settled", chargedUsd: 0.02 });
  assert.equal(after.reservedUsd, runLiabilityUsd("O"));
  assert.equal(after.settledUsd, 0.02);
  assert.ok(after.committedUsd < before.committedUsd + 0.0001);
  assert.throws(
    () => settleRequest({ dir, requestKey: "k1", outcome: "settled", chargedUsd: 0.02 }),
    (error) => error.code === "already_settled",
  );
});

test("missing usage keeps the full reservation and blocks the batch", () => {
  const dir = tempDir();
  reserveRun({ dir, run: "O-S1" });
  reserveRequest({ dir, run: "O-S1", requestKey: "k1" });
  const totalsAfter = settleRequest({ dir, requestKey: "k1", outcome: "unresolved" });
  const perRequest = totalsAfter.unresolvedUsd;
  assert.ok(perRequest > 0);
  const refused = reserveRequest({ dir, run: "O-S1", requestKey: "k2" });
  assert.equal(refused.admitted, false);
  assert.equal(refused.reason, "ledger_unresolved_liability");
});

test("a crash leaves the run reservation in the ledger, and a restart cannot reset it", () => {
  const dir = tempDir();
  reserveRun({ dir, run: "O-S1" });
  reserveRequest({ dir, run: "O-S1", requestKey: "k1" });
  // No settlement: this is what a killed process leaves behind. The request is
  // replayed on restart as a held reservation, never as a free slot.
  const state = readState(dir);
  assert.equal(state.reservedUsd, Number((runLiabilityUsd("O") + 0.279664).toFixed(8)));
  assert.equal(state.requests["O-S1"], 1);
  // An unresolved settlement keeps the liability and blocks reuse.
  settleRequest({ dir, requestKey: "k1", outcome: "unresolved" });
  const refused = reserveRequest({ dir, run: "O-S1", requestKey: "k2" });
  assert.equal(refused.admitted, false);
  assert.equal(refused.reason, "ledger_unresolved_liability");
});

test("a corrupted ledger fails closed instead of starting from zero", () => {
  const dir = tempDir();
  reserveRun({ dir, run: "R-S1" });
  fs.appendFileSync(ledgerPaths(dir).log, "{not json}\n");
  const state = replay(dir);
  assert.match(state.corrupt, /malformed_line/);
  const refused = reserveRequest({ dir, run: "R-S1", requestKey: "k1" });
  assert.equal(refused.admitted, false);
  assert.equal(refused.reason, "ledger_corrupt");
});

test("two processes competing for the last reservation cannot both be admitted", async () => {
  const dir = tempDir();
  // All six runs are reserved, leaving one request slot inside the ceiling.
  for (const run of ["R-S1", "R-S2", "R-S3", "O-S1", "O-S2", "O-S3"]) {
    assert.equal(reserveRun({ dir, run }).admitted, true, run);
  }
  const remaining = totals(replay(dir)).remainingUsd;
  assert.ok(remaining >= 0.279664 && remaining < 2 * 0.279664, `remaining ${remaining}`);
  const script = `
    const { reserveRequest } = await import(${JSON.stringify(LEDGER_MODULE)});
    const key = process.argv[1];
    try {
      const result = reserveRequest({ dir: ${JSON.stringify(dir)}, run: "O-S1", requestKey: key });
      process.stdout.write(JSON.stringify(result));
    } catch (error) {
      process.stdout.write(JSON.stringify({ admitted: false, reason: error.code ?? error.message }));
    }
  `;
  const attempt = async (key) => {
    const { stdout } = await execFileAsync(process.execPath, ["--input-type=module", "-e", script, key]);
    return JSON.parse(stdout);
  };
  const [first, second] = await Promise.all([attempt("race-a"), attempt("race-b")]);
  const admitted = [first, second].filter((result) => result.admitted === true);
  assert.equal(admitted.length, 1, JSON.stringify({ first, second }));
  // Whichever loses the race is refused by the ledger: either the aggregate ceiling
  // or the pending reservation the winner just wrote.
  assert.ok(
    ["aggregate_ceiling", "ledger_pending_reservation"].includes(
      [first, second].find((result) => result.admitted === false).reason,
    ),
    JSON.stringify({ first, second }),
  );
});

test("settling a run releases its liability and charges what the proxy reported", () => {
  const dir = tempDir();
  reserveRun({ dir, run: "R-S1" });
  const after = settleRun({ dir, run: "R-S1", outcome: "settled", chargedUsd: 0.41 });
  assert.equal(after.reservedUsd, 0);
  assert.equal(after.settledUsd, 0.41);
  assert.equal(after.remainingUsd, Number((APPROVED_CEILING_USD - 0.41).toFixed(8)));
  assert.throws(() => settleRun({ dir, run: "R-S1", outcome: "settled", chargedUsd: 0.41 }), /run_already_settled/);
});

test("the frozen matrix declares all six runs and nothing else", () => {
  assert.deepEqual(
    RUN_MATRIX.map((entry) => entry.run),
    ["R-S1", "R-S2", "R-S3", "O-S1", "O-S2", "O-S3"],
  );
  assert.equal(RUN_MATRIX.filter((entry) => entry.path === "R").length, 3);
  assert.equal(RUN_MATRIX.filter((entry) => entry.path === "O").length, 3);
});
