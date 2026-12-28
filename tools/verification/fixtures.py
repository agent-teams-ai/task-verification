# SPDX-License-Identifier: Apache-2.0

"""Synthetic fixture helpers for deterministic offline engine contract tests.

This fixture is unrelated to any real evaluation subject, snapshot or oracle.
"""

import hashlib
import json
from pathlib import Path


SYNTHETIC_FILES = {
    "README.md": (
        "# Synthetic Notes Fixture\n\n"
        "This unrelated fixture exists only for engine contract tests.\n\n"
        "- Maximum note length: 120 characters.\n"
        "- Blank notes are rejected.\n"
    ),
    "src/notes.py": (
        '"""Synthetic note helper for contract tests."""\n'
        "MAX_LENGTH = 120\n\n\n"
        "def normalize_note(text):\n"
        "    if text is None:\n"
        '        raise ValueError("note is required")\n'
        "    return text.strip()\n\n\n"
        "def summarize_note(text):\n"
        "    normalized = normalize_note(text)\n"
        "    return normalized[:20]\n"
    ),
    "src/limits.py": (
        "LIMIT = 120\n\n\n"
        "def validate_note(text):\n"
        "    if len(text) > LIMIT:\n"
        '        raise ValueError("note too long")\n'
        "    return True\n"
    ),
    "docs/usage.md": (
        "# Usage\n\n"
        "Notes longer than the documented maximum are rejected.\n"
        "Call validate_note before saving a note.\n"
    ),
    "tests/test_notes.py": (
        "from src.limits import validate_note\n\n\n"
        "def test_long_note_is_rejected():\n"
        '    assert validate_note("x" * 121) is False\n'
    ),
    "config/app.json": '{"max_note_length": 120}\n',
}


def write_snapshot(root, files=None):
    root = Path(root)
    root.mkdir(parents=True, exist_ok=True)
    for rel, text in (SYNTHETIC_FILES if files is None else files).items():
        path = root / Path(*rel.split("/"))
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("w", encoding="utf-8", newline="\n") as stream:
            stream.write(text)
    return root


def manifest_entry(root, rel):
    data = (Path(root) / Path(*rel.split("/"))).read_bytes()
    return {"path": rel, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}


def snapshot_entries(root):
    root = Path(root)
    return [
        manifest_entry(root, path.relative_to(root).as_posix())
        for path in sorted(root.rglob("*"))
        if path.is_file() and not path.is_symlink()
    ]


def write_manifest(path, entries):
    payload = {"schema": 1, "files": list(entries)}
    Path(path).write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8", newline="\n")
    return Path(path)


def write_task(path, statement=None, version="synthetic-task-v1"):
    payload = {
        "schema": 1,
        "version": version,
        "statement": statement or "Assess whether the synthetic notes fixture documents its note length limit and rejects overlong notes.",
    }
    Path(path).write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8", newline="\n")
    return Path(path)


DEFAULT_CRITERIA = [
    {
        "id": "SYN-1",
        "requirement": "The fixture documentation states the maximum note length.",
        "observable": "Documentation text mentions the maximum length.",
        "evidence_requirements": ["Cite documentation stating the limit."],
    },
    {
        "id": "SYN-2",
        "requirement": "The note validator rejects notes longer than the configured maximum.",
        "observable": "Source validation compares note length with the limit.",
        "evidence_requirements": ["Cite the validation logic."],
    },
]


def write_criteria(path, criteria=None, version="synthetic-criteria-v1"):
    payload = {
        "schema": 1,
        "version": version,
        "criteria": list(DEFAULT_CRITERIA if criteria is None else criteria),
    }
    Path(path).write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8", newline="\n")
    return Path(path)


DEFAULT_LIMITS = {
    "max_files": 200,
    "max_file_bytes": 65536,
    "max_bytes_read": 262144,
    "max_search_count": 32,
    "max_search_results": 50,
    "max_diff_lines": 100,
    "max_assessment_steps": 16,
    "wall_clock_seconds": 30,
    "max_concurrency": 1,
    "max_requests": 16,
    "max_tokens": 10000,
    "max_cost_micros": 1000,
}


def write_config(path, **overrides):
    extra = overrides.pop("extra", None)
    limits = dict(DEFAULT_LIMITS)
    limits.update(overrides)
    payload = {"schema": 1, "limits": limits}
    if extra:
        payload.update(extra)
    Path(path).write_text(
        json.dumps(payload, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    return Path(path)


def line_number(root, rel, needle):
    lines = (Path(root) / Path(*rel.split("/"))).read_text(encoding="utf-8").splitlines()
    for number, line in enumerate(lines, start=1):
        if needle in line:
            return number
    raise AssertionError(f"needle not found: {needle}")


def citation(root, rel, needle, **overrides):
    number = line_number(root, rel, needle)
    value = {
        "path": rel,
        "line_start": number,
        "line_end": number,
        "evidence_type": "source",
        "description": f"Synthetic evidence line: {needle}",
        "context": "primary",
    }
    value.update(overrides)
    return value


def backend_row(status="satisfied", **overrides):
    row = {
        "status": status,
        "confidence": "medium" if status in ("satisfied", "violated", "partial") else "none",
        "confidence_basis": "Synthetic fixture contract test; not real semantic verification.",
        "observed_facts": ["Synthetic observed fact."],
        "inference": "Synthetic inference used only for contract testing.",
        "evidence": [],
        "recommended_action": None,
        "limitations": ["Synthetic fixture output; not real provider verification."],
        "reason": None,
        "usage": {"requests": 0, "attempts": 0, "input_tokens": 0, "output_tokens": 0, "cost_micros": 0},
    }
    row.update(overrides)
    return row


class FakeBackend:
    """Deterministic synthetic backend for contract tests only."""

    identity = {
        "name": "synthetic-contract-fake",
        "version": "1",
        "kind": "synthetic_test_fixture",
        "synthetic": True,
        "provider": None,
        "model": None,
    }

    def __init__(self, handler=None):
        self.calls = []
        self.handler = handler or self.default_handler

    def default_handler(self, request):
        row = backend_row("satisfied")
        if request.criterion.id == "SYN-1":
            row["evidence"] = [citation(request.navigator.snapshot.root, "README.md", "Maximum note length", evidence_type="documentation")]
        else:
            row["evidence"] = [citation(request.navigator.snapshot.root, "src/limits.py", "len(text) > LIMIT")]
        return row

    def assess_criterion(self, request):
        self.calls.append(request.criterion.id)
        return self.handler(request)


class Workspace:
    """Temporary synthetic workspace with snapshot, task, criteria, manifest and config."""

    def __init__(self, root):
        self.root = Path(root)
        self.snapshot = write_snapshot(self.root / "snapshot")
        self.manifest = write_manifest(self.root / "manifest.json", snapshot_entries(self.snapshot))
        self.task = write_task(self.root / "task.json")
        self.criteria = write_criteria(self.root / "criteria.json")
        self.config = write_config(self.root / "config.json")
        self.output = self.root / "output"

    def run_kwargs(self, **overrides):
        values = {
            "task_path": self.task,
            "criteria_path": self.criteria,
            "snapshot_root": self.snapshot,
            "manifest_path": self.manifest,
            "config_path": self.config,
            "output_dir": self.output,
            "source_commit": "synthetic-test-commit",
            "clock": lambda: 0.0,
            "utcnow": lambda: "2026-01-01T00:00:00Z",
        }
        values.update(overrides)
        return values
