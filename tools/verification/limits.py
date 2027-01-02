# SPDX-License-Identifier: Apache-2.0

"""Explicit execution limits and cooperative cancellation/deadline control."""

from dataclasses import dataclass, field
import time


LIMIT_FIELDS = (
    "max_files",
    "max_file_bytes",
    "max_bytes_read",
    "max_search_count",
    "max_search_results",
    "max_diff_lines",
    "max_assessment_steps",
    "wall_clock_seconds",
    "max_concurrency",
    "max_requests",
    "max_tokens",
    "max_cost_micros",
)

DEFAULTS = {
    "max_files": 5000,
    "max_file_bytes": 1024 * 1024,
    "max_bytes_read": 8 * 1024 * 1024,
    "max_search_count": 64,
    "max_search_results": 100,
    "max_diff_lines": 200,
    "max_assessment_steps": 32,
    "wall_clock_seconds": 120,
    "max_concurrency": 1,
    "max_requests": 0,
    "max_tokens": 0,
    "max_cost_micros": 0,
}


@dataclass(frozen=True)
class Limits:
    """Bounded resource configuration for one assessment run.

    Zero request/token/cost budgets mean no provider usage is authorized. The
    TV-R85 core never invokes a provider; these fields reserve the contract for
    a later, explicitly authorized execution envelope.
    """

    max_files: int = DEFAULTS["max_files"]
    max_file_bytes: int = DEFAULTS["max_file_bytes"]
    max_bytes_read: int = DEFAULTS["max_bytes_read"]
    max_search_count: int = DEFAULTS["max_search_count"]
    max_search_results: int = DEFAULTS["max_search_results"]
    max_diff_lines: int = DEFAULTS["max_diff_lines"]
    max_assessment_steps: int = DEFAULTS["max_assessment_steps"]
    wall_clock_seconds: float = DEFAULTS["wall_clock_seconds"]
    max_concurrency: int = DEFAULTS["max_concurrency"]
    max_requests: int = DEFAULTS["max_requests"]
    max_tokens: int = DEFAULTS["max_tokens"]
    max_cost_micros: int = DEFAULTS["max_cost_micros"]

    def to_dict(self):
        return {name: getattr(self, name) for name in LIMIT_FIELDS}


NAVIGATION_TOOLS = ("list_files", "search", "read_file", "find_symbol", "diff_files")


@dataclass(frozen=True)
class RunPolicy:
    """Permitted snapshot path scope and read-only navigation tools.

    `allowed_paths=None` means every manifest file is in scope. Entries are
    canonical relative path prefixes (a file or a directory prefix). The
    engine never widens this scope based on backend requests.
    """

    allowed_paths: tuple = ()
    all_paths: bool = True
    allowed_tools: tuple = NAVIGATION_TOOLS

    def path_allowed(self, rel):
        if self.all_paths:
            return True
        return any(rel == prefix or rel.startswith(prefix + "/") for prefix in self.allowed_paths)

    def tool_allowed(self, name):
        return name in self.allowed_tools

    def to_dict(self):
        return {
            "allowed_paths": None if self.all_paths else list(self.allowed_paths),
            "allowed_tools": list(self.allowed_tools),
        }


class RunControl:
    """Tracks the wall-clock deadline and an optional cooperative cancel event."""

    def __init__(self, wall_clock_seconds, cancel_event=None, clock=time.monotonic):
        self._clock = clock
        self._start = self._clock()
        self._deadline = self._start + float(wall_clock_seconds)
        self._cancel_event = cancel_event

    def cancelled(self):
        return self._cancel_event is not None and self._cancel_event.is_set()

    def expired(self):
        return self._clock() >= self._deadline

    def check(self):
        """Return None when runnable, otherwise the stop reason."""
        if self.cancelled():
            return "cancelled"
        if self.expired():
            return "deadline_exceeded"
        return None

    def remaining_seconds(self):
        """Non-negative monotonic seconds left before the deadline.

        TV-R86A-R9 bridge backends use this to derive a per-invocation deadline
        that never exceeds the engine-owned run deadline.
        """
        return max(0.0, self._deadline - self._clock())
