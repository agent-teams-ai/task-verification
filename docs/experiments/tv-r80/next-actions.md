# TV-R80 next actions

1. Review the TV-R80 documentation branch in the canonical public repository.
   Keep the private-repository path cancelled; no Owner provisioning or renewed
   repository architecture approval is needed.
2. Resolve the concrete source-location mismatch: identify the intended
   canonical-project source/revision for Collector, Stream Capture and Stream
   Supervisor. The only observed TV-R76 files are uncommitted in a different
   project (`agent-teams-ai/open-code-review`). Do not copy them blindly or
   modify that project's PR. If cross-project reuse is intended, establish
   source provenance, applicable licence and a narrow integration mapping first.
3. Once canonical source exists, rerun the three synthetic suites, compare
   against 17/19/45 and run that source branch's existing full verification
   contract. Use its normal public CI for Linux if already configured. Report
   missing coverage explicitly; do not create a static-only workflow or claim
   descendant containment from direct-child tests.

TV-R80 is **not fully complete**: the public-home decision and public-safe
reports are delivered, but canonical-context runtime tests and implementation
continuation are not established. No non-public-file exception was discovered.
The next step is source reconciliation and ordinary synthetic testing, not
private infrastructure, another security study or untrusted execution.
