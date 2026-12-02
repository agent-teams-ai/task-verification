# D4-P12 — Sub2API standalone gateway integration and controlled live evaluation

**Status `D4_P12_PARTIAL — GATEWAY_READY; MODEL_COMPATIBILITY_BLOCKED`.**

The inference route has been replaced in the transport layer without weakening the
D4 controls. The model layer was never reachable: the gateway authenticates the
research key and then refuses every inference route on balance. Nothing was spent,
no matched pair ran, and no comparison is claimed.

---

## 1. Checkpoints verified before any change

| Item | Expected | Actual |
|---|---|---|
| Research branch head | `5eef045` | `5eef045cc35c3227c398664db13d0def66cfffca`, local = `origin/exp/d4-requirements-investigator`, clean tree |
| OCR PR #15 | open, draft, head `f504f018…` | `OPEN`, `isDraft: true`, `MERGEABLE`, head `f504f018ab842dc919ae3091650d4a924dc6f84c` — untouched |
| Sub2API fork | `agent-teams-ai/sub2api-standalone` | clone at `8f47de2ca2b7d1ab7e596188869c8521526dd241`, local = `origin/HEAD` |
| Frozen design | `d4/p10/design-v2.json` | unedited; five matched pairs, ten principal runs, two historical, four deferred |

The fork clone carries one pre-existing local deletion (`deploy/.env.example`) that
predates this phase. It was left alone; nothing in the fork repository was
modified.

---

## 2. Gateway identity — the running service is not the fork

Recorded from the running container, not from documentation:

| Fact | Value |
|---|---|
| Container | `sub2api` (compose project `deploy`, `docker-compose.local.yml`) |
| Image | `weishaw/sub2api:latest` → `sha256:2fae951d1050f0e0d4d62c1691af9ff919439201f3fec0b5ab7f4aefee83a8fa` |
| Upstream revision (image label) | `9494105c7e350937a61bd78b3f913a5a10867f58`, version `0.2.26`, source `github.com/Wei-Shaw/sub2api` |
| Started | `2026-12-02T07:08:20Z`, restart policy `unless-stopped` |
| Dependencies | `postgres:18-alpine` (PostgreSQL 18.7), `redis:8-alpine` |
| Persistence | bind mount `D:\Project\sub2api-standalone\deploy\data` → `/app/data` |
| Binding | `0.0.0.0:8080` → `8080/tcp` |

**Divergence, stated plainly.** The brief names the fork
`agent-teams-ai/sub2api-standalone`; the process actually serving
`127.0.0.1:8080` is the upstream `Wei-Shaw/sub2api` image at `9494105c`. The fork
at `8f47de2ca` is a descendant repository and is what would have to be built and
served for a study of fork semantics. Replacing a running service with its own
data volume was not done: it is disruptive and it is not mine to swap.

Protocol support was read from the fork source rather than assumed: the gateway
registers `GET /v1/models`, `POST /v1/responses` (plus subpath guard),
`POST /v1/chat/completions` and the `/v1/messages` family
(`backend/internal/server/routes/gateway.go`). The Responses protocol the OCR
client already speaks is therefore a supported surface, which is why no Chat
Completions adapter was written.

## 3. Health, address and authentication

| Probe | Observed |
|---|---|
| `GET http://127.0.0.1:8080/health` | `200 {"status":"ok"}` |
| `GET /v1/models` without a credential | `401 {"code":"API_KEY_REQUIRED"}` |
| `GET /v1/models` with the research key | `403 {"code":"INSUFFICIENT_BALANCE","message":"Insufficient account balance"}` |
| UI routes (`/version`, `/ready`, `/openapi.json`) | SPA fallback (`200 text/html`), i.e. not machine endpoints |

Verified local address: **`http://127.0.0.1:8080/v1`** (loopback from this host;
the launcher and the gateway run on the same Windows host).

## 4. The access gate

The gateway holds exactly one user, one key and one upstream:

- `users`: id 1, `admin-05a672c94e1f@sub2api.local`, role `admin`, `balance = 0.00000000`, `totp_enabled = false`.
- `api_keys`: id 1, name `Agent-teams-ai`, `group_id = 3` (`Agent-teams-ai`, platform `openai`), status `active`, no IP list, no expiry, key quota `0`.
- `accounts`: id 1, `Agent-teams-ai`, platform `openai`, type `oauth` (a ChatGPT/Codex OAuth upstream), status `active`.
- `user_subscriptions`: empty. `channels`: empty. `channel_model_pricing`: empty.

The refusal is in `backend/internal/server/middleware/api_key_auth.go`:
non-subscription mode falls back to `apiKeyBalanceBelowAuthThreshold`, which is
`balance <= 0`. Zero balance therefore refuses *all* inference routes, including
model discovery, before any model is selected or billed.

There is no supported way to satisfy that gate without an entitlement, and the
administrator path is closed to this session: `POST /api/v1/auth/login` with the
deployment's own `ADMIN_EMAIL`/`ADMIN_PASSWORD` returns
`401 INVALID_CREDENTIALS` (the email matches the user row exactly, so the stored
password is stale). Resetting an operator's admin password, or writing balance
into the gateway's ledger through SQL, would be forging the operator's authority
rather than provisioning research infrastructure, so neither was done and no
substitute credential was obtained.

## 5. Credential handling

- The group-scoped key was moved out of the database into
  `D:/Project/_d4p1/d4-p12/secrets/gateway.env` (directory `700`, file `600`),
  outside both repositories, and is exposed to launchers only as
  `D4_SUB2API_API_KEY`.
- It is never printed, never placed in a prompt, never written to an evidence
  artifact, and never forwarded to a native OCR child: the launcher already
  deletes provider keys from the child environment, and the proxy never records
  request headers.
- The proxy has no fallback path from the gateway variable to
  `OPENROUTER_API_KEY`; a gateway run with only an OpenRouter key present refuses
  to start, which is asserted by a test.

## 6. Transport change (one opt-in profile)

`synthetic/tooling/openrouter-bounded-proxy.mjs` gained exactly one profile and
one pair of ledger fields; every historical behaviour is unchanged when the flag
is absent.

- `--gateway sub2api_standalone` permits **one byte-exact origin**,
  `http://127.0.0.1:8080/v1`. Any other port, host, scheme or missing `/v1`
  prefix is refused at startup, so the profile is an allowlist and not an http
  escape hatch.
- It refuses to combine with `--allow-insecure-upstream`, so the fake-upstream
  switch can never be used to reach the gateway and the profile can never be
  used to reach an arbitrary host.
- Its credential is read only from `D4_SUB2API_API_KEY`; the startup error names
  the variable, never a value.
- Ledger records now carry `gateway: {type, location, origin}` and
  `inferenceMode: simulated | real`, so an offline fixture cannot later be read
  as real inference and a real gateway run is labelled
  `inference_mode: real`, `gateway_type: sub2api_standalone`,
  `gateway_location: loopback`.

No second launcher and no second inference loop were created, and the frozen
`d4/p10/design-v2.json` and its receipts were not edited.

## 7. Qualification results

Offline, deterministic, no network:

| Suite | Result |
|---|---|
| `d4/p12/tests/p12.test.mjs` (new) | **7/7 pass** |
| `d4/p10/tests/p10.test.mjs` | 10/10 pass |
| `d4/p3/tests/ledger.test.mjs` | 17/17 pass |
| `d4/p3/tests/mode.test.mjs` | 9/9 pass |
| `d4/p3/tests/proxy-restart.test.mjs` | 11/11 pass |
| `synthetic/tooling/proxy-audit.test.mjs` | 20/20 pass |
| `synthetic/next-family/tests/proxy-path.test.mjs` | 7/7 pass |
| `synthetic/next-family/tests/proxy-limits.test.mjs` | **fails before and after this change**: it imports `.../_d4p1/agent-teams-ai-task-verification-m2/.isolation-tmp/d12/sdk-src/packages/account-gateway/dist/llm/index.js`, and that sibling workspace does not exist. Pre-existing, unrelated. |

The new tests cover: five wrong origins refused, the escape-hatch combination
refused, an unknown profile refused, plain http still refused without a profile,
a gateway run refusing an OpenRouter-only credential, a started gateway run
reporting `gateway=sub2api_standalone@loopback` and `inference-mode=real` with
the credential absent from the banner, an offline ledger entry marked
`simulated`, and the probe refusing three non-authorized origins.

Live, against the real gateway (`d4/p12/probe-gateway.mjs`):

| Check | Question | Verdict |
|---|---|---|
| D1 | model discovery returns documented ids | **fail** — `403 INSUFFICIENT_BALANCE` |
| D2 | reasoning configuration accepted | blocked |
| D3 | tool call returned with an identifier | blocked |
| D4 | tool-call arguments valid JSON | blocked |
| D5 | tool-result continuation completes | blocked |
| D6 | final response decodes to text | blocked |
| D7 | incomplete output signalled | blocked |
| D8 | token accounting usable | blocked |
| D9 | unknown model refused explicitly | blocked |

Evidence: `d4/p12/evidence/gateway-probe.json`
(`outcome: blocked_gateway_refused_credential`).

### Capability matrix (PART D4)

| Capability | Required | Observed |
|---|---|---|
| Authentication | Yes | **Measured** — key accepted, then refused on entitlement |
| Model discovery | Yes | **Blocked** — 403 before the model list |
| Responses API | Preferred | **Not measured** — route exists in source, never served a request |
| Tool calls | Required | **Blocked** |
| Tool continuation | Required | **Blocked** |
| Structured final output | Required | **Blocked** |
| Context capacity | Sufficient for frozen runs | **Unknown** — no model identified |
| Reasoning configuration | Consistent across arms | **Blocked** |
| Usage reporting | Preferred | **Blocked** |
| Error handling | Required | **Blocked** |

No capability is reported as PASS: none of the required paths completed.

## 8. Security findings

1. **The gateway is published on `0.0.0.0:8080`.** Only the API-key check protects
   it; it is reachable from the local network, not just loopback. The deployment
   supports `BIND_HOST` (`deploy/.env` sets `0.0.0.0`); binding `127.0.0.1` is the
   safer default and is the operator's change to make.
2. **The deployed image stores the full API key in `api_keys.key`** (67 chars,
   `sk-` + 64 hex). The repository's own admin-key documentation describes
   digest-only storage, so this build's key table should be treated as
   credential-bearing: database dumps, backups and `deploy/data` are secrets.
3. **The admin password in `deploy/.env` is stale**, which is why no admin session
   could be opened. It is also a reminder that the credential lives in a plaintext
   file next to the data volume.
4. The research key found in that table was moved to a mode-600 file outside both
   repositories; it was not rotated, because rotation needs the admin session that
   is unavailable.

## 9. Budget

USD 0.00 spent. No request reached an upstream model: the only billable-path
attempts were the two refusals above, which the gateway rejects before dispatch.

Because `channel_model_pricing` is empty and the upstream is a flat-rate OAuth
account, the gateway exposes no per-model price that could be converted into a
provider-side dollar bound. The P10 reservation arithmetic (USD 0.029833 per
request at list price) remains the research-side bound only; the P12 report would
have to carry **tokens, requests and gateway quota** as the measured quantities
and must not present them as comparable provider charges.

## 10. Formal run matrix

| Phase | Runs | Status |
|---|---|---|
| Principal (5 matched pairs) | `P10-C-S1/A-S1`, `C-RG/A-RG`, `C-HG/A-HG`, `C-HO/A-HO`, `C-RO/A-RO` | **not executed** |
| Historical reproducibility | `P10-B-RG`, `P10-B-RO` | **not executed** |
| Deferred fixtures | `P10-C-S2/A-S2`, `P10-C-S3/A-S3` | **not executed** |

No arm, binary, task digest or oracle is changed by this phase. CONTROL and AFTER
remain `eb8d6686` / `9e25774e` trees with binaries `1dfa44de…` / `358400b8…`.

## 11. Why this status

- `D4_P12_COMPLETE` requires real inference and a valid CONTROL/AFTER comparison;
  no model answered a request.
- `D4_P12_BLOCKED — LOCAL_GATEWAY_UNAVAILABLE` is false: the gateway is installed,
  healthy and reachable.
- `D4_P12_BLOCKED — AUTHORIZED_GATEWAY_KEY_MISSING` is false: the key exists and
  authenticates; the entitlement behind it is what is missing.
- `D4_P12_PARTIAL — GATEWAY_READY; MODEL_COMPATIBILITY_BLOCKED` is exactly what
  was observed: the gateway is ready, and model compatibility could not be
  established.

## 12. Exact operator actions to unblock

1. Give the research user an entitlement: credit `users.balance` for user 1 above
   zero, or assign an active `user_subscriptions` row for group 3
   (`Agent-teams-ai`). A balance of USD 2–10 of gateway credit covers the whole
   matrix at list-price arithmetic.
2. Or hand over an admin session (current admin password) and the operator decides
   the credit themselves; the session is then used only to set that entitlement.
3. Optional, for fork-faithful semantics: build and serve
   `agent-teams-ai/sub2api-standalone` at `8f47de2ca` instead of upstream
   `0.2.26`, so the study runs against the repository the brief names.
4. Optional hardening: set `BIND_HOST=127.0.0.1` and rotate the gateway key once an
   admin session exists.

After (1) or (2):

```
set -a; . /d/Project/_d4p1/d4-p12/secrets/gateway.env; set +a
node d4/p12/probe-gateway.mjs            # discovery; then rerun with --model <id>
```

All of D1–D9 must pass before the first formal pair is dispatched; a model may not
be chosen by name, only from the gateway's own list, and both arms must then use
that same id, endpoint, reasoning effort, envelope and rubric.

## 13. Limitations

- No model, no token accounting, no latency, no gateway quota figure exists;
  nothing here is model-quality evidence.
- The probe has never completed a tool-call round trip; its protocol assumptions
  for `/v1/responses` come from the OpenAI Responses schema the OCR client already
  uses plus the fork's route registration, not from a served response.
- The running binary is upstream `0.2.26`, not the fork; a later live study must
  record which of the two answered each request.
- A balance gate hides routing failures: if the upstream OAuth account is itself
  unusable, that will only surface after the entitlement exists.
