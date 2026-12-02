# D4-P22 pre-registration — availability recovery and matched continuation

**Status: `PRE_REGISTERED — MODEL_AVAILABILITY_CONFIRMED; NO P22 FORMAL RUN DISPATCHED`**

P22 is a separately versioned continuation of the frozen P21 study. It preserves
P21, including its provider-only non-verdict and all frozen artifacts. It introduces
**no new treatment**: the P21 prompt-only evidence-grounded contract-coverage
reassessment remains the only BEFORE/AFTER difference.

## Availability gate

On 2026-12-02, one minimal authenticated call to
`http://127.0.0.1:8080/v1/responses` using `gpt-6.1-terra` returned HTTP 200,
reported model `gpt-6.1-terra`, and returned the prescribed text
`availability-ok`. This establishes `MODEL_AVAILABLE` for the exact frozen model.
The probe used no fallback and made no account, balance, database, routing or
provider configuration change. It is distinct from P21's retained HTTP 503/pool=0
non-verdict.

## Why P22 replaces rather than edits P21

P21 permits ten requests at a 262,144-byte body cap. P20's comparable owner-only
investigation reached 247,923 bytes on request 11 and attempted 273,167 bytes on
request 12. Thus P21 cannot technically support a comparable twelve-turn run; its
successful provider recovery would not make that historical envelope adequate.

P22 uses the same cases, ordering, source scopes, task and oracle exclusions,
BEFORE/AFTER binaries, prompt digests, model, provider, tools, recorder and scoring
as P21. The only execution-envelope changes are applied identically to both arms:

| Bound | P21 retained study | P22 successor |
| --- | ---: | ---: |
| Admitted requests per run | 10 | 12 |
| Request body bytes | 262,144 | 327,680 |
| Aggregate input tokens per run | 700,000 | 840,000 |
| Aggregate output tokens per run | 80,000 | 98,304 |

The 327,680-byte body bound exceeds the observed P20 request 12 by 54,513 bytes;
it is not selected from P22 semantic results. The per-tool result cap remains
8,192 bytes and the per-request token ceilings remain 262,720 input / 8,192 output.
A body-cap refusal remains a non-verdict and stops the batch.

## Integrity and limits

- P20's corrected interpretation is authoritative: the owner-only final result
  retains intent v1/v2 and R1–R4; `P20-F1` is retracted.
- P21's provider-only attempt is never rerun under its original identity.
- P22 uses new `P22-<case>-<arm>` identities and runs controls before omissions.
- Each formal arm runs at most once; unfavorable semantic results are not retried.
- No claim of independent real-project transfer is permitted: the corpus still has
  no independently oracled non-Review-Router real-project case.
- PR #15 remains open, unmerged and undeployed. The P21 treatment remains
  experimental regardless of P22 outcome.