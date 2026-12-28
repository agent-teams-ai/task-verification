# TV-R80 repository verification

Verified 2026-12-25 with local Git and authenticated GitHub metadata.

| Property | Observed value |
| --- | --- |
| Exact owner/name | `agent-teams-ai/task-verification` |
| GitHub URL | https://github.com/agent-teams-ai/task-verification |
| Fetch and push remote | `origin`, `https://github.com/agent-teams-ai/task-verification.git` |
| Visibility | `PUBLIC` |
| Viewer permission | `WRITE` |
| Default branch | `main` |
| Fetched default HEAD / report base | `f6fed714a1105afe9dc967494740cfc74904f1c9` |
| TV-R80 branch | `docs/tv-r80-public-continuation` |
| TV-R80 worktree | `D:/Project/worktrees/task-verification-tv-r80` |
| Initial working tree | Clean; new worktree from `origin/main` |

Commands: `gh repo view agent-teams-ai/task-verification --json
nameWithOwner,url,visibility,defaultBranchRef,viewerPermission`, `git remote -v`,
`git status --short --branch`, `git rev-parse HEAD`, `git worktree list --porcelain`,
`git fetch origin`, `git ls-tree -r --name-only origin/main` and local/remote ref
tree inspection. No repository was created, and no visibility or access changed.

## Existing checkouts and preservation

All paths below are under `D:/Project/`. The first six have the canonical remote
above; branch heads and status were inspected before creating the TV-R80 worktree.

| Path | Branch | Initial local work preserved |
| --- | --- | --- |
| `agent-teams-ai-task-verification-m2` | `feat/m2-a-foundation-fixture-oracle` | Untracked `.serena/` |
| `agent-teams-ai-task-verification-m2-synthetic` | `exp/synthetic-live-pilot-01` | Modified ledger; untracked decision document and `.serena/` |
| `worktrees/research-d4-p21` | `exp/d4-p21-intent-coverage` | Untracked `.serena/` |
| `worktrees/research-d4-p25` | `exp/d4-p25-gated-live-transport` | Clean |
| `worktrees/research-d4-p26` | `exp/d4-p26-proxy-hardening` | Clean |
| `worktrees/research-d4-p26-seam` | `exp/d4-p26-proxy-security` | Clean |
| `task-verification-research/case-02` | Unborn `main`, no remote | Extensive untracked research material; not the canonical repository |
| `worktrees/ocr-tv-r68` | `tv-r68/github-hosted-evaluation-preparation` | Six local evaluation entries; belongs to `agent-teams-ai/open-code-review` |

The last checkout's remote is
`https://github.com/agent-teams-ai/open-code-review.git`, HEAD
`597b1b28258f96aa58ac38016e6451a9f1b38ade`. It is not a canonical project
worktree. Only read-only provenance inspection was performed there. PR #29 was
not modified. Existing canonical PR #2 and its branches were also left untouched.

## Directory and verification conventions

Canonical `main` has `AGENTS.md`, `CLAUDE.md`, licences, `README.md` and
`docs/experiments/` with Markdown indexes and a dated experiment plan. TV-R80
uses `docs/experiments/tv-r80/` within that existing reports collection.
The branch naming follows existing documentation feature branches. Delivery is
a feature-branch push, not a default-branch write.

Canonical `main` has no `tools/evaluation`, package manifest, Makefile or workflow.
Other existing experimental branches have TypeScript tests and a CI workflow,
but no Collector/Stream Capture/Stream Supervisor Python suite was found in the
inspected local and fetched origin ref trees. That is not evidence that the
unrelated OCR `verify` contract exists here. No workflow was added or redesigned.
