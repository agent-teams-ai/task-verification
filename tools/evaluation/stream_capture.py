# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 alibaba/open-code-review Contributors

"""Private, bounded capture for two independently drained byte streams."""

from dataclasses import dataclass
import hashlib
import json
import os
from pathlib import Path
import tempfile
from threading import Lock


STREAM_LIMIT = 1024 * 1024
READ_SIZE = 64 * 1024
STREAMS = ("stdout", "stderr")


@dataclass(frozen=True)
class CaptureResult:
    status: str
    stdout_bytes: int
    stderr_bytes: int
    spool: Path | None = None
    cleanup_complete: bool = True

    @property
    def total_bytes(self):
        return self.stdout_bytes + self.stderr_bytes


def open_output(path):
    return path.open("xb", buffering=0)


def write_exact(output, data):
    if output.write(data) != len(data):
        raise OSError("short capture write")


class StreamCapture:
    """Use with a trusted private parent. Feed from independently drained readers.

    A caller reports EOF or a read failure for each stream. It owns reader and
    producer shutdown; this sink never reads a pipe, waits for EOF, or starts
    a process. After a failure, feeds are discarded so readers can keep draining.
    Only the spool returned by a successful finish is a complete capture.
    """

    def __init__(self, parent):
        self._parent = Path(parent)
        self._lock = Lock()
        self._stage = None
        self._files = {}
        self._counts = dict.fromkeys(STREAMS, 0)
        self._hashes = {name: hashlib.sha256() for name in STREAMS}
        self._eof = set()
        self._failure = None
        self._closed = False

    def __enter__(self):
        if self._stage is not None or self._closed:
            raise RuntimeError("capture cannot be reused")
        self._stage = Path(tempfile.mkdtemp(prefix="ocr-streams-", dir=self._parent))
        try:
            for name in STREAMS:
                self._files[name] = open_output(self._stage / name)
        except BaseException:
            self._cleanup()
            raise
        return self

    def _active(self):
        if self._stage is None or self._closed:
            raise RuntimeError("capture is not open")

    def _fail(self, reason):
        if self._failure is None:
            self._failure = reason

    def feed(self, name, data):
        """Accept a bytes chunk, returning the sticky failure status or None."""
        with self._lock:
            self._active()
            if self._failure:
                return self._failure
            if name not in STREAMS or name in self._eof or not isinstance(data, bytes):
                self._fail("invalid_stream")
            elif len(data) > STREAM_LIMIT - sum(self._counts.values()):
                self._fail("overflow")
            elif data:
                try:
                    write_exact(self._files[name], data)
                    self._hashes[name].update(data)
                    self._counts[name] += len(data)
                except Exception:
                    self._fail("write_error")
                except BaseException:
                    self._fail("interrupted")
                    raise
            return self._failure

    def eof(self, name):
        with self._lock:
            self._active()
            if name not in STREAMS or name in self._eof:
                self._fail("invalid_stream")
            else:
                self._eof.add(name)

    def read_failed(self):
        with self._lock:
            self._active()
            self._fail("read_error")

    def cancel(self):
        with self._lock:
            self._active()
            self._fail("cancelled")

    def _close_files(self, *, sync):
        complete = True
        for output in self._files.values():
            if output.closed:
                continue
            try:
                if sync:
                    os.fsync(output.fileno())
            except OSError:
                complete = False
            finally:
                try:
                    output.close()
                except OSError:
                    complete = False
        return complete

    def _cleanup(self):
        self._closed = True
        complete = self._close_files(sync=False)
        for name in (*STREAMS, "manifest.json"):
            try:
                (self._stage / name).unlink(missing_ok=True)
            except OSError:
                complete = False
        try:
            self._stage.rmdir()
        except OSError:
            complete = False
        return complete

    def _write_receipt(self):
        if not self._close_files(sync=True):
            raise OSError("capture close failed")
        streams = {}
        for name in STREAMS:
            size = self._counts[name]
            digest = hashlib.sha256()
            with (self._stage / name).open("rb", buffering=0) as source:
                remaining = size
                while remaining:
                    chunk = source.read(min(READ_SIZE, remaining))
                    if not chunk:
                        raise OSError("short capture read-back")
                    remaining -= len(chunk)
                    digest.update(chunk)
                if source.read(1) or digest.digest() != self._hashes[name].digest():
                    raise OSError("capture read-back mismatch")
            streams[name] = {"bytes": size, "sha256": digest.hexdigest()}
        metadata = {"schema": 1, "streams": streams, "total_bytes": sum(self._counts.values())}
        receipt = (json.dumps(metadata, sort_keys=True, separators=(",", ":")) + "\n").encode("ascii")
        path = self._stage / "manifest.json"
        with open_output(path) as output:
            write_exact(output, receipt)
            os.fsync(output.fileno())
        with path.open("rb") as saved:
            if saved.read(len(receipt) + 1) != receipt:
                raise OSError("capture manifest read-back mismatch")

    def finish(self):
        with self._lock:
            self._active()
            if self._eof != set(STREAMS):
                self._fail("missing_eof")
            if self._failure is None:
                try:
                    self._write_receipt()
                except Exception:
                    self._fail("finalization_error")
                except BaseException:
                    self._fail("interrupted")
                    raise
            if self._failure:
                complete = self._cleanup()
                return CaptureResult(self._failure, **self._byte_counts(), cleanup_complete=complete)
            self._closed = True
            return CaptureResult("complete", **self._byte_counts(), spool=self._stage)

    def _byte_counts(self):
        return {"stdout_bytes": self._counts["stdout"], "stderr_bytes": self._counts["stderr"]}

    def __exit__(self, _kind, _value, _traceback):
        with self._lock:
            if not self._closed:
                self._cleanup()


def drain_reader(capture, name, source):
    """Drain one reader. Run once per stream, independently, before finish.

    The supervisor must interrupt/close blocked readers and stop the producer
    under a deadline. This helper does not own those resources.
    """
    while True:
        try:
            chunk = source.read(READ_SIZE)
        except Exception:
            capture.read_failed()
            return
        except BaseException:
            capture.cancel()
            raise
        if not isinstance(chunk, bytes) or len(chunk) > READ_SIZE:
            capture.read_failed()
            return
        if not chunk:
            capture.eof(name)
            return
        capture.feed(name, chunk)
