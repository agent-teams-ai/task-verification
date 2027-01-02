# SPDX-License-Identifier: Apache-2.0

import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch

from backend import BackendUnavailable, UnavailableBackend
from engine import compute_build_digest, run_assessment
from errors import Rejected
from fixtures import (
    DEFAULT_CRITERIA,
    FakeBackend,
    Workspace,
    backend_row,
    citation,
    write_config,
    write_criteria,
    write_manifest,
    snapshot_entries,
)
from schema import OUTPUT_FILES


REPO_ROOT = Path(__file__).resolve().parents[2]


def sha256_file(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def tree_state(root):
    state = {}
    for path in sorted(Path(root).rglob("*")):
        if path.is_file():
            stat = path.lstat()
            state[path.relative_to(root).as_posix()] = (
                hashlib.sha256(path.read_bytes()).hexdigest(), stat.st_size, stat.st_mode,
            )
    return state


class EngineContractTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.ws = Workspace(Path(temporary.name).resolve() / "ws")

    def run_engine(self, backend=None, **overrides):
        return run_assessment(**self.ws.run_kwargs(backend=backend, **overrides))

    def valid_handler(self, request):
        row = backend_row("satisfied")
        if request.criterion.id == "SYN-1":
            row["evidence"] = [citation(self.ws.snapshot, "README.md", "Maximum note length", evidence_type="documentation")]
        else:
            row["evidence"] = [citation(self.ws.snapshot, "src/limits.py", "len(text) > LIMIT")]
        return row

    def cli(self, *extra):
        command = [
            sys.executable, "-E", "-s", "-B",
            "tools/verification/task_verify.py", "assess",
            "--task", str(self.ws.task),
            "--criteria", str(self.ws.criteria),
            "--manifest", str(self.ws.manifest),
            "--config", str(self.ws.config),
            "--output", str(self.ws.output),
            *extra,
        ]
        return subprocess.run(command, cwd=REPO_ROOT, capture_output=True, text=True, timeout=30, check=False)

    def create_symlink(self, target, link, *, directory=False):
        try:
            os.symlink(target, link, target_is_directory=directory)
        except OSError as exc:
            if os.name == "nt" and getattr(exc, "winerror", None) == 1314:
                self.skipTest("Windows symlink creation requires Developer Mode or SeCreateSymbolicLinkPrivilege")
            raise

    def assert_output_rejected(self, output, code):
        before = tree_state(self.ws.snapshot)
        backend = FakeBackend(self.valid_handler)
        with self.assertRaises(Rejected) as caught:
            self.run_engine(backend, output_dir=output)
        self.assertEqual(caught.exception.code, code)
        self.assertEqual(backend.calls, [])
        self.assertEqual(tree_state(self.ws.snapshot), before)

    def test_r1_output_root_direct_and_traversal_rejected(self):
        root = self.ws.snapshot
        for output in (root, root / "out", self.ws.root / ".." / self.ws.root.name / root.name / "out"):
            with self.subTest(output=output):
                self.assert_output_rejected(output, "output_inside_snapshot")
        self.assertFalse((root / "out").exists())

    def test_r1_output_parent_symlink_rejected(self):
        alias = self.ws.root / "alias"
        self.create_symlink(self.ws.snapshot, alias, directory=True)
        self.assert_output_rejected(alias / "out", "output_inside_snapshot")
        self.assertFalse((self.ws.snapshot / "out").exists())

    def test_r1_all_output_member_symlinks_rejected_before_publication(self):
        for name in OUTPUT_FILES.values():
            with self.subTest(name=name):
                output = self.ws.root / ("out-" + name)
                output.mkdir()
                self.create_symlink(self.ws.snapshot / "README.md", output / name)
                self.assert_output_rejected(output, "invalid_output")
                self.assertEqual(list(output.iterdir()), [output / name])

    def test_r1_output_hard_link_rejected(self):
        self.ws.output.mkdir()
        os.link(self.ws.snapshot / "README.md", self.ws.output / "provenance.json")
        self.assert_output_rejected(self.ws.output, "invalid_output")
        self.assertEqual(list(self.ws.output.iterdir()), [self.ws.output / "provenance.json"])

    def test_r1_external_output_can_replace_regular_reports(self):
        before = tree_state(self.ws.snapshot)
        alias = self.ws.root / "alias"
        self.ws.output.mkdir()
        self.create_symlink(self.ws.output, alias, directory=True)
        for _ in range(2):
            result = self.run_engine(FakeBackend(self.valid_handler), output_dir=alias)
            self.assertEqual(result["provenance"]["exit_status"], "completed")
        self.assertEqual({path.name for path in self.ws.output.iterdir()}, set(OUTPUT_FILES.values()))
        self.assertEqual(tree_state(self.ws.snapshot), before)

    def test_r1_output_alias_added_during_assessment_rejected(self):
        before = tree_state(self.ws.snapshot)

        def late_alias(request):
            if request.criterion.id == "SYN-2":
                self.ws.output.mkdir()
                os.link(self.ws.snapshot / "README.md", self.ws.output / "report.md")
            return self.valid_handler(request)

        with self.assertRaises(Rejected) as caught:
            self.run_engine(FakeBackend(late_alias))
        self.assertEqual(caught.exception.code, "invalid_output")
        self.assertEqual(tree_state(self.ws.snapshot), before)
        self.assertFalse((self.ws.output / "result.json").exists())

    def test_r1_final_call_preserves_cooperative_stop_and_valid_rows(self):
        for count in (1, 2):
            criteria = write_criteria(self.ws.criteria, DEFAULT_CRITERIA[:count])
            for terminal in ("cancelled", "deadline_exceeded", "completed"):
                with self.subTest(count=count, terminal=terminal):
                    event = threading.Event()
                    now = [0.0]
                    final_id = f"SYN-{count}"

                    def handler(request):
                        if request.criterion.id == final_id:
                            if terminal == "cancelled":
                                event.set()
                            elif terminal == "deadline_exceeded":
                                now[0] = 100.0
                        return self.valid_handler(request)

                    result = self.run_engine(FakeBackend(handler), clock=lambda: now[0],
                                             cancel_event=event, criteria_path=criteria)
                    self.assertEqual(result["provenance"]["exit_status"], terminal)
                    self.assertEqual([row["status"] for row in result["results"]], ["satisfied"] * count)
                    self.assertEqual(result["execution"]["steps_executed"], count)
                    self.assertEqual(result["execution"]["limit_events"], [] if terminal == "completed" else [
                        {"event": terminal, "criterion_id": final_id},
                    ])
                    self.assertEqual(json.loads((self.ws.output / "result.json").read_bytes()), result)

    def test_r1_final_call_exception_and_unavailable_preserve_stop(self):
        for exc, status in ((RuntimeError("fixture"), "error"),
                            (BackendUnavailable(), "not_assessed")):
            with self.subTest(status=status):
                event = threading.Event()

                def handler(request):
                    if request.criterion.id == "SYN-2":
                        event.set()
                        raise exc
                    return self.valid_handler(request)

                result = self.run_engine(FakeBackend(handler), cancel_event=event)
                self.assertEqual(result["provenance"]["exit_status"], "cancelled")
                self.assertEqual([row["status"] for row in result["results"]], ["satisfied", status])
                self.assertIn({"event": "cancelled", "criterion_id": "SYN-2"},
                              result["execution"]["limit_events"])

    def test_r1_malformed_backend_rows_preserve_independent_results(self):
        write_criteria(self.ws.criteria, DEFAULT_CRITERIA + [{"id": "SYN-3", "requirement": "Check another rule."}])
        for case in ("null inference", "missing inference", "numeric inference", "invalid JSON",
                     "unknown status", "missing field", "invalid evidence", "missing citation field",
                     "duplicate batch", "unknown ID", "wrong ID type", "missing result"):
            with self.subTest(case=case):
                def handler(request):
                    row = self.valid_handler(request)
                    if request.criterion.id != "SYN-2":
                        return row
                    if case == "invalid JSON":
                        return "{"
                    if case == "missing result":
                        return None
                    if case == "duplicate batch":
                        return [row, row]
                    if case == "missing inference":
                        del row["inference"]
                    elif case == "missing field":
                        del row["recommended_action"]
                    elif case == "missing citation field":
                        del row["evidence"][0]["path"]
                    else:
                        field, value = {
                            "null inference": ("inference", None), "numeric inference": ("inference", 42),
                            "unknown status": ("status", "maybe"), "invalid evidence": ("evidence", {}),
                            "unknown ID": ("criterion_id", "SYN-999"), "wrong ID type": ("criterion_id", None),
                        }[case]
                        row[field] = value
                    return row

                backend = FakeBackend(handler)
                result = self.run_engine(backend)
                # TV-R86A-R9: protocol-level garbage carries no usage, so its
                # usage is unknown. Under the fixture's positive request budget
                # the engine fails closed and does not invoke SYN-3. Result
                # validation cases keep explicit zero usage and all three run.
                protocol_garbage = case in ("invalid JSON", "missing result", "duplicate batch")
                if protocol_garbage:
                    self.assertEqual(backend.calls, ["SYN-1", "SYN-2"])
                    self.assertEqual(
                        [row["status"] for row in result["results"]],
                        ["satisfied", "error", "not_assessed"],
                    )
                    self.assertEqual(
                        result["results"][2]["reason"],
                        "usage_unknown_request_budget_unverifiable",
                    )
                else:
                    self.assertEqual(backend.calls, ["SYN-1", "SYN-2", "SYN-3"])
                    self.assertEqual(
                        [row["status"] for row in result["results"]],
                        ["satisfied", "error", "satisfied"],
                    )
                reason = "invalid_citation" if case == "missing citation field" else "invalid_backend_result"
                self.assertEqual(result["results"][1]["reason"], reason)
                self.assertEqual(result["execution"]["errors"], [{"criterion_id": "SYN-2", "error": reason}])
                first = (self.ws.output / "result.json").read_bytes()
                self.assertEqual(self.run_engine(FakeBackend(handler)), result)
                self.assertEqual((self.ws.output / "result.json").read_bytes(), first)

    def test_r1_snapshot_root_replacement_symlink_to_identical_source_rejected(self):
        original = self.ws.root / "original"
        link = self.ws.root / "replacement-link"
        before = tree_state(self.ws.snapshot)
        self.create_symlink(original, link, directory=True)

        def replace_root(request):
            self.ws.snapshot.rename(original)
            link.rename(self.ws.snapshot)
            return backend_row("insufficient_evidence")

        with self.assertRaises(Rejected) as caught:
            self.run_engine(FakeBackend(replace_root))
        self.assertEqual(caught.exception.code, "snapshot_changed")
        self.assertFalse(self.ws.output.exists())
        self.assertEqual(tree_state(original), before)

    def test_r1_snapshot_root_replacement_directory_with_identical_bytes_rejected(self):
        original = self.ws.root / "original"
        replacement = self.ws.root / "replacement"
        before = tree_state(self.ws.snapshot)
        shutil.copytree(self.ws.snapshot, replacement)

        def replace_root(request):
            self.ws.snapshot.rename(original)
            replacement.rename(self.ws.snapshot)
            return backend_row("insufficient_evidence")

        with self.assertRaises(Rejected) as caught:
            self.run_engine(FakeBackend(replace_root))
        self.assertEqual(caught.exception.code, "snapshot_changed")
        self.assertFalse(self.ws.output.exists())
        self.assertEqual(tree_state(original), before)
        self.assertEqual(tree_state(self.ws.snapshot), before)

    def test_valid_single_snapshot_and_provenance_hashes(self):
        backend = FakeBackend(self.valid_handler)
        result = self.run_engine(backend)
        provenance = result["provenance"]
        self.assertEqual(provenance["engine"]["name"], "task-verification-engine")
        self.assertEqual(provenance["source_commit"], "synthetic-test-commit")
        self.assertEqual(provenance["build_digest"], compute_build_digest())
        self.assertEqual(provenance["configuration_digest"], sha256_file(self.ws.config))
        self.assertEqual(provenance["task"]["sha256"], sha256_file(self.ws.task))
        self.assertEqual(provenance["criteria"]["sha256"], sha256_file(self.ws.criteria))
        self.assertEqual(provenance["snapshot"]["manifest_sha256"], sha256_file(self.ws.manifest))
        self.assertEqual(len(provenance["snapshot"]["digest"]), 64)
        self.assertEqual(provenance["start_utc"], "2026-01-01T00:00:00Z")
        self.assertEqual(provenance["end_utc"], "2026-01-01T00:00:00Z")
        self.assertEqual(provenance["duration_ms"], 0)
        self.assertEqual(provenance["exit_status"], "completed")
        self.assertEqual([row["finding_id"] for row in result["results"]], ["F-SYN-1", "F-SYN-2"])
        self.assertEqual([row["status"] for row in result["results"]], ["satisfied", "satisfied"])
        self.assertEqual(result["summary"]["status_counts"]["satisfied"], 2)
        self.assertEqual(result["summary"]["criteria_total"], 2)
        self.assertEqual(result["synthetic"], True)
        self.assertTrue((self.ws.output / "result.json").is_file())
        self.assertTrue((self.ws.output / "report.md").is_file())
        saved = json.loads((self.ws.output / "result.json").read_text(encoding="utf-8"))
        self.assertEqual(saved, result)
        report = (self.ws.output / "report.md").read_text(encoding="utf-8")
        self.assertIn("SYN-1", report)
        self.assertIn("README.md", report)
        for name in ("navigation-log.jsonl", "evidence-index.json", "provenance.json"):
            self.assertTrue((self.ws.output / name).is_file(), name)
        evidence_index = json.loads((self.ws.output / "evidence-index.json").read_text(encoding="utf-8"))
        self.assertEqual([row["finding_id"] for row in evidence_index["evidence"]], ["F-SYN-1", "F-SYN-2"])
        provenance = json.loads((self.ws.output / "provenance.json").read_text(encoding="utf-8"))
        self.assertEqual(provenance, result["provenance"])
        self.assertEqual(result["execution"]["invocation"]["input_names"]["task"], "task.json")

    def test_missing_inputs_fail_closed_without_output(self):
        cases = [
            ("missing_task", {"task_path": self.ws.root / "absent-task.json"}),
            ("missing_criteria", {"criteria_path": self.ws.root / "absent-criteria.json"}),
            ("missing_snapshot", {"snapshot_root": self.ws.root / "absent-snapshot"}),
            ("missing_manifest", {"manifest_path": self.ws.root / "absent-manifest.json"}),
            ("missing_config", {"config_path": self.ws.root / "absent-config.json"}),
            ("missing_output", {"output_dir": ""}),
        ]
        for expected_code, override in cases:
            with self.subTest(code=expected_code):
                with self.assertRaises(Rejected) as caught:
                    self.run_engine(backend=FakeBackend(self.valid_handler), **override)
                self.assertEqual(caught.exception.code, expected_code)
                self.assertFalse((self.ws.output / "result.json").exists())

    def test_multiple_snapshots_rejected_by_api_and_cli(self):
        with self.assertRaises(Rejected) as caught:
            self.run_engine(backend=FakeBackend(self.valid_handler), snapshot_root=[self.ws.snapshot, self.ws.snapshot])
        self.assertEqual(caught.exception.code, "multiple_snapshots")
        completed = self.cli("--snapshot", str(self.ws.snapshot), "--snapshot", str(self.ws.snapshot))
        self.assertEqual(completed.returncode, 2)
        self.assertIn("multiple_snapshots", completed.stderr)
        self.assertFalse((self.ws.output / "result.json").exists())

    def test_output_directory_inside_snapshot_rejected(self):
        inside = self.ws.snapshot / "out"
        with self.assertRaises(Rejected) as caught:
            self.run_engine(backend=FakeBackend(self.valid_handler), output_dir=inside)
        self.assertEqual(caught.exception.code, "output_inside_snapshot")
        self.assertFalse(inside.exists())
        existing_file = self.ws.root / "not-a-directory.txt"
        existing_file.write_text("x", encoding="utf-8")
        with self.assertRaises(Rejected) as caught:
            self.run_engine(backend=FakeBackend(self.valid_handler), output_dir=existing_file)
        self.assertEqual(caught.exception.code, "invalid_output")

    def test_invalid_snapshot_inputs_fail_closed_without_output(self):
        snapshot = self.ws.snapshot
        limits_config = self.ws.config
        with self.assertRaises(Rejected) as caught:
            self.run_engine(backend=FakeBackend(self.valid_handler), config_path=write_config(
                self.ws.root / "small-file.json", max_file_bytes=5,
            ))
        self.assertIn(caught.exception.code, ("file_too_large",))
        self.assertFalse((self.ws.output / "result.json").exists())
        original = (snapshot / "src" / "limits.py").read_bytes()
        (snapshot / "src" / "limits.py").write_bytes(original.replace(b"LIMIT = 120", b"LIMIT = 999"))
        with self.assertRaises(Rejected) as caught:
            self.run_engine(backend=FakeBackend(self.valid_handler))
        self.assertEqual(caught.exception.code, "hash_mismatch")
        (snapshot / "src" / "limits.py").write_bytes(original)
        extra = snapshot / "extra.txt"
        extra.write_text("unexpected", encoding="utf-8")
        with self.assertRaises(Rejected) as caught:
            self.run_engine(backend=FakeBackend(self.valid_handler))
        self.assertEqual(caught.exception.code, "unexpected_file")
        extra.unlink()
        custodian = snapshot / "custodian-ground-truth-mapping.md"
        custodian.write_text("synthetic custodian marker", encoding="utf-8")
        write_manifest(self.ws.manifest, snapshot_entries(snapshot))
        with self.assertRaises(Rejected) as caught:
            self.run_engine(backend=FakeBackend(self.valid_handler))
        self.assertEqual(caught.exception.code, "custodian_material_rejected")
        custodian.unlink()
        write_manifest(self.ws.manifest, snapshot_entries(snapshot))
        self.assertFalse((self.ws.output / "result.json").exists())
        self.assertEqual(snapshot, self.ws.snapshot)
        # Re-write the config in case a subtest mutated only a side file; original config is intact.
        self.assertTrue(limits_config.exists())

    def test_backend_unavailable_returns_not_assessed_never_satisfied(self):
        result = self.run_engine()
        self.assertFalse(result["synthetic"])
        self.assertEqual(result["provenance"]["exit_status"], "completed")
        for row in result["results"]:
            self.assertEqual(row["status"], "not_assessed")
            self.assertEqual(row["reason"], "assessment_backend_unavailable")
            self.assertEqual(row["confidence"], "none")
            self.assertEqual(row["evidence"], [])
        self.assertEqual(result["execution"]["backend"]["kind"], "unavailable")
        self.assertIsNone(result["execution"]["backend"]["provider"])
        self.assertIsNone(result["execution"]["backend"]["model"])
        self.assertEqual(result["execution"]["usage"]["requests"], 0)
        self.assertEqual(result["execution"]["cost"]["status"], "NOT_AVAILABLE")
        report = (self.ws.output / "report.md").read_text(encoding="utf-8")
        self.assertIn("not_assessed", report)
        self.assertEqual(result["summary"]["status_counts"]["satisfied"], 0)
        self.assertEqual(result["summary"]["status_counts"]["violated"], 0)
        result2 = self.run_engine(backend=UnavailableBackend("provider_not_authorized"))
        self.assertEqual({row["reason"] for row in result2["results"]}, {"provider_not_authorized"})
        self.assertEqual({row["status"] for row in result2["results"]}, {"not_assessed"})

    def test_backend_unavailable_exception_preserves_earlier_rows(self):
        def handler(request):
            if request.criterion.id == "SYN-1":
                return self.valid_handler(request)
            raise BackendUnavailable("provider_not_authorized")

        result = self.run_engine(FakeBackend(handler))
        self.assertEqual([row["status"] for row in result["results"]], ["satisfied", "not_assessed"])
        self.assertEqual(result["results"][1]["reason"], "provider_not_authorized")
        self.assertEqual(result["provenance"]["exit_status"], "completed")

    def test_fake_backend_schema_contract_marked_synthetic(self):
        result = self.run_engine(FakeBackend(self.valid_handler))
        self.assertTrue(result["synthetic"])
        self.assertEqual(result["execution"]["backend"]["name"], "synthetic-contract-fake")
        self.assertEqual(result["execution"]["backend"]["kind"], "synthetic_test_fixture")
        self.assertTrue(result["execution"]["backend"]["synthetic"])
        self.assertIsNone(result["execution"]["provider_model"]["provider"])
        self.assertIsNone(result["execution"]["provider_model"]["model"])
        expected_fields = {
            "finding_id", "criterion_id", "requirement", "status", "confidence",
            "confidence_basis", "observed_facts", "inference", "evidence",
            "recommended_action", "limitations", "reason", "diagnostics",
        }
        for row in result["results"]:
            self.assertEqual(set(row), expected_fields)
            self.assertEqual(row["criterion_id"], row["finding_id"][2:])
            self.assertTrue(row["requirement"])
            self.assertIn("observed_facts", row)
            self.assertIn("inference", row)
        report = (self.ws.output / "report.md").read_text(encoding="utf-8")
        self.assertIn("SYNTHETIC CONTRACT-TEST OUTPUT — NOT REAL SEMANTIC VERIFICATION", report)
        self.assertEqual(result["execution"]["limits"]["max_requests"], 16)
        self.assertEqual(result["execution"]["concurrency"]["effective"], 1)
        self.assertEqual(result["execution"]["policy"]["allowed_tools"], [
            "list_files", "search", "read_file", "find_symbol", "diff_files",
        ])

    def test_invalid_backend_result_and_exception_become_error(self):
        def malformed(request):
            # Explicit confirmed-zero usage keeps this a schema-validation test
            # rather than the R9 unknown-usage budget stop.
            return {
                "status": "maybe",
                "usage": {
                    "requests": 0, "attempts": 0, "input_tokens": 0,
                    "output_tokens": 0, "cost_micros": 0,
                },
                "usage_completeness": "complete",
            }

        result = self.run_engine(FakeBackend(malformed))
        self.assertEqual({row["status"] for row in result["results"]}, {"error"})
        self.assertEqual({row["reason"] for row in result["results"]}, {"invalid_backend_result"})
        self.assertTrue(all(row["diagnostics"] for row in result["results"]))

        def exploding(request):
            if request.criterion.id == "SYN-1":
                raise RuntimeError("synthetic backend failure")
            return self.valid_handler(request)

        result2 = self.run_engine(FakeBackend(exploding))
        self.assertEqual([row["status"] for row in result2["results"]], ["error", "satisfied"])
        self.assertEqual(result2["results"][0]["reason"], "backend_exception")
        self.assertEqual(result2["execution"]["errors"], [{"criterion_id": "SYN-1", "error": "backend_exception"}])

    def test_missing_evidence_and_invalid_citation_rejected(self):
        def missing_evidence(request):
            return backend_row("violated", evidence=[])

        result = self.run_engine(FakeBackend(missing_evidence))
        for row in result["results"]:
            self.assertEqual(row["status"], "insufficient_evidence")
            self.assertEqual(row["reason"], "missing_evidence_citation")
            self.assertEqual(row["confidence"], "none")
            self.assertTrue(any("downgraded to insufficient_evidence" in item for item in row["limitations"]))

        def bad_citation(request):
            return backend_row(
                "violated",
                evidence=[citation(self.ws.snapshot, "src/limits.py", "len(text) > LIMIT", line_end=999)],
            )

        result2 = self.run_engine(FakeBackend(bad_citation))
        for row in result2["results"]:
            self.assertEqual(row["status"], "error")
            self.assertEqual(row["reason"], "invalid_citation")
            self.assertEqual(row["evidence"], [])
            self.assertTrue(any("claimed_status=violated" in item for item in row["diagnostics"]))
            self.assertTrue(any("citation_invalid_line_range" in item for item in row["diagnostics"]))
        report = (self.ws.output / "report.md").read_text(encoding="utf-8")
        self.assertIn("invalid_citation", report)

    def test_explicit_insufficient_evidence_and_valid_symbol_citation(self):
        def handler(request):
            if request.criterion.id == "SYN-1":
                citation_value = citation(self.ws.snapshot, "src/limits.py", "len(text) > LIMIT")
                citation_value.pop("line_start")
                citation_value.pop("line_end")
                citation_value["symbol"] = "validate_note"
                return backend_row(
                    "satisfied",
                    confidence="low",
                    confidence_basis="Only a symbol-level synthetic check was performed.",
                    evidence=[citation_value],
                )
            return backend_row(
                "insufficient_evidence",
                confidence="low",
                confidence_basis="Synthetic search returned no matches.",
                inference="No conclusion can be drawn from a no-match search.",
                reason="search_no_match",
            )

        result = self.run_engine(FakeBackend(handler))
        first, second = result["results"]
        self.assertEqual(first["status"], "satisfied")
        self.assertEqual(first["evidence"][0]["symbol"], "validate_note")
        self.assertEqual((first["evidence"][0]["line_start"], first["evidence"][0]["line_end"]), (4, 4))
        self.assertEqual(second["status"], "insufficient_evidence")
        self.assertEqual(second["reason"], "search_no_match")

    def test_deadline_and_cancellation_stop_cleanly_with_partial_metadata(self):
        config_zero = write_config(self.ws.root / "zero-deadline.json", wall_clock_seconds=0)
        backend = FakeBackend(self.valid_handler)
        result = self.run_engine(backend, config_path=config_zero)
        self.assertEqual(result["provenance"]["exit_status"], "deadline_exceeded")
        self.assertEqual(backend.calls, [])
        self.assertEqual({row["status"] for row in result["results"]}, {"not_assessed"})
        self.assertEqual({row["reason"] for row in result["results"]}, {"deadline_exceeded"})
        self.assertIn({"event": "deadline_exceeded", "criterion_id": "SYN-1"},
                      result["execution"]["limit_events"])
        self.assertTrue((self.ws.output / "result.json").is_file())

        now = [0.0]

        def slow_first(request):
            now[0] = 100.0
            return self.valid_handler(request)

        config_partial = write_config(self.ws.root / "partial-deadline.json", wall_clock_seconds=10)
        result2 = self.run_engine(
            FakeBackend(slow_first), config_path=config_partial, clock=lambda: now[0],
        )
        self.assertEqual(result2["provenance"]["exit_status"], "deadline_exceeded")
        self.assertEqual([row["status"] for row in result2["results"]], ["satisfied", "not_assessed"])
        self.assertEqual(result2["results"][1]["reason"], "deadline_exceeded")
        self.assertEqual(result2["provenance"]["duration_ms"], 100000)
        self.assertEqual(result2["execution"]["steps_executed"], 1)

        cancel_event = threading.Event()

        def cancelling(request):
            cancel_event.set()
            return self.valid_handler(request)

        result3 = self.run_engine(FakeBackend(cancelling), cancel_event=cancel_event)
        self.assertEqual(result3["provenance"]["exit_status"], "cancelled")
        self.assertEqual([row["status"] for row in result3["results"]], ["satisfied", "not_assessed"])
        self.assertEqual(result3["results"][1]["reason"], "cancelled")
        self.assertIn({"event": "cancelled", "criterion_id": "SYN-2"},
                      result3["execution"]["limit_events"])

    def test_budget_exhaustion_steps_navigation_and_future_budgets(self):
        config_step = write_config(self.ws.root / "step-budget.json", max_assessment_steps=1)
        backend = FakeBackend(self.valid_handler)
        result = self.run_engine(backend, config_path=config_step)
        self.assertEqual(result["provenance"]["exit_status"], "budget_exhausted")
        self.assertEqual(backend.calls, ["SYN-1"])
        self.assertEqual([row["status"] for row in result["results"]], ["satisfied", "not_assessed"])
        self.assertEqual(result["results"][1]["reason"], "assessment_step_budget_exhausted")
        self.assertEqual(result["execution"]["steps_executed"], 1)
        self.assertIn("assessment_step_budget_exhausted", [e["event"] for e in result["execution"]["limit_events"]])

        def usage_handler(request):
            row = self.valid_handler(request)
            row["usage"] = {
                "requests": 1, "attempts": 1, "input_tokens": 10, "output_tokens": 5, "cost_micros": 7,
            }
            return row

        budget_cases = [
            ("request_budget_exhausted", {"max_requests": 1, "max_tokens": 100, "max_cost_micros": 100}),
            ("token_budget_exhausted", {"max_requests": 2, "max_tokens": 10, "max_cost_micros": 100}),
            ("cost_budget_exhausted", {"max_requests": 2, "max_tokens": 100, "max_cost_micros": 5}),
        ]
        for expected, limits in budget_cases:
            with self.subTest(reason=expected):
                config = write_config(self.ws.root / f"{expected}.json", **limits)
                out = self.ws.root / f"out-{expected}"
                result_budget = self.run_engine(FakeBackend(usage_handler), config_path=config, output_dir=out)
                self.assertEqual(result_budget["provenance"]["exit_status"], "budget_exhausted")
                self.assertEqual(result_budget["results"][0]["status"], "satisfied")
                self.assertEqual(result_budget["results"][1]["status"], "not_assessed")
                self.assertEqual(result_budget["results"][1]["reason"], expected)
                self.assertEqual(result_budget["execution"]["usage"]["requests"], 1)
                self.assertEqual(result_budget["execution"]["usage"]["input_tokens"], 10)
                self.assertIn(expected, [event["event"] for event in result_budget["execution"]["limit_events"]])

        zero_request_config = write_config(self.ws.root / "zero-request.json", max_requests=0)
        zero_backend = FakeBackend(self.valid_handler)
        zero_result = self.run_engine(zero_backend, config_path=zero_request_config,
                                      output_dir=self.ws.root / "out-zero-requests")
        self.assertEqual(zero_backend.calls, [])
        self.assertEqual(zero_result["provenance"]["exit_status"], "budget_exhausted")
        self.assertEqual({row["status"] for row in zero_result["results"]}, {"not_assessed"})
        self.assertEqual({row["reason"] for row in zero_result["results"]}, {"request_budget_exhausted"})

        def navigation_limited(request):
            first = request.navigator.search("note")
            second = request.navigator.search("limit")
            if request.criterion.id == "SYN-1":
                row = backend_row("satisfied")
                row["observed_facts"] = [f"search statuses: {first['status']}, {second['status']}"]
                row["evidence"] = [citation(self.ws.snapshot, "README.md", "Maximum note length")]
                return row
            return backend_row(
                "insufficient_evidence",
                confidence="low",
                confidence_basis="Search limit reached during synthetic test.",
                inference="Search could not complete within the configured search count.",
                reason="search_limit_exceeded",
            )

        config_search = write_config(self.ws.root / "search-limited.json", max_search_count=1)
        result_search = self.run_engine(FakeBackend(navigation_limited), config_path=config_search)
        self.assertEqual(result_search["results"][0]["status"], "satisfied")
        self.assertIn("ok, limit_exceeded", result_search["results"][0]["observed_facts"][0])
        self.assertEqual(result_search["results"][1]["status"], "insufficient_evidence")
        self.assertEqual(result_search["execution"]["navigation"]["search_count"], 1)
        self.assertEqual(result_search["execution"]["navigation"]["events"][1]["status"], "limit_exceeded")
        self.assertEqual(result_search["execution"]["navigation"]["events"][1]["reason"], "search_count_exceeded")

    def test_determinism_snapshot_unchanged_and_provenance_hashes(self):
        before = tree_state(self.ws.snapshot)
        mtimes_before = {
            path.relative_to(self.ws.snapshot).as_posix(): path.stat().st_mtime_ns
            for path in sorted(self.ws.snapshot.rglob("*")) if path.is_file()
        }

        def deterministic_handler(request):
            request.navigator.search("note")
            request.navigator.read_file("README.md", 1, 3)
            return self.valid_handler(request)

        out1 = self.ws.root / "out-one"
        out2 = self.ws.root / "out-two"
        result1 = self.run_engine(FakeBackend(deterministic_handler), output_dir=out1)
        result2 = self.run_engine(FakeBackend(deterministic_handler), output_dir=out2)
        self.assertEqual((out1 / "result.json").read_bytes(), (out2 / "result.json").read_bytes())
        self.assertEqual((out1 / "report.md").read_bytes(), (out2 / "report.md").read_bytes())
        self.assertEqual(result1, result2)
        after = tree_state(self.ws.snapshot)
        mtimes_after = {
            path.relative_to(self.ws.snapshot).as_posix(): path.stat().st_mtime_ns
            for path in sorted(self.ws.snapshot.rglob("*")) if path.is_file()
        }
        self.assertEqual(before, after)
        self.assertEqual(mtimes_before, mtimes_after)
        self.assertEqual(len(result1["execution"]["navigation"]["events"]), 4)
        manifest = json.loads(self.ws.manifest.read_text(encoding="utf-8"))
        from snapshot import load_manifest
        loaded = load_manifest(self.ws.manifest)
        self.assertEqual(result1["provenance"]["snapshot"]["digest"], loaded.snapshot_digest)
        self.assertEqual(result1["provenance"]["snapshot"]["files"], len(manifest["files"]))
        self.assertEqual(result1["provenance"]["snapshot"]["bytes"], sum(e["bytes"] for e in manifest["files"]))

    def test_config_policy_limits_accessible_paths_and_tools(self):
        config = write_config(
            self.ws.root / "policy-run.json",
            extra={"allowed_paths": ["src", "docs"], "allowed_tools": ["read_file", "search"]},
        )

        def handler(request):
            read_outside = request.navigator.read_file("README.md")
            read_inside = request.navigator.read_file("src/limits.py")
            search = request.navigator.search("validate_note")
            if request.criterion.id == "SYN-1":
                row = backend_row("satisfied")
                row["observed_facts"] = [read_outside["status"], read_inside["status"], search["status"]]
                row["evidence"] = [citation(self.ws.snapshot, "src/limits.py", "len(text) > LIMIT")]
                return row
            row = backend_row(
                "violated",
                evidence=[citation(self.ws.snapshot, "README.md", "Maximum note length")],
            )
            return row

        result = self.run_engine(FakeBackend(handler), config_path=config)
        self.assertEqual(result["results"][0]["status"], "satisfied")
        self.assertEqual(result["results"][0]["observed_facts"], ["path_not_allowed", "ok", "ok"])
        self.assertEqual(result["results"][1]["status"], "error")
        self.assertEqual(result["results"][1]["reason"], "invalid_citation")
        self.assertTrue(any("citation_path_not_allowed" in item for item in result["results"][1]["diagnostics"]))
        self.assertEqual(result["execution"]["policy"]["allowed_paths"], ["src", "docs"])
        self.assertEqual(result["execution"]["policy"]["allowed_tools"], ["search", "read_file"])

        provider_config = write_config(
            self.ws.root / "provider-run.json",
            extra={"provider": {"endpoint": "https://example.invalid"}},
        )
        with self.assertRaises(Rejected) as caught:
            self.run_engine(FakeBackend(self.valid_handler), config_path=provider_config,
                            output_dir=self.ws.root / "out-provider")
        self.assertEqual(caught.exception.code, "provider_not_authorized")
        self.assertFalse((self.ws.root / "out-provider" / "result.json").exists())

    def test_snapshot_changed_during_assessment_fails_closed(self):
        target = self.ws.snapshot / "README.md"

        def mutating(request):
            target.write_bytes(target.read_bytes() + b"\nlate change")
            return self.valid_handler(request)

        with self.assertRaises(Rejected) as caught:
            self.run_engine(FakeBackend(mutating))
        self.assertEqual(caught.exception.code, "snapshot_changed")
        self.assertFalse((self.ws.output / "result.json").exists())

    def test_secret_redaction_in_outputs_logs_and_diagnostics(self):
        secret_values = (
            "sk-TESTSECRET0123456789",
            "SECRETBEARER123456",
            "hunter2pass",
            "ABCDEF123456",
            "github_pat_FAKEFAKEFAKEFAKE",
            "supersecretvalue",
            "sk-QUERYSECRET01234567",
        )

        def leaky(request):
            if request.criterion.id == "SYN-1":
                request.navigator.search("token=sk-QUERYSECRET01234567")
                row = backend_row(
                    "satisfied",
                    observed_facts=["Detected token = sk-TESTSECRET0123456789 in a synthetic line."],
                    inference="Use Bearer SECRETBEARER123456 and password: hunter2pass for the synthetic check.",
                    recommended_action="Rotate api_key=ABCDEF123456 only in this synthetic test.",
                    limitations=["Authorization: Bearer abcdef123456 and github_pat_FAKEFAKEFAKEFAKE are synthetic markers."],
                    confidence_basis="Synthetic check; token=supersecretvalue appears in this basis.",
                )
                row["evidence"] = [citation(
                    self.ws.snapshot, "README.md", "Maximum note length",
                    description="Synthetic evidence description with github_pat_FAKEFAKEFAKEFAKE.",
                )]
                return row
            raise RuntimeError("provider failed token=supersecretvalue")

        result = self.run_engine(FakeBackend(leaky))
        result_text = (self.ws.output / "result.json").read_text(encoding="utf-8")
        report_text = (self.ws.output / "report.md").read_text(encoding="utf-8")
        auxiliary = {
            name: (self.ws.output / name).read_text(encoding="utf-8")
            for name in ("navigation-log.jsonl", "evidence-index.json", "provenance.json")
        }
        for secret in secret_values:
            self.assertNotIn(secret, result_text)
            self.assertNotIn(secret, report_text)
            self.assertNotIn(secret, json.dumps(result))
            for text in auxiliary.values():
                self.assertNotIn(secret, text)
        self.assertIn("[REDACTED]", auxiliary["navigation-log.jsonl"])
        self.assertIn("[REDACTED]", auxiliary["evidence-index.json"])
        self.assertIn("[REDACTED]", result_text)
        self.assertIn("[REDACTED]", report_text)
        self.assertEqual(result["results"][1]["status"], "error")
        self.assertEqual(result["results"][1]["reason"], "backend_exception")
        self.assertEqual(result["execution"]["navigation"]["events"][0]["arguments"]["query"],
                         "token=[REDACTED]")

    def test_no_network_socket_is_used(self):
        with patch("socket.socket", side_effect=AssertionError("network access attempted")):
            result = self.run_engine(FakeBackend(self.valid_handler))
        self.assertEqual(result["provenance"]["exit_status"], "completed")

    def test_invalid_backend_identity_rejected(self):
        class BadBackend:
            identity = {"name": "bad", "version": "1", "kind": "bad", "synthetic": "yes"}

            def assess_criterion(self, request):
                return backend_row("satisfied")

        with self.assertRaises(Rejected) as caught:
            self.run_engine(BadBackend())
        self.assertEqual(caught.exception.code, "invalid_backend")

    def test_cli_valid_run_and_failure_exit_codes(self):
        completed = self.cli("--snapshot", str(self.ws.snapshot))
        self.assertEqual(completed.returncode, 0, completed.stderr)
        self.assertIn("Assessment completed: 2 criteria", completed.stdout)
        saved = json.loads((self.ws.output / "result.json").read_text(encoding="utf-8"))
        self.assertEqual({row["status"] for row in saved["results"]}, {"not_assessed"})
        self.assertEqual({row["reason"] for row in saved["results"]}, {"assessment_backend_unavailable"})
        self.assertTrue(saved["provenance"]["source_commit"])

        missing_manifest = self.cli("--snapshot", str(self.ws.snapshot), "--manifest", str(self.ws.root / "absent.json"))
        self.assertEqual(missing_manifest.returncode, 2)
        self.assertIn("REJECTED: missing_manifest", missing_manifest.stderr)

        zero = write_config(self.ws.root / "cli-zero.json", wall_clock_seconds=0)
        out_deadline = self.ws.root / "cli-out-deadline"
        deadline = self.cli("--snapshot", str(self.ws.snapshot), "--config", str(zero), "--output", str(out_deadline))
        self.assertEqual(deadline.returncode, 3, deadline.stderr)
        saved_deadline = json.loads((out_deadline / "result.json").read_text(encoding="utf-8"))
        self.assertEqual(saved_deadline["provenance"]["exit_status"], "deadline_exceeded")

        steps_zero = write_config(self.ws.root / "cli-steps-zero.json", max_assessment_steps=0)
        out_budget = self.ws.root / "cli-out-budget"
        budget = self.cli("--snapshot", str(self.ws.snapshot), "--config", str(steps_zero), "--output", str(out_budget))
        self.assertEqual(budget.returncode, 5, budget.stderr)
        saved_budget = json.loads((out_budget / "result.json").read_text(encoding="utf-8"))
        self.assertEqual(saved_budget["provenance"]["exit_status"], "budget_exhausted")

        missing_snapshot = self.cli()
        self.assertEqual(missing_snapshot.returncode, 2)
        self.assertIn("missing_snapshot", missing_snapshot.stderr)

        extra = self.cli("--snapshot", str(self.ws.snapshot), "--unknown-option")
        self.assertEqual(extra.returncode, 2)

    def test_three_criteria_ordering_and_partial_assessment(self):
        criteria = DEFAULT_CRITERIA + [{
            "id": "SYN-3",
            "requirement": "The fixture configuration declares a note length limit.",
        }]
        criteria_path = write_criteria(self.ws.root / "criteria-three.json", criteria)
        result = self.run_engine(FakeBackend(self.valid_handler), criteria_path=criteria_path)
        self.assertEqual([row["criterion_id"] for row in result["results"]], ["SYN-1", "SYN-2", "SYN-3"])
        self.assertEqual([row["finding_id"] for row in result["results"]], ["F-SYN-1", "F-SYN-2", "F-SYN-3"])
        self.assertEqual(result["summary"]["criteria_total"], 3)


if __name__ == "__main__":
    unittest.main()
