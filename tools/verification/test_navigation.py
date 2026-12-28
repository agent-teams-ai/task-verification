# SPDX-License-Identifier: Apache-2.0

import tempfile
import threading
import unittest
from pathlib import Path

from fixtures import Workspace, write_config
from limits import RunControl, RunPolicy
from navigation import Navigator
from snapshot import Snapshot, load_config, load_limits, load_manifest


class NavigationTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.ws = Workspace(Path(temporary.name).resolve() / "ws")

    def navigator(self, clock=None, cancel_event=None, **config_overrides):
        if config_overrides:
            config = write_config(self.ws.root / f"config-{len(config_overrides)}-{next(iter(config_overrides))}.json", **config_overrides)
        else:
            config = self.ws.config
        limits, _ = load_limits(config)
        snapshot = Snapshot.validate(self.ws.snapshot, load_manifest(self.ws.manifest), limits)
        control = RunControl(30, cancel_event=cancel_event, clock=clock or (lambda: 0.0))
        return Navigator(snapshot, limits, control), control

    def test_list_files_and_prefix(self):
        nav, _ = self.navigator()
        result = nav.list_files()
        self.assertEqual(result["status"], "ok")
        self.assertIn("src/limits.py", result["files"])
        self.assertEqual(result["total"], 6)
        prefixed = nav.list_files("src")
        self.assertEqual(prefixed["files"], ["src/limits.py", "src/notes.py"])
        self.assertEqual(nav.list_files("../outside")["status"], "invalid_argument")

    def test_search_exact_paths_lines_and_no_match(self):
        nav, _ = self.navigator()
        found = nav.search("validate_note")
        self.assertEqual(found["status"], "ok")
        self.assertEqual(
            {match["path"] for match in found["matches"]},
            {"docs/usage.md", "src/limits.py", "tests/test_notes.py"},
        )
        self.assertTrue(all(isinstance(match["line"], int) and match["line"] >= 1 for match in found["matches"]))
        lines = (self.ws.snapshot / "src" / "limits.py").read_text(encoding="utf-8").splitlines()
        for match in found["matches"]:
            if match["path"] == "src/limits.py":
                self.assertIn("validate_note", lines[match["line"] - 1])
        absent = nav.search("no_such_identifier_xyz")
        self.assertEqual(absent["status"], "no_match")
        self.assertEqual(absent["matches"], [])
        self.assertGreater(absent["searched_files"], 0)
        self.assertEqual(nav.events[-1]["status"], "no_match")
        self.assertIn("result_count", nav.events[-1])

    def test_search_truncation_is_explicit(self):
        nav, _ = self.navigator(max_search_results=1)
        found = nav.search("note", case_sensitive=False)
        self.assertEqual(found["status"], "truncated")
        self.assertTrue(found["truncated"])
        self.assertEqual(len(found["matches"]), 1)
        self.assertEqual(nav.events[-1]["status"], "truncated")
        self.assertTrue(nav.events[-1]["truncated"])

    def test_search_count_and_byte_budgets(self):
        nav, _ = self.navigator(max_search_count=1)
        self.assertEqual(nav.search("note")["status"], "ok")
        second = nav.search("note")
        self.assertEqual(second["status"], "limit_exceeded")
        self.assertEqual(second["reason"], "search_count_exceeded")
        self.assertEqual(second["matches"], [])
        self.assertEqual(nav.search_count, 1)
        nav_tiny, _ = self.navigator(max_bytes_read=10)
        limited = nav_tiny.read_file("README.md")
        self.assertEqual(limited["status"], "limit_exceeded")
        self.assertEqual(limited["reason"], "total_bytes_read_exceeded")
        self.assertEqual(nav_tiny.bytes_read, 0)
        scan = nav_tiny.search("note")
        self.assertEqual(scan["status"], "limit_exceeded")
        self.assertEqual(scan["reason"], "total_bytes_read_exceeded")
        self.assertTrue(scan["partial"])

    def test_read_file_full_and_line_ranges(self):
        nav, _ = self.navigator()
        full = nav.read_file("src/limits.py")
        self.assertEqual(full["status"], "ok")
        self.assertEqual(full["total_lines"], 7)
        self.assertEqual([row["line"] for row in full["lines"]], list(range(1, 8)))
        part = nav.read_file("src/limits.py", 4, 6)
        self.assertEqual(part["status"], "ok")
        self.assertEqual(part["start_line"], 4)
        self.assertEqual(part["end_line"], 6)
        self.assertIn("def validate_note(text):", part["lines"][0]["text"])
        self.assertEqual(part["lines"][-1]["line"], 6)

    def test_unavailable_and_invalid_read_handling(self):
        nav, _ = self.navigator()
        missing = nav.read_file("missing.txt")
        self.assertEqual(missing["status"], "unavailable_file")
        self.assertEqual(missing["reason"], "not_in_manifest")
        self.assertEqual(nav.read_file("../escape.txt")["status"], "invalid_argument")
        self.assertEqual(nav.read_file("README.md", 1)["status"], "invalid_range")
        self.assertEqual(nav.read_file("README.md", 3, 2)["status"], "invalid_range")
        out_of_range = nav.read_file("README.md", 1, 999)
        self.assertEqual(out_of_range["status"], "invalid_range")
        self.assertEqual(out_of_range["reason"], "line_out_of_range")
        self.assertTrue(all("status" in event for event in nav.events))

    def test_find_symbol(self):
        nav, _ = self.navigator()
        found = nav.find_symbol("validate_note")
        self.assertEqual(found["status"], "ok")
        self.assertEqual([(m["path"], m["line"]) for m in found["matches"]], [("src/limits.py", 4)])
        absent = nav.find_symbol("no_such_symbol")
        self.assertEqual(absent["status"], "no_match")
        self.assertEqual(nav.find_symbol("bad symbol!")["status"], "invalid_query")

    def test_deadline_and_cancellation_statuses(self):
        now = [0.0]
        nav, control = self.navigator(clock=lambda: now[0])
        now[0] = 31.0
        self.assertEqual(control.check(), "deadline_exceeded")
        stopped = nav.read_file("README.md")
        self.assertEqual(stopped["status"], "deadline_exceeded")
        self.assertEqual(stopped["lines"], [])
        cancel_event = threading.Event()
        nav2, _ = self.navigator(cancel_event=cancel_event)
        cancel_event.set()
        cancelled = nav2.search("note")
        self.assertEqual(cancelled["status"], "cancelled")
        self.assertEqual(cancelled["matches"], [])
        self.assertEqual(nav2.events[-1]["status"], "cancelled")

    def test_navigation_log_is_deterministic_and_contains_no_match_text(self):
        first, _ = self.navigator()
        second, _ = self.navigator()
        for nav in (first, second):
            nav.list_files()
            nav.search("validate_note")
            nav.read_file("README.md", 1, 2)
        self.assertEqual(first.events, second.events)
        event_text = str(first.events)
        self.assertNotIn("Synthetic Notes Fixture", event_text)
        self.assertNotIn("LIMIT = 120", event_text)

    def test_diff_files_bounded_and_explicit_outcomes(self):
        nav, _ = self.navigator()
        same = nav.diff_files("README.md", "README.md")
        self.assertEqual(same["status"], "no_difference")
        self.assertEqual(same["lines"], [])
        changed = nav.diff_files("src/notes.py", "src/limits.py")
        self.assertEqual(changed["status"], "ok")
        self.assertTrue(any(line.startswith("--- src/notes.py") for line in changed["lines"]))
        self.assertTrue(any(line.startswith("+++ src/limits.py") for line in changed["lines"]))
        self.assertEqual(nav.diff_files("README.md", "missing.txt")["status"], "unavailable_file")
        self.assertEqual(nav.diff_files("../escape", "README.md")["status"], "invalid_argument")
        nav_tiny, _ = self.navigator(max_diff_lines=1)
        truncated = nav_tiny.diff_files("src/notes.py", "src/limits.py")
        self.assertEqual(truncated["status"], "truncated")
        self.assertTrue(truncated["truncated"])
        self.assertEqual(len(truncated["lines"]), 1)

    def test_policy_restricts_paths_and_tools(self):
        config = write_config(
            self.ws.root / "policy-config.json",
            extra={"allowed_paths": ["src"], "allowed_tools": ["list_files", "read_file", "search"]},
        )
        limits, _, policy = load_config(config)
        snapshot = Snapshot.validate(self.ws.snapshot, load_manifest(self.ws.manifest), limits)
        nav = Navigator(snapshot, limits, RunControl(30, clock=lambda: 0.0), policy)
        listed = nav.list_files()
        self.assertEqual(listed["status"], "ok")
        self.assertTrue(all(path.startswith("src/") for path in listed["files"]))
        found = nav.search("note", case_sensitive=False)
        self.assertEqual(found["status"], "ok")
        self.assertTrue(all(match["path"].startswith("src/") for match in found["matches"]))
        self.assertEqual(nav.read_file("README.md")["status"], "path_not_allowed")
        self.assertEqual(nav.read_file("src/limits.py")["status"], "ok")
        self.assertEqual(nav.diff_files("src/notes.py", "src/limits.py")["status"], "tool_not_allowed")
        self.assertEqual(nav.find_symbol("validate_note")["status"], "tool_not_allowed")
        self.assertEqual(nav.events[-1]["status"], "tool_not_allowed")


if __name__ == "__main__":
    unittest.main()
