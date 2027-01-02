# SPDX-License-Identifier: Apache-2.0

"""TV-R86A-R9 thin-bridge wire protocol (Task Verification side).

This module implements the runtime-validated subset of the five draft JSON
Schemas from TV-R86A-R8. The R8 documents remain the design reference; this
code validates the fields the security/correlation model depends on at runtime
and never trusts schema annotations alone (in particular ``format: uuid`` is
only an annotation in JSON Schema).

Frames are newline-delimited JSON objects on a private stdio channel. The
bridge owns provider/credential/runtime concerns; this module contains no
Sub2API/HTTP client and no credential handling.
"""

from __future__ import annotations

import json
import uuid


PROTOCOL_VERSION = "1.0"

TOOL_NAMES = (
    "list_files",
    "search",
    "read_file",
    "find_symbol",
    "diff_files",
)

INVOCATION_OUTCOMES = (
    "assessed",
    "not_assessed",
    "insufficient_evidence",
    "runtime_refused",
    "invalid_structured_output",
    "incomplete_response",
    "timeout",
    "cancelled",
    "configuration_changed",
    "runtime_unavailable",
    "provider_unavailable",
    "internal_error",
)

# Outcomes for which the bridge guarantees no Runtime process was spawned.
PRE_ADMISSION_OUTCOMES = frozenset(
    {"configuration_changed", "runtime_unavailable", "internal_error"}
)

USAGE_COMPLETENESS = ("complete", "partial", "unknown")

# Bridge error codes reused by the Python adapter/broker.
ERROR_CODES = (
    "invalid_request",
    "unknown_session",
    "unknown_binding",
    "configuration_changed",
    "credential_missing",
    "credential_changed",
    "runtime_unavailable",
    "runtime_unsupported",
    "runtime_start_failed",
    "runtime_crashed",
    "runtime_refused",
    "invalid_output",
    "multiple_results",
    "no_result",
    "output_too_large",
    "tool_not_allowed",
    "tool_denied",
    "tool_limit_exceeded",
    "deadline_exceeded",
    "cancelled",
    "transport_disconnected",
    "duplicate_request_in_flight",
    "request_id_conflict",
    "provider_unavailable",
    "provider_rejected",
    "internal_error",
)


class BridgeProtocolError(ValueError):
    """A malformed or policy-violating bridge frame."""

    def __init__(self, code, message):
        super().__init__(message)
        self.code = code
        self.message = message


def new_request_id():
    return str(uuid.uuid4())


def is_uuid(value):
    if not isinstance(value, str):
        return False
    try:
        uuid.UUID(value)
    except (ValueError, AttributeError, TypeError):
        return False
    return True


def require(condition, code, message):
    if not condition:
        raise BridgeProtocolError(code, message)


def encode_frame(frame):
    """Encode one frame as a single LF-terminated JSON line (str)."""
    require(isinstance(frame, dict), "invalid_request", "frame must be an object")
    return json.dumps(frame, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"


class FrameReader:
    """Incremental line decoder so oversized/partial writes never block callers."""

    def __init__(self, max_line_bytes=1_048_576):
        self._buffer = ""
        self.max_line_bytes = max_line_bytes

    def feed(self, text):
        self._buffer += text
        frames = []
        while "\n" in self._buffer:
            line, self._buffer = self._buffer.split("\n", 1)
            if not line:
                continue
            require(
                len(line.encode("utf-8")) <= self.max_line_bytes,
                "output_too_large",
                "bridge frame exceeds the line cap",
            )
            try:
                frame = json.loads(line)
            except json.JSONDecodeError as exc:
                raise BridgeProtocolError("invalid_request", f"invalid JSON frame: {exc.msg}") from None
            require(isinstance(frame, dict), "invalid_request", "frame must be a JSON object")
            frames.append(frame)
        require(
            len(self._buffer.encode("utf-8")) <= self.max_line_bytes,
            "output_too_large",
            "partial bridge frame exceeds the line cap",
        )
        return frames


def _require_uuid(obj, key):
    require(is_uuid(obj.get(key)), "invalid_request", f"{key} must be a UUID string")


def validate_invocation_request(frame):
    require(isinstance(frame, dict), "invalid_request", "request must be an object")
    require(frame.get("protocol_version") == PROTOCOL_VERSION, "invalid_request", "unsupported protocol_version")
    _require_uuid(frame, "request_id")
    for key in ("session_id", "run_id", "criterion_id"):
        require(isinstance(frame.get(key), str) and frame[key], "invalid_request", f"{key} is required")
    require(isinstance(frame.get("criterion_ordinal"), int) and frame["criterion_ordinal"] >= 1,
            "invalid_request", "criterion_ordinal must be a positive integer")

    binding = frame.get("binding")
    require(isinstance(binding, dict), "invalid_request", "binding is required")
    for key in ("binding_ref", "expected_config_revision", "expected_runtime_family", "expected_model_alias"):
        require(isinstance(binding.get(key), str) and binding[key], "invalid_request", f"binding.{key} is required")
    require(binding["expected_runtime_family"] in ("claude", "codex"),
            "runtime_unsupported", "only the reviewed claude/codex restricted profiles are supported in R9")
    require(len(binding["expected_config_revision"]) == 64
            and all(c in "0123456789abcdef" for c in binding["expected_config_revision"]),
            "invalid_request", "expected_config_revision must be 64 lowercase hex chars")

    snapshot = frame.get("snapshot")
    require(isinstance(snapshot, dict), "invalid_request", "snapshot is required")
    require(isinstance(snapshot.get("snapshot_id"), str) and snapshot["snapshot_id"],
            "invalid_request", "snapshot.snapshot_id is required")
    digest = snapshot.get("snapshot_digest")
    require(isinstance(digest, str) and len(digest) == 64 and all(c in "0123456789abcdef" for c in digest),
            "invalid_request", "snapshot.snapshot_digest must be 64 lowercase hex chars")
    require(isinstance(snapshot.get("tool_session_token"), str) and len(snapshot["tool_session_token"]) >= 16,
            "invalid_request", "snapshot.tool_session_token must be a bounded opaque token")

    criterion = frame.get("criterion")
    require(isinstance(criterion, dict) and isinstance(criterion.get("id"), str)
            and isinstance(criterion.get("requirement"), str) and criterion["requirement"].strip(),
            "invalid_request", "criterion.id/requirement are required")
    task = frame.get("task")
    require(isinstance(task, dict) and isinstance(task.get("description"), str) and task["description"].strip(),
            "invalid_request", "task.description is required")
    limits = frame.get("limits")
    require(isinstance(limits, dict), "invalid_request", "limits are required")
    require(isinstance(limits.get("deadline_ms"), int) and 1 <= limits["deadline_ms"] <= 120_000,
            "invalid_request", "limits.deadline_ms out of range")
    require(isinstance(limits.get("max_tool_calls"), int) and 1 <= limits["max_tool_calls"] <= 256,
            "invalid_request", "limits.max_tool_calls out of range")
    require(isinstance(limits.get("max_response_bytes"), int) and 1024 <= limits["max_response_bytes"] <= 262_144,
            "invalid_request", "limits.max_response_bytes out of range")
    return True


def validate_tool_request(frame):
    require(isinstance(frame, dict), "invalid_request", "tool request must be an object")
    require(frame.get("protocol_version") == PROTOCOL_VERSION, "invalid_request", "unsupported protocol_version")
    _require_uuid(frame, "tool_request_id")
    _require_uuid(frame, "invocation_request_id")
    for key in ("session_id", "criterion_id", "snapshot_id", "tool_session_token"):
        require(isinstance(frame.get(key), str) and frame[key], "invalid_request", f"{key} is required")
    digest = frame.get("snapshot_digest")
    require(isinstance(digest, str) and len(digest) == 64, "invalid_request", "snapshot_digest must be a sha256 hex")
    tool = frame.get("tool")
    require(tool in TOOL_NAMES, "tool_not_allowed", f"tool {tool!r} is not allowlisted")
    require(isinstance(frame.get("tool_ordinal"), int) and frame["tool_ordinal"] >= 1,
            "tool_limit_exceeded", "tool_ordinal must be positive")
    require(isinstance(frame.get("arguments"), dict), "invalid_request", "tool arguments must be an object")
    return True


def validate_invocation_response(frame, expected_request_id=None):
    require(isinstance(frame, dict), "invalid_output", "response must be an object")
    require(frame.get("protocol_version") == PROTOCOL_VERSION, "invalid_output", "bad response protocol_version")
    _require_uuid(frame, "request_id")
    if expected_request_id is not None:
        require(frame["request_id"] == expected_request_id, "request_id_conflict",
                "response request_id does not match the outstanding request")
    require(frame.get("outcome") in INVOCATION_OUTCOMES, "invalid_output", "unknown response outcome")
    require("result" in frame and "error" in frame and "usage" in frame,
            "invalid_output", "response must carry result/error/usage")
    usage = frame["usage"]
    require(isinstance(usage, dict) and usage.get("completeness") in USAGE_COMPLETENESS,
            "invalid_output", "usage.completeness is required")
    require(isinstance(frame.get("timing"), dict), "invalid_output", "timing is required")
    return True


def error_frame(request_id, code, message, *, component="bridge", retryable=False):
    """Build an AssessmentInvocationError-shaped object (not the full response)."""
    return {
        "code": code if code in ERROR_CODES else "internal_error",
        "category": "internal",
        "component": component,
        "message": str(message)[:512],
        "retryable": bool(retryable),
        "correlation_id": request_id if is_uuid(request_id) else new_request_id(),
    }
