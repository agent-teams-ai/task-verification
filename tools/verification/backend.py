# SPDX-License-Identifier: Apache-2.0

"""Assessment backend contract and the default unavailable backend.

TV-R85 intentionally ships no real provider adapter. A backend is supplied by a
later, explicitly authorized phase or by a contract-test fixture. Missing
backend capability always produces `not_assessed`, never `satisfied`.
"""

from dataclasses import dataclass


STATUSES = ("satisfied", "violated", "partial", "insufficient_evidence", "not_assessed", "error")
CONFIDENCES = ("low", "medium", "high", "none")
EVIDENCE_REQUIRED_STATUSES = ("satisfied", "violated", "partial")
BACKEND_RESULT_KEYS = {
    "status",
    "confidence",
    "confidence_basis",
    "observed_facts",
    "inference",
    "evidence",
    "recommended_action",
    "limitations",
    "reason",
    "usage",
    # TV-R86A-R9: explicit unknown/partial usage marker. Missing usage must
    # never be normalised to zero counters (see schema._parse_usage).
    "usage_completeness",
}

USAGE_COMPLETENESS_VALUES = ("complete", "partial", "unknown")
USAGE_KEYS = {"requests", "attempts", "input_tokens", "output_tokens", "cost_micros"}
IDENTITY_KEYS = {"name", "version", "kind", "synthetic", "provider", "model"}


class BackendUnavailable(RuntimeError):
    """Optional exception for a configured backend that cannot run."""

    def __init__(self, reason="assessment_backend_unavailable"):
        self.reason = str(reason)
        super().__init__(self.reason)


@dataclass(frozen=True)
class CriterionRequest:
    """One neutral criterion plus the single permitted snapshot context."""

    task: object
    criteria: object
    criterion: object
    snapshot_digest: str
    snapshot_files: int
    snapshot_bytes: int
    limits: object
    navigator: object
    control: object


class AssessmentBackend:
    """Backend interface: identity metadata plus one call per criterion.

    The engine invokes `assess_criterion` sequentially in deterministic order,
    validates the returned mapping and evidence citations, and records usage.
    Backends must not execute snapshot code or write to the snapshot.
    """

    identity = {
        "name": "unconfigured",
        "version": "0",
        "kind": "unconfigured",
        "synthetic": False,
        "provider": None,
        "model": None,
    }

    def assess_criterion(self, request):
        raise NotImplementedError


class UnavailableBackend(AssessmentBackend):
    """No semantic backend is configured; returns not_assessed for every row."""

    def __init__(self, reason="assessment_backend_unavailable"):
        self.reason = reason
        self.identity = {
            "name": "unavailable-backend",
            "version": "1",
            "kind": "unavailable",
            "synthetic": False,
            "provider": None,
            "model": None,
        }

    def assess_criterion(self, request):
        return {
            "status": "not_assessed",
            "confidence": "none",
            "confidence_basis": "No assessment backend is configured; no semantic assessment was performed.",
            "observed_facts": [],
            "inference": "",
            "evidence": [],
            "recommended_action": (
                "Configure an explicitly authorized assessment backend in a later approved phase; "
                "do not treat this snapshot as assessed."
            ),
            "limitations": ["No semantic backend is available; the snapshot was not assessed."],
            "reason": self.reason,
            "usage": {
                "requests": 0,
                "attempts": 0,
                "input_tokens": 0,
                "output_tokens": 0,
                "cost_micros": 0,
            },
        }
