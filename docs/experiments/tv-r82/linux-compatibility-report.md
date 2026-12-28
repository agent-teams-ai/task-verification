# TV-R82 Linux compatibility

The migrated code was inspected at base
`63a39bb0173ec81dbb26c38193adbb6bfd591954`; no speculative OS adaptation was made.

| Area | Linux mechanism and exercised cases |
| --- | --- |
| Collector | `O_PATH`, descriptor-relative lookup and `/proc/self/fdinfo` mount identity; actual Linux symlink/FIFO/socket/hardlink rejection and logical-size limits |
| Stream capture | Independently drained streams, shared 1 MiB budget, fsync/read-back, hashes, injected failures and concurrent feeds |
| Supervisor pipes | POSIX nonblocking `os.read`; real child fixture pipes, EOF/error/cancellation and direct-child shutdown/reap |
| Recovery | `fcntl.flock(LOCK_EX | LOCK_NB)`; same-file checks, lock-through-unlink, thread/process contention and crashed claimant retry |
| Initialization | Exclusive directory/marker creation, read-back and atomic `os.replace`; write/flush/close/publication faults and abrupt-crash quarantine |
| Temporary storage | Standard-library temporary directories; trusted-parent assumption and bounded member validation, not a filesystem isolation boundary |

All 81 existing tests remain discoverable (17/19/45). No tests, assertions,
fixtures or runtime code were changed for initial CI qualification. Reparse and
some symlink rejection tests inject stat values; do not describe them as live
Windows junction tests on Ubuntu. Hosted execution outcome is in
[test-results.md](test-results.md).

Retained limits: direct-child termination is not arbitrary descendant
containment; locks do not establish owner liveness; `owner_stopped=True` is a
caller assertion. OS/filesystem calls can block beyond wait/join intervals.
Trusted-parent path races, Windows unlock/unlink window, abrupt initialization
quarantine and lack of power-loss durability remain. Runtime enforcement is
UNVERIFIED; no sandbox or production-readiness claim follows from Linux tests.
