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
  requestMaxUsd,
  runLiabilityUsd,
} from "../limits.mjs";
import {
  LedgerError,
  ledgerPaths,
  readState,
  releaseRun,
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
  // Six runs plus the one reserved compatibility probe.
  assert.equal(allocation.requests, 3 * 16 + 3 * 12 + 1);
  assert.equal(allocation.inputTokens, allocation.requests * INPUT_TOKEN_CEILING);
  assert.equal(allocation.outputTokens, 3 * 16 * 8192 + 3 * 12 * 16384 + 16384);
  // The funded provider key stops at USD 10.00; the frozen worst case must fit it.
  assert.equal(allocation.usd, 2.96014465);
  assert.ok(allocation.usd <= APPROVED_CEILING_USD);
  assert.equal(marginUsd(allocation), 7.03985535);
  assert.equal(runLiabilityUsd("R"), 0.47732688);
  assert.equal(runLiabilityUsd("O"), 0.49562076);
});

test("a run reservation is written before the run, six fit the ceiling and the run cap stops the next request", () => {
  const dir = tempDir();
  const first = reserveRun({ dir, run: "R-S1" });
  assert.equal(first.admitted, true);
  assert.equal(first.liabilityUsd, runLiabilityUsd("R"));
  const state = readState(dir);
  assert.equal(state.reservedUsd, runLiabilityUsd("R"));
  assert.equal(state.requests["R-S1"] ?? 0, 0, "a run reservation is not a request");
  // All six runs fit; what remains must be spent request by request and then stop.
  for (const run of ["R-S2", "R-S3", "O-S1", "O-S2", "O-S3"]) {
    assert.equal(reserveRun({ dir, run }).admitted, true, run);
  }
  // The six run reservations are the batch's worst case and must fit the funded
  // ceiling on their own. Requests are then reserved inside one run until its own
  // cap stops them; the launcher never holds six run reservations while dispatching,
  // because it settles each run before starting the next.
  const reservedAll = totals(replay(dir)).committedUsd;
  assert.equal(reservedAll, Number((runLiabilityUsd("R") * 3 + runLiabilityUsd("O") * 3).toFixed(8)));
  assert.ok(reservedAll <= APPROVED_CEILING_USD, `six run reservations ${reservedAll} exceed the funded ceiling`);
  for (let index = 0; index < PATHS.R.requests; index += 1) {
    assert.equal(reserveRequest({ dir, run: "R-S3", requestKey: `R-S3:${index}` }).admitted, true, `R-S3 ${index}`);
  }
  const over = reserveRequest({ dir, run: "R-S3", requestKey: "over" });
  assert.equal(over.admitted, false);
  assert.equal(over.reason, "run_request_cap");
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
  const perRequest = requestMaxUsd({ inputTokens: INPUT_TOKEN_CEILING, outputTokens: PATHS.O.outputTokens });
  assert.equal(state.reservedUsd, Number((runLiabilityUsd("O") + perRequest).toFixed(8)));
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
  // All six runs are reserved; the leftover margin is then filled until exactly one
  // request still fits, so both racers compete for the same slot.
  for (const run of ["R-S1", "R-S2", "R-S3", "O-S1", "O-S2", "O-S3"]) {
    assert.equal(reserveRun({ dir, run }).admitted, true, run);
  }
  // Fill the run to one request short of its cap so exactly one slot remains; the
  // aggregate margin is far larger than one request, so the run cap and the ledger
  // lock, not the ceiling, decide the winner.
  const cap = PATHS.R.requests;
  for (let index = 0; index < cap - 1; index += 1) {
    assert.equal(reserveRequest({ dir, run: "R-S1", requestKey: `fill-${index}` }).admitted, true);
  }
  const remaining = totals(replay(dir)).remainingUsd;
  assert.ok(remaining >= requestMaxUsd({ inputTokens: INPUT_TOKEN_CEILING, outputTokens: PATHS.R.outputTokens }), `remaining ${remaining}`);
  const script = `
    const { reserveRequest } = await import(${JSON.stringify(LEDGER_MODULE)});
    const key = process.argv[1];
    try {
      const result = reserveRequest({ dir: ${JSON.stringify(dir)}, run: "R-S1", requestKey: key });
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
    ["run_request_cap", "ledger_pending_reservation"].includes(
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

// A real charge is never reduced to the planning reservation. The provider bill is
// the liability; a smaller reservation is a wrong estimate that must stay visible and
// stop the batch instead of being silently absorbed.
test("a charge above the reservation is recorded in full and stops the batch", () => {
  const dir = tempDir();
  reserveRun({ dir, run: "O-S1" });
  reserveRequest({ dir, run: "O-S1", requestKey: "k1" });
  const before = readState(dir).reservations.get("k1").maxUsd;
  const after = settleRequest({ dir, requestKey: "k1", outcome: "settled", chargedUsd: before + 1.5 });
  assert.equal(after.settledUsd, Math.round((before + 1.5) * 1e8) / 1e8, "charge was clamped to the reservation");
  assert.ok(after.overrunUsd > 1.4, `overrun not recorded: ${after.overrunUsd}`);
  const refused = reserveRequest({ dir, run: "O-S1", requestKey: "k2" });
  assert.equal(refused.admitted, false, "an overrun batch admitted another request");
  assert.equal(refused.reason, "ledger_overrun");
});

test("a charge exactly at and below the reservation records no overrun", () => {
  for (const [key, delta] of [["exact", 0], ["below", -0.01]]) {
    const dir = tempDir();
    reserveRun({ dir, run: "O-S1" });
    reserveRequest({ dir, run: "O-S1", requestKey: key });
    const reserved = readState(dir).reservations.get(key).maxUsd;
    const after = settleRequest({ dir, requestKey: key, outcome: "settled", chargedUsd: reserved + delta });
    assert.equal(after.overrunUsd, 0, `${key}: unexpected overrun`);
    assert.equal(after.settledUsd, Math.round((reserved + delta) * 1e8) / 1e8);
  }
});

test("an overrun at run settlement keeps the actual charge and blocks restarts", () => {
  const dir = tempDir();
  reserveRun({ dir, run: "R-S1" });
  const liability = runLiabilityUsd("R");
  const after = settleRun({ dir, run: "R-S1", outcome: "settled", chargedUsd: liability + 0.25 });
  assert.equal(after.settledUsd, Math.round((liability + 0.25) * 1e8) / 1e8);
  assert.equal(after.overrunUsd, 0.25);
  assert.throws(() => reserveRun({ dir, run: "R-S2" }), (error) => error.code === "ledger_overrun");
});

test("missing or invalid usage stays unresolved instead of becoming free", () => {
  for (const charged of [null, Number.NaN]) {
    const dir = tempDir();
    reserveRun({ dir, run: "O-S2" });
    reserveRequest({ dir, run: "O-S2", requestKey: "k1" });
    const after = settleRequest({ dir, requestKey: "k1", outcome: "unresolved", chargedUsd: charged });
    assert.ok(after.unresolvedUsd > 0, `usage ${charged} was treated as free`);
    assert.equal(after.settledUsd, 0);
  }
  // A settlement claiming success without a number is a contradiction, not a zero.
  const dir = tempDir();
  reserveRun({ dir, run: "O-S2" });
  reserveRequest({ dir, run: "O-S2", requestKey: "k1" });
  assert.throws(
    () => settleRequest({ dir, requestKey: "k1", outcome: "settled", chargedUsd: null }),
    (error) => error.code === "settled_without_charge",
  );
});

// A run that never dispatched may give its reservation back, but only with written
// evidence and only while it has no request record: once a request exists, billing
// may have happened and the liability must stay.
test("a run releases its reservation only before any request, with evidence", () => {
  const dir = tempDir();
  reserveRun({ dir, run: "O-S3" });
  assert.throws(() => releaseRun({ dir, run: "O-S3", evidence: " " }), (error) => error.code === "release_needs_evidence");
  const after = releaseRun({ dir, run: "O-S3", evidence: "proxy never bound a listener" });
  assert.equal(after.reservedUsd, 0);
  assert.equal(after.committedUsd, 0);

  const billed = tempDir();
  reserveRun({ dir: billed, run: "O-S3" });
  reserveRequest({ dir: billed, run: "O-S3", requestKey: "k1" });
  assert.throws(
    () => releaseRun({ dir: billed, run: "O-S3", evidence: "looks fine" }),
    (error) => error.code === "run_may_have_billed",
  );
});
