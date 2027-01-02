# SPDX-License-Identifier: Apache-2.0

"""TV-R86A-R9 offline contract tests.

Deterministic and offline: fake bridge transport, synthetic snapshots, and a
localhost-free subprocess frame echo. No Sub2API, provider inference, real
credentials or study snapshots are used.
"""

import json
import subprocess
import sys
import tempfile
import unittest
import uuid
from pathlib import Path

from backend import BackendUnavailable, CriterionRequest, USAGE_KEYS
from bridge_backend import BridgeAssessmentBackend, map_bridge_usage
from bridge_broker import NavigatorBroker
from bridge_protocol import (
    PROTOCOL_VERSION,
    BridgeProtocolError,
    FrameReader,
    encode_frame,
    is_uuid,
    validate_invocation_request,
    validate_tool_request,
)
from bridge_transport import SubprocessBridgeTransport
from engine import run_assessment
from fixtures import Workspace, backend_row, citation
from limits import Limits, RunControl, RunPolicy
from navigation import Navigator
from schema import _parse_usage
from snapshot import Snapshot, load_manifest


REVISION = "a" * 64
TOKEN = "t" * 40


def complete_usage():
    return {
        "completeness": "complete",
        "logical_requests": 1,
        "runtime_invocations": 1,
        "runtime_model_turns": 2,
        "upstream_attempts": 1,
        "upstream_attempts_source": "provider_reported",
        "input_tokens": 11,
        "output_tokens": 7,
        "cost": {
            "status": "not_available", "amount": None, "currency": None,
            "authoritative": False, "basis": "synthetic",
        },
    }


def unknown_usage():
    return {
        "completeness": "unknown",
        "logical_requests": 1,
        "runtime_invocations": 1,
        "runtime_model_turns": None,
        "upstream_attempts": None,
        "upstream_attempts_source": "unknown",
        "input_tokens": None,
        "output_tokens": None,
        "cost": {
            "status": "not_available", "amount": None, "currency": None,
            "authoritative": False, "basis": "missing",
        },
    }


def wire_response(frame, *, outcome="assessed", result=None, usage=None, error=None):
    return {
        "protocol_version": PROTOCOL_VERSION,
        "request_id": frame["request_id"],
        "outcome": outcome,
        "result": result,
        "error": error,
        "identity": {
            "binding_ref": frame["binding"]["binding_ref"],
            "config_revision": REVISION,
            "runtime_family": "codex",
            "runtime_version": "0.174.0-test",
            "gateway_profile_id": "profile-test",
            "gateway_source_id": "source-test",
            "configured_model_alias": "gpt-test",
            "actual_upstream_model": None,
            "actual_upstream_account": None,
        },
        "usage": usage or complete_usage(),
        "broker": {"tool_calls": 0, "denied_calls": 0, "bytes_returned": 0, "tool_call_log_digest": None},
        "timing": {"started_at": "2027-01-02T00:00:00Z", "finished_at": "2027-01-02T00:00:01Z", "duration_ms": 1},
    }


def request_frame(**over):
    frame = {
        "protocol_version": PROTOCOL_VERSION,
        "request_id": str(uuid.uuid4()),
        "session_id": "session-test-0001",
        "run_id": "run-test-0001",
        "criterion_id": "SYN-1",
        "criterion_ordinal": 1,
        "binding": {
            "binding_ref": "binding-test",
            "expected_config_revision": REVISION,
            "expected_runtime_family": "codex",
            "expected_model_alias": "gpt-test",
        },
        "snapshot": {
            "snapshot_id": "snap-test",
            "snapshot_digest": "b" * 64,
            "tool_session_token": TOKEN,
        },
        "task": {"description": "Synthetic task."},
        "criterion": {"id": "SYN-1", "requirement": "The fixture states the limit."},
        "limits": {"deadline_ms": 30000, "max_tool_calls": 32, "max_response_bytes": 131072},
    }
    frame.update(over)
    return frame


class FakeTransport:
    def __init__(self, handler):
        self.handler = handler
        self.frames = []
        self.closed = False

    def request(self, frame, timeout=None):
        self.frames.append(frame)
        return self.handler(frame)

    def send_cancel(self, request_id):
        pass

    def close(self):
        self.closed = True


def make_backend(handler):
    return BridgeAssessmentBackend(
        FakeTransport(handler),
        session_id="session-test-0001",
        run_id="run-test-0001",
        binding_ref="binding-test",
        config_revision=REVISION,
        runtime_family="codex",
        model_alias="gpt-test",
        gateway_profile_id="profile-test",
        gateway_source_id="source-test",
        tool_session_token=TOKEN,
        snapshot_id="snap-test",
    )


class UsageContractTests(unittest.TestCase):
    def test_missing_usage_is_unknown_not_zero(self):
        errors = []
        usage, status = _parse_usage(None, errors)
        self.assertEqual(status, "unknown")
        self.assertEqual(set(usage), USAGE_KEYS)
        self.assertTrue(all(value is None for value in usage.values()))
        self.assertEqual(errors, [])

    def test_explicit_zero_and_partial(self):
        zeros = {key: 0 for key in USAGE_KEYS}
        usage, status = _parse_usage(zeros, [])
        self.assertEqual(status, "complete")
        self.assertEqual(usage["requests"], 0)

        partial = {"requests": 1}
        usage, status = _parse_usage(partial, [])
        self.assertEqual(status, "partial")
        self.assertEqual(usage["requests"], 1)
        self.assertIsNone(usage["attempts"])

    def test_complete_claim_with_nulls_rejected(self):
        errors = []
        _usage, status = _parse_usage({"requests": 1}, errors, "complete")
        self.assertEqual(status, "unknown")
        self.assertTrue(any("completeness" in e for e in errors))

    def test_wire_usage_mapping_never_invents_attempts_or_cost(self):
        usage, completeness = map_bridge_usage(unknown_usage())
        self.assertEqual(completeness, "unknown")
        self.assertIsNone(usage["attempts"])
        self.assertIsNone(usage["input_tokens"])
        self.assertIsNone(usage["cost_micros"])

        usage, completeness = map_bridge_usage(complete_usage())
        # Provider metadata may be complete while authoritative cost stays
        # unknown, so the TV five-counter completeness is partial.
        self.assertEqual(completeness, "partial")
        self.assertEqual(usage["requests"], 1)
        self.assertEqual(usage["attempts"], 1)
        self.assertIsNone(usage["cost_micros"])


class ProtocolTests(unittest.TestCase):
    def test_frame_roundtrip_and_uuid_validation(self):
        frame = request_frame()
        line = encode_frame(frame)
        self.assertTrue(line.endswith("\n"))
        reader = FrameReader()
        decoded = reader.feed(line)
        self.assertEqual(len(decoded), 1)
        validate_invocation_request(decoded[0])
        self.assertTrue(is_uuid(frame["request_id"]))
        self.assertFalse(is_uuid("not-a-uuid"))

    def test_request_rejects_bad_revision_and_tool(self):
        frame = request_frame()
        frame["binding"]["expected_config_revision"] = "z" * 64
        with self.assertRaises(BridgeProtocolError):
            validate_invocation_request(frame)

        tool = {
            "protocol_version": PROTOCOL_VERSION,
            "tool_request_id": str(uuid.uuid4()),
            "invocation_request_id": frame["request_id"],
            "session_id": frame["session_id"],
            "criterion_id": "SYN-1",
            "snapshot_id": "snap-test",
            "snapshot_digest": "b" * 64,
            "tool_session_token": TOKEN,
            "tool_ordinal": 1,
            "tool": "rm_rf",
            "arguments": {},
        }
        with self.assertRaises(BridgeProtocolError):
            validate_tool_request(tool)


class BrokerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.ws = Workspace(Path(self.tmp.name) / "ws")
        self.limits = Limits()
        self.manifest = load_manifest(self.ws.manifest)
        self.snapshot = Snapshot.validate(self.ws.snapshot, self.manifest, self.limits)
        self.control = RunControl(30.0)
        self.navigator = Navigator(self.snapshot, self.limits, self.control, RunPolicy())
        self.broker = NavigatorBroker(
            self.navigator,
            session_id="session-test-0001",
            snapshot_id="snap-test",
            snapshot_digest="b" * 64,
            tool_session_token=TOKEN,
        )
        self.request = request_frame(snapshot={
            "snapshot_id": "snap-test", "snapshot_digest": "b" * 64, "tool_session_token": TOKEN,
        })
        self.broker.begin_invocation(self.request)

    def tool_frame(self, tool, arguments, ordinal=1):
        return {
            "protocol_version": PROTOCOL_VERSION,
            "tool_request_id": str(uuid.uuid4()),
            "invocation_request_id": self.request["request_id"],
            "session_id": self.request["session_id"],
            "criterion_id": "SYN-1",
            "snapshot_id": "snap-test",
            "snapshot_digest": "b" * 64,
            "tool_session_token": TOKEN,
            "tool_ordinal": ordinal,
            "tool": tool,
            "arguments": arguments,
        }

    def test_list_search_read_and_traversal_rejected(self):
        response = self.broker.handle(self.tool_frame("list_files", {}))
        self.assertEqual(response["status"], "ok")
        self.assertGreaterEqual(response["result"]["total"], 6)

        response = self.broker.handle(
            self.tool_frame("search", {"query": "Maximum note length"}, ordinal=2)
        )
        self.assertEqual(response["status"], "ok")
        self.assertTrue(response["result"]["matches"])

        response = self.broker.handle(
            self.tool_frame("read_file", {"path": "README.md"}, ordinal=3)
        )
        self.assertEqual(response["status"], "ok")
        self.assertTrue(response["result"]["lines"])

        response = self.broker.handle(
            self.tool_frame("read_file", {"path": "../escape.txt"}, ordinal=4)
        )
        self.assertIn(response["status"], ("invalid_argument", "path_not_allowed", "unavailable_file"))

    def test_correlation_and_token_mismatch_denied(self):
        frame = self.tool_frame("list_files", {})
        frame["invocation_request_id"] = str(uuid.uuid4())
        response = self.broker.handle(frame)
        self.assertEqual(response["status"], "error")
        self.assertGreaterEqual(self.broker.denied_calls, 1)

        frame = self.tool_frame("list_files", {}, ordinal=2)
        frame["tool_session_token"] = "wrong-token"
        response = self.broker.handle(frame)
        self.assertEqual(response["status"], "error")


class BackendMappingTests(unittest.TestCase):
    def test_successful_assessment_maps_to_raw_result(self):
        row = backend_row("satisfied")
        row.pop("usage")
        backend = make_backend(lambda frame: wire_response(frame, result=row))
        request = _stub_criterion_request("SYN-1")
        raw = backend.assess_criterion(request)
        self.assertEqual(raw["status"], "satisfied")
        self.assertEqual(raw["usage"]["requests"], 1)
        self.assertEqual(raw["usage_completeness"], "partial")  # cost_micros unknown

    def test_configuration_drift_raises_unavailable(self):
        def handler(frame):
            return wire_response(
                frame, outcome="configuration_changed", result=None,
                usage=unknown_usage(),
                error={"code": "credential_changed", "message": "fingerprint changed"},
            )
        backend = make_backend(handler)
        with self.assertRaises(BackendUnavailable):
            backend.assess_criterion(_stub_criterion_request("SYN-1"))

    def test_invalid_output_becomes_error_row(self):
        backend = make_backend(lambda frame: wire_response(
            frame, outcome="invalid_structured_output", result=None, usage=unknown_usage(),
            error={"code": "invalid_output", "message": "two terminal results"},
        ))
        raw = backend.assess_criterion(_stub_criterion_request("SYN-1"))
        self.assertEqual(raw["status"], "error")
        self.assertEqual(raw["reason"], "invalid_backend_result")
        self.assertIsNone(raw["usage"]["attempts"])

    def test_two_calls_get_distinct_correlation_ids(self):
        backend = make_backend(lambda frame: wire_response(frame, result=backend_row("satisfied")))
        backend.assess_criterion(_stub_criterion_request("SYN-1"))
        backend.assess_criterion(_stub_criterion_request("SYN-2"))
        ids = [frame["request_id"] for frame in backend.transport.frames]
        self.assertEqual(len(ids), 2)
        self.assertNotEqual(ids[0], ids[1])
        self.assertTrue(all(is_uuid(value) for value in ids))


class EngineIntegrationTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.ws = Workspace(Path(self.tmp.name) / "ws")

    def _handler(self, frame, usage_factory=None):
        criterion_id = frame["criterion"]["id"]
        if criterion_id == "SYN-1":
            evidence = [citation(self.ws.snapshot, "README.md", "Maximum note length",
                                 evidence_type="documentation")]
        else:
            evidence = [citation(self.ws.snapshot, "src/limits.py", "len(text) > LIMIT")]
        row = backend_row("satisfied", evidence=evidence)
        row.pop("usage")
        usage = usage_factory(frame) if usage_factory is not None else complete_usage()
        return wire_response(frame, result=row, usage=usage)

    def test_engine_runs_bridge_backend_end_to_end(self):
        backend = make_backend(lambda frame: self._handler(frame))
        result = run_assessment(**self.ws.run_kwargs(backend=backend))
        self.assertEqual([r["status"] for r in result["results"]], ["satisfied", "satisfied"])
        usage = result["execution"]["usage"]
        self.assertEqual(usage["requests"], 2)
        self.assertEqual(usage["attempts"], 2)
        # Cost is never authoritative on this route: cost_micros stays null and
        # the aggregate is partial even though request/token counters are known.
        self.assertIsNone(usage["cost_micros"])
        self.assertEqual(result["execution"]["usage_completeness"], "partial")
        self.assertTrue(any(
            e.get("event") == "cost_budget_unverifiable_not_available"
            for e in result["execution"]["limit_events"]
        ))
        self.assertEqual(len(backend.transport.frames), 2)

    def test_unknown_attempts_fail_closed_under_positive_budget(self):
        def usage_for(frame):
            if frame["criterion"]["id"] == "SYN-1":
                return complete_usage()
            return unknown_usage()

        backend = make_backend(lambda frame: self._handler(frame, usage_for))
        result = run_assessment(**self.ws.run_kwargs(backend=backend))
        self.assertEqual(result["provenance"]["exit_status"], "budget_exhausted")
        usage = result["execution"]["usage"]
        self.assertEqual(usage["requests"], 2)
        self.assertIsNone(usage["attempts"])
        self.assertEqual(result["execution"]["usage_completeness"], "partial")
        self.assertTrue(any(
            e.get("event") == "usage_unknown_request_budget_unverifiable"
            for e in result["execution"]["limit_events"]
        ))

    def test_session_fatal_backend_stops_run_not_negative(self):
        def handler(frame):
            return wire_response(frame, outcome="runtime_unavailable", result=None,
                                 usage=unknown_usage(),
                                 error={"code": "runtime_unsupported", "message": "openclass"})
        backend = make_backend(handler)
        result = run_assessment(**self.ws.run_kwargs(backend=backend))
        self.assertTrue(all(r["status"] == "not_assessed" for r in result["results"]))


class SubprocessTransportTests(unittest.TestCase):
    def test_real_subprocess_json_lines_roundtrip(self):
        echo = (
            "import sys,json\n"
            "for line in sys.stdin:\n"
            "    frame=json.loads(line)\n"
            "    sys.stdout.write(json.dumps({'request_id': frame['request_id'], 'echo': True}) + '\\n')\n"
            "    sys.stdout.flush()\n"
        )
        transport = SubprocessBridgeTransport([sys.executable, "-c", echo], timeout=10.0)
        try:
            request_id = str(uuid.uuid4())
            response = transport.request({"request_id": request_id, "protocol_version": PROTOCOL_VERSION})
            self.assertEqual(response["request_id"], request_id)
            self.assertTrue(response["echo"])
        finally:
            transport.close()
        self.assertIsNotNone(transport._proc.returncode)


def _stub_criterion_request(criterion_id):
    criterion = type("C", (), {"id": criterion_id, "requirement": "stub requirement"})()
    task = type("T", (), {"statement": "stub task"})()
    control = RunControl(30.0)
    return CriterionRequest(
        task=task,
        criteria=object(),
        criterion=criterion,
        snapshot_digest="b" * 64,
        snapshot_files=6,
        snapshot_bytes=1024,
        limits=Limits(),
        navigator=None,
        control=control,
    )


if __name__ == "__main__":
    unittest.main()
