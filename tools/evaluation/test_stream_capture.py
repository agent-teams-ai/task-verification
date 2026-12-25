# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 alibaba/open-code-review Contributors

from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stderr, redirect_stdout
import hashlib
import io
import json
from pathlib import Path
import tempfile
from threading import Barrier
import tracemalloc
import unittest
from unittest.mock import patch

import stream_capture as capture


class StreamCaptureTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.parent = Path(temporary.name)

    def assert_rejected(self, result, status):
        self.assertEqual(result.status, status)
        self.assertIsNone(result.spool)
        self.assertTrue(result.cleanup_complete)
        self.assertLessEqual(result.total_bytes, capture.STREAM_LIMIT)
        self.assertEqual(list(self.parent.iterdir()), [])

    def record(self, stdout=b"", stderr=b""):
        with capture.StreamCapture(self.parent) as sink:
            capture.drain_reader(sink, "stdout", io.BytesIO(stdout))
            capture.drain_reader(sink, "stderr", io.BytesIO(stderr))
            return sink.finish()

    def assert_complete(self, result, stdout, stderr):
        self.assertEqual(result.status, "complete")
        self.assertEqual((result.stdout_bytes, result.stderr_bytes), (len(stdout), len(stderr)))
        self.assertEqual(result.total_bytes, len(stdout) + len(stderr))
        receipt = json.loads((result.spool / "manifest.json").read_bytes())
        self.assertEqual(receipt, {
            "schema": 1,
            "streams": {
                "stdout": {"bytes": len(stdout), "sha256": hashlib.sha256(stdout).hexdigest()},
                "stderr": {"bytes": len(stderr), "sha256": hashlib.sha256(stderr).hexdigest()},
            },
            "total_bytes": len(stdout) + len(stderr),
        })
        self.assertEqual((result.spool / "stdout").read_bytes(), stdout)
        self.assertEqual((result.spool / "stderr").read_bytes(), stderr)

    def test_empty_streams(self):
        self.assert_complete(self.record(), b"", b"")

    def test_stdout_at_limit(self):
        data = b"o" * capture.STREAM_LIMIT
        self.assert_complete(self.record(stdout=data), data, b"")

    def test_stderr_at_limit(self):
        data = b"e" * capture.STREAM_LIMIT
        self.assert_complete(self.record(stderr=data), b"", data)

    def test_combined_at_limit(self):
        stdout = b"o" * (capture.STREAM_LIMIT // 2)
        stderr = b"e" * (capture.STREAM_LIMIT - len(stdout))
        self.assert_complete(self.record(stdout, stderr), stdout, stderr)

    def test_combined_one_byte_over_limit(self):
        self.assert_rejected(self.record(b"o" * capture.STREAM_LIMIT, b"e"), "overflow")

    def test_concurrent_producers_share_one_budget_and_drain_to_eof(self):
        gate = Barrier(2, timeout=5)
        chunk = b"a" * capture.READ_SIZE
        reads = capture.STREAM_LIMIT // (2 * capture.READ_SIZE) + 1

        class Reader:
            count = 0

            def read(self, size):
                if self.count == reads:
                    return b""
                gate.wait()
                self.count += 1
                return chunk

        readers = [Reader(), Reader()]
        with capture.StreamCapture(self.parent) as sink, ThreadPoolExecutor(max_workers=2) as pool:
            tasks = [pool.submit(capture.drain_reader, sink, name, reader)
                     for name, reader in zip(capture.STREAMS, readers)]
            for task in tasks:
                task.result(timeout=10)
            result = sink.finish()
        self.assertEqual([reader.count for reader in readers], [reads, reads])
        self.assertEqual(result.total_bytes, capture.STREAM_LIMIT)
        self.assert_rejected(result, "overflow")

    def test_interleaved_small_chunks_preserve_stream_order(self):
        with capture.StreamCapture(self.parent) as sink:
            for _ in range(4096):
                sink.feed("stdout", b"ab")
                sink.feed("stderr", b"cd")
            sink.eof("stderr")
            sink.eof("stdout")
            result = sink.finish()
        self.assert_complete(result, b"ab" * 4096, b"cd" * 4096)

    def test_oversized_individual_chunk_never_written(self):
        with capture.StreamCapture(self.parent) as sink, patch.object(capture, "write_exact") as write:
            self.assertEqual(sink.feed("stderr", b"x" * (capture.STREAM_LIMIT + 1)), "overflow")
            sink.eof("stdout")
            sink.eof("stderr")
            result = sink.finish()
        write.assert_not_called()
        self.assertEqual(result.total_bytes, 0)
        self.assert_rejected(result, "overflow")

    def test_either_missing_eof_rejects(self):
        for name in capture.STREAMS:
            with self.subTest(name=name), capture.StreamCapture(self.parent) as sink:
                sink.feed(name, b"data")
                sink.eof(name)
                self.assert_rejected(sink.finish(), "missing_eof")

    def test_feed_after_eof_rejects(self):
        with capture.StreamCapture(self.parent) as sink:
            sink.eof("stdout")
            sink.feed("stdout", b"late")
            sink.eof("stderr")
            self.assert_rejected(sink.finish(), "invalid_stream")

    def test_reader_error_is_sanitized_and_rejects(self):
        class Reader:
            def read(self, _size):
                raise OSError("private fixture")

        with capture.StreamCapture(self.parent) as sink:
            capture.drain_reader(sink, "stdout", Reader())
            capture.drain_reader(sink, "stderr", io.BytesIO(b"data"))
            result = sink.finish()
        self.assertNotIn("private fixture", repr(result))
        self.assert_rejected(result, "read_error")

    def test_partial_write_rejects(self):
        class ShortWriter:
            def __init__(self, output):
                self.output = output

            @property
            def closed(self):
                return self.output.closed

            def close(self):
                self.output.close()

            def write(self, data):
                return self.output.write(data[:1])

        original_open = capture.open_output
        with patch.object(capture, "open_output", side_effect=lambda path: ShortWriter(original_open(path))):
            self.assert_rejected(self.record(b"data"), "write_error")

    def test_cancellation_rejects_even_with_both_eofs(self):
        with capture.StreamCapture(self.parent) as sink:
            sink.feed("stdout", b"data")
            sink.cancel()
            sink.eof("stdout")
            sink.eof("stderr")
            self.assert_rejected(sink.finish(), "cancelled")

    def test_read_interruption_leaves_no_receipt(self):
        class Reader:
            def read(self, _size):
                raise KeyboardInterrupt

        with self.assertRaises(KeyboardInterrupt), capture.StreamCapture(self.parent) as sink:
            sink.feed("stderr", b"data")
            capture.drain_reader(sink, "stdout", Reader())
        self.assertEqual(list(self.parent.iterdir()), [])

    def test_manifest_partial_write_rejects(self):
        original = capture.write_exact

        def partial_manifest(output, data):
            if data.startswith(b'{"schema":'):
                output.write(data[:5])
                raise OSError("synthetic finalization failure")
            original(output, data)

        with patch.object(capture, "write_exact", side_effect=partial_manifest):
            self.assert_rejected(self.record(b"data"), "finalization_error")

    def test_finalization_interruption_leaves_no_receipt(self):
        with self.assertRaises(KeyboardInterrupt), capture.StreamCapture(self.parent) as sink:
            sink.feed("stdout", b"data")
            sink.eof("stdout")
            sink.eof("stderr")
            with patch.object(capture.os, "fsync", side_effect=KeyboardInterrupt):
                sink.finish()
        self.assertEqual(list(self.parent.iterdir()), [])

    def test_hash_read_back_rejects_different_bytes(self):
        def corrupt(output, data):
            output.write(b"y" * len(data))

        with patch.object(capture, "write_exact", side_effect=corrupt):
            self.assert_rejected(self.record(b"data"), "finalization_error")

    def test_no_terminal_forwarding(self):
        stdout, stderr = io.StringIO(), io.StringIO()
        with redirect_stdout(stdout), redirect_stderr(stderr):
            result = self.record(b"fixture stdout", b"fixture stderr")
        self.assert_complete(result, b"fixture stdout", b"fixture stderr")
        self.assertEqual((stdout.getvalue(), stderr.getvalue()), ("", ""))

    def test_generated_overflow_drain_has_bounded_memory(self):
        class GeneratedReader:
            remaining = 128

            def read(self, size):
                if not self.remaining:
                    return b""
                self.remaining -= 1
                return b"z" * size

        stdout, stderr = GeneratedReader(), GeneratedReader()
        with capture.StreamCapture(self.parent) as sink:
            tracemalloc.start()
            try:
                capture.drain_reader(sink, "stdout", stdout)
                capture.drain_reader(sink, "stderr", stderr)
                _, peak = tracemalloc.get_traced_memory()
            finally:
                tracemalloc.stop()
            result = sink.finish()
        self.assertEqual((stdout.remaining, stderr.remaining), (0, 0))
        self.assertLess(peak, 8 * capture.READ_SIZE)
        self.assert_rejected(result, "overflow")
