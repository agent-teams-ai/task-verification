# Proposed execution envelope — NOT_AUTHORIZED

**2026-12-28; approver: Hassan.** Preparation only. No live transport, credential
loader or adapter activation is implemented. An existing key, localhost listener
or model catalogue is not authorization. Do not include secret values in approval.

| Required field | Proposal / missing approval |
| --- | --- |
| Provider and organization | SubAPI per owner; operator, billing account/service and upstream identity NOT AVAILABLE |
| Exact endpoint and region | Supplied base `http://localhost:8080/v1`; resource path and upstream region NOT AVAILABLE |
| Model ID and immutable version | Candidate `gpt-6.1-terra`; deployment/version pin NOT AVAILABLE; no automatic fallback |
| Model parameters / reasoning | `store:false` requested; proposed low reasoning, non-streaming single context per criterion; exact wire settings require protocol confirmation; decoding settings NOT AVAILABLE |
| Authentication | Future owner-injected runtime secret via approved secret manager/environment reference; exact scheme to confirm. Never read credentials from repository configuration, prompts or this report |
| Allowed data | Independent synthetic task/criteria and bounded navigator results from exactly one synthetic manifest-verified snapshot; no OCR, historical/custodian material, oracle or unrelated repository files |
| Maximum requests | Proposed 6 per criterion, 24 per run, including failed attempts; NOT_AUTHORIZED |
| Maximum input tokens/request | Proposed 8,000 including accumulated tool context; authoritative counting mechanism NOT AVAILABLE |
| Maximum output tokens/request | Proposed 2,000 including reasoning where billed; NOT_AUTHORIZED |
| Aggregate tokens | Owner's “30” has unresolved units. Tentative proposal 30,000 total input plus output per run, NOT_AUTHORIZED; reserve worst-case before each request |
| Aggregate source content | Proposed 32 KiB unique source and 128 KiB cumulative outbound source bytes/run (including retransmissions); NOT_AUTHORIZED |
| Aggregate cost EUR | NOT AVAILABLE; owner must set numeric ceiling and provider-enforced or conservative pre-request accounting; currently no spending authorized |
| Wall-clock | Proposed 120 seconds/run; NOT_AUTHORIZED |
| Request timeout | Proposed 20 seconds bounded by remaining run time; cooperative cancellation plus transport timeout, not containment |
| Retry policy | Proposed zero automatic retries; no retry for malformed output, refusal or unknown billing outcome. Any future retry requires explicit approved policy and attempt receipt |
| Cost measurement | SubAPI billing ledger/receipt and currency NOT AVAILABLE. Token-price arithmetic would be an estimate, never actual cost; require approved EUR conversion/time/source if invoiced otherwise |
| Retention/privacy | NOT AVAILABLE for intermediary and upstream. `store:false` requested, not proof of no logs. Proposed local redacted receipts for 7 days, no raw source/request/header retention; Hassan must approve both local and provider terms |
| Logging/redaction | Stable reason codes, model/config/prompt versions, tool statuses, limits, usage availability and latency; no credentials, headers, raw provider errors or hidden reasoning traces. Concise evidence-linked justification only |
| Stop conditions | Missing approval/protocol/version/pricing/retention evidence; credential leak; snapshot mutation; invalid/out-of-scope tools; cancellation/deadline; request/token/source/cost ceiling; unknown usage/cost preventing safe next admission. Preserve valid earlier rows; never turn uncertainty into a pass |
| External inference/cost authorization | **NOT_AUTHORIZED**, including requests through localhost |

Before enabling anything, replace every missing field with an explicit approved
value and retain the approval reference. Do not represent these proposals as
implemented enforcement. Adapter tests will use only deterministic fake transports
and invented synthetic payloads, never real inference responses or keys.
