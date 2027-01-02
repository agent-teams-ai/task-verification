# SPDX-License-Identifier: Apache-2.0

"""Host-owned Navigator Tool Broker for the TV-R86A-R9 thin bridge.

The broker is the ONLY component allowed to touch the immutable assessment
snapshot. It adapts the five existing read-only Navigator operations to the
R8 ``NavigatorToolRequest/Response`` wire contract, binds every call to the
active invocation/criterion/snapshot, and never exposes a write, shell,
filesystem or network primitive.

Path/argument/limit/policy enforcement remains in ``navigation.Navigator``;
this module adds wire validation, correlation and the response envelope.
"""

from __future__ import annotations

import time
from datetime import datetime, timezone

from bridge_protocol import (
    PROTOCOL_VERSION,
    TOOL_NAMES,
    BridgeProtocolError,
    new_request_id,
    validate_tool_request,
)


def _utc_now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


class NavigatorBroker:
    def __init__(self, navigator, *, session_id, snapshot_id, snapshot_digest, tool_session_token):
        self.navigator = navigator
        self.session_id = session_id
        self.snapshot_id = snapshot_id
        self.snapshot_digest = snapshot_digest
        self.tool_session_token = tool_session_token
        self._active = None  # dict(request_id, criterion_id, max_tool_calls, ordinal)
        self.tool_calls = 0
        self.denied_calls = 0
        self.bytes_returned = 0

    def begin_invocation(self, request):
        """Bind broker state to one validated AssessmentInvocationRequest."""
        self._active = {
            "request_id": request["request_id"],
            "criterion_id": request["criterion_id"],
            "max_tool_calls": request["limits"]["max_tool_calls"],
            "ordinal": 0,
        }
        self.tool_calls = 0
        self.denied_calls = 0
        self.bytes_returned = 0

    def end_invocation(self):
        self._active = None

    def _deny(self, frame, code, message):
        self.denied_calls += 1
        return self._envelope(frame, status="tool_not_allowed" if code == "tool_not_allowed" else "error",
                             result=None, error={"code": code, "message": message})

    def handle(self, frame):
        """Handle one NavigatorToolRequest frame and return a response frame."""
        started = time.monotonic()
        started_at = _utc_now()
        try:
            validate_tool_request(frame)
        except BridgeProtocolError as exc:
            # No trustworthy correlation envelope; return a minimal error only
            # when the frame still carries ids.
            return {
                "protocol_version": PROTOCOL_VERSION,
                "tool_request_id": frame.get("tool_request_id") if isinstance(frame, dict) else new_request_id(),
                "invocation_request_id": (frame.get("invocation_request_id") if isinstance(frame, dict) else None)
                or "00000000-0000-0000-0000-000000000000",
                "session_id": frame.get("session_id", "") if isinstance(frame, dict) else "",
                "criterion_id": frame.get("criterion_id", "") if isinstance(frame, dict) else "",
                "snapshot_id": frame.get("snapshot_id", "") if isinstance(frame, dict) else "",
                "snapshot_digest": frame.get("snapshot_digest", "") if isinstance(frame, dict) else "",
                "tool": frame.get("tool") if isinstance(frame, dict) and frame.get("tool") in TOOL_NAMES else "list_files",
                "status": "invalid_argument",
                "result": None,
                "error": {"code": exc.code, "message": exc.message},
                "audit": {"tool_ordinal": 0, "result_count": 0, "bytes_returned": 0},
                "timing": {"started_at": started_at, "finished_at": _utc_now(),
                           "duration_ms": max(0, int((time.monotonic() - started) * 1000))},
            }

        if self._active is None:
            return self._deny(frame, "tool_denied", "no active invocation for tool call")
        active = self._active
        if frame["session_id"] != self.session_id:
            return self._deny(frame, "unknown_session", "tool session mismatch")
        if frame["snapshot_id"] != self.snapshot_id or frame["snapshot_digest"] != self.snapshot_digest:
            return self._deny(frame, "tool_denied", "tool snapshot binding mismatch")
        if frame["tool_session_token"] != self.tool_session_token:
            return self._deny(frame, "tool_denied", "tool session token mismatch")
        if frame["invocation_request_id"] != active["request_id"] or frame["criterion_id"] != active["criterion_id"]:
            return self._deny(frame, "tool_denied", "tool call is not bound to the active criterion invocation")
        if frame["tool_ordinal"] != active["ordinal"] + 1:
            return self._deny(frame, "tool_limit_exceeded", "tool_ordinal must be the next sequential ordinal")
        if frame["tool_ordinal"] > active["max_tool_calls"]:
            return self._deny(frame, "tool_limit_exceeded", "per-invocation tool call cap exceeded")

        tool = frame["tool"]
        args = frame["arguments"]
        try:
            result = self._dispatch(tool, args)
        except BridgeProtocolError as exc:
            return self._deny(frame, exc.code, exc.message)
        except Exception as exc:  # broker must never crash the session
            return self._envelope(frame, status="error", result=None,
                                 error={"code": "internal_error", "message": type(exc).__name__})

        active["ordinal"] = frame["tool_ordinal"]
        self.tool_calls += 1
        status = result.get("status", "error") if isinstance(result, dict) else "error"
        payload = result if isinstance(result, dict) else None
        size = len(str(payload).encode("utf-8")) if payload is not None else 0
        self.bytes_returned += size
        return self._envelope(frame, status=status, result=payload, error=None,
                              result_count=self._count(tool, payload), bytes_returned=size,
                              started=started, started_at=started_at)

    def _dispatch(self, tool, args):
        nav = self.navigator
        if tool == "list_files":
            return nav.list_files(prefix=args.get("prefix"))
        if tool == "search":
            kwargs = {"query": args["query"]}
            if args.get("path_prefix") is not None:
                kwargs["path_prefix"] = args["path_prefix"]
            if isinstance(args.get("case_sensitive"), bool):
                kwargs["case_sensitive"] = args["case_sensitive"]
            if args.get("max_results") is not None:
                kwargs["max_results"] = args["max_results"]
            return nav.search(**kwargs)
        if tool == "read_file":
            kwargs = {"path": args["path"]}
            if args.get("start_line") is not None:
                kwargs["start_line"] = args["start_line"]
            if args.get("end_line") is not None:
                kwargs["end_line"] = args["end_line"]
            return nav.read_file(**kwargs)
        if tool == "find_symbol":
            kwargs = {"symbol": args["symbol"]}
            if args.get("path_prefix") is not None:
                kwargs["path_prefix"] = args["path_prefix"]
            if args.get("max_results") is not None:
                kwargs["max_results"] = args["max_results"]
            return nav.find_symbol(**kwargs)
        if tool == "diff_files":
            return nav.diff_files(args["path_a"], args["path_b"])
        raise BridgeProtocolError("tool_not_allowed", f"unsupported tool {tool}")

    @staticmethod
    def _count(tool, payload):
        if not isinstance(payload, dict):
            return 0
        if tool == "list_files":
            return int(payload.get("total", len(payload.get("files", []))))
        if tool in ("search", "find_symbol"):
            return len(payload.get("matches", []))
        if tool == "read_file":
            return len(payload.get("lines", []))
        if tool == "diff_files":
            return len(payload.get("lines", []))
        return 0

    def _envelope(self, frame, *, status, result, error, result_count=0, bytes_returned=0,
                  started=None, started_at=None):
        now = time.monotonic()
        return {
            "protocol_version": PROTOCOL_VERSION,
            "tool_request_id": frame["tool_request_id"],
            "invocation_request_id": frame["invocation_request_id"],
            "session_id": frame["session_id"],
            "criterion_id": frame["criterion_id"],
            "snapshot_id": frame["snapshot_id"],
            "snapshot_digest": frame["snapshot_digest"],
            "tool": frame["tool"],
            "status": status,
            "result": result,
            "error": error,
            "audit": {
                "tool_ordinal": frame.get("tool_ordinal", 0),
                "result_count": result_count,
                "bytes_returned": bytes_returned,
            },
            "timing": {
                "started_at": started_at or _utc_now(),
                "finished_at": _utc_now(),
                "duration_ms": max(0, int(((time.monotonic() - started) if started is not None else 0) * 1000)),
            },
        }
