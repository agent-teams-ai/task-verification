# SPDX-License-Identifier: Apache-2.0

"""Evidence citation schema validation and same-snapshot resolution."""

import re

from errors import CitationError, Rejected
from limits import RunPolicy
from snapshot import validate_relative_path


EVIDENCE_TYPES = ("source", "test", "documentation", "configuration", "observed_output")
CONTEXTS = ("primary", "explanatory")
SYMBOL_RE = re.compile(r"[A-Za-z_][A-Za-z0-9_]{0,127}")
MAX_DESCRIPTION = 1000
CITATION_KEYS = {"path", "line_start", "line_end", "symbol", "evidence_type", "description", "context"}


class CitationValidator:
    """Resolve a citation to verified text inside the currently validated snapshot."""

    def __init__(self, snapshot, policy=None):
        self.snapshot = snapshot
        self.policy = policy or RunPolicy()
        self._cache = {}

    def _lines_for(self, path):
        try:
            data = self.snapshot.read_bytes(path)
        except Rejected as exc:
            if exc.code == "unavailable_file":
                raise CitationError("citation_path_not_found", f"cited file is unavailable: {path}") from None
            raise CitationError("citation_stale_or_changed", f"cited file no longer matches the snapshot manifest: {path}") from None
        if path in self._cache and self._cache[path][0] == self.snapshot.files[path].sha256:
            return self._cache[path][1]
        try:
            text = data.decode("utf-8")
        except UnicodeDecodeError:
            raise CitationError("citation_not_text", f"cited file is not UTF-8 text: {path}") from None
        lines = text.splitlines()
        self._cache[path] = (self.snapshot.files[path].sha256, lines)
        return lines

    def validate(self, citation):
        if not isinstance(citation, dict):
            raise CitationError("citation_not_object", "evidence citation must be an object")
        extra = sorted(set(citation) - CITATION_KEYS)
        if extra:
            raise CitationError("citation_invalid_field", f"unexpected citation field: {extra[0]}")
        path = citation.get("path")
        if not isinstance(path, str) or not path:
            raise CitationError("citation_invalid_path", "citation path must be non-empty text")
        try:
            path = validate_relative_path(path, "citation_invalid_path")
        except Rejected as exc:
            raise CitationError(exc.code, exc.message) from None
        if path not in self.snapshot.files:
            raise CitationError("citation_path_not_found", "citation path is not present in the snapshot manifest")
        if not self.policy.path_allowed(path):
            raise CitationError("citation_path_not_allowed",
                                "citation path is outside the configured allowed_paths scope")
        try:
            self.snapshot.contained_path(path)
        except Rejected as exc:
            raise CitationError("citation_path_invalid", exc.message) from None
        evidence_type = citation.get("evidence_type")
        if evidence_type not in EVIDENCE_TYPES:
            raise CitationError("citation_invalid_evidence_type", "citation evidence_type is not supported")
        context = citation.get("context")
        if context not in CONTEXTS:
            raise CitationError("citation_invalid_context", "citation context must be primary or explanatory")
        description = citation.get("description")
        if not isinstance(description, str) or not description.strip() or len(description) > MAX_DESCRIPTION:
            raise CitationError("citation_invalid_description", "citation description must be bounded non-empty text")
        has_range = "line_start" in citation or "line_end" in citation
        symbol = citation.get("symbol")
        if symbol is not None:
            if not isinstance(symbol, str) or not SYMBOL_RE.fullmatch(symbol):
                raise CitationError("citation_invalid_symbol", "citation symbol must be a simple identifier")
        if not has_range and symbol is None:
            raise CitationError("citation_missing_locator", "citation requires a line range or symbol")
        lines = self._lines_for(path)
        total = len(lines)
        start = end = None
        if has_range:
            start = citation.get("line_start")
            end = citation.get("line_end")
            for value in (start, end):
                if isinstance(value, bool) or not isinstance(value, int):
                    raise CitationError("citation_invalid_line_range", "citation line bounds must be integers")
            if start < 1 or end < start or end > total:
                raise CitationError("citation_invalid_line_range", "citation line range is outside the cited file")
        if symbol is not None:
            range_lines = lines[start - 1:end] if has_range else lines
            first = start if has_range else 1
            token = re.compile(r"(?<![A-Za-z0-9_])" + re.escape(symbol) + r"(?![A-Za-z0-9_])")
            found = None
            for offset, line in enumerate(range_lines):
                if token.search(line):
                    found = first + offset
                    break
            if found is None:
                raise CitationError("citation_symbol_not_found",
                                    "citation symbol does not occur within the cited line range or file")
            if not has_range:
                start = end = found
        normalized = {
            "path": path,
            "line_start": start,
            "line_end": end,
            "evidence_type": evidence_type,
            "description": description,
            "context": context,
        }
        if symbol is not None:
            normalized["symbol"] = symbol
        return normalized
