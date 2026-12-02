# Direction B — Sub2API handoff

**Status: `DIRECTION_B_PARTIAL — MODEL_OR_QUOTA_UNAVAILABLE`**

The offline pilot is published at `564b7234c23fd2fd439f67daf71691f9a8b04d92`
on `exp/synthetic-live-pilot-01`; the frozen hashes verify 23/23. The active
local Sub2API endpoint was found at `http://127.0.0.1:8080/v1` (Docker
`sub2api`, `weishaw/sub2api:0.2.26`, image digest `sha256:2fae…a8fa`). The
existing OpenCode provider `Sub2API` supplies the key and names the model
`gpt-6.1-terra`.

**Blocker.** The key authenticates, but the account is unfunded. `GET /v1/models`
returns **403 `INSUFFICIENT_BALANCE`** before model selection. One authenticated
non-inference probe was made; zero inference requests, zero tokens and no
settled cost. The exact balance was not read. No balance, subscription, admin or
database record was changed. The older `c19r1-sub2api` deployment at 18081 and
all other providers were left untouched.

**Why no live comparison.** `/v1/responses`, JSON-schema output, reasoning
settings, usage reporting and error mapping are unverified on this gateway. The
frozen launcher also needs more than a base URL/key swap: its proxy refuses
plain HTTP unless explicitly allowed, pins `openai/gpt-6.1-terra`, expects an
observed OpenRouter/OpenAI identity, and uses OpenRouter USD pricing. A small
provider-neutral adapter is documented in `sub2api/provider-amendment.json` but
is not applied because it could not be tested against a real Sub2API response.

**Next step.** Fund/top up the account or provide a funded Sub2API key through
the approved local secret path. Then run a minimal `/v1/responses` probe and the
two frozen arms with the same `gpt-6.1-terra` model and settings. Do not top up
by modifying balance records, do not use the older deployment, and do not
substitute OpenRouter or another provider.

**Decision.** No accuracy, improvement or adoption claim. The check-evidence
question remains open. D4 is unchanged; OCR PR #15 is unmerged; no production
deployment.

Report: `synthetic/runs/d12-direction-b/REPORT-direction-b-sub2api.md`.
