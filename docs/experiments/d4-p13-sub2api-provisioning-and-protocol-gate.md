# D4-P13 — authorized Sub2API provisioning, live protocol qualification and frozen comparison gate

**Status `D4_P13_READY — AUTHORIZED_PROVISIONING_REQUIRED`.**

P12 stopped at `D4_P12_PARTIAL — GATEWAY_READY; MODEL_COMPATIBILITY_BLOCKED`. P13 closes everything that can
be closed without privileged access and records the one action that remains: an authorized operator must fund the
existing research identity. No model was invented, no inference ran, no formal comparison exists.

---

## 1. Exact checkpoints

| Repository | Expected | Observed | State |
| --- | --- | --- | --- |
| `agent-teams-ai/task-verification` | `950d634` | `950d6346d4ee4a6d34017ebeba6a81fca39ae8f1` on `exp/d4-requirements-investigator` | clean tree, local = remote before this phase |
| `agent-teams-ai/open-code-review` | `f504f018…` | `f504f018ab842dc919ae3091650d4a924dc6f84c`, PR #15 `OPEN`, draft, `MERGEABLE` | unchanged, still Draft |
| `agent-teams-ai/sub2api-standalone` | `8f47de2ca` | `8f47de2ca2b7d1ab7e596188869c8521526dd241` on `main` | clean apart from a pre-existing staged deletion of `deploy/.env.example`, untouched |

The workspace checkout used for P13 evidence is the research clone at `950d634`, not the older M2 worktree at
`996cdcb`; the P12 checkpoint is unchanged.

## 2. Gateway ownership and authorization

The service on `127.0.0.1:8080` is the upstream release image, not the team fork:

- image `weishaw/sub2api:latest`, digest `sha256:2fae951d1050f0e0d4d62c1691af9ff919439201f3fec0b5ab7f4aefee83a8fa`;
- application version `0.2.26`, revision `9494105c7e350937a61bd78b3f913a5a10867f58`, built 2026-11-28;
- sidecars `postgres:18-alpine` and `redis:8-alpine`; volumes `deploy/data`, `deploy/postgres_data`, `deploy/redis_data`.

The gateway contains exactly what P12 described: one research key in group `Agent-teams-ai` (id `3`,
`rate_multiplier` `1.0000`, active), one active `openai`/`oauth` upstream account, one admin user (id `1`,
`active`, no TOTP), zero subscriptions, zero subscription plans, zero channel pricing rows, and a balance of `0`.

### Why provisioning cannot be performed here

The documented admin surface exists and is reachable, but no credential for it survives in this workspace:

- auto setup created the admin at `2026-12-01T06:12:55+0800` and logged only `Admin user created: admin-05a…@sub2api.local`; it printed **no** `Generated admin password` record, so a supplied password was used and the generator was never the source;
- an authenticated session then called `PUT /api/v1/user/password` at `2026-12-01T06:20:26+0800`, twenty-eight minutes later;
- both the deployment `deploy/.env` value and the frozen container `.Config.Env` value now return `401 invalid email or password`;
- the account exists, is active and has no TOTP, so the failure is the password, not the identity: the stored username matches the deployment value byte for byte.

Resetting the password, editing `users.balance` in SQL, inserting a subscription row, enabling `RUN_MODE=simple`,
or patching the balance gate are all outside authorization and were rejected. The `.env` value was never printed
and no credential was pasted into a transcript.

### The one action that unblocks P13

Any one of these, performed by the authorized operator:

1. **Admin UI** — `http://127.0.0.1:8080/admin/users` → user `1` → balance adjustment → a small finite credit (for example `1`), then save.
2. **Documented admin API** — `POST /api/v1/admin/users/1/balance` with an admin session and body `{"balance":1,"operation":"add","notes":"D4-P13 research budget"}`; the route is registered without a step-up challenge, and `operation` accepts `set`, `add` or `subtract`.
3. **Subscription instead of a credit** — `POST /api/v1/admin/subscriptions/assign`, only if the operator prefers a plan; none exists yet, so this also needs a plan record first.

A balance credit is the smallest adjustment. Verification after the change is a single call: `/v1/models` with
`D4_SUB2API_API_KEY` must stop answering `403 INSUFFICIENT_BALANCE`.

## 3. Deployment identity

The running binary is upstream `0.2.26`; the checkout that serves it is the fork's deploy directory at
`8f47de2ca`. That mixture is the real finding:

- the compose file passes **87** environment names; **55** of them do not appear as literals in the running binary, including fork-era gateway knobs (`GATEWAY_DISABLE_OPENAI_TRANSPORT_ERROR_COOLDOWN`, `GATEWAY_OPENAI_HTTP2_ENABLED`, `GATEWAY_SCHEDULING_OUTBOX_LAG_REBUILD_SECONDS`, `GATEWAY_FORCE_CODEX_CLI`). A literal miss is an upper bound, because dotted config keys can be mapped at runtime, but four of them were confirmed ignored by direct check;
- `RUN_MODE` and `SUB2API_IMAGES_MAIN_MODEL` **are** present in the running binary;
- the running binary itself exposes `/v1/responses`, `/openai/v1/responses`, `/v1/chat/completions`, `/v1/models` and `/v1/messages`, so the P12 transport path needs **no** fork-only endpoint;
- the schema was created by the upstream binary during auto setup; no fork migration has been applied.

**No migration was performed**, and none is needed to keep the experiment valid: the transport route the OCR
client speaks is served by the running build. A move to a fork-built image would be a separate change with a
backup, a reviewed migration, a rollback to `sha256:2fae951d…`, under-a-minute downtime and a full requalification
of the P12 suites plus the P13 probe. That decision belongs to the deployment owner.

## 4. Networking and credential handling

The P12 audit reported `0.0.0.0:8080`. P13 applied the smallest authorized change: `BIND_HOST=127.0.0.1` in the
local, untracked `deploy/.env`, then one compose recreate of the `sub2api` service. The published mapping is now
`127.0.0.1:8080 -> 8080/tcp`, the image digest is unchanged, `/health` returns `200`, the research key still
authenticates, and an unauthenticated `/v1/models` still returns `401`. No unrelated service was touched and every
volume was preserved. The tracked compose default is upstream's and was left alone; a durable change would be a
reviewed fork commit.

Credential isolation held: the research key lives only in a local file outside both repositories (a POSIX mode is not enforceable on this NTFS volume, so custody rests on the file never entering version control), `deploy/.env`
is ignored by `deploy/.gitignore`, no key was written into evidence, and no credential was passed to a child
process. Because the gateway database stores recoverable API-key material, its files and backups stay sensitive and
are never exported into the research repository. Rotation is recommended for the admin credential that changed
outside this workspace; the active research key should not be invalidated mid-experiment without coordinated access.

## 5. Provisioning verification

| Check | Result |
| --- | --- |
| gateway health | `200 {"status":"ok"}` |
| API authentication | passes with the research key; `401 API_KEY_REQUIRED` without it |
| absence of `INSUFFICIENT_BALANCE` | **fails** — `403 INSUFFICIENT_BALANCE` |
| intended group | `Agent-teams-ai` (id `3`), active, multiplier `1.0` |
| applicable quota or subscription | none: `user_subscriptions = 0`, `subscription_plans = 0` |
| routing to the intended upstream | unproven: no request reaches the account |

Inference was not sent, because the access and quota state is not legitimate yet.

## 6–7. Model discovery and protocol qualification

Blocked at discovery. `d4/p12/probe-gateway.mjs` re-ran against the hardened gateway and wrote
`d4/p13/evidence/gateway-probe.json`: `D1` fails with `403`, `D2`–`D9` are blocked, `model` is `null`, and no
identifier was invented. Nothing was executed against a real model, so model selection, reasoning, tool-call
identity, argument JSON, tool-result continuation, final decoding, incomplete-output handling, usage accounting and
error classification remain **unqualified**.

The probe's command-line contract was re-read rather than assumed: `--model <id>`, `--out <path>`, `--timeout-ms`.

## 8. Quota and cost semantics

The gateway charges an internal balance by token pricing multiplied by the group's `rate_multiplier` (`1.0` here)
through `BillingService.CalculateCost`, using the pricing catalogue the gateway fetched locally
(`deploy/data/model_pricing.json`). That is **gateway credit accounting, not a provider invoice**: provider-reported
tokens and monetary charges cannot be verified from inside this workspace, and no dollar figure is fabricated from
token counts. P13 spent **USD 0.00**, and the plan-side reservation and ceiling remain unchanged until a pair runs.

## 9–10. Frozen comparison

Not dispatched. Provisioning, protocol and native-integration gates did not pass, so the five matched pairs
(`P10-C-S1/P10-A-S1`, `P10-C-RG/P10-A-RG`, `P10-C-HG/P10-A-HG`, `P10-C-HO/P10-A-HO`, `P10-C-RO/P10-A-RO`) and
the two historical reproducibility runs stay *not executed*. `d4/p10/design-v2.json` is untouched, the four-line
treatment remains the only difference between arms, and no result, improvement, regression or unchanged verdict is
claimed. Prompt guidance, oracle behaviour, tasks and candidate revisions were not modified.

## 11. Verification

- `d4/p12/tests/p12.test.mjs` **7/7**; `synthetic/next-family/tests/proxy-path.test.mjs` **7/7**, `budget` **9/9**, `attempt` **6/6**;
- `proxy-limits`, `serialize` and `fixture` fail before reaching an assertion: the first two import a module from a workspace path that does not exist here (`.isolation-tmp/d12/sdk-src/...`), and `fixture` needs the missing `synthetic/next-family/repo`. They are pre-existing environment failures, recorded as **not re-verified**, not as passing;
- no source file changed, so no Go build, vet or gofmt step applies; the only deployment change was the local untracked `BIND_HOST` value.

## 12. Deliverables

1. Research `950d634`; OCR `f504f018…` (PR #15 Draft); fork `8f47de2ca`.
2. Running image `weishaw/sub2api:latest` `sha256:2fae951d…`, version `0.2.26`, revision `9494105c…`; the fork does not serve the port.
3. Provisioning state: blocked by a stale admin credential; the required operator action is one balance credit or a subscription for user `1` in group `3`.
4. Network binding hardened to `127.0.0.1:8080`; credentials isolated and unprinted.
5. Discovered model identifiers: **none** — discovery never returned a list.
6. Real tool-call compatibility: **not established**.
7. Selected protocol and model: **none selected**; `/v1/responses` is present in the running build but unqualified.
8. Quota semantics: token-based internal credits at multiplier `1.0`; provider billing unverified.
9. Experimental manifest: unchanged `d4/p10/design-v2.json`; ten principal plus two historical runs, all *not executed*.
10. CONTROL/AFTER outcomes: **none**.
11. Evidence: `d4/p13/evidence/gateway-probe.json`, `provisioning-state.json`, `deployment-identity.json`.
12. Cost: USD `0.00` spent; no correctness comparison exists, so no cost-benefit claim is made.
13. Regression: P12 `7/7`, proxy path `7/7`; other proxy suites not re-verified.
14. Outstanding blocker: authorized provisioning.
15. Recommendation for Iliya: apply one small balance credit to user `1` through `/admin/users`, then re-run the probe with a discovered model; do not reset credentials, do not switch images and keep PR #15 Draft.
