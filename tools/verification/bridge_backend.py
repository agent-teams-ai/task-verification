# SPDX-License-Identifier: Apache-2.0

"""Task Verification AssessmentBackend for the Agent Teams thin bridge.

The backend speaks only the TV-R86A-R8 JSON-lines bridge contract through an
injectable transport. It contains no Sub2API/HTTP client, no retry framework
and no credential handling. The engine keeps ownership of sequential
execution, RunControl, Limits, result normalisation and citation validation.
"""

from __future__ import annotations

import time

from backend import AssessmentBackend, BackendUnavailable
from bridge_protocol import (
    PROTOCOL_VERSION,
    BridgeProtocolError,
    new_request_id,
    validate_invocation_response,
)
from bridge_transport import BridgeTransportError


INVOCATION_TIMEOUT_MS_CAP = 120_000
DEFAULT_INVOCATION_TIMEOUT_MS = 60_000
DEFAULT_MAX_TOOL_CALLS = 64
DEFAULT_MAX_RESPONSE_BYTES = 262_144

# Outcomes that describe the whole app-owned session/binding, not one criterion.
_SESSION_FATAL_OUTCOMES = {"configuration_changed", "runtime_unavailable"}
_SESSION_FATAL_CODES = {
    "unknown_session",
    "unknown_binding",
    "configuration_changed",
    "credential_missing",
    "credential_changed",
    "runtime_unsupported",
    "runtime_unavailable",
}


def map_bridge_usage(wire):
    """Map R8 bridge usage to the TV five-counter shape.

    Unknown values stay ``None`` (never zero). Cost is never authoritative:
    the bridge cost object is ignored for ``cost_micros``.
    """
    wire = wire if isinstance(wire, dict) else {}
    completeness = wire.get("completeness")
    if completeness not in ("complete", "partial", "unknown"):
        completeness = "unknown"

    def optional_int(key):
        value = wire.get(key)
        if isinstance(value, bool) or not isinstance(value, int) or value < 0:
            return None
        return value

    usage = {
        "requests": optional_int("logical_requests"),
        # Client logical requests are deliberately NOT copied into attempts:
        # upstream attempts are unknown unless authoritatively reported.
        "attempts": optional_int("upstream_attempts"),
        "input_tokens": optional_int("input_tokens"),
        "output_tokens": optional_int("output_tokens"),
        # Authoritative EUR/micros are never available on this route; estimates
        # are not converted, so the TV cost counter stays unknown.
        "cost_micros": None,
    }
    # The bridge "complete" label covers provider request/token metadata, but
    # the TV contract has a fifth counter (cost_micros) that is structurally
    # unavailable here. Derive TV completeness from all five counters and never
    # upgrade the bridge's own conservative label.
    known = sum(value is not None for value in usage.values())
    if known == len(usage):
        derived = "complete"
    elif known == 0:
        derived = "unknown"
    else:
        derived = "partial"
    rank = {"complete": 0, "partial": 1, "unknown": 2}
    completeness = max((completeness, derived), key=lambda item: rank[item])
    return usage, completeness


class BridgeAssessmentBackend(AssessmentBackend):
    identity = {
        "name": "agent-teams-thin-bridge",
        "version": "r9-0.1.0",
        "kind": "bridge",
        "synthetic": False,
        "provider": None,
        "model": None,
    }

    def __init__(
        self,
        transport,
        *,
        session_id,
        run_id,
        binding_ref,
        config_revision,
        runtime_family,
        model_alias,
        gateway_profile_id,
        gateway_source_id,
        tool_session_token,
        snapshot_id=None,
        invocation_timeout_ms=DEFAULT_INVOCATION_TIMEOUT_MS,
        max_tool_calls=DEFAULT_MAX_TOOL_CALLS,
        max_response_bytes=DEFAULT_MAX_RESPONSE_BYTES,
        clock=time.monotonic,
    ):
        self.transport = transport
        self.session_id = session_id
        self.run_id = run_id
        self.binding_ref = binding_ref
        self.config_revision = config_revision
        self.runtime_family = runtime_family
        self.model_alias = model_alias
        self.gateway_profile_id = gateway_profile_id
        self.gateway_source_id = gateway_source_id
        self.tool_session_token = tool_session_token
        self.snapshot_id = snapshot_id
        self.invocation_timeout_ms = min(invocation_timeout_ms, INVOCATION_TIMEOUT_MS_CAP)
        self.max_tool_calls = max_tool_calls
        self.max_response_bytes = max_response_bytes
        self._clock = clock
        self.identity = {
            "name": "agent-teams-thin-bridge",
            "version": "r9-0.1.0",
            "kind": "bridge",
            "synthetic": False,
            "provider": gateway_source_id,
            "model": model_alias,
        }

    # -- helpers -----------------------------------------------------------

    def _deadline_ms(self, request):
        cap = self.invocation_timeout_ms
        control = getattr(request, "control", None)
        if control is not None and hasattr(control, "remaining_seconds"):
            remaining_ms = int(control.remaining_seconds() * 1000)
            cap = max(1, min(cap, remaining_ms))
        return max(1, min(cap, INVOCATION_TIMEOUT_MS_CAP))

    def _task_description(self, request):
        task = getattr(request, "task", None)
        for attr in ("statement", "description", "title", "version"):
            value = getattr(task, attr, None)
            if isinstance(value, str) and value.strip():
                return value.strip()[:65536]
        return "Task Verification criterion assessment."

    def _build_frame(self, request):
        criterion = request.criterion
        digest = request.snapshot_digest
        snapshot_id = self.snapshot_id or digest[:16]
        deadline_ms = self._deadline_ms(request)
        return {
            "protocol_version": PROTOCOL_VERSION,
            "request_id": new_request_id(),
            "session_id": self.session_id,
            "run_id": self.run_id,
            "criterion_id": criterion.id,
            "criterion_ordinal": 1,  # engine is sequential; ordinal within run is tracked by engine order
            "binding": {
                "binding_ref": self.binding_ref,
                "expected_config_revision": self.config_revision,
                "expected_runtime_family": self.runtime_family,
                "expected_model_alias": self.model_alias,
            },
            "snapshot": {
                "snapshot_id": snapshot_id,
                "snapshot_digest": digest,
                "tool_session_token": self.tool_session_token,
            },
            "task": {"description": self._task_description(request)},
            "criterion": {"id": criterion.id, "requirement": criterion.requirement},
            "limits": {
                "deadline_ms": deadline_ms,
                "max_tool_calls": self.max_tool_calls,
                "max_response_bytes": self.max_response_bytes,
            },
            "result_schema_version": "tv.assessment-result/1",
        }

    @staticmethod
    def _failure_result(request, *, status, reason, message, usage, completeness):
        return {
            "status": status,
            "confidence": "none",
            "confidence_basis": "No semantic assessment was accepted from the bridge.",
            "observed_facts": [],
            "inference": "",
            "evidence": [],
            "recommended_action": "Resolve the bridge/runtime condition and rerun under an authorized envelope.",
            "limitations": [message],
            "reason": reason,
            "usage": usage,
            "usage_completeness": completeness,
        }

    # -- AssessmentBackend -------------------------------------------------

    def assess_criterion(self, request):
        control = getattr(request, "control", None)
        if control is not None:
            stop = control.check()
            if stop == "cancelled":
                usage, completeness = map_bridge_usage(None)
                return self._failure_result(
                    request, status="not_assessed", reason="cancelled",
                    message="Assessment cancelled before the bridge request was sent.",
                    usage=usage, completeness=completeness,
                )
            if stop == "deadline_exceeded":
                usage, completeness = map_bridge_usage(None)
                return self._failure_result(
                    request, status="not_assessed", reason="deadline_exceeded",
                    message="Run deadline already expired before the bridge request was sent.",
                    usage=usage, completeness=completeness,
                )

        frame = self._build_frame(request)
        deadline_ms = frame["limits"]["deadline_ms"]
        try:
            response = self.transport.request(frame, timeout=deadline_ms / 1000.0 + 2.0)
            validate_invocation_response(response, expected_request_id=frame["request_id"])
        except BridgeTransportError as exc:
            usage, completeness = map_bridge_usage(None)
            if exc.code == "deadline_exceeded":
                return self._failure_result(
                    request, status="error", reason="deadline_exceeded",
                    message="Bridge did not return within the per-invocation deadline.",
                    usage=usage, completeness=completeness,
                )
            raise BackendUnavailable(exc.code or "transport_disconnected") from None
        except BridgeProtocolError as exc:
            usage, completeness = map_bridge_usage(None)
            return self._failure_result(
                request, status="error", reason="invalid_structured_output",
                message=f"Bridge response failed protocol validation: {exc.code}",
                usage=usage, completeness=completeness,
            )

        outcome = response["outcome"]
        usage, completeness = map_bridge_usage(response.get("usage"))
        error = response.get("error") or {}
        error_code = error.get("code") if isinstance(error, dict) else None

        if outcome in _SESSION_FATAL_OUTCOMES or error_code in _SESSION_FATAL_CODES:
            raise BackendUnavailable(error_code or outcome)

        if outcome in ("assessed", "not_assessed", "insufficient_evidence"):
            result = response.get("result")
            if not isinstance(result, dict):
                return self._failure_result(
                    request, status="error", reason="invalid_structured_output",
                    message="Successful outcome carried no structured result object.",
                    usage=usage, completeness=completeness,
                )
            result = dict(result)
            result["usage"] = usage
            result["usage_completeness"] = completeness
            return result

        status_by_outcome = {
            "runtime_refused": ("error", "runtime_refused"),
            "invalid_structured_output": ("error", "invalid_backend_result"),
            "incomplete_response": ("error", "incomplete_response"),
            "timeout": ("error", "deadline_exceeded"),
            "cancelled": ("not_assessed", "cancelled"),
            "provider_unavailable": ("error", "provider_unavailable"),
            "internal_error": ("error", "bridge_internal_error"),
        }
        status, reason = status_by_outcome.get(outcome, ("error", outcome))
        message = error.get("message") if isinstance(error, dict) and error.get("message") else outcome
        return self._failure_result(
            request, status=status, reason=reason, message=str(message)[:500],
            usage=usage, completeness=completeness,
        )
