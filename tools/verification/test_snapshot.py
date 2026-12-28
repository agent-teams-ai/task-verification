# SPDX-License-Identifier: Apache-2.0

import json
import os
from pathlib import Path
import tempfile
import unittest

from errors import Rejected
from fixtures import (
    Workspace,
    manifest_entry,
    snapshot_entries,
    write_config,
    write_criteria,
    write_manifest,
    write_snapshot,
    write_task,
)
from snapshot import (
    Snapshot,
    load_config,
    load_criteria,
    load_limits,
    load_manifest,
    load_task,
    validate_relative_path,
)


class SnapshotValidationTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()

    def workspace(self):
        return Workspace(self.root / "ws")

    def assertRejected(self, code, callable_):
        with self.assertRaises(Rejected) as caught:
            callable_()
        self.assertEqual(caught.exception.code, code)

    def test_valid_single_snapshot_input(self):
        ws = self.workspace()
        task = load_task(ws.task)
        criteria = load_criteria(ws.criteria)
        limits, digest = load_limits(ws.config)
        manifest = load_manifest(ws.manifest)
        snapshot = Snapshot.validate(ws.snapshot, manifest, limits)
        self.assertEqual(task.version, "synthetic-task-v1")
        self.assertEqual([c.id for c in criteria.criteria], ["SYN-1", "SYN-2"])
        self.assertEqual(len(digest), 64)
        self.assertEqual(sorted(snapshot.files), sorted(manifest_entry(ws.snapshot, p)["path"] for p in snapshot.files))
        self.assertEqual(len(snapshot.files), 6)
        self.assertEqual(snapshot.verify_unchanged(), True)

    def test_missing_task_criteria_config_manifest_snapshot_and_output(self):
        ws = self.workspace()
        self.assertRejected("missing_task", lambda: load_task(ws.root / "absent-task.json"))
        self.assertRejected("missing_criteria", lambda: load_criteria(ws.root / "absent-criteria.json"))
        self.assertRejected("missing_config", lambda: load_limits(ws.root / "absent-config.json"))
        self.assertRejected("missing_manifest", lambda: load_manifest(ws.root / "absent-manifest.json"))
        limits, _ = load_limits(ws.config)
        manifest = load_manifest(ws.manifest)
        self.assertRejected("missing_snapshot", lambda: Snapshot.validate(ws.root / "absent-dir", manifest, limits))
        self.assertRejected("missing_snapshot", lambda: Snapshot.validate("", manifest, limits))

    def test_multiple_snapshot_roots_rejected(self):
        ws = self.workspace()
        limits, _ = load_limits(ws.config)
        manifest = load_manifest(ws.manifest)
        self.assertRejected("multiple_snapshots", lambda: Snapshot.validate([ws.snapshot, ws.snapshot], manifest, limits))

    def test_task_and_criteria_schema_rejections(self):
        ws = self.workspace()
        bad_task = ws.root / "bad-task.json"
        bad_task.write_text('{"schema": 1, "version": "v1", "version": "v2", "statement": "x"}', encoding="utf-8")
        self.assertRejected("invalid_task", lambda: load_task(bad_task))
        bad_task.write_text(json.dumps({"schema": 1, "version": "v1", "statement": "x", "extra": 1}), encoding="utf-8")
        self.assertRejected("invalid_task", lambda: load_task(bad_task))
        bad_task.write_text(json.dumps({"schema": 2, "version": "v1", "statement": "x"}), encoding="utf-8")
        self.assertRejected("invalid_task", lambda: load_task(bad_task))
        bad_criteria = ws.root / "bad-criteria.json"
        bad_criteria.write_text(json.dumps({"schema": 1, "version": "v1", "criteria": []}), encoding="utf-8")
        self.assertRejected("invalid_criteria", lambda: load_criteria(bad_criteria))
        duplicate = [
            {"id": "DUP", "requirement": "first"},
            {"id": "DUP", "requirement": "second"},
        ]
        write_criteria(bad_criteria, duplicate)
        self.assertRejected("invalid_criteria", lambda: load_criteria(bad_criteria))
        traversal_id = [{"id": "../bad", "requirement": "first"}]
        write_criteria(bad_criteria, traversal_id)
        self.assertRejected("invalid_criteria", lambda: load_criteria(bad_criteria))

    def test_config_limits_must_be_explicit_and_bounded(self):
        ws = self.workspace()
        missing = ws.root / "missing-limit.json"
        missing.write_text(json.dumps({"schema": 1, "limits": {"max_files": 10}}), encoding="utf-8")
        self.assertRejected("invalid_config", lambda: load_limits(missing))
        bad = ws.root / "bad-limit.json"
        write_config(bad, max_files=0)
        self.assertRejected("invalid_config", lambda: load_limits(bad))
        write_config(bad, max_concurrency=True)
        self.assertRejected("invalid_config", lambda: load_limits(bad))
        write_config(bad, wall_clock_seconds=-1)
        self.assertRejected("invalid_config", lambda: load_limits(bad))
        write_config(bad, max_requests=1.5)
        self.assertRejected("invalid_config", lambda: load_limits(bad))

    def test_changed_snapshot_byte_detection(self):
        ws = self.workspace()
        limits, _ = load_limits(ws.config)
        manifest = load_manifest(ws.manifest)
        target = ws.snapshot / "src" / "limits.py"
        original = target.read_bytes()
        target.write_bytes(original.replace(b"LIMIT = 120", b"LIMIT = 1200"))
        self.assertRejected("file_size_mismatch", lambda: Snapshot.validate(ws.snapshot, manifest, limits))
        target.write_bytes(original.replace(b"LIMIT = 120", b"LIMIT = 999"))
        self.assertRejected("hash_mismatch", lambda: Snapshot.validate(ws.snapshot, manifest, limits))

    def test_missing_and_unexpected_files_rejected(self):
        ws = self.workspace()
        limits, _ = load_limits(ws.config)
        manifest = load_manifest(ws.manifest)
        (ws.snapshot / "extra.txt").write_text("unexpected", encoding="utf-8")
        self.assertRejected("unexpected_file", lambda: Snapshot.validate(ws.snapshot, manifest, limits))
        (ws.snapshot / "extra.txt").unlink()
        (ws.snapshot / "docs" / "usage.md").unlink()
        self.assertRejected("missing_file", lambda: Snapshot.validate(ws.snapshot, manifest, limits))

    def test_custodian_material_and_vcs_metadata_rejected(self):
        ws = self.workspace()
        limits, _ = load_limits(ws.config)
        for rel in ("custodian-ground-truth-mapping.md", "snapshot-mapping.custodian.json",
                    "docs/experiments/tv-r84/oracle-freeze-record.md", "tv-r83/frozen-behavioral-criteria.draft.md"):
            self.assertRejected("custodian_material_rejected", lambda rel=rel: validate_relative_path(rel))
        manifest = load_manifest(ws.manifest)
        (ws.snapshot / ".git").mkdir()
        (ws.snapshot / ".git" / "config").write_text("[core]\n", encoding="utf-8")
        self.assertRejected("forbidden_metadata", lambda: Snapshot.validate(ws.snapshot, manifest, limits))
        self.assertRejected("forbidden_metadata", lambda: validate_relative_path(".git/config"))
        git_manifest = write_manifest(ws.root / "manifest-git.json", [
            {"path": ".git/config", "bytes": 7, "sha256": "0" * 64},
        ])
        self.assertRejected("forbidden_metadata", lambda: load_manifest(git_manifest))

    def test_path_traversal_and_non_canonical_paths_rejected(self):
        for bad in ("../escape.txt", "/etc/passwd", "a/../b", "a//b", "./a", "a\\b", "C:file", "a/\x00b", ""):
            with self.subTest(path=bad):
                self.assertRejected("invalid_manifest", lambda bad=bad: validate_relative_path(bad, "invalid_manifest"))
        manifest_path = self.root / "manifest-traversal.json"
        manifest_path.write_text(
            json.dumps({"schema": 1, "files": [{"path": "../escape.txt", "bytes": 1, "sha256": "0" * 64}]}),
            encoding="utf-8",
        )
        self.assertRejected("invalid_manifest", lambda: load_manifest(manifest_path))

    def test_symlink_rejected(self):
        ws = self.workspace()
        limits, _ = load_limits(ws.config)
        outside = ws.root / "outside.txt"
        outside.write_text("outside", encoding="utf-8")
        link = ws.snapshot / "docs" / "link.md"
        try:
            os.symlink(outside, link)
        except (OSError, NotImplementedError):
            self.skipTest("host cannot create symlinks")
        manifest = load_manifest(ws.manifest)
        self.assertRejected("symlink_rejected", lambda: Snapshot.validate(ws.snapshot, manifest, limits))
        link.unlink()
        root_link = ws.root / "snapshot-link"
        os.symlink(ws.snapshot, root_link)
        self.assertRejected("symlink_rejected", lambda: Snapshot.validate(root_link, manifest, limits))

    def test_file_count_and_file_size_limits(self):
        ws = self.workspace()
        manifest = load_manifest(ws.manifest)
        limits, _ = load_limits(write_config(ws.root / "small-count.json", max_files=2))
        self.assertRejected("snapshot_too_large", lambda: Snapshot.validate(ws.snapshot, manifest, limits))
        limits, _ = load_limits(write_config(ws.root / "tiny-size.json", max_file_bytes=10))
        self.assertRejected("file_too_large", lambda: Snapshot.validate(ws.snapshot, manifest, limits))

    def test_verify_unchanged_and_read_bytes_detect_mutation(self):
        ws = self.workspace()
        limits, _ = load_limits(ws.config)
        snapshot = Snapshot.validate(ws.snapshot, load_manifest(ws.manifest), limits)
        self.assertEqual(snapshot.read_bytes("README.md"), (ws.snapshot / "README.md").read_bytes())
        target = ws.snapshot / "README.md"
        target.write_bytes(target.read_bytes() + b"\nchanged")
        self.assertRejected("snapshot_changed", lambda: snapshot.read_bytes("README.md"))
        self.assertRejected("snapshot_changed", lambda: snapshot.verify_unchanged())

    def test_verify_unchanged_detects_shrink_and_extra_empty_directory(self):
        ws = self.workspace()
        limits, _ = load_limits(ws.config)
        snapshot = Snapshot.validate(ws.snapshot, load_manifest(ws.manifest), limits)
        target = ws.snapshot / "README.md"
        original = target.read_bytes()
        target.write_bytes(original[:-5])
        self.assertRejected("snapshot_changed", lambda: snapshot.verify_unchanged())
        target.write_bytes(original)
        (ws.snapshot / "empty-extra-dir").mkdir()
        self.assertRejected("snapshot_changed", lambda: snapshot.verify_unchanged())
        (ws.snapshot / "empty-extra-dir").rmdir()
        snapshot.verify_unchanged()

    def test_empty_directory_rejected_at_validation(self):
        ws = self.workspace()
        limits, _ = load_limits(ws.config)
        manifest = load_manifest(ws.manifest)
        (ws.snapshot / "empty-dir").mkdir()
        self.assertRejected("invalid_snapshot", lambda: Snapshot.validate(ws.snapshot, manifest, limits))

    def test_config_policy_fields_and_provider_rejection(self):
        ws = self.workspace()
        policy_path = write_config(
            ws.root / "policy.json",
            extra={"allowed_paths": ["src", "README.md"], "allowed_tools": ["read_file", "search"]},
        )
        limits, digest, policy = load_config(policy_path)
        self.assertEqual(len(digest), 64)
        self.assertEqual(policy.allowed_paths, ("src", "README.md"))
        self.assertEqual(policy.allowed_tools, ("search", "read_file"))
        self.assertFalse(policy.all_paths)
        self.assertTrue(policy.path_allowed("src/limits.py"))
        self.assertTrue(policy.path_allowed("README.md"))
        self.assertFalse(policy.path_allowed("docs/usage.md"))
        self.assertTrue(policy.tool_allowed("search"))
        self.assertFalse(policy.tool_allowed("diff_files"))
        bad_paths = write_config(ws.root / "bad-paths.json", extra={"allowed_paths": ["../outside"]})
        self.assertRejected("invalid_config", lambda: load_config(bad_paths))
        bad_tools = write_config(ws.root / "bad-tools.json", extra={"allowed_tools": ["write_file"]})
        self.assertRejected("invalid_config", lambda: load_config(bad_tools))
        duplicate_tools = write_config(ws.root / "dup-tools.json", extra={"allowed_tools": ["read_file", "read_file"]})
        self.assertRejected("invalid_config", lambda: load_config(duplicate_tools))
        provider = ws.root / "provider-config.json"
        provider.write_text(json.dumps({
            "schema": 1,
            "limits": json.loads(ws.config.read_text(encoding="utf-8"))["limits"],
            "provider": {"endpoint": "https://example.invalid"},
        }), encoding="utf-8")
        self.assertRejected("provider_not_authorized", lambda: load_config(provider))
        self.assertRejected("provider_not_authorized", lambda: load_limits(provider))


if __name__ == "__main__":
    unittest.main()
