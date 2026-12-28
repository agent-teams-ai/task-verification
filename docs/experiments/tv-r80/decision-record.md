# TV-R80 decision record

Status: public-repository decision recorded; implementation continuation incomplete
because the TV-R76 source belongs to a different repository. Recorded 2026-12-25.
Source class: accepted maintainer decision supplied by Hassan in TV-R80.

The maintainer directs that everything remain in the existing public
`agent-teams-ai/task-verification` repository. Hassan explicitly agrees. Do not
commit secrets, credentials, private code or private data. Present any specific
non-public item to Hassan and Ilya rather than creating a private repository.
No additional architecture approval from Ilya is needed for this settled decision.

| Previous item | TV-R80 status |
| --- | --- |
| Delegated architecture authority | Satisfied; remains valid |
| Private repository creation | Cancelled / superseded |
| Private repository owner provisioning | Not applicable |
| Private repository ACL and inherited-access audit | Not applicable |
| Private transfer and private-retention design | Superseded |
| Private deletion workflow | Not applicable |
| Existing public repository | Canonical project home |
| Candidate runtime | Not requested / not approved |
| Real OCR or external LLM inference | Not authorized by this decision |

TV-R79's `TV_R79_GITHUB_ORG_PERMISSION_BLOCKED` result remains valid historical
evidence. Its private-repository proposal was subsequently superseded, not erased
or retroactively successful. Original local TV-R76 through TV-R79 records were
not edited. Do not ask an organization Owner to provision a private repository.

Ordinary synthetic development should use existing tests, deterministic or
loopback fakes, bounded time/output and normal child cleanup. No Docker, WSL,
cgroup redesign, private artifact infrastructure or approval matrix is required.
This does not authorize untrusted Candidate/Canary execution, private-document
OCR, provider inference, credential use, daemon access, deployment or host changes.

See [repository verification](repository-verification.md) for the concrete
source-location mismatch, not a new repository-policy gate.
