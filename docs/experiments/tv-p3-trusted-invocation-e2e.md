# TV-P3 — trusted invocation boundary and native offline end-to-end

**Status: `TV_P3_COMPLETE — OPERATOR_BOUND_OWNER_ONLY_E2E_QUALIFIED`.** This
qualifies a local, trusted-Operator owner-only boundary, not authenticated Agent
Teams identity and not plan approval. The Operator selects the authority artifact,
repository, commits and scope in a trusted execution environment. A malicious Agent
controlling its plan, worktree, CLI arguments, plain-text test output or locally
written JSON cannot make the preflight accept a modified artifact, candidate or
scope **when it cannot modify the Operator artifact, adapter, Git object database or
execution process**. This makes no defense claim against a malicious Operator or an
Agent able to alter that local trust boundary.

## Actual source classification

| Source | Classification | Evidence / boundary |
| --- | --- | --- |
| Desktop task/history data | `UNVERIFIED` | `review_approved` has optional actor/note and no criteria/plan digest; mutation, authentication and revocation were not demonstrated. |
| Orchestrator Approval Management | `PROPOSED_ONLY` | Its context is marked proposed and blocked by OD-011. |
| Agent plan, completion report, CLI flags, local JSON supplied by Agent | `AGENT_CONTROLLED` | These may be edited by the implementer and cannot authorize requirements. |
| Local Operator-selected authority artifact, repository and scope | `TRUSTED_OPERATOR_INPUT` | Selected boundary; a documented local-process trust assumption, not owner authentication. |
| Authenticated external owner task / plan approval source | Not available | No `AUTHENTICATED_OWNER_SOURCE` was found. |

Mode A is therefore qualified only under the explicit trusted-Operator assumption.
Mode B remains fail-closed: any plan field is rejected with no trusted approval.
No agent self-approval, `approved: true`, self-declared owner ID, callback or hash
is treated as authority. A digest identifies exact bytes only after comparison with
the trusted Operator-selected reference.

## Versioned authority contract

`synthetic/tools/authority-preflight/operator.mjs` accepts
`tv.operator-authority/v1`: task ID; operator-selected repository; exact base/head
commit IDs; a SHA-256 scope digest; and a relative owner-artifact path plus exact
SHA-256. The artifact is raw UTF-8 JSON with task ID, `owner_text` and structured
requirements. SHA-256 covers exact bytes, with no whitespace, Unicode, newline or
JSON-order normalization. Requirements remain separate objects with IDs, text,
kind, source and basis.

The adapter resolves real Git commit objects, realpaths the selected repository,
checks every authorized path exists at the immutable head, verifies artifact and
scope digest, and writes a mode-0600 `tv.operator-invocation/v1` artifact. The
artifact binds authority/artifact digests, real repository path, base/head, sorted
scope and an OCR-task digest. Post-preflight substitution is detected by
`verifyInvocation`. It deliberately does not determine natural-language semantic
weakening, enforce a real Git remote identity, authenticate an external owner,
validate the OCR command line, or provide a plan approval system.

## Model-free tests

`node --test synthetic/tools/authority-preflight/operator.test.mjs`: 4/4 pass.
It creates real temporary Git repositories/commits and verifies accepted binding,
stale head rejection, different-repository rejection, scope expansion/missing path
rejection, changed owner artifact rejection, plan/self-approval rejection and
post-preflight invocation-file substitution rejection.

`node --test synthetic/tools/authority-preflight/preflight.test.mjs`: 6/6 pass.
It retains the TV-P2 structural mutation, digest-versus-authentication and fake
trust-callback controls. These test fake trust callbacks only and do not establish
an external owner source.

## Native supplied-mode E2E

Pinned OCR source `f504f018ab842dc919ae3091650d4a924dc6f84c`; Go `1.26.11`;
real temporary local Git repository; immutable base
`7bd5a7de723a977955654c2c2cc8fc14e900c3f8`; head
`b1b696e442e92a1723745c7b7ecfb60154f2a5b9`; scope `service.txt`. The Operator
artifact contained exact R1 "The service must use the new value." The preflight
emitted `ACCEPT_OPERATOR_OWNER_ONLY`, then its OCR task was passed to the actual:

```text
ocr requirements --offline-fake --repo <repo> --base <base> --head <head>
  --candidate service.txt --task-file <generated-task.json> --max-requests 4 --out <out>
```

The command exited 0, completed in 3/4 admitted requests, read the single authorized
file, retained R1, and emitted a `supported_satisfaction` finding bound to the exact
head and an observation/revision identity. The result reports one tracked and one
authorized file, zero refused reads and zero truncations. The fake provider scripted
a satisfaction: this demonstrates input/candidate/scope/result plumbing only, not
semantic accuracy. The temporary harness output was inspected during execution but
not retained as a versioned raw receipt; this is reproducible command evidence, not
an immutable research run bundle. No provider, credential or paid inference was used.

The first harness command was a PowerShell here-string parse error and the second
failed before preflight/OCR because Node rejected a Windows absolute ESM import.
The recorded successful command used a `file:///` import. These are harness setup
errors, not product results. Ordinary `ocr review` was not run in TV-P3; its
nonregression remains historical scoped evidence. Preflight scope checks and OCR's
own `--candidate` inventory both restrict paths, but no malicious process-race
security guarantee is claimed: the generated task must be passed through a controlled
process boundary and rechecked at launch in any real integration.

## Pilot and readiness

No genuine upcoming task was selected. The existing Agent Teams task/history source
can support discovery, but no independently authenticated owner artifact and scope
source were identified. Use the selection protocol in TV-P1: prioritize an explicit
authenticated owner task even with no plan; freeze owner artifact, scope/base/head
and evaluation before completion. Do not run the live pilot unless current provider,
quota, pricing, enforced budget, named reader, baseline CI/tests and independent
scoring are verified. A plan-added criterion remains unavailable until a real
approval event binds authorized owner, task, exact owner criteria, exact plan,
revision, freshness and revocation.

**Smallest next practical step:** integrate this Operator-bound preflight only behind
an explicitly local/manual invocation wrapper that opens the generated immutable
artifact and performs final candidate/scope rechecks immediately before OCR launch;
or identify an authentic owner-task read path for a stronger boundary. Do not build
an approval platform, send inference, adopt P21/P23, merge PR #15 or deploy.
D4 semantic research remains PAUSED.
