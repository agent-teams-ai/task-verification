# SPDX-License-Identifier: Apache-2.0

"""Defensive redaction of credential-shaped text in results, logs and reports."""

import re


REPLACEMENT = "[REDACTED]"

_PATTERNS = (
    (re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----.*?-----END [A-Z ]*PRIVATE KEY-----", re.DOTALL), REPLACEMENT),
    (re.compile(r"(?<![A-Za-z0-9])sk-[A-Za-z0-9_-]{8,}"), REPLACEMENT),
    (re.compile(r"(?<![A-Za-z0-9])(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{8,}"), REPLACEMENT),
    (re.compile(r"github_pat_[A-Za-z0-9_]{8,}"), REPLACEMENT),
    (re.compile(r"AKIA[0-9A-Z]{16}"), REPLACEMENT),
    (re.compile(r"(?i)(bearer\s+)[A-Za-z0-9._~+/=-]{4,}"), r"\1" + REPLACEMENT),
    (
        re.compile(r"(?i)((?:api[_-]?key|token|secret|password|passwd|authorization|x-api-key)\s*[:=]\s*[\"']?)[^\s\"',;]{4,}"),
        r"\1" + REPLACEMENT,
    ),
    (re.compile(r"(?i)(https?://)[^/\s@]+@"), r"\1" + REPLACEMENT + "@"),
)


def redact_text(value):
    if not isinstance(value, str):
        return value
    result = value
    for pattern, replacement in _PATTERNS:
        result = pattern.sub(replacement, result)
    return result


def redact_value(value):
    """Recursively redact strings in JSON-compatible structures."""
    if isinstance(value, str):
        return redact_text(value)
    if isinstance(value, dict):
        return {redact_text(key) if isinstance(key, str) else key: redact_value(item) for key, item in value.items()}
    if isinstance(value, list):
        return [redact_value(item) for item in value]
    if isinstance(value, tuple):
        return [redact_value(item) for item in value]
    return value
