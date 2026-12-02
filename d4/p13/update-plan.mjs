#!/usr/bin/env node
// Appends the D4-P13 row and section to the living plan, preserving CRLF, and is
// idempotent: a second run changes nothing. It never touches earlier rows.
import fs from 'node:fs';

const PLAN = 'D:/Project/_d4p1/tv/synthetic/plans/D4-ADAPTIVE-OCR-QUALIFICATION.md';

let text = fs.readFileSync(PLAN, 'utf8');
if (text.includes('| P13 — Authorized Sub2API provisioning gate')) {
  process.stdout.write('plan already carries the P13 row; nothing written\n');
  process.exit(0);
}

const row = [
  '| P13 — Authorized Sub2API provisioning gate | **Ready — `D4_P13_READY`; authorized provisioning required** |',
  '[P13 report](https://github.com/agent-teams-ai/task-verification/blob/exp/d4-requirements-investigator/docs/experiments/d4-p13-sub2api-provisioning-and-protocol-gate.md):',
  'checkpoints unchanged (research `950d634`, OCR `f504f018…` with PR #15 still Draft, fork `8f47de2ca`); the gateway is still the upstream `0.2.26` image `sha256:2fae951d…`, so 55 of the 87 compose environment names are absent as literals from its binary, while `/v1/responses`, `/v1/chat/completions`, `/v1/models` and `/v1/messages` are present.',
  'The **published port is now `127.0.0.1:8080`** after the smallest authorized binding change; `/health` is `200`, the research key authenticates and every inference route still answers **403 `INSUFFICIENT_BALANCE`**.',
  'The admin credential cannot be used: auto setup created the account without printing a generated password, and an authenticated session changed the password at `06:20`, so both the deployment `.env` value and the container frozen value are stale (`401`).',
  'Resetting it, editing `users.balance` in SQL, inserting a subscription, enabling `RUN_MODE=simple` or patching the balance gate were rejected; funding the research identity is an **operator action**.',
  'Probe `D1` fails and `D2`–`D9` are blocked with no invented model; **USD 0.00 spent**, no matched pair ran, no result exists, PR #15 stays Draft. |',
].join(' ');

const lines = text.split('\r\n');
const anchor = lines.findIndex((l) => l.startsWith('| P12 — Sub2API standalone gateway'));
if (anchor === -1) throw new Error('P12 row not found; refusing to guess where P13 belongs');
lines.splice(anchor + 1, 0, row);

const section = [
  '',
  '## P13 — Authorized Sub2API provisioning gate (2026-12-02)',
  '',
  '**Status `D4_P13_READY — AUTHORIZED_PROVISIONING_REQUIRED`.** The gateway is reachable and hardened to loopback, but the research identity has no entitlement, and the admin credential needed to grant it is not available here.',
  '',
  '- **Checkpoints.** Research `950d634`; OCR `f504f018…` with PR #15 `OPEN`, draft, `MERGEABLE`; fork `8f47de2ca`, clean apart from a pre-existing staged deletion of `deploy/.env.example`.',
  '- **Deployment identity.** The port is served by upstream `weishaw/sub2api:latest` `sha256:2fae951d…`, version `0.2.26`, revision `9494105c…`, not by the fork. The fork compose passes 87 environment names, 55 of which are absent as literals from the running binary; the running build already exposes `/v1/responses`, `/v1/chat/completions`, `/v1/models` and `/v1/messages`, so the P12 transport needs no fork-only endpoint and **no migration was performed**.',
  '- **Networking.** `BIND_HOST=127.0.0.1` in the local untracked `deploy/.env` plus one compose recreate moved the published mapping from `0.0.0.0:8080` to `127.0.0.1:8080`; the image digest is unchanged, `/health` is `200`, an unauthenticated `/v1/models` is `401`, and no unrelated service or volume was touched.',
  '- **Authorization.** The research key is valid and group-scoped (`Agent-teams-ai`, id `3`, multiplier `1.0`); the user balance is `0`, subscriptions `0`, plans `0`, and every inference route answers `403 INSUFFICIENT_BALANCE`.',
  '- **Why provisioning is stuck.** Auto setup created the admin at `06:12:55` without a generated-password record, and an authenticated session called `PUT /api/v1/user/password` at `06:20:26`; both the `.env` value and the container frozen value now fail with `401`. SQL balance edits, subscription inserts, a password reset, `RUN_MODE=simple` and gate patches are out of bounds.',
  '- **Operator action.** One small balance credit for user `1` through `/admin/users`, or `POST /api/v1/admin/users/1/balance` with body balance `1` and operation `add`, or an assigned subscription; then `/v1/models` must stop returning `403`.',
  '- **Protocol.** Probe `D1` fails and `D2`–`D9` are blocked; no model identifier was invented and no real tool-call round trip exists.',
  '- **Budget and results.** USD `0.00` spent; no matched pair dispatched, every run *not executed*, no prompt-guidance claim and no keep/revert decision. Cost is token-based internal credit at multiplier `1.0`; provider billing stays unverified.',
  '- **Verification.** P12 `7/7`, proxy path `7/7`, budget `9/9`, attempt `6/6`; `proxy-limits`, `serialize` and `fixture` fail on a pre-existing missing-workspace import and are recorded as not re-verified, not as passing. No source file changed.',
  '',
].join('\r\n');

fs.writeFileSync(PLAN, lines.join('\r\n') + section);
process.stdout.write('plan updated: P13 row inserted and section appended\n');
