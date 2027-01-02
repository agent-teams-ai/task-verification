# SPDX-License-Identifier: Apache-2.0

"""Private stdio JSON-lines transport to the Agent Teams thin bridge.

One request per criterion, correlated by UUID ``request_id``. The bridge may
also send reverse ``NavigatorToolRequest`` frames on the same pipe; those are
dispatched to the host-owned broker callback and their responses written back
under a write lock. No TCP/HTTP listener is created here.
"""

from __future__ import annotations

import json
import subprocess
import threading
from collections import deque

from bridge_protocol import FrameReader, encode_frame


class BridgeTransportError(RuntimeError):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


class SubprocessBridgeTransport:
    def __init__(self, command, *, tool_handler=None, timeout=60.0, cwd=None, env=None):
        if not isinstance(command, (list, tuple)) or not command:
            raise BridgeTransportError("invalid_request", "bridge command must be a non-empty argv list")
        self.command = list(command)
        self.timeout = float(timeout)
        self._tool_handler = tool_handler
        self._proc = subprocess.Popen(
            self.command,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            bufsize=1,
            cwd=cwd,
            env=env,
        )
        self._pending = {}
        self._lock = threading.Lock()
        self._write_lock = threading.Lock()
        self._reader = threading.Thread(target=self._read_stdout, name="tv-bridge-reader", daemon=True)
        self._stderr = deque(maxlen=40)
        self._stderr_thread = threading.Thread(target=self._read_stderr, name="tv-bridge-stderr", daemon=True)
        self._closed = False
        self._reader.start()
        self._stderr_thread.start()

    def _write(self, frame):
        if self._proc.stdin is None or self._closed:
            raise BridgeTransportError("transport_disconnected", "bridge stdin is closed")
        with self._write_lock:
            try:
                self._proc.stdin.write(encode_frame(frame))
                self._proc.stdin.flush()
            except (OSError, ValueError) as exc:
                raise BridgeTransportError("transport_disconnected", type(exc).__name__) from None

    def request(self, frame, timeout=None):
        request_id = frame.get("request_id")
        event = threading.Event()
        box = {}
        with self._lock:
            self._pending[request_id] = (event, box)
        try:
            self._write(frame)
            if not event.wait(self.timeout if timeout is None else timeout):
                self.send_cancel(request_id)
                raise BridgeTransportError("deadline_exceeded", "timed out waiting for bridge response")
        finally:
            with self._lock:
                self._pending.pop(request_id, None)
        if "error" in box:
            raise BridgeTransportError("transport_disconnected", box["error"])
        return box["response"]

    def send_cancel(self, request_id):
        try:
            self._write({"protocol_version": "1.0", "type": "cancel", "request_id": request_id})
        except BridgeTransportError:
            pass

    def _resolve(self, request_id, response):
        with self._lock:
            pending = self._pending.get(request_id)
        if pending is None:
            return False
        event, box = pending
        box["response"] = response
        event.set()
        return True

    def _read_stdout(self):
        reader = FrameReader()
        try:
            for line in self._proc.stdout:
                try:
                    frames = reader.feed(line)
                except Exception as exc:  # malformed frame: record and continue
                    self._stderr.append(f"frame-error: {type(exc).__name__}")
                    continue
                for frame in frames:
                    self._dispatch_frame(frame)
        except (OSError, ValueError):
            pass
        finally:
            self._fail_all("bridge stdout closed")

    def _dispatch_frame(self, frame):
        # Reverse tool call from the Runtime via the bridge.
        if frame.get("kind") == "navigator_tool" or "tool_request_id" in frame:
            if self._tool_handler is None:
                response = {
                    "protocol_version": "1.0",
                    "tool_request_id": frame.get("tool_request_id", ""),
                    "status": "tool_not_allowed",
                    "error": {"code": "tool_not_allowed", "message": "no broker attached"},
                }
            else:
                try:
                    response = self._tool_handler(frame)
                except Exception as exc:
                    response = {
                        "protocol_version": "1.0",
                        "tool_request_id": frame.get("tool_request_id", ""),
                        "status": "error",
                        "error": {"code": "internal_error", "message": type(exc).__name__},
                    }
            self._write(response)
            return
        request_id = frame.get("request_id")
        if request_id and self._resolve(request_id, frame):
            return
        # Unmatched frame: ignore (bridge diagnostics are not assessment data).

    def _read_stderr(self):
        try:
            for line in self._proc.stderr:
                self._stderr.append(line.rstrip("\n")[:500])
        except (OSError, ValueError):
            pass

    def _fail_all(self, message):
        self._closed = True
        with self._lock:
            pending = list(self._pending.values())
        for event, box in pending:
            box["error"] = message
            event.set()

    def diagnostics_tail(self):
        """Bounded stderr tail; callers must not place it in public reports."""
        return list(self._stderr)

    def close(self, grace_seconds=5.0):
        if self._closed and self._proc.poll() is not None:
            return
        self._closed = True
        try:
            if self._proc.stdin is not None:
                self._proc.stdin.close()
        except OSError:
            pass
        try:
            self._proc.terminate()
            try:
                self._proc.wait(timeout=grace_seconds)
            except subprocess.TimeoutExpired:
                self._proc.kill()
                self._proc.wait(timeout=grace_seconds)
        except (OSError, subprocess.TimeoutExpired):
            try:
                self._proc.kill()
            except OSError:
                pass
        for stream in (self._proc.stdout, self._proc.stderr, self._proc.stdin):
            try:
                if stream is not None:
                    stream.close()
            except OSError:
                pass

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()
        return False
