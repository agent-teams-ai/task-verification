# quota-service

A small multi-tenant admission service used to exercise quota policy end to end.
It is a normal Go program: it builds, starts, serves HTTP and keeps its state in
a JSON file. Nothing here depends on a review tool, a model or a network service.

## What it does

- `POST /v1/admit` with `Authorization: Bearer <api-key>` and a JSON body
  `{"tenant_id": "...", "resource": "..."}` asks for one unit of quota.
- The tenant registry (`tenants.json`) binds an API key to one tenant and carries
  that tenant's plan: resource, per-window limit, window length and whether the
  plan is closed.
- The ledger (`quota-state.json`) is the only component that decides whether a
  request fits. A granted request increments usage and persists it before the
  response is written, so a restart never forgets usage.
- A sweeper re-arms expired windows at startup and on a ticker.

Responses:

| Status | Body | Meaning |
|---|---|---|
| 200 | `{"admitted":true,"limit":2,"remaining":1,"window_end":"..."}` | one unit granted |
| 429 | `{"admitted":false,"reason":"quota_exhausted","remaining":0}` | the window's allowance is spent |
| 429 | `{"admitted":false,"reason":"tenant_closed"}` | the plan is terminated |
| 403 | `{"error":"unknown tenant or invalid api key"}` | the key does not belong to the named tenant |
| 401 | `{"error":"missing api key"}` | no bearer token |

## Run

```bash
go build ./...
go test ./...
go run ./cmd/quota-service -addr 127.0.0.1:8099 -state /tmp/quota-state.json -tenants tenants.json
```

Configuration is flags first, environment second:

| Flag | Environment | Default |
|---|---|---|
| `-addr` | `QUOTA_ADDR` | `127.0.0.1:8099` |
| `-state` | `QUOTA_STATE` | `quota-state.json` |
| `-tenants` | `QUOTA_TENANTS` | `tenants.json` |
| `-sweep` | — | `30s` |

`QUOTA_NOW` pins the service clock to an RFC3339 instant. It exists so an
operator can replay an expiry without waiting for a window to elapse; the service
prints `clock pinned to ...` when it is set.

```bash
curl -s -X POST localhost:8099/v1/admit \
  -H 'Authorization: Bearer key-acme' \
  -d '{"tenant_id":"acme","resource":"api"}'
```

## Layout

```
cmd/quota-service      entrypoint, flags, startup sweep, shutdown
internal/admission     HTTP endpoint, authentication, plan policy
internal/tenant        API-key to tenant registry
internal/ledger        persisted counters and the admission decision
internal/worker        background window rollover
internal/clock         wall clock or pinned instant
```
