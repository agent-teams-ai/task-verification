# TV-R86A provider decision checkpoint

**2026-12-28. Outcome: `TV_R86A_PROVIDER_DECISION_REQUIRED`.**
This is a documentation-only checkpoint, not adapter or semantic qualification.
No inference endpoint (including localhost) was contacted. Official documentation
was read without provider authentication. Web search was unavailable (HTTP 402);
direct retrieval of the official sources below succeeded.

## Candidate comparison

| Candidate | Structured output and parsing | Identity, usage and billing | Limits, errors and privacy |
| --- | --- | --- | --- |
| User-selected SubAPI service | NOT AVAILABLE: no authoritative service protocol documentation supplied or identified. `/v1` alone does not establish Chat Completions versus Responses support, strict schema support or tool-call semantics. | Four user-supplied aliases, not verified immutable deployments. Usage schema, billing organization, published service pricing and authoritative actual-cost source NOT AVAILABLE. | Timeout, rate limits, retries, upstream region and retention NOT AVAILABLE. Loopback transport does not establish local inference or no downstream billing. `store:false` is a requested setting, not retention evidence. |
| Direct OpenAI API (comparison only, not selected) | JSON Schema structured outputs plus function tools; refusal and incomplete responses require separate handling. Application must still validate criterion identity and snapshot citations. | Official pricing lists `gpt-6.1-terra`, `gpt-6.2-sol`, `gpt-6.1-sol`, `gpt-6-sol`. This does not verify how SubAPI routes these aliases. Reported tokens support estimates; account billing records are needed for actual cost, including service tier/caching and EUR conversion. | Organization/project/model rate limits; SDK retry defaults must be disabled for an adapter-owned policy. Regional endpoints have eligibility/model constraints. `store:false` does not remove default abuse-monitoring retention. |
| Direct Anthropic Claude API (comparison only, not selected) | Structured JSON output and strict tools; check stop reasons, length constraints and application-level evidence. | Official docs list model IDs such as `claude-sonnet-4-6`; published per-token USD prices are estimates, not this account's bill. Input/output/cache usage and billing records must be reconciled. | HTTP authentication/rate-limit/server/timeout errors; SDK defaults retry, so explicit control is needed. First-party default is global with residency options; retention varies by model and arrangement. Structured schema caching has its own retention. |

Only the selected SubAPI route is in implementation scope. Direct-provider
capabilities, prices and policies must NOT be attributed to that intermediary.

## Conditional recommendation and missing decision

Recommend keeping **SubAPI as the first integration target**, conditional on an
authoritative versioned protocol and deployment description. Provisionally
propose `gpt-6.1-terra` as the first alias from the supplied list (not a fallback
or runtime selection): it has a documented direct-provider price entry lower
than the listed Sol candidates, but no semantic benchmark was run and SubAPI's
actual prices are unknown. Exact immutable model version remains NOT AVAILABLE.
No adapter or configuration selects a model in this checkpoint.

The requested base URL is loopback `http://localhost:8080/v1`; the resource path,
upstream identity, processing region, authentication protocol and accounting
source need confirmation. Do not probe even `/models` to fill these gaps in an
offline-only phase. Supply public, secret-free documentation or an approved
redacted protocol specification; do not send another key.

Ask Hassan to confirm: protocol/resource path; strict structured-output and
read-only function-call support; exact alias-to-model/version mapping and
reasoning parameter encoding; usage/error/refusal schemas; billing and retention
authority; and whether “Token budget 30” means 30 tokens, 30k tokens, or another
quantity. Capacity ceilings (1,050,000 context / 128,000 output) are not run limits.

## Sources (official; accessed 2026-12-28)

- [OpenAI structured outputs](https://platform.openai.com/docs/guides/structured-outputs)
- [OpenAI pricing](https://developers.openai.com/api/docs/pricing.md)
- [OpenAI rate limits and retry behavior](https://platform.openai.com/docs/guides/rate-limits)
- [OpenAI data controls](https://platform.openai.com/docs/guides/your-data)
- [OpenAI regional processing](https://developers.openai.com/api/docs/guides/data-residency.md)
- [Claude structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- [Claude errors and retries](https://platform.claude.com/docs/en/api/errors)
- [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- [Claude retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)

These are dated documentation observations, not live protocol tests. No numeric
service pricing, regional guarantee or compatibility is inferred for SubAPI.
