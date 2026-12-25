# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 alibaba/open-code-review Contributors

from contextlib import redirect_stderr, redirect_stdout
from hashlib import sha256
import io
import json
import os
from pathlib import Path
import stat
import subprocess
import sys
import tempfile
from threading import Event, Thread, enumerate as threads
from time import monotonic, sleep
import tracemalloc
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import stream_capture
import stream_supervisor as supervisor


class SupervisorTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.attempt = supervisor.new_attempt_id()

    def run_fixture(self, mode, **kwargs):
        children = []
        original = subprocess.Popen

        def launch(*args, **options):
            self.assertEqual(len(args), 1)
            self.assertEqual(args[0], [sys.executable, "-I", "-B", "-u", str(supervisor.FIXTURE), mode])
            self.assertEqual(Path(options["cwd"]), supervisor.attempt_path(self.root, self.attempt))
            self.assertIs(options["shell"], False)
            self.assertIs(options["close_fds"], True)
            self.assertEqual(options["bufsize"], 0)
            for name in ("stdin", "stdout", "stderr"):
                self.assertIs(options[name], subprocess.PIPE)
            self.assertEqual(options["env"].keys(), {"SystemRoot"} if os.name == "nt" else {"LANG"})
            child = original(*args, **options)
            children.append(child)
            return child

        with patch.object(supervisor.subprocess, "Popen", side_effect=launch):
            result = supervisor.run_synthetic(self.root, self.attempt, mode, **kwargs)
        self.assertEqual(len(children), 1)
        child = children[0]
        self.assertIsNotNone(child.returncode)
        self.assertTrue(all(pipe.closed for pipe in (child.stdin, child.stdout, child.stderr)))
        self.assertFalse(any(thread.name.startswith("ocr-synthetic-") for thread in threads()))
        return result

    def reject(self, result, status, shutdown=None):
        self.assertEqual(result.status, status)
        self.assertIsNone(result.capture)
        self.assertTrue(result.cleanup_complete)
        self.assertFalse(supervisor.attempt_path(self.root, self.attempt).exists())
        if shutdown is not None:
            self.assertEqual(result.shutdown, shutdown)

    def test_exact_concurrent_cap_and_receipt(self):
        result = self.run_fixture("exact")
        self.assertEqual((result.status, result.exit_code), ("complete", 0))
        receipt = json.loads((result.capture.spool / "manifest.json").read_bytes())
        count = stream_capture.STREAM_LIMIT // 2
        self.assertEqual(receipt["total_bytes"], 2 * count)
        for name, value in (("stdout", b"o"), ("stderr", b"e")):
            self.assertEqual((result.capture.spool / name).read_bytes(), value * count)
            self.assertEqual(receipt["streams"][name], {"bytes": count, "sha256": sha256(value * count).hexdigest()})

    def test_empty_single_and_interleaved(self):
        for mode, counts in (("empty", (0, 0)), ("stdout", (131072, 0)),
                             ("stderr", (0, 131072)), ("interleaved", (32768, 32768))):
            with self.subTest(mode=mode):
                self.attempt = supervisor.new_attempt_id()
                result = self.run_fixture(mode)
                self.assertEqual((result.status, result.exit_code), ("complete", 0))
                self.assertEqual((result.capture.stdout_bytes, result.capture.stderr_bytes), counts)

    def test_one_byte_and_both_active_overflow(self):
        for mode in ("overflow", "both_overflow"):
            with self.subTest(mode=mode):
                self.attempt = supervisor.new_attempt_id()
                self.reject(self.run_fixture(mode), "overflow")

    def test_continuous_output_bounded_storage_and_memory(self):
        original = supervisor.pipe_reader
        biggest = []

        def instrument(pipe):
            read = original(pipe)
            high_water = [0]
            biggest.append(high_water)

            def sample():
                data = read()
                if data:
                    high_water[0] = max(high_water[0], len(data))
                return data
            return sample

        sizes = {}
        write = stream_capture.write_exact

        def measure(output, data):
            write(output, data)
            sizes[output.name] = output.tell()

        tracemalloc.start()
        try:
            with patch.object(supervisor, "pipe_reader", new=instrument), \
                 patch.object(stream_capture, "write_exact", new=measure):
                result = self.run_fixture("busy")
            _, peak = tracemalloc.get_traced_memory()
        finally:
            tracemalloc.stop()
        self.reject(result, "overflow", "graceful")
        self.assertEqual(len(biggest), 2)
        self.assertLessEqual(max(item[0] for item in biggest), stream_capture.READ_SIZE)
        self.assertGreater(sum(sizes.values()), 0)
        self.assertLessEqual(sum(sizes.values()), stream_capture.STREAM_LIMIT)
        self.assertLess(peak, stream_capture.STREAM_LIMIT)

    def test_deadline_graceful_stop(self):
        start = monotonic()
        self.reject(self.run_fixture("stall", runtime=0.25), "timeout", "graceful")
        self.assertLess(monotonic() - start, 2.5)

    def test_deadline_forced_stop(self):
        start = monotonic()
        self.reject(self.run_fixture("unresponsive", runtime=0.25), "timeout", "forced")
        self.assertLess(monotonic() - start, 2.5)

    def test_cancellation_during_both_streams(self):
        cancel = Event()
        fed = set()
        feed = stream_capture.StreamCapture.feed

        def cancel_on_both(sink, name, data):
            result = feed(sink, name, data)
            fed.add(name)
            if fed == set(stream_capture.STREAMS):
                cancel.set()
            return result

        with patch.object(stream_capture.StreamCapture, "feed", cancel_on_both):
            self.reject(self.run_fixture("slow_both", cancel=cancel), "cancelled", "graceful")
        self.assertEqual(fed, set(stream_capture.STREAMS))

    def test_nonzero_and_early_exit(self):
        for mode, code in (("early_failure", 7), ("nonzero", 9)):
            with self.subTest(mode=mode):
                self.attempt = supervisor.new_attempt_id()
                result = self.run_fixture(mode)
                self.reject(result, "nonzero_exit")
                self.assertEqual(result.exit_code, code)

    def test_missing_eof_reader_deadline(self):
        with patch.object(supervisor, "pipe_reader", return_value=lambda: None):
            self.reject(self.run_fixture("empty", runtime=0.4), "missing_eof")

    def test_reader_failure(self):
        def fail():
            raise OSError("private fixture")

        with patch.object(supervisor, "pipe_reader", return_value=fail):
            result = self.run_fixture("stall")
        self.assertNotIn("private fixture", repr(result))
        self.reject(result, "reader_error")

    def test_pipe_close_failure_invalidates_completion(self):
        class CloseError:
            def __init__(self, pipe):
                self.pipe = pipe

            @property
            def closed(self):
                return self.pipe.closed

            def fileno(self):
                return self.pipe.fileno()

            def close(self):
                self.pipe.close()
                raise OSError("synthetic close error")

        original = subprocess.Popen

        def launch(*args, **kwargs):
            child = original(*args, **kwargs)
            child.stdout = CloseError(child.stdout)
            return child

        with patch.object(supervisor.subprocess, "Popen", new=launch):
            self.reject(self.run_fixture("empty"), "pipe_close_error")

    def test_bounded_cleanup_failure_is_reported(self):
        with patch.object(supervisor, "recover_incomplete", return_value="cleanup_failed"):
            result = self.run_fixture("early_failure")
        self.assertFalse(result.cleanup_complete)
        self.assertIsNone(result.capture)
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "removed")

    def test_partial_write(self):
        def partial(output, data):
            output.write(data[:1])
            raise OSError("short synthetic write")

        with patch.object(stream_capture, "write_exact", side_effect=partial):
            self.reject(self.run_fixture("stdout"), "write_error")

    def test_manifest_failure_and_finalization_interrupt(self):
        original = stream_capture.write_exact

        def manifest_failure(output, data):
            if data.startswith(b'{"schema":'):
                output.write(data[:1])
                raise OSError("synthetic manifest failure")
            original(output, data)

        with patch.object(stream_capture, "write_exact", side_effect=manifest_failure):
            self.reject(self.run_fixture("interleaved"), "finalization_error")
        with patch.object(stream_capture.os, "fsync", side_effect=KeyboardInterrupt):
            self.reject(self.run_fixture("interleaved"), "interrupted")

    def test_terminal_silence(self):
        out, err = io.StringIO(), io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            result = self.run_fixture("interleaved")
        self.assertEqual(result.status, "complete")
        self.assertEqual((out.getvalue(), err.getvalue()), ("", ""))

    def test_abrupt_supervisor_death_and_idempotent_recovery(self):
        # Pause after fixture reaping and during finalization, then kill the
        # supervisor only. No child is left behind by this crash fixture.
        script = """
import sys
from threading import Event
sys.path.insert(0, sys.argv[1])
import stream_supervisor as supervisor
def pause(self):
    (self._stage / 'manifest.json').write_bytes(b'{')
    Event().wait(10)
    raise KeyboardInterrupt
supervisor.StreamCapture._write_receipt = pause
supervisor.run_synthetic(sys.argv[2], sys.argv[3], 'interleaved')
"""
        env = {"SystemRoot": os.environ["SystemRoot"]} if os.name == "nt" else {"LANG": "C"}
        child = subprocess.Popen([sys.executable, "-I", "-B", "-c", script,
                                  str(Path(__file__).parent.resolve()), str(self.root), self.attempt],
                                 cwd=self.root, env=env, stdin=subprocess.DEVNULL,
                                 stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, shell=False, close_fds=True)
        attempt = supervisor.attempt_path(self.root, self.attempt)
        try:
            deadline = monotonic() + 5
            while not list(attempt.glob("ocr-streams-*/manifest.json")) and monotonic() < deadline:
                self.assertIsNone(child.poll())
                sleep(0.01)
            paths = list(attempt.glob("ocr-streams-*/manifest.json"))
            self.assertEqual(len(paths), 1)
            self.assertEqual(paths[0].read_bytes(), b"{")
            self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=False),
                             "owner_not_confirmed")
        finally:
            if child.poll() is None:
                child.kill()
            child.wait(timeout=2)
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "removed")
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "absent")

    def test_unconfirmed_reader_join_preserves_attempt(self):
        release = Event()
        sinks, children, workers = [], [], []
        original_capture = supervisor.StreamCapture
        original_popen = supervisor.subprocess.Popen

        def capture(parent):
            sink = original_capture(parent)
            sinks.append(sink)
            return sink

        def launch(*args, **options):
            child = original_popen(*args, **options)
            children.append(child)
            return child

        def blocked_read():
            release.wait()
            return None

        path = supervisor.attempt_path(self.root, self.attempt)
        try:
            with patch.object(supervisor, "JOIN", 0.05), \
                 patch.object(supervisor, "pipe_reader", new=lambda _pipe: blocked_read), \
                 patch.object(supervisor, "StreamCapture", new=capture), \
                 patch.object(supervisor.subprocess, "Popen", new=launch):
                result = supervisor.run_synthetic(self.root, self.attempt, "empty", runtime=0.2)
            self.assertEqual(result.status, "shutdown_unconfirmed")
            self.assertFalse(result.cleanup_complete)
            self.assertIsNone(result.capture)
            self.assertTrue(path.exists())
            self.assertEqual(len(list(path.glob("ocr-streams-*"))), 1)
            self.assertEqual(len(children), 1)
            self.assertIsNotNone(children[0].returncode)
            workers = [thread for thread in threads() if thread.name.startswith("ocr-synthetic-")]
            self.assertEqual(len(workers), 2)
            self.assertTrue(all(worker.is_alive() for worker in workers))
        finally:
            release.set()
            deadline = monotonic() + 2
            for worker in workers:
                worker.join(max(0, deadline - monotonic()))
        self.assertFalse(any(worker.is_alive() for worker in workers))
        self.assertTrue(all(pipe.closed for pipe in (children[0].stdin, children[0].stdout, children[0].stderr)))
        self.assertEqual(len(sinks), 1)
        sinks[0].__exit__(None, None, None)
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "removed")
        self.assertFalse(path.exists())

    def test_unowned_and_unexpected_attempts_are_left_untouched(self):
        path = supervisor.attempt_path(self.root, self.attempt)
        path.mkdir()
        marker = path / supervisor.OWNER
        marker.write_bytes(b"not ours")
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "unowned")
        self.assertEqual(marker.read_bytes(), b"not ours")
        marker.write_text(f"tv-r74-pipe-v1:{self.attempt}\n", encoding="ascii", newline="\n")
        sentinel = path / "unexpected"
        sentinel.write_bytes(b"keep")
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "unowned")
        self.assertEqual(sentinel.read_bytes(), b"keep")
        self.assertEqual(supervisor.recover_incomplete(self.root, "../bad", owner_stopped=True), "cleanup_failed")


def altered_stat(info, *, mode=None, reparse=False):
    attrs = {key: getattr(info, key) for key in dir(info) if key.startswith("st_")}
    if mode is not None:
        attrs["st_mode"] = mode
    if reparse:
        attrs["st_file_attributes"] = 0x400
    return SimpleNamespace(**attrs)


class RecoveryTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.attempt = supervisor.new_attempt_id()

    def attempt_path(self):
        return supervisor.attempt_path(self.root, self.attempt)

    def tombstone_path(self):
        path = self.attempt_path()
        return path.with_name(path.name + supervisor.TOMBSTONE_SUFFIX)

    def marker_bytes(self):
        return f"tv-r74-pipe-v1:{self.attempt}\n".encode("ascii")

    def build_attempt(self, *, marker=True, spool=True):
        path = self.attempt_path()
        path.mkdir(mode=0o700)
        if marker:
            (path / supervisor.OWNER).write_bytes(self.marker_bytes())
        if spool:
            spool = path / "ocr-streams-abcdef12"
            spool.mkdir()
            (spool / "stdout").write_bytes(b"o" * 16)
            (spool / "stderr").write_bytes(b"e" * 16)
            (spool / "manifest.json").write_bytes(b"{}\n")
        return path

    def write_tombstone(self, payload=None):
        tomb = self.tombstone_path()
        tomb.write_bytes(self.marker_bytes() if payload is None else payload)
        return tomb

    def assert_absent(self):
        self.assertFalse(self.attempt_path().exists())
        self.assertFalse(self.tombstone_path().exists())

    def spawn_paused_recoverer(self, ready, release):
        script = """
import sys, time
from pathlib import Path
sys.path.insert(0, sys.argv[1])
import stream_supervisor as supervisor
root, attempt, ready, release = sys.argv[2], sys.argv[3], Path(sys.argv[4]), Path(sys.argv[5])
target = supervisor.attempt_path(Path(root), attempt) / "ocr-streams-abcdef12" / "stdout"
original = Path.unlink
paused = [False]
def unlink(self, *args, **kwargs):
    if self == target and not paused[0]:
        paused[0] = True
        ready.write_bytes(b"ready")
        deadline = time.monotonic() + 10
        while not release.exists():
            if time.monotonic() >= deadline:
                raise SystemExit(3)
            time.sleep(0.005)
    return original(self, *args, **kwargs)
Path.unlink = unlink
print(supervisor.recover_incomplete(Path(root), attempt, owner_stopped=True))
"""
        env = {"SystemRoot": os.environ["SystemRoot"]} if os.name == "nt" else {"LANG": "C"}
        return subprocess.Popen(
            [sys.executable, "-I", "-B", "-c", script,
             str(Path(__file__).parent.resolve()), str(self.root), self.attempt,
             str(ready), str(release)],
            cwd=self.root, env=env, stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
            shell=False, close_fds=True)

    def wait_for_ready(self, child, ready):
        deadline = monotonic() + 5
        while not ready.exists() and monotonic() < deadline:
            if child.poll() is not None:
                out, err = child.communicate()
                self.fail(f"child exited early: {child.returncode} {out!r} {err!r}")
            sleep(0.01)
        self.assertTrue(ready.exists())

    def test_marker_loss_then_rmdir_failure_recovers(self):
        path = self.build_attempt()
        original_rmdir = Path.rmdir
        failures = [1]

        def flaky_rmdir(target, *args, **kwargs):
            if target == path and failures[0]:
                failures[0] -= 1
                raise OSError("injected final attempt rmdir failure")
            return original_rmdir(target, *args, **kwargs)

        with patch.object(Path, "rmdir", flaky_rmdir):
            first = supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True)
        self.assertEqual(first, "cleanup_failed")
        self.assertFalse((path / supervisor.OWNER).exists())
        self.assertTrue(self.tombstone_path().is_file())
        self.assertTrue(path.exists())
        self.assertEqual(list(path.iterdir()), [])
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "removed")
        self.assert_absent()
        self.assertEqual(list(self.root.iterdir()), [])
        for _ in range(2):
            self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "absent")

    def test_member_unlink_failures_are_retryable(self):
        for member_name in ("stdout", "stderr", "manifest.json"):
            with self.subTest(member=member_name):
                self.attempt = supervisor.new_attempt_id()
                path = self.build_attempt()
                target = path / "ocr-streams-abcdef12" / member_name
                original_unlink = Path.unlink
                failed = [False]

                def flaky_unlink(item, *args, **kwargs):
                    if item == target and not failed[0]:
                        failed[0] = True
                        raise OSError("injected member unlink failure")
                    return original_unlink(item, *args, **kwargs)

                with patch.object(Path, "unlink", flaky_unlink):
                    first = supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True)
                self.assertEqual(first, "cleanup_failed")
                self.assertTrue(target.exists())
                self.assertTrue(self.tombstone_path().is_file())
                self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "removed")
                self.assert_absent()
                self.assertEqual(list(self.root.iterdir()), [])

    def test_spool_directory_removal_failure_is_retryable(self):
        path = self.build_attempt()
        spool = path / "ocr-streams-abcdef12"
        original_rmdir = Path.rmdir
        failed = [False]

        def flaky_rmdir(target, *args, **kwargs):
            if target == spool and not failed[0]:
                failed[0] = True
                raise OSError("injected spool removal failure")
            return original_rmdir(target, *args, **kwargs)

        with patch.object(Path, "rmdir", flaky_rmdir):
            first = supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True)
        self.assertEqual(first, "cleanup_failed")
        self.assertTrue(spool.is_dir())
        self.assertEqual(list(spool.iterdir()), [])
        self.assertTrue(self.tombstone_path().is_file())
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "removed")
        self.assert_absent()

    def test_tombstone_removal_failure_is_retryable(self):
        path = self.build_attempt()
        tomb = self.tombstone_path()
        original_unlink = os.unlink
        failed = [False]

        def flaky_unlink(target, *args, **kwargs):
            if Path(target) == tomb and not failed[0]:
                failed[0] = True
                raise OSError("injected tombstone removal failure")
            return original_unlink(target, *args, **kwargs)

        with patch.object(supervisor.os, "unlink", flaky_unlink):
            first = supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True)
        self.assertEqual(first, "cleanup_failed")
        self.assertFalse(path.exists())
        self.assertTrue(tomb.is_file())
        self.assertEqual(tomb.read_bytes(), self.marker_bytes())
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "removed")
        self.assert_absent()
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "absent")

    def test_owner_marker_move_failure_leaves_attempt_intact(self):
        path = self.build_attempt()
        marker = path / supervisor.OWNER
        original_rename = os.rename
        failed = [False]

        def flaky_rename(src, dst, *args, **kwargs):
            if Path(src) == marker and not failed[0]:
                failed[0] = True
                raise OSError("injected marker move failure")
            return original_rename(src, dst, *args, **kwargs)

        with patch.object(supervisor.os, "rename", flaky_rename):
            first = supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True)
        self.assertEqual(first, "cleanup_failed")
        self.assertEqual(marker.read_bytes(), self.marker_bytes())
        self.assertFalse(self.tombstone_path().exists())
        self.assertTrue((path / "ocr-streams-abcdef12" / "stdout").exists())
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "removed")
        self.assert_absent()

    def test_marker_loss_with_valid_tombstone_recovers(self):
        path = self.build_attempt(marker=False)
        self.write_tombstone()
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "removed")
        self.assert_absent()
        self.assertFalse(path.exists())
        self.assertEqual(list(self.root.iterdir()), [])

    def test_tombstone_only_and_repeated_absence(self):
        tomb = self.write_tombstone()
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "removed")
        self.assertFalse(tomb.exists())
        for _ in range(3):
            self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "absent")
        self.assertEqual(list(self.root.iterdir()), [])

    def test_malformed_foreign_tombstone_is_unowned(self):
        payloads = (
            b"not ours",
            b"",
            self.marker_bytes()[:-1],
            self.marker_bytes() + b"x",
            f"tv-r74-pipe-v1:{'0' * 32}\n".encode("ascii"),
        )
        for payload in payloads:
            with self.subTest(payload=payload):
                self.attempt = supervisor.new_attempt_id()
                path = self.build_attempt(marker=False)
                tomb = self.write_tombstone(payload)
                before = sorted(item.name for item in path.iterdir())
                self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "unowned")
                self.assertTrue(tomb.is_file())
                self.assertEqual(tomb.read_bytes(), payload)
                self.assertEqual(sorted(item.name for item in path.iterdir()), before)

    def test_missing_marker_without_tombstone_is_unowned(self):
        for spool in (False, True):
            with self.subTest(spool=spool):
                self.attempt = supervisor.new_attempt_id()
                path = self.build_attempt(marker=False, spool=spool)
                before = sorted(item.name for item in path.iterdir())
                self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "unowned")
                self.assertTrue(path.is_dir())
                self.assertFalse(self.tombstone_path().exists())
                self.assertEqual(sorted(item.name for item in path.iterdir()), before)

    def test_active_marker_and_tombstone_conflict_is_unowned(self):
        path = self.build_attempt()
        self.write_tombstone()
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "unowned")
        self.assertTrue((path / supervisor.OWNER).exists())
        self.assertTrue(self.tombstone_path().is_file())
        self.assertTrue((path / "ocr-streams-abcdef12" / "stdout").exists())

    def test_unexpected_attempt_and_spool_members_untouched(self):
        cases = ("root_file", "root_dir", "bad_spool_name", "extra_spool", "spool_member")
        for case in cases:
            with self.subTest(case=case):
                self.attempt = supervisor.new_attempt_id()
                path = self.build_attempt()
                spool = path / "ocr-streams-abcdef12"
                if case == "root_file":
                    protected = path / "unexpected"
                    protected.write_bytes(b"keep")
                elif case == "root_dir":
                    protected = path / "nested"
                    protected.mkdir()
                    (protected / "keep").write_bytes(b"keep")
                elif case == "bad_spool_name":
                    protected = path / "ocr-streams-bad"
                    protected.mkdir()
                    (protected / "keep").write_bytes(b"keep")
                elif case == "extra_spool":
                    protected = path / "ocr-streams-second12"
                    protected.mkdir()
                    (protected / "keep").write_bytes(b"keep")
                else:
                    protected = spool / "extra"
                    protected.write_bytes(b"keep")
                self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "unowned")
                self.assertTrue(protected.exists())
                self.assertTrue((path / supervisor.OWNER).is_file())
                self.assertTrue((spool / "stdout").is_file())
                self.assertFalse(self.tombstone_path().exists())

    def test_reparse_point_attempt_and_tombstone_unowned(self):
        path = self.build_attempt()
        original_lstat = Path.lstat

        def reparse_attempt(target):
            info = original_lstat(target)
            if target == path:
                return altered_stat(info, reparse=True)
            return info

        with patch.object(Path, "lstat", reparse_attempt):
            self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "unowned")
        self.assertTrue((path / supervisor.OWNER).is_file())
        self.assertFalse(self.tombstone_path().exists())

        self.attempt = supervisor.new_attempt_id()
        path = self.build_attempt(marker=False)
        tomb = self.write_tombstone()

        def reparse_tombstone(target):
            info = original_lstat(target)
            if target == tomb:
                return altered_stat(info, reparse=True)
            return info

        with patch.object(Path, "lstat", reparse_tombstone):
            self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "unowned")
        self.assertTrue(tomb.is_file())
        self.assertTrue(path.is_dir())

    def test_symlink_mode_entries_unowned(self):
        cases = ("attempt", "tombstone", "spool_member")
        for case in cases:
            with self.subTest(case=case):
                self.attempt = supervisor.new_attempt_id()
                path = self.build_attempt(marker=case != "tombstone")
                if case == "tombstone":
                    target = self.write_tombstone()
                elif case == "attempt":
                    target = path
                else:
                    target = path / "ocr-streams-abcdef12" / "stdout"
                original_lstat = Path.lstat

                def symlink_stat(item):
                    info = original_lstat(item)
                    if item == target:
                        return altered_stat(info, mode=stat.S_IFLNK | 0o777)
                    return info

                with patch.object(Path, "lstat", symlink_stat):
                    self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "unowned")
                self.assertTrue(target.exists())
                self.assertTrue(path.is_dir())
                if case != "tombstone":
                    self.assertTrue((path / "ocr-streams-abcdef12" / "stdout").is_file())

    def test_owner_not_confirmed_never_touches_active_or_tombstone_state(self):
        path = self.build_attempt()
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=False),
                         "owner_not_confirmed")
        self.assertTrue((path / supervisor.OWNER).is_file())
        self.assertFalse(self.tombstone_path().exists())

        self.attempt = supervisor.new_attempt_id()
        path = self.build_attempt(marker=False)
        tomb = self.write_tombstone()
        before = sorted(item.name for item in path.iterdir())
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=False),
                         "owner_not_confirmed")
        self.assertTrue(tomb.is_file())
        self.assertEqual(sorted(item.name for item in path.iterdir()), before)

    def test_complete_looking_spool_is_deleted_not_promoted(self):
        path = self.build_attempt()
        spool = path / "ocr-streams-abcdef12"
        stdout, stderr = b"o" * 16, b"e" * 16
        manifest = json.dumps({
            "schema": 1,
            "streams": {
                "stdout": {"bytes": 16, "sha256": sha256(stdout).hexdigest()},
                "stderr": {"bytes": 16, "sha256": sha256(stderr).hexdigest()},
            },
            "total_bytes": 32,
        }, sort_keys=True, separators=(",", ":")).encode("ascii") + b"\n"
        (spool / "stdout").write_bytes(stdout)
        (spool / "stderr").write_bytes(stderr)
        (spool / "manifest.json").write_bytes(manifest)
        result = supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True)
        self.assertEqual(result, "removed")
        self.assertIsInstance(result, str)
        self.assert_absent()
        self.assertEqual(list(self.root.iterdir()), [])

    def test_concurrent_thread_recovery_has_single_claim(self):
        path = self.build_attempt()
        target = path / "ocr-streams-abcdef12" / "stdout"
        entered, release = Event(), Event()
        original_unlink = Path.unlink

        def paused_unlink(item, *args, **kwargs):
            if item == target and not entered.is_set():
                entered.set()
                if not release.wait(5):
                    raise OSError("test wait timeout")
            return original_unlink(item, *args, **kwargs)

        results, errors = [], []

        def recover():
            try:
                results.append(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True))
            except BaseException as exc:
                errors.append(exc)

        with patch.object(Path, "unlink", paused_unlink):
            worker = Thread(target=recover, daemon=True)
            worker.start()
            try:
                self.assertTrue(entered.wait(5))
                second = supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True)
                self.assertEqual(second, "cleanup_busy")
                self.assertTrue(path.exists())
                self.assertTrue(self.tombstone_path().is_file())
                self.assertTrue(target.exists())
            finally:
                release.set()
                worker.join(5)
        self.assertFalse(worker.is_alive())
        self.assertEqual(errors, [])
        self.assertEqual(results, ["removed"])
        self.assert_absent()
        self.assertEqual(list(self.root.iterdir()), [])
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "absent")

    def test_cross_process_recovery_claim_is_exclusive(self):
        path = self.build_attempt()
        ready, release = self.root / "ready", self.root / "release"
        child = self.spawn_paused_recoverer(ready, release)
        try:
            self.wait_for_ready(child, ready)
            second = supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True)
            self.assertEqual(second, "cleanup_busy")
            self.assertTrue(path.exists())
            self.assertTrue((path / "ocr-streams-abcdef12" / "stdout").exists())
            self.assertTrue(self.tombstone_path().is_file())
            release.write_bytes(b"go")
            out, err = child.communicate(timeout=10)
        finally:
            if child.poll() is None:
                child.kill()
                child.wait(timeout=5)
            if child.stdout is not None:
                child.stdout.close()
            if child.stderr is not None:
                child.stderr.close()
        self.assertEqual(child.returncode, 0, err)
        self.assertEqual(out.strip(), "removed")
        self.assertEqual(err, "")
        self.assert_absent()
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "absent")

    def test_crashed_claimant_releases_lock_for_retry(self):
        path = self.build_attempt()
        ready, release = self.root / "ready", self.root / "release"
        child = self.spawn_paused_recoverer(ready, release)
        try:
            self.wait_for_ready(child, ready)
            self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True),
                             "cleanup_busy")
            child.kill()
            child.wait(timeout=5)
        finally:
            if child.poll() is None:
                child.kill()
                child.wait(timeout=5)
            if child.stdout is not None:
                child.stdout.close()
            if child.stderr is not None:
                child.stderr.close()
        self.assertTrue(self.tombstone_path().is_file())
        self.assertTrue(path.exists())
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "removed")
        self.assert_absent()
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "absent")


class ShortWrite:
    def __init__(self, output):
        self.output = output

    @property
    def closed(self):
        return self.output.closed

    def write(self, data):
        self.output.write(data[:1])
        return 1

    def flush(self):
        return self.output.flush()

    def close(self):
        return self.output.close()


class WrongContentWrite(ShortWrite):
    def write(self, data):
        self.output.write(b"x" * len(data))
        return len(data)


class FlushFailure(ShortWrite):
    def write(self, data):
        return self.output.write(data)

    def flush(self):
        raise OSError("private flush fixture")


class CloseFailure(ShortWrite):
    def write(self, data):
        return self.output.write(data)

    def close(self):
        self.output.close()
        raise OSError("private close fixture")


class InitializationFailureTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.attempt = supervisor.new_attempt_id()

    def attempt_path(self):
        return supervisor.attempt_path(self.root, self.attempt)

    def tombstone_path(self):
        path = self.attempt_path()
        return path.with_name(path.name + supervisor.TOMBSTONE_SUFFIX)

    def temp_path(self):
        return self.attempt_path() / supervisor.TEMP_OWNER

    def marker_bytes(self):
        return f"tv-r74-pipe-v1:{self.attempt}\n".encode("ascii")

    def run_without_launch(self, mode="empty"):
        with patch.object(supervisor.subprocess, "Popen") as popen:
            result = supervisor.run_synthetic(self.root, self.attempt, mode)
        popen.assert_not_called()
        return result

    def assert_init_failure(self, result, *, cleanup_complete, status="initialization_error"):
        self.assertEqual(result.status, status)
        self.assertIsNone(result.capture)
        self.assertEqual(result.cleanup_complete, cleanup_complete)

    def test_attempt_directory_creation_failure_is_clean(self):
        path = self.attempt_path()
        original_mkdir = Path.mkdir

        def failing_mkdir(target, *args, **kwargs):
            if target == path:
                raise OSError("private mkdir fixture")
            return original_mkdir(target, *args, **kwargs)

        with patch.object(Path, "mkdir", failing_mkdir):
            result = self.run_without_launch()
        self.assert_init_failure(result, cleanup_complete=True)
        self.assertFalse(path.exists())
        self.assertEqual(list(self.root.iterdir()), [])

    def test_marker_open_failure_cleans_new_attempt(self):
        temp = self.temp_path()
        original_open = Path.open

        def failing_open(target, *args, **kwargs):
            if target == temp and args and args[0] == "xb":
                raise OSError("private open fixture")
            return original_open(target, *args, **kwargs)

        with patch.object(Path, "open", failing_open):
            result = self.run_without_launch()
        self.assert_init_failure(result, cleanup_complete=True)
        self.assertFalse(self.attempt_path().exists())
        self.assertEqual(list(self.root.iterdir()), [])

    def test_marker_write_flush_close_and_verification_failures_clean(self):
        cases = (
            ("partial_write", ShortWrite),
            ("wrong_content", WrongContentWrite),
            ("flush", FlushFailure),
            ("close", CloseFailure),
        )
        for name, wrapper in cases:
            with self.subTest(kind=name):
                self.attempt = supervisor.new_attempt_id()
                temp = self.temp_path()
                original_open = Path.open

                def opening(target, *args, **kwargs):
                    if target == temp and args and args[0] == "xb":
                        return wrapper(original_open(target, *args, **kwargs))
                    return original_open(target, *args, **kwargs)

                with patch.object(Path, "open", opening):
                    result = self.run_without_launch()
                self.assert_init_failure(result, cleanup_complete=True)
                self.assertFalse(self.attempt_path().exists())
                self.assertFalse(self.tombstone_path().exists())
                self.assertEqual(list(self.root.iterdir()), [])

    def test_marker_atomic_publication_failure_cleans_up(self):
        with patch.object(supervisor.os, "replace", side_effect=OSError("private replace fixture")):
            result = self.run_without_launch()
        self.assert_init_failure(result, cleanup_complete=True)
        self.assertFalse(self.attempt_path().exists())
        self.assertEqual(list(self.root.iterdir()), [])

    def test_publication_interruption_cleans_up(self):
        with patch.object(supervisor.os, "replace", side_effect=KeyboardInterrupt):
            result = self.run_without_launch()
        self.assert_init_failure(result, cleanup_complete=True, status="interrupted")
        self.assertFalse(self.attempt_path().exists())
        self.assertEqual(list(self.root.iterdir()), [])

    def test_interrupted_initialization_cleanup_failure_preserves_unowned_directory(self):
        path = self.attempt_path()
        original_rmdir = Path.rmdir

        def failing_rmdir(target, *args, **kwargs):
            if target == path:
                raise OSError("private cleanup failure")
            return original_rmdir(target, *args, **kwargs)

        with patch.object(supervisor.os, "replace", side_effect=KeyboardInterrupt), \
             patch.object(Path, "rmdir", failing_rmdir):
            result = self.run_without_launch()
        self.assert_init_failure(result, cleanup_complete=False, status="interrupted")
        self.assertTrue(path.is_dir())
        self.assertFalse((path / supervisor.OWNER).exists())
        self.assertFalse((path / supervisor.TEMP_OWNER).exists())
        self.assertFalse(self.tombstone_path().exists())
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "unowned")
        self.assertTrue(path.is_dir())
        self.assertFalse(self.tombstone_path().exists())

    def test_preexisting_tombstone_or_attempt_blocks_initialization(self):
        path = self.attempt_path()
        tomb = self.tombstone_path()
        tomb.write_bytes(self.marker_bytes())
        result = self.run_without_launch()
        self.assert_init_failure(result, cleanup_complete=False)
        self.assertFalse(path.exists())
        self.assertTrue(tomb.is_file())
        self.assertEqual(tomb.read_bytes(), self.marker_bytes())

        tomb.unlink()
        path.mkdir()
        sentinel = path / "sentinel"
        sentinel.write_bytes(b"keep")
        result = self.run_without_launch()
        self.assert_init_failure(result, cleanup_complete=False)
        self.assertEqual(sentinel.read_bytes(), b"keep")
        self.assertFalse((path / supervisor.OWNER).exists())
        self.assertEqual(sorted(item.name for item in path.iterdir()), ["sentinel"])

    def test_initialization_failure_is_sanitized_and_silent(self):
        temp = self.temp_path()
        original_open = Path.open

        def failing_open(target, *args, **kwargs):
            if target == temp and args and args[0] == "xb":
                raise OSError("private fixture content")
            return original_open(target, *args, **kwargs)

        out, err = io.StringIO(), io.StringIO()
        with patch.object(Path, "open", failing_open), \
             patch.object(supervisor.subprocess, "Popen") as popen, \
             redirect_stdout(out), redirect_stderr(err):
            result = supervisor.run_synthetic(self.root, self.attempt, "empty")
        popen.assert_not_called()
        self.assertNotIn("private fixture content", repr(result))
        self.assertEqual((out.getvalue(), err.getvalue()), ("", ""))
        self.assertEqual(result.status, "initialization_error")
        self.assertIsNone(result.capture)
        self.assertTrue(result.cleanup_complete)
        self.assertFalse(self.attempt_path().exists())

    def test_abrupt_initialization_crash_is_quarantined_unowned(self):
        script = """
import sys, time
from pathlib import Path
sys.path.insert(0, sys.argv[1])
import stream_supervisor as supervisor
root, attempt, ready = Path(sys.argv[2]), sys.argv[3], Path(sys.argv[4])
original = supervisor.os.replace
def pause(src, dst, *args, **kwargs):
    ready.write_bytes(b"ready")
    time.sleep(10)
    return original(src, dst, *args, **kwargs)
supervisor.os.replace = pause
supervisor.run_synthetic(root, attempt, "empty")
"""
        path = self.attempt_path()
        temp = self.temp_path()
        ready = self.root / "ready"
        env = {"SystemRoot": os.environ["SystemRoot"]} if os.name == "nt" else {"LANG": "C"}
        child = subprocess.Popen(
            [sys.executable, "-I", "-B", "-c", script,
             str(Path(__file__).parent.resolve()), str(self.root), self.attempt, str(ready)],
            cwd=self.root, env=env, stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            shell=False, close_fds=True)
        try:
            deadline = monotonic() + 5
            while not ready.exists() and monotonic() < deadline:
                self.assertIsNone(child.poll())
                sleep(0.01)
            self.assertTrue(ready.exists())
            self.assertIsNone(child.poll())
            child.kill()
            child.wait(timeout=5)
        finally:
            if child.poll() is None:
                child.kill()
                child.wait(timeout=5)
        self.assertTrue(path.is_dir())
        self.assertFalse((path / supervisor.OWNER).exists())
        self.assertTrue(temp.is_file())
        self.assertEqual(temp.read_bytes(), self.marker_bytes())
        self.assertFalse(self.tombstone_path().exists())
        self.assertEqual(supervisor.recover_incomplete(self.root, self.attempt, owner_stopped=True), "unowned")
        self.assertTrue(path.is_dir())
        self.assertTrue(temp.is_file())
        self.assertFalse(self.tombstone_path().exists())
