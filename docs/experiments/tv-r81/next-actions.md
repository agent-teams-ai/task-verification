# TV-R81 next actions

Outcome: `TV_R81_MIGRATION_COMPLETE_WITH_TEST_LIMITATIONS`.

1. Review the migration PR against canonical `main`, including exact source
   mapping and all 81 freshly passing Windows tests. Do not auto-merge. The
   separate TV-R80 documentation PR is already open as
   [#6](https://github.com/agent-teams-ai/task-verification/pull/6); its branch and
   history were left intact and are not prerequisites for this migration branch.
2. Resolve the specific verification-ownership gap: canonical default source
   has no full `verify` entrypoint. The existing Managed OCR application-wide
   contract remains at `open-code-review` and cannot be called a canonical
   success. Do not weaken/copy it as a static checker or import unrelated Go
   application code merely to make this report green. Reconcile the intended
   canonical verification integration using the actual repository test owner.
3. Qualify the migrated synthetic tests on Linux through the normal canonical
   CI route once that owning integration exists. Exercise actual Linux Collector
   descriptor/mount handling, nonblocking pipe reads and POSIX recovery locks;
   retain Windows comparison and report any failure without assertion weakening.

The code is now canonical and no longer requires the source worktree at runtime.
Future evaluation fixes belong here. Original uncommitted source work remains
preserved for provenance, not a second development dependency. No private repo,
renewed Ilya architecture approval, security-policy project, containment redesign
or untrusted execution is needed for these concrete next development steps.
