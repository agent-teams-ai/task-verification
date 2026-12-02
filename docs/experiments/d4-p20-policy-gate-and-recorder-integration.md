# D4-P20 — Recorder integration qualification and live-policy gate

**Status: `D4_P20_PARTIAL — OFFLINE_QUALIFIED; LIVE_POLICY_UNRESOLVED`**

PR #15 remains Ready for Review, open, unmerged and undeployed at OCR
`f504f018ab842dc919ae3091650d4a924dc6f84c`. This phase made no inference request,
no provider/gateway change and no modification to PR #15.

## Exact state

| Item | State |
|---|---|
| PR #15 | Ready for Review, open; no maintainer review decision |
| Recorder branch | OCR `exp/d4-p19-recorder` at `b8abd396138fc0fa260d45c13255b615746b8f36` |
| Recorder qualification PR | Draft [OCR #17](https://github.com/agent-teams-ai/open-code-review/pull/17) |
| P19 research | `65293aabba24c4003ec0fb9eb4c6fc591f81f040` |
| P20 live gate | `LIVE_POLICY_UNRESOLVED` |

## Authority resolution

The authoritative repository documents distinguish ordinary maintenance from a
separately authorized live experiment, but none grants the proposed standalone P5
Sub2API diagnostics:

- Root `AGENTS.md` says this source extraction and qualification is model-free and
  prohibits model-backed OCR self-review for this work.
- `docs/managed-fork.md` §Build and qualification requires model-free native
  qualification for source changes and says live evaluation needs its **own
  authorized experiment scope** (lines 156–160 at recorder commit).
- The D4 plan and P19 report preserve historical Sub2API evidence but explicitly
  require a narrow maintainer exception before recorder-backed live diagnostics.
- PR #15 has no newer maintainer comment, review, acceptance decision or scoped
  exception. Historical live runs do not override the current rule.

This yields the following boundary:

| Activity | Current authority |
|---|---|
| Fake-provider, deterministic Requirements qualification | Permitted |
| Recorder development and offline-fake smoke | Permitted |
| Ordinary model-backed `ocr review` self-review | Prohibited for this work |
| Recorder-backed native Requirements inference against Sub2API | Not authorized; needs a written scoped exception |
| Production provider integration, merge or deployment | Not authorized |

**Outstanding decision for Iliya:** authorize or decline exactly two bounded,
loopback-only, recorder-retained P5 diagnostic runs (one supplied-requirement and one
owner-only), with no OpenRouter fallback, no product integration, 24-request caps,
P5 oracle exclusion, private raw traces and independent scoring after freeze.

## Recorder validity and supported-environment qualification

P19's deterministic evidence remains valid: recorder activation is hidden/opt-in,
normal behavior is nil-recorder behavior, scope gating occurs before recording,
recorded response bytes/digests are the model-visible admitted payload, and recorder
write failure propagates into run failure.

The maintained Linux CI is the supported full qualification environment:
`.github/workflows/managed-ci.yml` uses `ubuntu-24.04`, runs `make check`, `make
test`, requirements fixture/race qualification, `make coverage`, and managed
fake-provider qualification. It triggers only for `main` pushes or PRs targeting
`main`; it has no `workflow_dispatch` trigger.

A separate Draft PR #17 was opened from the recorder branch so this exact commit can
receive that workflow without changing PR #15. Its body discloses AI assistance and
states the model-free scope. At P20 publication time it has **no hosted check run**;
no hosted success is claimed.

A local Docker fallback was attempted without pulling or changing an environment:
Docker is available, but required `golang:1.26.11-bookworm` is not locally present.
The run was refused before a container started. The Windows Git 2.35.3 source-search
failures remain reproducible (`git grep --max-count` unsupported). `make` remains
unavailable on the Windows host. These are qualification gaps, not application
failures or passes.

## Prepared diagnostics remain unexecuted

P20 revalidated the P19 manifests:

- `SUPPLIED_REQUIREMENT_DIAGNOSTIC` uses the native supplied-requirements mode and
  cannot score as autonomous discovery.
- `OWNER_ONLY_AUTONOMOUS_DISCOVERY` uses only the frozen one-sentence task, a new
  execution identity, 407 authorized source paths, P5 oracle exclusion and mandatory
  private recorder trace.

Both carry the P5 pinned base/head, Sub2API-only proposal, `gpt-6.1-terra` identity,
real-project caps, independent scoring, and raw freeze requirement. Neither was
executed because the live gate is unresolved.

## Security assessment

Raw recorder JSONL may contain authorized source seen by the model. It remains a
private research artifact: no raw trace is committed to public evidence, provider
credentials and headers do not reach the recorder seam, and unauthorized paths remain
refusals. Publication is limited to source identities, hashes, counts, statuses and
sanitized findings. A live attempt would stop if private retention/freeze cannot be
established.

## Recommendation

Do not select or implement an intent-discovery correction. Finish hosted model-free
qualification of Draft PR #17, then wait for Iliya's explicit live-scope decision.
Without that decision, preserve `LIVE_POLICY_UNRESOLVED` and do not call Sub2API.