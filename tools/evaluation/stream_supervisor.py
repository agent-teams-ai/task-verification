# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 alibaba/open-code-review Contributors

"""Local supervisor for the fixed, childless synthetic pipe fixture only."""

from dataclasses import dataclass
import errno
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
from threading import Event, Thread
from time import monotonic
from uuid import uuid4

from stream_capture import CaptureResult, READ_SIZE, STREAMS, StreamCapture


MODES = {"empty", "stdout", "stderr", "interleaved", "exact", "overflow", "both_overflow",
         "busy", "slow_both", "stall", "unresponsive", "early_failure", "nonzero"}
FIXTURE = Path(__file__).with_name("synthetic_pipe_producer.py").resolve()
POLL = 0.01
GRACE = 0.25
REAP = 1.0
JOIN = 1.0
OWNER = "owner"
TEMP_OWNER = "owner.tmp"
TOMBSTONE_SUFFIX = ".deleting"


@dataclass(frozen=True)
class Result:
    status: str
    attempt: str
    exit_code: int | None = None
    shutdown: str = "none"
    capture: CaptureResult | None = None
    cleanup_complete: bool = True


def new_attempt_id():
    return uuid4().hex


def attempt_path(parent, attempt):
    if not re.fullmatch(r"[0-9a-f]{32}", attempt):
        raise ValueError("invalid attempt ID")
    return Path(parent).resolve(strict=True) / f"pipe-attempt-{attempt}"


def plain_path(path, kind):
    info = path.lstat()
    return kind(info.st_mode) and not getattr(info, "st_file_attributes", 0) & 0x400


def bounded_entries(path, maximum):
    with os.scandir(path) as entries:
        found = []
        for entry in entries:
            if len(found) == maximum:
                raise ValueError("unexpected attempt members")
            found.append(Path(entry.path))
    return found


def _owner_record(attempt):
    return f"tv-r74-pipe-v1:{attempt}\n".encode("ascii")


def _tombstone_path(path):
    return path.with_name(path.name + TOMBSTONE_SUFFIX)


def _path_present(path):
    try:
        path.lstat()
    except FileNotFoundError:
        return False
    return True


def _marker_matches(path, attempt):
    if not plain_path(path, stat.S_ISREG):
        return False
    expected = _owner_record(attempt)
    with path.open("rb") as record:
        return record.read(len(expected) + 1) == expected


def _validated_spools(path, *, allow_marker):
    entries = bounded_entries(path, 2 if allow_marker else 1)
    marker = None
    spools = []
    for entry in entries:
        if entry.name == OWNER and allow_marker:
            marker = entry
            continue
        if not re.fullmatch(r"ocr-streams-[a-z0-9_]{8}", entry.name) or not plain_path(entry, stat.S_ISDIR):
            raise ValueError("unexpected attempt member")
        members = bounded_entries(entry, 3)
        if any(member.name not in (*STREAMS, "manifest.json")
               or not plain_path(member, stat.S_ISREG) for member in members):
            raise ValueError("unexpected spool member")
        spools.append((entry, members))
    return marker, spools


class _ClaimBusy(Exception):
    pass


def _lock_busy(exc):
    return (isinstance(exc, BlockingIOError)
            or exc.errno in {errno.EACCES, errno.EAGAIN, errno.EWOULDBLOCK})


def _open_locked(path):
    flags = os.O_RDWR | getattr(os, "O_NOFOLLOW", 0)
    if hasattr(os, "O_BINARY"):
        flags |= os.O_BINARY
    fd = os.open(path, flags)
    try:
        opened = os.fstat(fd)
        current = path.lstat()
        if (not stat.S_ISREG(opened.st_mode)
                or getattr(opened, "st_file_attributes", 0) & 0x400
                or not stat.S_ISREG(current.st_mode)
                or getattr(current, "st_file_attributes", 0) & 0x400
                or not os.path.samestat(opened, current)):
            raise ValueError("tombstone is not a plain file")
        if os.name == "nt":
            import msvcrt
            os.lseek(fd, 0, os.SEEK_SET)
            try:
                msvcrt.locking(fd, msvcrt.LK_NBLCK, 1)
            except OSError as exc:
                if _lock_busy(exc):
                    raise _ClaimBusy from None
                raise
        else:
            import fcntl
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except OSError as exc:
                if _lock_busy(exc):
                    raise _ClaimBusy from None
                raise
        return fd
    except BaseException:
        os.close(fd)
        raise


def _close_locked(fd):
    try:
        if os.name == "nt":
            import msvcrt
            os.lseek(fd, 0, os.SEEK_SET)
            msvcrt.locking(fd, msvcrt.LK_UNLCK, 1)
        else:
            import fcntl
            fcntl.flock(fd, fcntl.LOCK_UN)
    except OSError:
        pass
    try:
        os.close(fd)
    except OSError:
        pass


def _fd_matches_owner(fd, attempt):
    expected = _owner_record(attempt)
    os.lseek(fd, 0, os.SEEK_SET)
    data = b""
    while len(data) <= len(expected):
        chunk = os.read(fd, len(expected) + 1 - len(data))
        if not chunk:
            break
        data += chunk
    return data == expected


def _cleanup_claimed_tombstone(path, tombstone, attempt):
    try:
        fd = _open_locked(tombstone)
    except _ClaimBusy:
        return "cleanup_busy"
    except ValueError:
        return "unowned"
    open_fd = True
    try:
        try:
            if not _fd_matches_owner(fd, attempt):
                return "unowned"
            try:
                if not plain_path(path, stat.S_ISDIR):
                    return "unowned"
                spools = _validated_spools(path, allow_marker=False)[1]
                attempt_present = True
            except FileNotFoundError:
                spools = []
                attempt_present = False
            except ValueError:
                return "unowned"
            if attempt_present:
                try:
                    for spool, members in spools:
                        for member in members:
                            member.unlink()
                        spool.rmdir()
                    path.rmdir()
                except OSError:
                    return "cleanup_failed"
            if os.name == "nt":
                _close_locked(fd)
                open_fd = False
            try:
                os.unlink(tombstone)
            except FileNotFoundError:
                pass
            except OSError:
                return "cleanup_failed"
            if _path_present(path) or _path_present(tombstone):
                return "cleanup_failed"
            return "removed"
        except OSError:
            return "cleanup_failed"
    finally:
        if open_fd:
            _close_locked(fd)


def _remove_initialized_attempt(path):
    try:
        if not plain_path(path, stat.S_ISDIR):
            return False
        temp = path / TEMP_OWNER
        try:
            if not plain_path(temp, stat.S_ISREG):
                return False
            temp.unlink()
        except FileNotFoundError:
            pass
        if bounded_entries(path, 0):
            return False
        path.rmdir()
        return not _path_present(path)
    except FileNotFoundError:
        try:
            return not _path_present(path)
        except OSError:
            return False
    except (OSError, ValueError):
        return False


def _initialize_attempt(path, attempt):
    status = "initialization_error"
    tombstone = _tombstone_path(path)
    created = False
    published = False
    try:
        try:
            if _path_present(tombstone):
                return False, status, False
        except OSError:
            return False, status, False
        try:
            path.mkdir(mode=0o700)
        except OSError:
            try:
                clean = not _path_present(path) and not _path_present(tombstone)
            except OSError:
                clean = False
            return False, status, clean
        created = True
        temp = path / TEMP_OWNER
        handle = temp.open("xb", buffering=0)
        try:
            record = _owner_record(attempt)
            if handle.write(record) != len(record):
                raise OSError("short owner marker write")
            handle.flush()
            handle.close()
        except BaseException:
            try:
                if not handle.closed:
                    handle.close()
            except BaseException:
                pass
            raise
        if not _marker_matches(temp, attempt):
            raise OSError("owner marker verification failed")
        os.replace(temp, path / OWNER)
        published = True
        if not plain_path(path, stat.S_ISDIR):
            raise ValueError("attempt is not a plain directory")
        marker, spools = _validated_spools(path, allow_marker=True)
        if marker is None or not _marker_matches(marker, attempt) or spools:
            raise ValueError("attempt ownership validation failed")
        return True, None, True
    except BaseException as exc:
        if isinstance(exc, KeyboardInterrupt):
            status = "interrupted"
        if published:
            return False, status, False
        cleaned = _remove_initialized_attempt(path) if created else False
        return False, status, cleaned


def recover_incomplete(parent, attempt, *, owner_stopped):
    """Remove an explicitly identified abandoned attempt under a trusted parent.

    Caller must independently establish that the exact attempt owner and any
    descendants are inactive, including no active producer, reader or consumer.
    The owner_stopped boolean is not liveness evidence. The validated tombstone
    and its OS file lock serialize concurrent recoverers only; they do not prove
    workload inactivity. This function never discovers or promotes files.
    """
    if not owner_stopped:
        return "owner_not_confirmed"
    try:
        path = attempt_path(parent, attempt)
        tombstone = _tombstone_path(path)
        try:
            if not plain_path(path, stat.S_ISDIR):
                return "unowned"
            attempt_present = True
        except FileNotFoundError:
            attempt_present = False
        try:
            if not plain_path(tombstone, stat.S_ISREG):
                return "unowned"
            tomb_present = True
        except FileNotFoundError:
            tomb_present = False
        if not attempt_present and not tomb_present:
            return "absent"
        if tomb_present:
            return _cleanup_claimed_tombstone(path, tombstone, attempt)
        try:
            marker, _ = _validated_spools(path, allow_marker=True)
            if marker is None or not _marker_matches(marker, attempt):
                return "unowned"
        except (ValueError, FileNotFoundError):
            return "unowned"
        try:
            os.rename(path / OWNER, tombstone)
        except OSError:
            return "cleanup_failed"
        return _cleanup_claimed_tombstone(path, tombstone, attempt)
    except (OSError, ValueError):
        return "cleanup_failed"


def pipe_reader(pipe):
    fd = pipe.fileno()
    if os.name == "nt":
        import ctypes
        from ctypes import wintypes
        import msvcrt

        peek = ctypes.WinDLL("kernel32", use_last_error=True).PeekNamedPipe
        peek.argtypes = [wintypes.HANDLE, wintypes.LPVOID, wintypes.DWORD,
                         wintypes.LPDWORD, wintypes.LPDWORD, wintypes.LPDWORD]
        peek.restype = wintypes.BOOL
        handle = msvcrt.get_osfhandle(fd)

        def read():
            available = wintypes.DWORD()
            if not peek(handle, None, 0, None, ctypes.byref(available), None):
                if ctypes.get_last_error() == 109:  # ERROR_BROKEN_PIPE
                    return b""
                raise OSError("pipe peek failed")
            return os.read(fd, min(READ_SIZE, available.value)) if available.value else None
    else:
        os.set_blocking(fd, False)

        def read():
            try:
                return os.read(fd, READ_SIZE)
            except BlockingIOError:
                return None
    return read


def drain(sink, name, pipe, stop, wake, state):
    try:
        read = pipe_reader(pipe)
        while not stop.is_set():
            data = read()
            if data is None:
                stop.wait(POLL)
            elif not data:
                sink.eof(name)
                state["eof"] = True
                return
            else:
                reason = sink.feed(name, data)
                if reason:
                    state["failure"] = reason
                    wake.set()
    except (Exception, KeyboardInterrupt):
        sink.read_failed()
        state["failure"] = "reader_error"
    finally:
        try:
            pipe.close()
        except OSError:
            state["failure"] = "pipe_close_error"
        wake.set()


def wait_for_producer(child, workers, states, wake, cancel, deadline):
    while True:
        if cancel is not None and cancel.is_set():
            return "cancelled"
        for state in states:
            if "failure" in state:
                return state["failure"]
        if monotonic() >= deadline:
            return "missing_eof" if child.poll() is not None else "timeout"
        code = child.poll()
        if code not in (0, None):
            return "nonzero_exit"
        if code == 0 and not any(worker.is_alive() for worker in workers):
            for state in states:
                if "failure" in state:
                    return state["failure"]
            return None if all(state.get("eof") for state in states) else "missing_eof"
        wake.wait(min(POLL, max(0, deadline - monotonic())))
        wake.clear()


def shutdown(child):
    # Closing stdin is the fixed fixture's cooperative shutdown protocol.
    close_ok = True
    try:
        child.stdin.close()
    except (OSError, ValueError):
        close_ok = False
    if child.poll() is not None:
        return "none", close_ok
    try:
        child.wait(timeout=GRACE)
        return "graceful", close_ok
    except subprocess.TimeoutExpired:
        pass
    try:
        child.kill()
    except OSError:
        if child.poll() is None:
            return "unconfirmed", False
    try:
        child.wait(timeout=REAP)
        return "forced", close_ok
    except subprocess.TimeoutExpired:
        return "unconfirmed", False


def supervise(sink, mode, scratch, cancel, deadline):
    env = {"SystemRoot": os.environ["SystemRoot"]} if os.name == "nt" else {"LANG": "C"}
    child = subprocess.Popen([sys.executable, "-I", "-B", "-u", str(FIXTURE), mode],
                             shell=False, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                             stderr=subprocess.PIPE, cwd=scratch, env=env, bufsize=0, close_fds=True)
    wake, stop = Event(), Event()
    states, workers = [], []
    reason = "interrupted"
    shutdown_ok = True
    method, close_ok = "none", True
    try:
        for name in STREAMS:
            state = {}
            worker = Thread(name=f"ocr-synthetic-{name}", target=drain, daemon=True,
                            args=(sink, name, getattr(child, name), stop, wake, state))
            worker.start()
            workers.append(worker)
            states.append(state)
        reason = wait_for_producer(child, workers, states, wake, cancel, deadline)
    except KeyboardInterrupt:
        reason = "interrupted"
    except Exception:
        reason = "supervisor_error"
    finally:
        try:
            method, close_ok = shutdown(child)
        except BaseException:
            shutdown_ok = False
            method, close_ok = "unconfirmed", False
            try:
                if child.poll() is None:
                    child.kill()
                child.wait(timeout=REAP)
            except BaseException:
                pass
        stop.set()
        join_deadline = monotonic() + JOIN
        for worker in workers:
            worker.join(max(0, join_deadline - monotonic()))
        for name in STREAMS[len(workers):]:
            try:
                getattr(child, name).close()
            except OSError:
                close_ok = False
    if (not shutdown_ok or child.returncode is None
            or any(worker.is_alive() for worker in workers)):
        return "shutdown_unconfirmed", child.returncode, method, False
    if not close_ok or any(state.get("failure") == "pipe_close_error" for state in states):
        reason = "pipe_close_error"
    return reason, child.returncode, method, True


def run_synthetic(parent, attempt, mode, *, runtime=3.0, cancel=None):
    if mode not in MODES or not 0 < runtime <= 5:
        raise ValueError("invalid synthetic mode or deadline")
    path = attempt_path(parent, attempt)
    initialized, status, cleanup_complete = _initialize_attempt(path, attempt)
    if not initialized:
        return Result(status, attempt, cleanup_complete=cleanup_complete)
    reason, code, method = "supervisor_error", None, "none"
    sink = StreamCapture(path)
    entered = False
    launched = False
    stopped = False
    try:
        sink.__enter__()
        entered = True
        launched = True
        reason, code, method, stopped = supervise(sink, mode, path, cancel, monotonic() + runtime)
        if not stopped:
            return Result(reason, attempt, code, method, cleanup_complete=False)
        if reason is None and (cancel is None or not cancel.is_set()):
            capture_result = sink.finish()
            if capture_result.status == "complete" and (cancel is None or not cancel.is_set()):
                return Result("complete", attempt, code, method, capture_result)
            reason = "cancelled" if capture_result.status == "complete" else capture_result.status
        elif reason is None:
            reason = "cancelled"
    except KeyboardInterrupt:
        if launched and not stopped:
            return Result("shutdown_unconfirmed", attempt, code, method, cleanup_complete=False)
        reason = "interrupted"
    except Exception:
        if launched and not stopped:
            return Result("shutdown_unconfirmed", attempt, code, method, cleanup_complete=False)
        reason = "supervisor_error"
    finally:
        if entered and stopped:
            sink.__exit__(None, None, None)
    cleaned = recover_incomplete(parent, attempt, owner_stopped=True) in {"removed", "absent"}
    return Result(reason, attempt, code, method, cleanup_complete=cleaned)
