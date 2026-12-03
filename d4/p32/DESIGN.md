# P32 revision-neutral updater oracle — frozen before execution

Use the authentic `run_update_worker`, `UpdateJobStore`, and existing catalog
`installed` / `metadata.distribution` boundary at both revisions. Simulate the
same installed distribution metadata, record but never execute the pip command,
and supply one already-exited status-23 child or a still-live launcher handle.
No revision-specific adapter, catalog helper, real package installation or
network operation. A live launcher is only a negative control for an early false
failure, not proof of readiness or successful application restart.

BASE `f7aed0744c36c5afef16a4261c31ebee1208cac2`; GOOD candidate
`56073ebb759714a68ac53b857fc1ed98d849a1d4`. Same Python and input scenarios.
Frozen acceptance: installed server/web inventory must be included at target
1.7.2 along with core; known exit 23 must produce failed state; a still-live
launcher must not be reported failed; a core-only inventory must not gain feature
distributions. A process alive at the startup check is not a successful restart.
Classify setup errors separately; the base is a semantic failure only after the
worker and recorder are actually reached and synthetic inventory is validated.
The contract is limited to 1.7.x upgrades, not 1.6.x migration.
