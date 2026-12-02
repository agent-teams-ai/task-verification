#!/usr/bin/env node
// Appends the D4-P12 row and section to the living plan, preserving CRLF, and is
// idempotent: a second run changes nothing. It never touches earlier rows.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const PLAN = path.join(ROOT, "synthetic", "plans", "D4-ADAPTIVE-OCR-QUALIFICATION.md");

let text = fs.readFileSync(PLAN, "utf8");
if (text.includes("| P12 — Sub2API standalone gateway")) {
  process.stdout.write("plan already carries the P12 row; nothing written\n");
  process.exit(0);
}

const row = [
  "| P12 — Sub2API standalone gateway qualification | **Partial — `D4_P12_PARTIAL`; gateway ready, model compatibility blocked** |",
  "[P12 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p12-sub2api-gateway-qualification.md):",
  "the gateway is the running `weishaw/sub2api` image `sha256:2fae951d…` (upstream build, **not** the `agent-teams-ai/sub2api-standalone` fork at `8f47de2ca`), healthy on `127.0.0.1:8080` and reachable from this host.",
  "The group-scoped research key authenticates, but every inference route answers **403 `INSUFFICIENT_BALANCE`** because the user's gateway balance is `0` and no subscription exists; the deployment's `ADMIN_PASSWORD` is stale (`401 INVALID_CREDENTIALS`), so funding is an operator action, not a research step.",
  "The transport grew exactly one opt-in profile, `--gateway sub2api_standalone`: one byte-exact loopback origin (`http://127.0.0.1:8080/v1`), its own credential variable `D4_SUB2API_API_KEY` with no OpenRouter fallback, refusal to combine with `--allow-insecure-upstream`, and `gateway`/`inferenceMode` in the ledger.",
  "Offline qualification: P12 tests **7/7** (wrong port/prefix/host, http without a profile, combined escape hatch, unknown profile, missing credential, banner metadata, ledger marked `simulated`), P10 10/10, P3 ledger 17/17, mode 9/9, restart 11/11, proxy audit 20/20, proxy path 7/7.",
  "The new probe implements the mandatory tool-call round trip and **no model was invented**: discovery fails first, so D1 fails and D2–D9 are blocked. **Nothing spent**, no matched pair ran, PR #15 stays Draft. |",
].join(" ");

const lines = text.split("\r\n");
const anchor = lines.findIndex((l) => l.startsWith("| P11 — controlled live qualification"));
if (anchor === -1) throw new Error("P11 row not found; refusing to guess where P12 belongs");
lines.splice(anchor + 1, 0, row);

const section = [
  "",
  "## P12 — Sub2API standalone gateway qualification (2026-12-02)",
  "",
  "**Status `D4_P12_PARTIAL — GATEWAY_READY; MODEL_COMPATIBILITY_BLOCKED`.** The inference route was replaced in the transport layer; the model layer was never reachable, so no comparison exists.",
  "",
  "- **Checkpoints.** Research `5eef045` (local = `origin/exp/d4-requirements-investigator`); OCR PR #15 `OPEN`, draft, `MERGEABLE`, head `f504f018…`. Fork clone `8f47de2ca` clean apart from a pre-existing deleted `deploy/.env.example`.",
  "- **Gateway identity, recorded honestly.** The service is the upstream Docker image `weishaw/sub2api:latest`, `sha256:2fae951d…`, with `postgres:18-alpine`/`redis:8-alpine` sidecars. The fork is *not* what serves `:8080`; a live study against fork semantics would need an image built from `8f47de2ca`.",
  '- **Discovery.** `/health` → `200 {"status":"ok"}`; `/v1/models` → `401 API_KEY_REQUIRED` without a credential; the fork registers `POST /v1/responses`, `POST /v1/chat/completions` and `GET /v1/models`, so the Responses protocol the OCR client speaks is supported.',
  "- **Access gate.** With the group-scoped key, `/v1/models` → `403 INSUFFICIENT_BALANCE` (`users.balance = 0`, `user_subscriptions` empty, no `channels` rows, one `openai`/`oauth` account). Admin login with the deployment `.env` is `401 INVALID_CREDENTIALS`; the password is stale and resetting it is operator territory.",
  "- **Transport.** One opt-in proxy profile, one exact loopback origin, a separate credential variable, no insecure-upstream combination, and ledger fields `gateway`/`inferenceMode` so a simulated fixture can never be read as real inference.",
  "- **Probe.** `d4/p12/probe-gateway.mjs` performs model echo, reasoning, tool call, call id, argument JSON, tool-result continuation, decoding, incomplete signalling, usage and explicit error checks; it stopped at discovery and wrote `d4/p12/evidence/gateway-probe.json`.",
  "- **Budget.** USD 0.00 spent; the gateway exposes no channel pricing rows, so token and quota accounting must be reported separately from provider billing rather than converted into a dollar figure.",
  "- **Results.** None. Every run is *not executed*; no prompt-guidance claim, no keep/revert decision.",
  "- **Next.** Operator supplies an entitlement (balance > 0 or a subscription) for the `Agent-teams-ai` group, or an admin session; then `probe-gateway.mjs --model <discovered id>` must pass all of D1–D9 before any formal pair is dispatched.",
  "",
].join("\r\n");

fs.writeFileSync(PLAN, lines.join("\r\n") + section);
process.stdout.write("plan updated: P12 row inserted and section appended\n");
