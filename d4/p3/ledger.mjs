// Shared batch ledger for the frozen six-run D4-P3 comparison.
//
// It extends the invariants already tested in synthetic/next-family/lib/budget.mjs
// (atomic lock, reserve-before-forward, settle against reported usage, never treat
// missing usage as zero, never add settled and conservative figures together) to
// the D4-P3 case, which needs three things that guard did not have:
//
//   1. six runs sharing one allowance, each with its own request and USD envelope;
//   2. restart safety: the allowance is rebuilt from the append-only log, so a
//      launcher restart, a stage restart or a process kill cannot reset it;
//   3. pre-dispatch request reservation as well as USD reservation, because the
//      ordinary review path has no native per-run request cap.
//
// Every decision is written before it is honoured. A reservation record precedes
// forwarding; a settlement record follows the outcome. A reservation with no
// settlement is *unresolved*: it keeps its full liability, blocks the batch, and
// requires explicit reconciliation. Nothing here talks to a provider.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import {
  APPROVED_CEILING_USD,
  INPUT_TOKEN_CEILING,
  PATHS,
  PRICING,
  RUN_MATRIX,
  requestMaxUsd,
  runLiabilityUsd,
} from "./limits.mjs";

const usd = (value) => Number(Number(value).toFixed(8));

export class LedgerError extends Error {
  constructor(code, detail = {}) {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

export function ledgerPaths(dir) {
  return {
    log: path.join(dir, "batch-ledger.jsonl"),
    lock: path.join(dir, "batch-ledger.lock"),
  };
}

/** Runs are declared by the frozen matrix; an unknown run id is a hard error. */
function declaredRun(runId) {
  const entry = RUN_MATRIX.find((item) => item.run === runId);
  if (!entry) throw new LedgerError("unknown_run", { runId });
  return entry;
}

function withLock(dir, fn, { attempts = 2_000, sleepMs = 2 } = {}) {
  const { lock } = ledgerPaths(dir);
  fs.mkdirSync(dir, { recursive: true });
  const deadline = Date.now() + attempts * sleepMs;
  for (;;) {
    try {
      const fd = fs.openSync(lock, "wx");
      try {
        fs.writeSync(fd, String(process.pid));
      } finally {
        fs.closeSync(fd);
      }
      break;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      if (Date.now() > deadline) throw new LedgerError("ledger_locked");
      const until = Date.now() + sleepMs;
      while (Date.now() < until) {
        /* bounded spin */
      }
    }
  }
  try {
    return fn();
  } finally {
    fs.rmSync(lock, { force: true });
  }
}

function append(dir, record) {
  const { log } = ledgerPaths(dir);
  fs.mkdirSync(dir, { recursive: true });
  fs.appendFileSync(log, `${JSON.stringify(record)}\n`, { mode: 0o600 });
}

/**
 * Rebuilds the batch state from the log. Fail closed: a malformed line, a
 * settlement for an unknown reservation, a double settlement or a reservation
 * beyond a declared envelope all stop the batch rather than reset it.
 */
export function replay(dir) {
  const { log } = ledgerPaths(dir);
  const state = {
    reservations: new Map(),
    runs: new Map(),
    order: [],
    settledUsd: 0,
    unresolvedUsd: 0,
    overrunUsd: 0,
    reservedUsd: 0,
    requests: { total: 0 },
    corrupt: null,
  };
  if (!fs.existsSync(log)) return state;
  const lines = fs.readFileSync(log, "utf8").split("\n");
  for (const [index, line] of lines.entries()) {
    if (line.trim() === "") continue;
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      state.corrupt = `malformed_line:${index + 1}`;
      return state;
    }
    if (record.type === "reserve") {
      if (state.reservations.has(record.requestKey)) {
        state.corrupt = `duplicate_reservation:${record.requestKey}`;
        return state;
      }
      let entry;
      try {
        entry = declaredRun(record.run);
      } catch {
        state.corrupt = `unknown_run:${record.run}`;
        return state;
      }
      const maxUsd = usd(
        requestMaxUsd({ inputTokens: INPUT_TOKEN_CEILING, outputTokens: PATHS[entry.path].outputTokens }),
      );
      if (usd(record.maxUsd) !== maxUsd) {
        state.corrupt = `reservation_mismatch:${record.requestKey}`;
        return state;
      }
      state.reservations.set(record.requestKey, { ...record, state: "reserved" });
      state.order.push(record.requestKey);
      state.reservedUsd += maxUsd;
      state.requests.total += 1;
      state.requests[record.run] = (state.requests[record.run] ?? 0) + 1;
      continue;
    }
    if (record.type === "run_reserved") {
      if (state.runs.has(record.run)) {
        state.corrupt = `duplicate_run_reservation:${record.run}`;
        return state;
      }
      state.runs.set(record.run, { ...record, state: "reserved" });
      state.reservedUsd = usd(state.reservedUsd + Number(record.liabilityUsd));
      continue;
    }
    if (record.type === "run_settle") {
      const entry = state.runs.get(record.run);
      if (!entry) {
        state.corrupt = `run_settle_without_reservation:${record.run}`;
        return state;
      }
      if (entry.state !== "reserved") {
        state.corrupt = `double_run_settle:${record.run}`;
        return state;
      }
      state.reservedUsd = usd(state.reservedUsd - Number(entry.liabilityUsd));
      if (record.outcome === "settled" && Number.isFinite(record.chargedUsd)) {
        // Never clamp to the reservation: the provider billed what it billed, and a
        // smaller planning estimate is an overrun to surface, not a discount.
        entry.chargedUsd = usd(record.chargedUsd);
        entry.overrunUsd = usd(Math.max(0, entry.chargedUsd - Number(entry.liabilityUsd)));
        entry.state = entry.overrunUsd > 0 ? "overrun" : "settled";
        state.settledUsd = usd(state.settledUsd + entry.chargedUsd);
        state.overrunUsd = usd(state.overrunUsd + entry.overrunUsd);
      } else {
        entry.state = "unresolved";
        state.unresolvedUsd = usd(state.unresolvedUsd + Number(entry.liabilityUsd));
      }
      continue;
    }
    if (record.type === "run_release") {
      const entry = state.runs.get(record.run);
      if (!entry || entry.state !== "reserved") {
        state.corrupt = `run_release_without_reservation:${record.run}`;
        return state;
      }
      state.reservedUsd = usd(state.reservedUsd - Number(entry.liabilityUsd));
      entry.state = "released";
      continue;
    }
    if (record.type === "settle") {
      const entry = state.reservations.get(record.requestKey);
      if (!entry) {
        state.corrupt = `settle_without_reservation:${record.requestKey}`;
        return state;
      }
      if (entry.state !== "reserved") {
        state.corrupt = `double_settle:${record.requestKey}`;
        return state;
      }
      state.reservedUsd = usd(state.reservedUsd - entry.maxUsd);
      if (record.outcome === "settled" && Number.isFinite(record.chargedUsd)) {
        entry.chargedUsd = usd(record.chargedUsd);
        entry.overrunUsd = usd(Math.max(0, entry.chargedUsd - entry.maxUsd));
        entry.state = entry.overrunUsd > 0 ? "overrun" : "settled";
        state.settledUsd = usd(state.settledUsd + entry.chargedUsd);
        state.overrunUsd = usd(state.overrunUsd + entry.overrunUsd);
      } else {
        entry.state = "unresolved";
        state.unresolvedUsd = usd(state.unresolvedUsd + entry.maxUsd);
      }
      continue;
    }
    state.corrupt = `unknown_record:${index + 1}`;
    return state;
  }
  return state;
}

export function totals(state = {}) {
  const base = {
    settledUsd: 0,
    unresolvedUsd: 0,
    overrunUsd: 0,
    reservedUsd: 0,
    requests: { total: 0 },
    corrupt: null,
    ...state,
  };
  const committed = usd(base.settledUsd + base.unresolvedUsd + base.reservedUsd);
  return {
    settledUsd: usd(base.settledUsd),
    unresolvedUsd: usd(base.unresolvedUsd),
    overrunUsd: usd(base.overrunUsd ?? 0),
    reservedUsd: usd(base.reservedUsd),
    committedUsd: committed,
    remainingUsd: usd(APPROVED_CEILING_USD - committed),
    requests: base.requests,
    corrupt: base.corrupt ?? null,
  };
}

function assertHealthy(dir) {
  const state = replay(dir);
  if (state.corrupt !== null) throw new LedgerError("ledger_corrupt", { corrupt: state.corrupt });
  const summary = totals(state);
  if (summary.overrunUsd > 0) {
    // A real charge above its reservation means the planning bound was wrong. The
    // batch stays stopped until a human decides, and the excess stays recorded.
    throw new LedgerError("ledger_overrun", { overrunUsd: summary.overrunUsd });
  }
  if (summary.unresolvedUsd > 0) {
    throw new LedgerError("ledger_unresolved_liability", { unresolvedUsd: summary.unresolvedUsd });
  }
  return state;
}

/**
 * Reserves one request's maximum liability and one request slot for its run
 * before anything is forwarded. Refusals are recorded too, so a refused attempt is
 * auditable without being charged.
 */
export function reserveRequest({ dir, run, requestKey, attemptId = null }) {
  const entry = declaredRun(run);
  const pathConf = PATHS[entry.path];
  const maxUsd = usd(requestMaxUsd({ inputTokens: INPUT_TOKEN_CEILING, outputTokens: pathConf.outputTokens }));
  return withLock(dir, () => {
    let state;
    try {
      state = assertHealthy(dir);
    } catch (error) {
      append(dir, { type: "refuse", at: now(), run, requestKey, reason: error.code, detail: error.detail });
      return { admitted: false, reason: error.code, detail: error.detail };
    }
    if (state.reservations.has(requestKey)) {
      append(dir, { type: "refuse", at: now(), run, requestKey, reason: "duplicate_request_key" });
      return { admitted: false, reason: "duplicate_request_key" };
    }
    const used = state.requests[run] ?? 0;
    if (used >= pathConf.requests) {
      append(dir, { type: "refuse", at: now(), run, requestKey, reason: "run_request_cap", used, cap: pathConf.requests });
      return { admitted: false, reason: "run_request_cap", used, cap: pathConf.requests };
    }
    if (usd(totals(state).committedUsd + maxUsd) > APPROVED_CEILING_USD + 1e-9) {
      append(dir, { type: "refuse", at: now(), run, requestKey, reason: "aggregate_ceiling", maxUsd });
      return { admitted: false, reason: "aggregate_ceiling", maxUsd };
    }
    append(dir, {
      type: "reserve",
      at: now(),
      run,
      path: entry.path,
      requestKey,
      attemptId,
      maxUsd,
      inputTokenCeiling: INPUT_TOKEN_CEILING,
      outputTokenCeiling: pathConf.outputTokens,
    });
    return { admitted: true, maxUsd, totals: totals(replay(dir)) };
  });
}

/**
 * Settles a reservation. `chargedUsd` must come from reported usage; when usage is
 * missing or unreliable the caller passes outcome "unresolved" and the full
 * reservation stays committed.
 */
export function settleRequest({ dir, requestKey, outcome, chargedUsd = null, detail = {} }) {
  return withLock(dir, () => {
    const state = replay(dir);
    if (state.corrupt !== null) throw new LedgerError("ledger_corrupt", { corrupt: state.corrupt });
    const entry = state.reservations.get(requestKey);
    if (!entry) throw new LedgerError("unknown_request_key", { requestKey });
    if (entry.state !== "reserved") throw new LedgerError("already_settled", { requestKey, state: entry.state });
    if (outcome === "settled" && !Number.isFinite(chargedUsd)) {
      throw new LedgerError("settled_without_charge", { requestKey });
    }
    append(dir, {
      type: "settle",
      at: now(),
      requestKey,
      outcome: outcome === "settled" ? "settled" : "unresolved",
      chargedUsd: outcome === "settled" ? usd(chargedUsd) : null,
      detail,
    });
    return totals(replay(dir));
  });
}

/** Pre-launch check used by the launcher: the run's full envelope must fit. */
export function reserveRun({ dir, run }) {
  const entry = declaredRun(run);
  const pathConf = PATHS[entry.path];
  const liability = runLiabilityUsd(entry.path);
  return withLock(dir, () => {
    const state = assertHealthy(dir);
    const summary = totals(state);
    if (state.runs.has(run) || state.requests[run]) {
      throw new LedgerError("run_already_started", { run, requests: state.requests[run] ?? 0 });
    }
    if (summary.committedUsd + liability > APPROVED_CEILING_USD + 1e-9) {
      append(dir, { type: "refuse", at: now(), run, reason: "aggregate_ceiling", liabilityUsd: liability });
      return { admitted: false, reason: "aggregate_ceiling", liabilityUsd: liability, totals: summary };
    }
    append(dir, {
      type: "run_reserved",
      at: now(),
      run,
      path: entry.path,
      liabilityUsd: liability,
      requests: pathConf.requests,
      inputTokenCeiling: INPUT_TOKEN_CEILING,
      outputTokenCeiling: pathConf.outputTokens,
      pricing: PRICING,
    });
    return { admitted: true, liabilityUsd: liability, totals: totals(replay(dir)) };
  });
}

/**
 * Settles a whole-run reservation against the proxy's charged totals. A run whose
 * proxy reported missing usage, or halted, is unresolved and keeps its liability.
 */
export function settleRun({ dir, run, outcome, chargedUsd = null, detail = {} }) {
  return withLock(dir, () => {
    const state = replay(dir);
    if (state.corrupt !== null) throw new LedgerError("ledger_corrupt", { corrupt: state.corrupt });
    const entry = state.runs.get(run);
    if (!entry) throw new LedgerError("unknown_run_reservation", { run });
    if (entry.state !== "reserved") throw new LedgerError("run_already_settled", { run, state: entry.state });
    if (outcome === "settled" && !Number.isFinite(chargedUsd)) {
      throw new LedgerError("settled_without_charge", { run });
    }
    append(dir, {
      type: "run_settle",
      at: now(),
      run,
      outcome: outcome === "settled" ? "settled" : "unresolved",
      chargedUsd: outcome === "settled" ? usd(chargedUsd) : null,
      detail,
    });
    return totals(replay(dir));
  });
}

export function readState(dir) {
  return { ...replay(dir), totals: totals(replay(dir)) };
}

/**
 * Releases a whole-run reservation for a run that provably never dispatched: the
 * proxy was not started or never admitted a request. This is the only way a run
 * reservation is given back; it requires written evidence, and it is refused once
 * the run has any request record, because then billing may have occurred.
 */
export function releaseRun({ dir, run, evidence }) {
  if (typeof evidence !== "string" || evidence.trim() === "") {
    throw new LedgerError("release_needs_evidence");
  }
  return withLock(dir, () => {
    const state = assertHealthy(dir);
    const entry = state.runs.get(run);
    if (!entry) throw new LedgerError("unknown_run_reservation", { run });
    if (entry.state !== "reserved") throw new LedgerError("run_already_settled", { run, state: entry.state });
    if (state.requests[run]) throw new LedgerError("run_may_have_billed", { run, requests: state.requests[run] });
    append(dir, { type: "run_release", at: now(), run, evidence });
    return totals(replay(dir));
  });
}

/** Explicit reconciliation: releases a reservation proven never to have left the proxy. */
export function reconcileNeverForwarded({ dir, requestKey, evidence }) {
  if (typeof evidence !== "string" || evidence.trim() === "") {
    throw new LedgerError("reconciliation_needs_evidence");
  }
  return withLock(dir, () => {
    const state = replay(dir);
    const entry = state.reservations.get(requestKey);
    if (!entry) throw new LedgerError("unknown_request_key", { requestKey });
    if (entry.state === "reserved") throw new LedgerError("still_reserved");
    append(dir, { type: "reconcile", at: now(), requestKey, release: true, evidence });
    return totals(replay(dir));
  });
}

function now() {
  return new Date().toISOString();
}

export function newRequestKey(run, seq) {
  return `${run}:${String(seq).padStart(3, "0")}:${crypto.randomBytes(3).toString("hex")}`;
}
