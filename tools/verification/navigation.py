# SPDX-License-Identifier: Apache-2.0

"""Bounded, read-only navigation inside one validated snapshot."""

import difflib
import re

from errors import Rejected
from limits import RunPolicy
from redaction import redact_value
from snapshot import validate_relative_path


SYMBOL_RE = re.compile(r"[A-Za-z_][A-Za-z0-9_]{0,127}")
MAX_QUERY_LENGTH = 256
MAX_SNIPPET = 300
NOT_ALLOWED_ACTION = "Choose a permitted path/tool inside the configured scope or report insufficient evidence."


def _snippet(text):
    return text if len(text) <= MAX_SNIPPET else text[:MAX_SNIPPET] + "..."


def _symbol_matcher(symbol):
    escaped = re.escape(symbol)
    return re.compile(
        r"^\s*(?:"
        rf"(?:async\s+)?def\s+{escaped}\b"
        rf"|class\s+{escaped}\b"
        rf"|func\s+(?:\([^)]*\)\s*)?{escaped}\b"
        rf"|(?:function|class|interface|type|enum|const|let|var)\s+{escaped}\b"
        rf"|(?:pub\s+)?(?:fn|struct|enum|trait|impl)\s+{escaped}\b"
        rf"|(?:public|private|protected|static|final|abstract|\s)*(?:class|interface|enum|record|void|int|long|boolean|String)\s+{escaped}\b"
        r")"
    )


class Navigator:
    """Read-only navigation with explicit outcome statuses and a tool-use log.

    Search failures, truncation and limit events are explicit outcomes, never
    evidence that a feature is absent. The navigator never executes snapshot
    code and never writes to the snapshot.
    """

    def __init__(self, snapshot, limits, control, policy=None):
        self.snapshot = snapshot
        self.limits = limits
        self.control = control
        self.policy = policy or RunPolicy()
        self.search_count = 0
        self.bytes_read = 0
        self.events = []

    def _record(self, tool, arguments, status, **details):
        event = {
            "sequence": len(self.events) + 1,
            "tool": tool,
            "arguments": arguments,
            "status": status,
        }
        event.update(details)
        self.events.append(redact_value(event))

    def _stop_reason(self):
        return self.control.check()

    def _guard_tool(self, tool, arguments):
        stop = self._stop_reason()
        if stop:
            self._record(tool, arguments, stop)
            return {"status": stop, "matches": [], "files": [], "lines": [], "truncated": False}
        if not self.policy.tool_allowed(tool):
            self._record(tool, arguments, "tool_not_allowed", reason="tool_not_allowed")
            return {"status": "tool_not_allowed", "reason": "tool_not_allowed",
                    "matches": [], "files": [], "lines": [], "truncated": False}
        return None

    def _allowed_paths(self):
        return [path for path in sorted(self.snapshot.files) if self.policy.path_allowed(path)]

    def _check_path(self, tool, arguments, path):
        try:
            validate_relative_path(path, "invalid_argument")
        except Rejected as exc:
            self._record(tool, arguments, "invalid_argument", reason=exc.code)
            return {"status": "invalid_argument", "reason": exc.code,
                    "matches": [], "files": [], "lines": [], "truncated": False}
        if not self.policy.path_allowed(path):
            self._record(tool, arguments, "path_not_allowed", reason="path_not_allowed")
            return {"status": "path_not_allowed", "reason": "path_not_allowed",
                    "matches": [], "files": [], "lines": [], "truncated": False}
        return None

    def list_files(self, prefix=None):
        """List permitted snapshot paths, optionally under a relative prefix."""
        arguments = {"prefix": prefix}
        guard = self._guard_tool("list_files", arguments)
        if guard is not None:
            guard["total"] = 0
            return guard
        if prefix is not None:
            try:
                validate_relative_path(prefix, "invalid_argument")
            except Rejected as exc:
                self._record("list_files", arguments, "invalid_argument", reason=exc.code)
                return {"status": "invalid_argument", "reason": exc.code, "files": [], "total": 0}
        all_paths = self._allowed_paths()
        if prefix:
            files = [path for path in all_paths if path == prefix or path.startswith(prefix + "/")]
        else:
            files = all_paths
        self._record("list_files", arguments, "ok", result_count=len(files))
        return {"status": "ok", "files": files, "total": len(files)}

    def _scan(self, tool, arguments, matcher):
        guard = self._guard_tool(tool, arguments)
        if guard is not None:
            guard["partial"] = False
            return guard
        if self.search_count >= self.limits.max_search_count:
            self._record(tool, arguments, "limit_exceeded", reason="search_count_exceeded")
            return {"status": "limit_exceeded", "reason": "search_count_exceeded", "matches": [], "truncated": False}
        self.search_count += 1
        prefix = arguments.get("path_prefix")
        if prefix is not None:
            try:
                validate_relative_path(prefix, "invalid_argument")
            except Rejected as exc:
                self._record(tool, arguments, "invalid_argument", reason=exc.code)
                return {"status": "invalid_argument", "reason": exc.code, "matches": [], "truncated": False}
        cap = self.limits.max_search_results
        requested = arguments.get("max_results")
        if requested is not None:
            if isinstance(requested, bool) or not isinstance(requested, int) or requested < 0:
                self._record(tool, arguments, "invalid_argument", reason="invalid_max_results")
                return {"status": "invalid_argument", "reason": "invalid_max_results", "matches": [], "truncated": False}
            cap = min(cap, requested)
        matches = []
        truncated = False
        skipped_non_text = 0
        searched = 0
        partial = False
        paths = self._allowed_paths()
        if prefix:
            paths = [path for path in paths if path == prefix or path.startswith(prefix + "/")]
        for rel in paths:
            stop = self._stop_reason()
            if stop:
                self._record(tool, arguments, stop, result_count=len(matches), partial=True)
                return {"status": stop, "matches": matches, "truncated": False, "partial": True}
            expected = self.snapshot.files[rel]
            if self.bytes_read + expected.bytes > self.limits.max_bytes_read:
                self._record(tool, arguments, "limit_exceeded", reason="total_bytes_read_exceeded",
                             result_count=len(matches), partial=True)
                return {"status": "limit_exceeded", "reason": "total_bytes_read_exceeded",
                        "matches": matches, "truncated": True, "partial": True}
            try:
                data = self.snapshot.read_bytes(rel)
            except Rejected as exc:
                self._record(tool, arguments, "error", reason=exc.code, path=rel)
                return {"status": "error", "reason": exc.code, "matches": matches, "truncated": False, "partial": True}
            self.bytes_read += len(data)
            searched += 1
            try:
                text = data.decode("utf-8")
            except UnicodeDecodeError:
                skipped_non_text += 1
                continue
            for number, line in enumerate(text.splitlines(), start=1):
                if matcher(line):
                    if len(matches) >= cap:
                        truncated = True
                        break
                    matches.append({"path": rel, "line": number, "text": _snippet(line)})
            if truncated:
                break
        status = "truncated" if truncated else ("ok" if matches else "no_match")
        self._record(tool, {**arguments, "max_results": cap}, status,
                     result_count=len(matches), truncated=truncated,
                     skipped_non_text=skipped_non_text, searched_files=searched)
        return {
            "status": status,
            "matches": matches,
            "truncated": truncated,
            "skipped_non_text": skipped_non_text,
            "searched_files": searched,
            "partial": partial,
        }

    def search(self, query, path_prefix=None, case_sensitive=True, max_results=None):
        """Literal text search across snapshot files with explicit outcomes."""
        guard = self._guard_tool("search", {"query": query, "path_prefix": path_prefix})
        if guard is not None:
            guard["partial"] = False
            return guard
        if not isinstance(query, str) or not query or len(query) > MAX_QUERY_LENGTH:
            self._record("search", {"query": query}, "invalid_query")
            return {"status": "invalid_query", "matches": [], "truncated": False}
        if not isinstance(case_sensitive, bool):
            self._record("search", {"query": query}, "invalid_argument", reason="invalid_case_sensitive")
            return {"status": "invalid_argument", "reason": "invalid_case_sensitive", "matches": [], "truncated": False}
        needle = query if case_sensitive else query.lower()

        def matches(line):
            return needle in (line if case_sensitive else line.lower())

        arguments = {
            "query": query,
            "path_prefix": path_prefix,
            "case_sensitive": case_sensitive,
            "max_results": max_results,
        }
        return self._scan("search", arguments, matches)

    def find_symbol(self, symbol, path_prefix=None, max_results=None):
        """Best-effort deterministic definition search for common languages."""
        guard = self._guard_tool("find_symbol", {"symbol": symbol, "path_prefix": path_prefix})
        if guard is not None:
            guard["partial"] = False
            return guard
        if not isinstance(symbol, str) or not SYMBOL_RE.fullmatch(symbol):
            self._record("find_symbol", {"symbol": symbol}, "invalid_query")
            return {"status": "invalid_query", "matches": [], "truncated": False}
        pattern = _symbol_matcher(symbol)

        def matches(line):
            return pattern.search(line) is not None

        arguments = {"symbol": symbol, "path_prefix": path_prefix, "max_results": max_results}
        return self._scan("find_symbol", arguments, matches)

    def read_file(self, path, start_line=None, end_line=None):
        """Read a full file or an inclusive 1-based line range."""
        arguments = {"path": path, "start_line": start_line, "end_line": end_line}
        guard = self._guard_tool("read_file", arguments)
        if guard is not None:
            return guard
        if not isinstance(path, str):
            self._record("read_file", arguments, "invalid_argument", reason="invalid_path")
            return {"status": "invalid_argument", "reason": "invalid_path", "lines": []}
        checked = self._check_path("read_file", arguments, path)
        if checked is not None:
            return checked
        if path not in self.snapshot.files:
            self._record("read_file", arguments, "unavailable_file", reason="not_in_manifest")
            return {"status": "unavailable_file", "path": path, "reason": "not_in_manifest", "lines": []}
        if (start_line is None) != (end_line is None):
            self._record("read_file", arguments, "invalid_range", reason="incomplete_range")
            return {"status": "invalid_range", "path": path, "reason": "incomplete_range", "lines": []}
        if start_line is not None:
            for value in (start_line, end_line):
                if isinstance(value, bool) or not isinstance(value, int) or value < 1:
                    self._record("read_file", arguments, "invalid_range", reason="range_must_be_positive_integers")
                    return {"status": "invalid_range", "path": path, "reason": "range_must_be_positive_integers", "lines": []}
            if end_line < start_line:
                self._record("read_file", arguments, "invalid_range", reason="end_before_start")
                return {"status": "invalid_range", "path": path, "reason": "end_before_start", "lines": []}
        expected = self.snapshot.files[path]
        if self.bytes_read + expected.bytes > self.limits.max_bytes_read:
            self._record("read_file", arguments, "limit_exceeded", reason="total_bytes_read_exceeded")
            return {"status": "limit_exceeded", "path": path, "reason": "total_bytes_read_exceeded", "lines": []}
        try:
            data = self.snapshot.read_bytes(path)
        except Rejected as exc:
            status = "unavailable_file" if exc.code == "unavailable_file" else "error"
            self._record("read_file", arguments, status, reason=exc.code)
            return {"status": status, "path": path, "reason": exc.code, "lines": []}
        self.bytes_read += len(data)
        try:
            text = data.decode("utf-8")
        except UnicodeDecodeError:
            self._record("read_file", arguments, "not_text", path=path)
            return {"status": "not_text", "path": path, "reason": "undecodable_utf8", "lines": []}
        all_lines = text.splitlines()
        total = len(all_lines)
        if start_line is None:
            first, last = (1, total) if total else (0, 0)
        else:
            if end_line > total:
                self._record("read_file", arguments, "invalid_range", reason="line_out_of_range", total_lines=total)
                return {"status": "invalid_range", "path": path, "reason": "line_out_of_range",
                        "total_lines": total, "lines": []}
            first, last = start_line, end_line
        lines = [{"line": number, "text": all_lines[number - 1]} for number in range(first, last + 1)]
        self._record("read_file", arguments, "ok", path=path, total_lines=total,
                     start_line=first, end_line=last, bytes=len(data))
        return {
            "status": "ok",
            "path": path,
            "total_lines": total,
            "start_line": first,
            "end_line": last,
            "lines": lines,
        }

    def diff_files(self, path_a, path_b):
        """Bounded unified diff between two manifest files in the same snapshot."""
        arguments = {"path_a": path_a, "path_b": path_b}
        guard = self._guard_tool("diff_files", arguments)
        if guard is not None:
            guard["lines"] = []
            return guard
        for path in (path_a, path_b):
            checked = self._check_path("diff_files", arguments, path)
            if checked is not None:
                checked["lines"] = []
                return checked
            if path not in self.snapshot.files:
                self._record("diff_files", arguments, "unavailable_file", reason="not_in_manifest")
                return {"status": "unavailable_file", "path": path,
                        "reason": "not_in_manifest", "lines": []}
        unique_paths = sorted({path_a, path_b})
        expected_bytes = sum(self.snapshot.files[path].bytes for path in unique_paths)
        if self.bytes_read + expected_bytes > self.limits.max_bytes_read:
            self._record("diff_files", arguments, "limit_exceeded", reason="total_bytes_read_exceeded")
            return {"status": "limit_exceeded", "reason": "total_bytes_read_exceeded",
                    "lines": [], "truncated": False}
        texts = {}
        for path in unique_paths:
            try:
                data = self.snapshot.read_bytes(path)
            except Rejected as exc:
                status = "unavailable_file" if exc.code == "unavailable_file" else "error"
                self._record("diff_files", arguments, status, reason=exc.code, path=path)
                return {"status": status, "path": path, "reason": exc.code,
                        "lines": [], "truncated": False}
            self.bytes_read += len(data)
            try:
                texts[path] = data.decode("utf-8").splitlines()
            except UnicodeDecodeError:
                self._record("diff_files", arguments, "not_text", path=path)
                return {"status": "not_text", "path": path, "reason": "undecodable_utf8",
                        "lines": [], "truncated": False}
        diff_iter = difflib.unified_diff(
            texts[path_a], texts[path_b], fromfile=path_a, tofile=path_b, lineterm="",
        )
        lines = []
        truncated = False
        for line in diff_iter:
            if len(lines) >= self.limits.max_diff_lines:
                truncated = True
                break
            lines.append(line)
        status = "truncated" if truncated else ("no_difference" if not lines else "ok")
        self._record("diff_files", arguments, status, line_count=len(lines), truncated=truncated)
        return {"status": status, "lines": lines, "truncated": truncated}
