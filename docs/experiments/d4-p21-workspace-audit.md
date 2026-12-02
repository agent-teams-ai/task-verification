# D4-P21 — OCR and research workspace audit

**Status: `D4_P21_WORKSPACE_AUDIT_COMPLETE — NO DESTRUCTIVE ACTION`**

This audit was performed on the live filesystem at 2026-12-02T20:20Z, a snapshot
at published research commit `fe08c12`, not inferred from folder names. It lists
the OCR/research checkouts, the case source and the quota fixture repositories
this work depends on. No repository checkout, worktree registration, branch,
stash, ignored file, remote or commit was deleted, moved, pruned, reset,
rewritten or force-pushed. The one relocation was the blocked P21 run output
from its frozen command path into `d4/p21/blocked/`, documented in that
directory's `RELOCATION.md`; it was not a repository checkout move. The
structural additions were two intentional P21 worktrees under
`D:\Project\worktrees\` and one temporary clean qualification clone at
`D:\Project\_d4p1\p21\test-clone`.

## 1. Inventory

| Path | Git identity / type | Common dir / remote | Branch / HEAD | Upstream / ahead-behind | Dirty / untracked | Classification |
|---|---|---|---|---|---|---|
| `D:\Project\open-code-review` | normal clone | own `.git`; `agent-teams-ai/open-code-review` | `exp/d12-b2-evidence-assisted` / `cdc8ca9` | `origin/...`, 0/0 | clean; `.serena/` untracked | **Canonical implementation** |
| `D:\Project\open-code-review-d4` | linked worktree | `D:\Project\open-code-review\.git` | `exp/d4-requirements-investigator` / `f504f01` | `origin/...`, 0/0 | clean; `.serena/` | **Necessary worktree: PR #15 exact head** |
| `D:\Project\open-code-review-d4-p19` | linked worktree | same | `exp/d4-p19-recorder` / `50c1fe0` | `origin/...`, 0/0 | clean | **Necessary worktree: recorder** |
| `D:\Project\worktrees\ocr-d4-p21` | linked worktree | same | `exp/d4-p21-intent-coverage` / `f0dfe50` | `origin/...`, 0/0 | clean | **Necessary worktree: P21 treatment** |
| `C:\Users\Adak\.local\share\opencode\worktree\2cc14d\d4-p19-recorder` | linked worktree, detached | same | detached / `cdc8ca9` | detached | clean | **Ephemeral session worktree** |
| `D:\Project\agent-teams-ai-task-verification-m2` | normal clone | own `.git`; `agent-teams-ai/task-verification` | `feat/m2-a-foundation-fixture-oracle` / `996cdcb` | no upstream configured; origin ref same SHA | clean; `.serena/` | **Canonical research** |
| `D:\Project\agent-teams-ai-task-verification-m2-synthetic` | linked worktree | research common dir | `exp/synthetic-live-pilot-01` / `ff9aa09` | `origin/...`, 0/0 | modified `native/control/ledger.jsonl`; `.serena/`; D3 package untracked | **Necessary worktree with unrelated local state** |
| `D:\Project\_d4p1\tv` | linked worktree | research common dir | `exp/d4-requirements-investigator` / `1f35cac` | `origin/...`, 0/0 | clean; two stale P21 drafts untracked | **Necessary P20 worktree; drafts need operator decision** |
| `D:\Project\worktrees\research-d4-p21` | linked worktree | research common dir | `exp/d4-p21-intent-coverage` / `fe08c12` | `origin/...`, 0/0 | clean | **Necessary worktree: P21 research** |
| `C:\Users\Adak\.local\share\opencode\worktree\f2fcf5\d4-p18-diagnostics` | linked worktree, detached | research common dir | detached / `996cdcb` | detached | `.serena/` | **Ephemeral session worktree** |
| `D:\Project\_d4p1` | not a Git repository | n/a | n/a | n/a | artifacts | **Unverified artifact workspace; preserve** |
| `D:\Project\_d4p1\p21\test-clone` | normal clone | own `.git`; remote `D:\Project\open-code-review` | `exp/d4-p21-intent-coverage` / `f0dfe50` | `origin/...`, 0/0 | clean | **Temporary qualification clone; not canonical; approval to retire** |
| `D:\Project\_d4p1\p5-real\repo` | normal clone of case source | remote `D:\Project\review-router` | `p7-heldback` / `06941586` | n/a | clean | **Case repository; preserve** |
| `D:\Project\agent-teams-ai-task-verification-m2-synthetic;C` | not a Git repository | n/a | n/a | n/a | empty | **Safe-to-retire candidate, approval required** |

### Case and oracle repositories

| Path | Type / common dir | Remote / branch / HEAD | Classification |
|---|---|---|---|
| `D:\Project\review-router` | normal clone, own `.git` | `777genius/review-router`, `main` / `e3788de` | **P5/P7 case source; preserve** |
| `D:\Project\_d4p1\eval-r3\fixtures\S1` | normal clone, detached | no remote, `805d737` | **Quota S1 oracle fixture; preserve** |
| `D:\Project\_d4p1\eval-r3\fixtures\S2` | normal clone, detached | no remote, `408c735` | **Quota S2 oracle fixture; preserve** |
| `D:\Project\_d4p1\eval-r3\fixtures\S3` | normal clone, detached | no remote, `0e1a76c` | **Quota S3 fixture; preserve** |
| `D:\Project\_d4p1\eval-r3\fixtures\S7` | normal clone, detached | no remote, `5521aa7` | **Quota S7 fixture; preserve** |

The fixture repositories are independent normal clones, not linked worktrees of
the canonical repositories. Their detached heads are intentional oracle inputs,
not unpushed work.

The machine-readable record is `d4/p21/workspace-inventory.json`.

## 2. What the inventory establishes

- There is **one canonical** OCR implementation clone and **one canonical**
  research clone. The other OCR/research directories are registered linked
  worktrees of those two common Git directories. The P5/7 case clone, the five
  fixture clones and `review-router` are separate case/oracle repositories.
- One temporary **duplicate full clone** exists at `_d4p1/p21/test-clone`; it was
  created solely for the clean qualification suite and is not a second canonical
  checkout.
- No stashes exist in either canonical repository. No submodules exist.
- Every tracked branch is level with its remote ref. Both P21 branches were
  published before this snapshot; later report-only commits do not change the
  workspace layout. The temporary clone tracks the OCR P21 branch.
- There are **four** quota fixture clones (S1, S2, S3, S7), not five; they are
  separately listed below.
- `.serena/` is local tool state and is untracked, not repository content.
- The synthetic worktree's modified `native/control/ledger.jsonl` is appended
  non-inference `/health` and auth path refusals, unrelated to P21. It is preserved.
- The D3 maintainer package in the synthetic worktree is untracked and unrelated.
  It is preserved.
- The two P21 drafts under `_d4p1/tv` are stale design-stage files. They were not
  used as results and were not deleted.
- Private recorder traces and the Sub2API credential file are outside version
  control; they are not included in this audit's published artifacts.

## 3. Canonical recommendation

Prefer exactly two repository identities:

1. `D:\Project\open-code-review` — implementation. Keep `main` tracking upstream;
   use linked worktrees for PR and experiment branches. The current checkout is on
   the pushed D12 branch (`cdc8ca9`), not `main` (`5da4f4f`); this is a branch
   state, not a second repository.
2. `D:\Project\task-verification` — research. The current directory is named
   `agent-teams-ai-task-verification-m2`; renaming to the stable canonical name is
   **optional** and requires operator approval because it would move an active
   worktree parent.

Use `D:\Project\worktrees\` for new intentional worktrees. The P21 OCR and research
worktrees already follow that layout. Older worktrees may remain where they are;
relocating them now would move active research state for no scientific benefit.

## 4. Safe consolidation proposal

This is a proposal only. Nothing below has been executed.

| Step | Action | Precondition | Risk |
|---|---|---|---|
| 1 | Keep both canonical repositories and all current worktrees | none | none |
| 2 | Retire `...-synthetic;C` empty directory | operator approval; recheck it is empty | low |
| 3 | Optionally rename research primary to `D:\Project\task-verification` | operator approval; close worktrees that reference the path | medium, path-only |
| 4 | Relocate older worktrees under `worktrees\` | operator approval; update IDE/session paths | medium |
| 5 | Retire `_d4p1` artifact workspace | archive P5 repo, S1/S2/S3/S7 fixtures, P21 binaries and oracle material | high; do not do now |
| 6 | Remove stale P21 drafts in `_d4p1/tv` | operator approval; final P21 reports are published elsewhere | low |
| 7 | Retire `_d4p1/p21/test-clone` | operator approval after the qualification evidence is accepted; it is a temporary duplicate | low |

Do **not** run `git worktree prune`, `git clean`, `git reset --hard`, branch
deletion, stash removal, remote changes or commit rewriting as part of this
cleanup. The empty directory is the only low-risk retirement candidate, and even
that waits for approval.

## 5. Explicit do-not-delete list

- Both canonical repositories and every registered worktree listed above.
- `D:\Project\_d4p1\p5-real\repo`: P5/P7 case candidate history and held-back
  commits used by the oracle.
- `D:\Project\_d4p1\eval-r3\`: S1/S2/S3/S7 fixtures and frozen oracle material.
- `D:\Project\_d4p1\p21\bin\`: frozen BEFORE/AFTER binaries (hashes in the manifest;
  removable only after the study is rerun or abandoned).
- `D:\Project\_d4p1\p21\test-clone`: retained until the full-suite evidence is
  accepted; it is a temporary clone, not a canonical repository.
- The two opencode session worktrees until their sessions are confirmed finished.
- Private tool traces and the credential file; they are deliberately not in Git.
- The synthetic worktree's modified ledger and untracked D3 package.

## 6. D4 and M2 identity separation

| Identity | Repository | Branch / worktree | Purpose |
|---|---|---|---|
| M2 baseline | `task-verification` | `feat/m2-a-foundation-fixture-oracle` (`996cdcb`) | model-free oracle/fixture work |
| D12 synthetic | `task-verification` | `exp/synthetic-live-pilot-01` (`ff9aa09`) | D12 evidence and live qualification |
| D4 research | `task-verification` | `exp/d4-requirements-investigator` (`1f35cac`) and `exp/d4-p21-intent-coverage` (`fe08c12`) | P20/P21 experiment records |
| D4 implementation | `open-code-review` | `exp/d4-requirements-investigator` (`f504f01`) | PR #15 source |
| D4 recorder | `open-code-review` | `exp/d4-p19-recorder` (`50c1fe0`) | opt-in research recorder |
| D4 P21 treatment | `open-code-review` | `exp/d4-p21-intent-coverage` (`f0dfe50`) | prompt-only treatment |

M2 engineering remains model-free. D4 live research remains bounded Sub2API only.
No D4 result is merged into M2 or PR #15.

## 7. Audit limitation

This audit inspected Git identity, worktree registration, branch/ref state,
dirty/ignored/untracked status, the case source, the four quota fixtures and the
known artifact workspace. It did not hash every file under `_d4p1`, which is not
a repository, and it did not inspect application state inside the opencode
sessions. Those are the reasons the `_d4p1` and opencode entries are classified
as preserve/verify rather than safe-to-retire. The snapshot is pinned to research commit
`fe08c12`; later report-only commits changed reports, not repository layout.
