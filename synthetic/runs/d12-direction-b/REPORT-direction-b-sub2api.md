# Direction B — Sub2API live attempt

**Status: `DIRECTION_B_PARTIAL — MODEL_OR_QUOTA_UNAVAILABLE`**

This is a new, clearly versioned supplement to
`REPORT-direction-b.md`. The historical OpenRouter-blocked report, the frozen
bundles, the check evidence, the oracle and the original freeze manifest are
unchanged. No live BEFORE/AFTER inference was executed: the active local
Sub2API credential authenticates, but the gateway's account-balance gate returns
`403 INSUFFICIENT_BALANCE` before model selection.

| | |
| --- | --- |
| Research base | `2210213bf52a5c8f16fa89c1a60c5577b71b79b9` |
| Published pilot commit | `564b7234c23fd2fd439f67daf71691f9a8b04d92` |
| Remote baseline at pilot publication | `564b7234c23fd2fd439f67daf71691f9a8b04d92` |
| Candidate A head | `23864e3c877f2b34bbbdd90c4527ef46eb19cbd9` |
| Base | `ce99b0d65d645124413a746ecb137b5497aad80f` |
| Fixture tree | `aa4af8c4b01304cd1efac0917a0e9cca56374108` |
| Sub2API endpoint | `http://127.0.0.1:8080/v1` (same host, loopback) |
| Gateway | `sub2api` container, `weishaw/sub2api:0.2.26` |
| Selected model | `gpt-6.1-terra` (from the existing OpenCode provider; availability unverified) |
| Probe | authenticated `GET /v1/models` → **403 `INSUFFICIENT_BALANCE`** |
| Formal inference requests | **0** |
| Live verdicts / tokens / settled cost | none / none / none |

---

## 1. Synchronization and publication

Before the provider attempt the pilot commit was verified and published:

- Local HEAD `564b7234c23fd2fd439f67daf71691f9a8b04d92`, parent
  `2210213bf52a5c8f16fa89c1a60c5577b71b79b9`.
- The commit contains 28 research files: the Direction B run, its plan and the
  non-decision D4 Appendix C. It does **not** contain the pre-existing untracked
  `synthetic/next-family/runs/D3-MAINTAINER-DECISION-PACKAGE.md`.
- `git push origin HEAD:exp/synthetic-live-pilot-01` succeeded; the remote branch
  then pointed to `564b723`. This supplement is the next commit on the same
  branch.
- At the time of publication, the working tree contained only the pre-existing
  untracked D3 package; the Sub2API supplement is the only new change in this
  follow-up.

The frozen pilot was verified without rewriting it:

| Check | Result |
| --- | --- |
| Frozen hashes in `FREEZE.json` | **23 checked, 0 failed** |
| BEFORE bundle text | `3a000781…de2109` |
| AFTER bundle text | `dea7cf99…ec59e` |
| Check result | `3d77a4ac…8cdbb` |
| Oracle | `02097224…0d1b5` |
| Prompt instructions / schema | `4da69fbd…9bf8` / `3bc266b8…95b` |
| `FREEZE.json` | `9df07ef9…4f6f` |
| New evidence tests | **14/14 pass** |
| Existing proxy/budget/attempt tests | **22/22 pass** |

The historical `REPORT-direction-b.md`, `HANDOFF-direction-b.md`,
`pilot.json`, `FREEZE.json`, `bundles/`, `checks/` and `oracle/` were not
modified.

---

## 2. Working endpoint located

The active OpenCode configuration contains a provider named `Sub2API`:

- configured base URL: `http://localhost:8080/v1`
- model list includes `gpt-6.1-terra`
- a credential is present; its value was never printed or committed

The endpoint is the **local Docker deployment**, not the older
`c19r1-sub2api` installation:

| Field | Active deployment |
| --- | --- |
| Container | `sub2api` |
| Image | `weishaw/sub2api:latest` |
| Version | `0.2.26` |
| Revision | `9494105c7e350937a61bd78b3f913a5a10867f58` |
| Image digest | `sha256:2fae951d1050f0e0d4d62c1691af9ff919439201f3fec0b5ab7f4aefee83a8fa` |
| Port | `127.0.0.1:8080->8080/tcp` |
| Health | `200 {"status":"ok"}` |
| Host | the same Windows host as this research harness |

The older `c19r1-sub2api` at `127.0.0.1:18081` is a separate deployment. It was
probed only for identity distinction and was **not used**. No Sub2API server,
database, administrator credential or balance record was modified.

Because the endpoint is loopback on the same machine, no credential left the
local machine; the only transport was loopback HTTP. There is no cross-laptop
or plaintext-WAN route to secure.

---

## 3. Authentication and quota probe

A minimal non-inference probe was run against the active endpoint:

| Probe | Result |
| --- | --- |
| `GET /v1/models` without a key | `401 API_KEY_REQUIRED` |
| `GET /v1/models` with the existing OpenCode key | **`403 INSUFFICIENT_BALANCE`**, 1.184 s |
| Response body | `{"code":"INSUFFICIENT_BALANCE","message":"Insufficient account balance"}` |
| Authenticated requests | 1 |
| Inference requests | **0** |
| Model list | not returned |
| Tokens / usage | none |
| Settled cost | not available; no billable inference was admitted |

The key is valid: the request passed authentication and reached the billing
gate. The gate is the non-subscription branch of the API-key middleware:

```go
if subscription != nil {
    // subscription limit checks
} else {
    if apiKeyBalanceBelowAuthThreshold(apiKey.User.Balance, cfg) {
        AbortWithError(c, 403, "INSUFFICIENT_BALANCE", "Insufficient account balance")
        return
    }
}
```

The exact balance was not read. The observed fact is that it is below the
gateway's authentication threshold. The probe receipt is
`sub2api/probe.json`, SHA-256
`44a06604e0505a6b03132910041115064a093d8c1c18a0562e3b8846881146fa`.

No funded Sub2API key was found in the approved OpenCode configuration. The
mission forbids modifying internal balance or subscription records, so no
top-up, balance adjustment, key creation or admin action was attempted. The
older `c19r1-sub2api` deployment and unrelated providers were not substituted.

---

## 4. Why no formal BEFORE/AFTER call was made

The gateway refuses the authenticated model-list request before it can select a
model. A formal `/v1/responses` call would hit the same account gate. Running it
would produce no model output and would not be a live comparison.

Consequently:

- Sub2API protocol compatibility is **unverified**: no response has tested
  `/v1/responses`, JSON-schema output, reasoning settings, usage reporting,
  incomplete-response handling or error mapping.
- Model availability is **unverified**: `gpt-6.1-terra` is named in the existing
  OpenCode provider, but the gateway did not return a model list.
- The frozen oracle was not consulted; there are no raw model outputs to score.
- The check-evidence question remains exactly where the offline pilot left it.

The historical OpenRouter block was “no credential.” This attempt has a valid
credential and a different blocker: **no account quota**. Both records are
preserved; neither is represented as a model result.

---

## 5. Provider configuration assessment

Changing only the base URL and API key is **not sufficient** for the frozen
launcher:

1. `assess.mjs` reads `OPENROUTER_API_KEY` and `OPENROUTER_BASE_URL`; it has no
   explicit provider selection or separate credential lanes.
2. The bounded proxy refuses a non-HTTPS upstream unless
   `--allow-insecure-upstream` is passed; the frozen launcher does not pass it.
3. The proxy pins the request model to `openai/gpt-6.1-terra`; the Sub2API
   provider model is `gpt-6.1-terra`.
4. The proxy requires an observed model and allows only `OpenRouter` or
   `OpenAI` as the observed provider; Sub2API's response identity has not been
   verified.
5. The proxy's accounting is USD-denominated against the OpenRouter price
   sheet; Sub2API exposes account balance/quota instead.

The proposed amendment is deliberately confined to the existing provider/SDK
transport boundary:

- `D12_INFERENCE_PROVIDER` — explicit `sub2api` or `openrouter`; no fallback.
- `D12_INFERENCE_BASE_URL` — the selected origin.
- `D12_INFERENCE_API_KEY_FILE` — a proxy-only secret; the assessment child does
  not read it.
- `D12_INFERENCE_MODEL` — `gpt-6.1-terra` for both arms.
- A loopback-only HTTP allowance, model alias mapping, observed-model
  verification and a separate request/token quota ledger.

No prompt, schema, bundle, oracle or assessment-loop change is required. The
adapter is **not applied** in this commit: with the gateway blocking before
model selection, it could not be verified against a real Sub2API response, and
shipping an untested provider adapter would not be evidence. The machine-readable
record is `sub2api/provider-amendment.json`, SHA-256
`920158ef2f414c09444ef477d5e76315441900584606bdfeea958ef2191f5d7f`.

If the amendment is applied later, the frozen **bundle text** hashes stay the
same. The serialized request body must be remeasured because the model ID
changes from `openai/gpt-6.1-terra` to `gpt-6.1-terra`; the historical body
hashes in `FREEZE.json` are OpenRouter-shaped and are not reused for a Sub2API
dispatch. Both arms must use the same new model and settings.

---

## 6. Frozen scientific variable

The experiment remains:

- **BEFORE:** the mechanical source bundle without executable check evidence.
- **AFTER:** the same bundle plus the repository's actual check execution record.

The only intended intervention is still the check-evidence block. The frozen
task, requirements, Candidate A, base/head, changed files, unchanged context,
prompt, schema, check evidence and oracle are unchanged. The Sub2API study would
change only the provider route and the model identifier, equally in both arms.

No live output exists, so no requirement verdict, no unsupported satisfaction,
no missing-functionality detection and no check-interpretation observation is
reported.

---

## 7. Metrics

| Metric | Value |
| --- | --- |
| Authenticated non-inference probes | 1 |
| Formal inference requests | **0** |
| BEFORE / AFTER dispatched | no / no |
| Input / output tokens | not reported |
| Gateway credit consumption | not observable; no inference admitted |
| Settled provider cost | not available; no billable inference |
| Probe latency | 1,184 ms |
| Gateway health | 200 |
| Frozen hash checks | 23/23 pass |
| New evidence tests | 14/14 pass |
| Existing bounded tests | 22/22 pass |

No zero-cost claim is made. The probe did not generate tokens; the gateway's
balance gate may still have logged a non-billable request. The gateway's
internal ledger was not read or modified.

---

## 8. Decision and next action

**`DIRECTION_B_PARTIAL — MODEL_OR_QUOTA_UNAVAILABLE`**

- Do not score, adopt or reject the assessment mechanism on this attempt.
- The exact blocker is the active Sub2API account balance, not authentication,
  networking or model selection.
- To proceed, an authorized operator must fund/top up the account or provide a
  funded Sub2API key through the approved local secret path. Do not paste a key
  into chat and do not modify balance or subscription records to create quota.
- After funding, run a minimal `/v1/responses` compatibility probe first, then
  the frozen two-arm comparison with the separately frozen provider amendment.
  The live gate must verify the model list, JSON-schema behavior, reasoning
  settings, usage reporting and incomplete-response handling before the formal
  calls.
- Do not substitute `c19r1-sub2api`, OpenRouter, or another provider.
- No production integration, OCR change, PR merge or deployment is authorized
  by this supplement. The D4 architecture decision is unchanged.

A `DIRECTION_B_COMPLETE — SUB2API_LIVE_BEFORE_AFTER_EVALUATED` status requires
real BEFORE and AFTER inference, frozen raw outputs, and independent oracle
scoring. None of those exist here.

---

## 9. Evidence references

| Artifact | Path | SHA-256 |
| --- | --- | --- |
| Frozen pilot manifest | `synthetic/runs/d12-direction-b/FREEZE.json` | `9df07ef9…4f6f` |
| Sub2API probe receipt | `synthetic/runs/d12-direction-b/sub2api/probe.json` | `44a06604…46fa` |
| Provider amendment | `synthetic/runs/d12-direction-b/sub2api/provider-amendment.json` | `920158ef…5d7f` |
| BEFORE bundle | `synthetic/runs/d12-direction-b/bundles/before.txt` | `3a000781…de2109` |
| AFTER bundle | `synthetic/runs/d12-direction-b/bundles/after.txt` | `dea7cf99…ec59e` |
| Check result | `synthetic/runs/d12-direction-b/checks/check-result.json` | `3d77a4ac…8cdbb` |
| Oracle | `synthetic/runs/d12-direction-b/oracle/oracle.json` | `02097224…0d1b5` |
| Historical offline report | `synthetic/runs/d12-direction-b/REPORT-direction-b.md` | unchanged |
| Historical handoff | `synthetic/runs/d12-direction-b/HANDOFF-direction-b.md` | unchanged |

---

## 10. Limitations

- No Sub2API inference was executed; no model output, verdict, inference token
  count, inference latency or settled cost exists.
- `/v1/models` was blocked, so actual model availability is unverified even
  though the OpenCode provider lists `gpt-6.1-terra`.
- `/v1/responses`, JSON-schema, reasoning, usage and error semantics are
  unverified on this gateway.
- Only the one OpenCode Sub2API key was available; the exact account balance and
  any other keys were not inspected.
- The gateway's internal quota/usage ledger was not read; the 403 is the only
  quota evidence.
- The provider amendment is a design record, not applied code.
- One fixture family, one PR and one correlated case remain the scope; the
  prior 9/9 is still not an accuracy sample.
