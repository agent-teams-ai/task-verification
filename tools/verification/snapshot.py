# SPDX-License-Identifier: Apache-2.0

"""Strict input, configuration, manifest and single-snapshot validation."""

from dataclasses import dataclass
import fnmatch
import hashlib
import json
import math
import os
from pathlib import Path, PurePosixPath
import re
import stat

from errors import Rejected
from limits import LIMIT_FIELDS, NAVIGATION_TOOLS, Limits, RunPolicy


ID_RE = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,63}")
SHA256_RE = re.compile(r"[0-9a-f]{64}")
VCS_SEGMENTS = {".git", ".hg", ".svn"}
CUSTODIAN_GLOBS = (
    "*custodian*",
    "*snapshot-mapping*",
    "*ground-truth*",
    "*ground_truth*",
    "*oracle-freeze*",
    "*oracle-independent-review*",
    "*oracle-provenance*",
    "*independent-ground-truth*",
    "*criteria-reviewer-packet*",
    "*frozen-behavioral-criteria*",
    "snapshot-*-inventory.tsv",
    "tv-r83/*",
    "tv-r84/*",
    "docs/experiments/tv-r83/*",
    "docs/experiments/tv-r84/*",
)
MAX_PATH_LENGTH = 1024
MAX_DEPTH = 64
MAX_TASK_STATEMENT = 20000
MAX_REQUIREMENT = 20000
MAX_VERSION = 128


@dataclass(frozen=True)
class Task:
    version: str
    statement: str
    sha256: str


@dataclass(frozen=True)
class Criterion:
    id: str
    requirement: str
    observable: str | None = None
    evidence_requirements: tuple = ()
    scope_limits: str | None = None


@dataclass(frozen=True)
class Criteria:
    version: str
    criteria: tuple
    sha256: str


@dataclass(frozen=True)
class FileEntry:
    path: str
    bytes: int
    sha256: str


@dataclass(frozen=True)
class Manifest:
    entries: tuple
    manifest_sha256: str
    snapshot_digest: str
    total_bytes: int


def sha256_bytes(data):
    return hashlib.sha256(data).hexdigest()


def canonical_json_bytes(value):
    return json.dumps(value, ensure_ascii=True, sort_keys=True, separators=(",", ":")).encode("ascii")


def _reject_constant(value):
    raise ValueError(f"non-finite JSON constant {value}")


def _no_duplicate_pairs(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key {key!r}")
        result[key] = value
    return result


def load_json_file(path, kind):
    """Read strict UTF-8 JSON with duplicate-key and non-finite rejection."""
    path = Path(path)
    try:
        raw = path.read_bytes()
    except FileNotFoundError:
        raise Rejected(f"missing_{kind}", f"{kind} file is missing") from None
    except OSError:
        raise Rejected(f"invalid_{kind}", f"{kind} file cannot be read") from None
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        raise Rejected(f"invalid_{kind}", f"{kind} file is not valid UTF-8") from None
    try:
        value = json.loads(
            text,
            object_pairs_hook=_no_duplicate_pairs,
            parse_constant=_reject_constant,
        )
    except (ValueError, TypeError):
        raise Rejected(f"invalid_{kind}", f"{kind} file is not strict JSON") from None
    return value, raw


def _require_object(value, code, label):
    if not isinstance(value, dict):
        raise Rejected(code, f"{label} must be a JSON object")


def _require_keys(value, required, optional, code, label):
    keys = set(value)
    allowed = set(required) | set(optional)
    if not set(required).issubset(keys) or not keys.issubset(allowed):
        raise Rejected(code, f"{label} has missing or unexpected fields")


def _require_text(value, code, label, max_length):
    if not isinstance(value, str) or not value.strip() or len(value) > max_length:
        raise Rejected(code, f"{label} must be non-empty text within bounds")


def load_task(path):
    value, raw = load_json_file(path, "task")
    code = "invalid_task"
    _require_object(value, code, "task")
    _require_keys(value, ("schema", "version", "statement"), (), code, "task")
    if type(value["schema"]) is not int or value["schema"] != 1:
        raise Rejected(code, "task schema must be 1")
    _require_text(value["version"], code, "task version", MAX_VERSION)
    _require_text(value["statement"], code, "task statement", MAX_TASK_STATEMENT)
    return Task(value["version"], value["statement"], sha256_bytes(raw))


def load_criteria(path):
    value, raw = load_json_file(path, "criteria")
    code = "invalid_criteria"
    _require_object(value, code, "criteria")
    _require_keys(value, ("schema", "version", "criteria"), (), code, "criteria")
    if type(value["schema"]) is not int or value["schema"] != 1:
        raise Rejected(code, "criteria schema must be 1")
    _require_text(value["version"], code, "criteria version", MAX_VERSION)
    items = value["criteria"]
    if not isinstance(items, list) or not items:
        raise Rejected(code, "criteria must be a non-empty list")
    seen = set()
    parsed = []
    allowed = ("id", "requirement", "observable", "evidence_requirements", "scope_limits")
    for item in items:
        _require_object(item, code, "criterion")
        _require_keys(item, ("id", "requirement"), allowed[2:], code, "criterion")
        cid = item["id"]
        if not isinstance(cid, str) or not ID_RE.fullmatch(cid):
            raise Rejected(code, "criterion id is invalid")
        if cid in seen:
            raise Rejected(code, "duplicate criterion id")
        seen.add(cid)
        _require_text(item["requirement"], code, "criterion requirement", MAX_REQUIREMENT)
        observable = item.get("observable")
        if observable is not None:
            _require_text(observable, code, "criterion observable", MAX_REQUIREMENT)
        scope_limits = item.get("scope_limits")
        if scope_limits is not None:
            _require_text(scope_limits, code, "criterion scope_limits", MAX_REQUIREMENT)
        raw_reqs = item.get("evidence_requirements", [])
        if not isinstance(raw_reqs, list) or len(raw_reqs) > 32:
            raise Rejected(code, "criterion evidence_requirements must be a bounded list")
        for text in raw_reqs:
            _require_text(text, code, "evidence requirement", MAX_REQUIREMENT)
        parsed.append(Criterion(cid, item["requirement"], observable, tuple(raw_reqs), scope_limits))
    return Criteria(value["version"], tuple(parsed), sha256_bytes(raw))


def load_config(path):
    """Load explicit execution limits plus optional path/tool scope policy.

    A provider/model envelope is intentionally not accepted by this TV-R85
    build: attempting to supply one fails closed as provider_not_authorized.
    """
    value, raw = load_json_file(path, "config")
    code = "invalid_config"
    _require_object(value, code, "config")
    if "provider" in value or "model" in value:
        raise Rejected("provider_not_authorized",
                       "provider/model configuration is not authorized in this build")
    _require_keys(value, ("schema", "limits"), ("allowed_paths", "allowed_tools"), code, "config")
    if type(value["schema"]) is not int or value["schema"] != 1:
        raise Rejected(code, "config schema must be 1")
    raw_limits = value["limits"]
    _require_object(raw_limits, code, "config limits")
    if set(raw_limits) != set(LIMIT_FIELDS):
        raise Rejected(code, "config limits must define every execution limit exactly once")
    values = {}
    for name in LIMIT_FIELDS:
        item = raw_limits[name]
        if isinstance(item, bool) or not isinstance(item, (int, float)):
            raise Rejected(code, f"limit {name} must be numeric")
        if name == "wall_clock_seconds":
            if not math.isfinite(item) or item < 0:
                raise Rejected(code, f"limit {name} must be finite and non-negative")
            values[name] = item
        else:
            if isinstance(item, float) or not isinstance(item, int):
                raise Rejected(code, f"limit {name} must be an integer")
            minimum = 0
            if name in ("max_files", "max_file_bytes", "max_concurrency"):
                minimum = 1
            if item < minimum:
                raise Rejected(code, f"limit {name} is out of range")
            values[name] = item
    allowed_paths = None
    if "allowed_paths" in value:
        raw_paths = value["allowed_paths"]
        if not isinstance(raw_paths, list) or not raw_paths or len(raw_paths) > 256:
            raise Rejected(code, "allowed_paths must be a non-empty bounded list")
        parsed_paths = []
        for item in raw_paths:
            parsed_paths.append(validate_relative_path(item, code))
        if len(set(parsed_paths)) != len(parsed_paths):
            raise Rejected(code, "allowed_paths must not contain duplicates")
        allowed_paths = tuple(parsed_paths)
    allowed_tools = NAVIGATION_TOOLS
    if "allowed_tools" in value:
        raw_tools = value["allowed_tools"]
        if not isinstance(raw_tools, list) or not raw_tools or len(raw_tools) > len(NAVIGATION_TOOLS):
            raise Rejected(code, "allowed_tools must be a non-empty bounded list")
        seen = set()
        for item in raw_tools:
            if not isinstance(item, str) or item not in NAVIGATION_TOOLS or item in seen:
                raise Rejected(code, "allowed_tools must contain unique supported tool names")
            seen.add(item)
        allowed_tools = tuple(tool for tool in NAVIGATION_TOOLS if tool in seen)
    policy = RunPolicy(
        allowed_paths=allowed_paths or (),
        all_paths=allowed_paths is None,
        allowed_tools=allowed_tools,
    )
    return Limits(**values), sha256_bytes(raw), policy


def load_limits(path):
    limits, digest, _policy = load_config(path)
    return limits, digest


def validate_relative_path(path, code="invalid_path"):
    """Return a canonical POSIX relative path or reject traversal/ambiguity."""
    if not isinstance(path, str) or not path or len(path) > MAX_PATH_LENGTH:
        raise Rejected(code, "path must be bounded non-empty text")
    if "\\" in path or "\x00" in path or path.startswith("/") or path.endswith("/"):
        raise Rejected(code, "path must be a canonical relative POSIX path")
    if any(ord(ch) < 32 for ch in path):
        raise Rejected(code, "path contains control characters")
    parts = path.split("/")
    if any(part in ("", ".", "..") for part in parts):
        raise Rejected(code, "path traversal or ambiguous segment")
    if ":" in path:
        raise Rejected(code, "path must not contain a drive or colon")
    if PurePosixPath(path).as_posix() != path:
        raise Rejected(code, "path is not canonical")
    lowered = path.lower()
    lowered_parts = [part.lower() for part in parts]
    if any(part in VCS_SEGMENTS for part in lowered_parts):
        raise Rejected("forbidden_metadata", "VCS metadata is not allowed in a snapshot")
    for pattern in CUSTODIAN_GLOBS:
        if fnmatch.fnmatchcase(lowered, pattern.lower()):
            raise Rejected("custodian_material_rejected", "custodian or oracle material is not allowed in a snapshot")
    return path


def _snapshot_digest(entries):
    payload = {
        "schema": 1,
        "files": [
            {"path": entry.path, "bytes": entry.bytes, "sha256": entry.sha256}
            for entry in sorted(entries, key=lambda entry: entry.path)
        ],
    }
    return sha256_bytes(canonical_json_bytes(payload))


def load_manifest(path):
    value, raw = load_json_file(path, "manifest")
    code = "invalid_manifest"
    _require_object(value, code, "manifest")
    _require_keys(value, ("schema", "files"), (), code, "manifest")
    if type(value["schema"]) is not int or value["schema"] != 1:
        raise Rejected(code, "manifest schema must be 1")
    files = value["files"]
    if not isinstance(files, list):
        raise Rejected(code, "manifest files must be a list")
    seen = set()
    entries = []
    total = 0
    for item in files:
        _require_object(item, code, "manifest entry")
        _require_keys(item, ("path", "bytes", "sha256"), (), code, "manifest entry")
        rel = validate_relative_path(item["path"], code)
        if rel in seen:
            raise Rejected(code, "duplicate manifest path")
        seen.add(rel)
        size = item["bytes"]
        if isinstance(size, bool) or not isinstance(size, int) or size < 0:
            raise Rejected(code, "manifest bytes must be a non-negative integer")
        digest = item["sha256"]
        if not isinstance(digest, str) or not SHA256_RE.fullmatch(digest):
            raise Rejected(code, "manifest sha256 must be 64 lowercase hex characters")
        entries.append(FileEntry(rel, size, digest))
        total += size
    entries.sort(key=lambda entry: entry.path)
    return Manifest(tuple(entries), sha256_bytes(raw), _snapshot_digest(entries), total)


def _lstat(path):
    try:
        return path.lstat()
    except OSError:
        raise Rejected("invalid_snapshot", "snapshot entry cannot be inspected") from None


def _is_link_or_reparse(stat_result, path):
    if stat.S_ISLNK(stat_result.st_mode):
        return True
    attributes = getattr(stat_result, "st_file_attributes", 0)
    reparse = getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0)
    if reparse and attributes & reparse:
        return True
    try:
        return path.is_symlink()
    except OSError:
        return True


def _read_and_hash(path, expected_size):
    digest = hashlib.sha256()
    total = 0
    try:
        with path.open("rb") as stream:
            while True:
                chunk = stream.read(65536)
                if not chunk:
                    break
                total += len(chunk)
                if total > expected_size:
                    raise Rejected("file_size_mismatch", "snapshot file grew while reading")
                digest.update(chunk)
    except Rejected:
        raise
    except OSError:
        raise Rejected("invalid_snapshot", "snapshot file cannot be read") from None
    if total != expected_size:
        raise Rejected("file_size_mismatch", "snapshot file size differs from manifest")
    return digest.hexdigest()


def _directory_identity(path, info):
    # Windows lstat may omit the file index. Call stat only after rejecting
    # reparse points and verifying that the entry is a directory.
    if os.name == "nt" and not info.st_ino:
        info = path.stat()
    return (info.st_dev, info.st_ino) if info.st_ino else None


class Snapshot:
    """One validated immutable-by-contract snapshot; all access is read-only."""

    def __init__(self, root, files, manifest, directories, input_root, root_identity):
        self.root = root
        self._input_root = input_root
        self.lexical_root = Path(os.path.abspath(input_root))
        self._root_identity = root_identity
        self.files = files
        self.directories = tuple(sorted(directories))
        self.manifest_sha256 = manifest.manifest_sha256
        self.snapshot_digest = manifest.snapshot_digest
        self.total_bytes = manifest.total_bytes

    @classmethod
    def validate(cls, snapshot_root, manifest, limits):
        if isinstance(snapshot_root, (list, tuple, set)):
            raise Rejected("multiple_snapshots", "exactly one snapshot root is required")
        if snapshot_root is None or str(snapshot_root) == "":
            raise Rejected("missing_snapshot", "exactly one snapshot root is required")
        root = Path(snapshot_root).absolute()
        try:
            root_stat = root.lstat()
        except FileNotFoundError:
            raise Rejected("missing_snapshot", "snapshot root does not exist") from None
        except OSError:
            raise Rejected("invalid_snapshot", "snapshot root cannot be inspected") from None
        if _is_link_or_reparse(root_stat, root):
            raise Rejected("symlink_rejected", "snapshot root must not be a symlink or reparse point")
        if not stat.S_ISDIR(root_stat.st_mode):
            raise Rejected("invalid_snapshot", "snapshot root must be a directory")
        try:
            root_identity = _directory_identity(root, root_stat)
            root_real = root.resolve(strict=True)
        except (OSError, RuntimeError):
            raise Rejected("invalid_snapshot", "snapshot root cannot be resolved") from None
        manifest_map = {entry.path: entry for entry in manifest.entries}
        actual = {}
        actual_dirs = set()
        stack = [(root_real, "", 0)]
        while stack:
            directory, prefix, depth = stack.pop()
            if depth > MAX_DEPTH:
                raise Rejected("invalid_snapshot", "snapshot directory depth exceeds limit")
            try:
                entries = sorted(os.scandir(directory), key=lambda entry: entry.name)
            except OSError:
                raise Rejected("invalid_snapshot", "snapshot directory cannot be read") from None
            for entry in entries:
                rel = f"{prefix}/{entry.name}" if prefix else entry.name
                stats = _lstat(Path(entry.path))
                if _is_link_or_reparse(stats, Path(entry.path)):
                    raise Rejected("symlink_rejected", f"symlink or reparse point rejected: {rel}")
                if stat.S_ISDIR(stats.st_mode):
                    validate_relative_path(rel, "invalid_snapshot")
                    actual_dirs.add(rel)
                    stack.append((Path(entry.path), rel, depth + 1))
                    continue
                if not stat.S_ISREG(stats.st_mode):
                    raise Rejected("not_regular_file", f"non-regular snapshot entry rejected: {rel}")
                validate_relative_path(rel, "invalid_snapshot")
                if stats.st_size > limits.max_file_bytes:
                    raise Rejected("file_too_large", f"snapshot file exceeds max_file_bytes: {rel}")
                if rel in actual:
                    raise Rejected("invalid_snapshot", f"duplicate snapshot path: {rel}")
                if len(actual) >= limits.max_files:
                    raise Rejected("snapshot_too_large", "snapshot file count exceeds max_files")
                actual[rel] = (stats.st_size, Path(entry.path))
        actual_paths = set(actual)
        manifest_paths = set(manifest_map)
        extra = sorted(actual_paths - manifest_paths)
        if extra:
            raise Rejected("unexpected_file", f"snapshot file not in manifest: {extra[0]}")
        missing = sorted(manifest_paths - actual_paths)
        if missing:
            raise Rejected("missing_file", f"manifest file missing from snapshot: {missing[0]}")
        for rel in sorted(manifest_paths):
            size, path = actual[rel]
            expected = manifest_map[rel]
            if size != expected.bytes:
                raise Rejected("file_size_mismatch", f"snapshot file size differs from manifest: {rel}")
            digest = _read_and_hash(path, expected.bytes)
            if digest != expected.sha256:
                raise Rejected("hash_mismatch", f"snapshot file hash differs from manifest: {rel}")
        files = {entry.path: entry for entry in manifest.entries}
        expected_dirs = set()
        for path in files:
            parts = path.split("/")[:-1]
            for index in range(1, len(parts) + 1):
                expected_dirs.add("/".join(parts[:index]))
        if actual_dirs != expected_dirs:
            raise Rejected("invalid_snapshot", "snapshot contains empty or non-manifest directories")
        return cls(root_real, files, manifest, actual_dirs, root, root_identity)

    def _verify_root(self):
        try:
            for path in dict.fromkeys((self._input_root, self.root)):
                info = path.lstat()
                if (_is_link_or_reparse(info, path) or not stat.S_ISDIR(info.st_mode)
                        or (self._root_identity is not None
                            and _directory_identity(path, info) != self._root_identity)
                        or path.resolve(strict=True) != self.root):
                    raise Rejected("snapshot_changed", "snapshot root was replaced")
        except (OSError, RuntimeError):
            raise Rejected("snapshot_changed", "snapshot root is no longer available") from None

    def verify_unchanged(self):
        """Re-hash the snapshot and require the same entries, bytes and hashes."""
        self._verify_root()
        actual = {}
        actual_dirs = set()
        stack = [(self.root, "", 0)]
        while stack:
            directory, prefix, depth = stack.pop()
            if depth > MAX_DEPTH:
                raise Rejected("snapshot_changed", "snapshot layout changed")
            try:
                entries = sorted(os.scandir(directory), key=lambda entry: entry.name)
            except OSError:
                raise Rejected("snapshot_changed", "snapshot directory cannot be read") from None
            for entry in entries:
                rel = f"{prefix}/{entry.name}" if prefix else entry.name
                stats = _lstat(Path(entry.path))
                if _is_link_or_reparse(stats, Path(entry.path)):
                    raise Rejected("snapshot_changed", f"snapshot now contains a symlink: {rel}")
                if stat.S_ISDIR(stats.st_mode):
                    actual_dirs.add(rel)
                    stack.append((Path(entry.path), rel, depth + 1))
                    continue
                if not stat.S_ISREG(stats.st_mode) or rel not in self.files:
                    raise Rejected("snapshot_changed", f"snapshot layout changed: {rel}")
                expected = self.files[rel]
                if stats.st_size != expected.bytes:
                    raise Rejected("snapshot_changed", f"snapshot file size changed: {rel}")
                try:
                    digest = _read_and_hash(Path(entry.path), expected.bytes)
                except Rejected:
                    raise Rejected("snapshot_changed", f"snapshot file content changed: {rel}") from None
                if rel in actual or digest != expected.sha256:
                    raise Rejected("snapshot_changed", f"snapshot file content changed: {rel}")
                actual[rel] = digest
        if set(actual) != set(self.files) or actual_dirs != set(self.directories):
            raise Rejected("snapshot_changed", "snapshot file or directory set changed")
        self._verify_root()
        return True

    def contained_path(self, rel):
        """Resolve a validated relative path and refuse any escape from the root."""
        if rel not in self.files:
            raise Rejected("unavailable_file", f"file is not in the snapshot manifest: {rel}")
        self._verify_root()
        candidate = self.root.joinpath(*PurePosixPath(rel).parts)
        try:
            resolved = candidate.resolve(strict=True)
            common = os.path.commonpath([str(self.root), str(resolved)])
        except (OSError, ValueError):
            raise Rejected("unavailable_file", f"file is not accessible: {rel}") from None
        if common != str(self.root):
            raise Rejected("path_escape", f"file resolves outside the snapshot: {rel}")
        try:
            stats = resolved.lstat()
        except OSError:
            raise Rejected("unavailable_file", f"file is not accessible: {rel}") from None
        if _is_link_or_reparse(stats, resolved) or not stat.S_ISREG(stats.st_mode):
            raise Rejected("unavailable_file", f"file is not a regular snapshot file: {rel}")
        return candidate

    def read_bytes(self, rel):
        """Read one manifest file and verify its current size and hash."""
        expected = self.files.get(rel)
        if expected is None:
            raise Rejected("unavailable_file", f"file is not in the snapshot manifest: {rel}")
        path = self.contained_path(rel)
        try:
            data = path.read_bytes()
        except OSError:
            raise Rejected("unavailable_file", f"file cannot be read: {rel}") from None
        if len(data) != expected.bytes or sha256_bytes(data) != expected.sha256:
            raise Rejected("snapshot_changed", f"snapshot file content changed: {rel}")
        return data
