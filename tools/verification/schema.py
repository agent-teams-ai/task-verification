# SPDX-License-Identifier: Apache-2.0

"""Result/finding contract, backend result validation and report rendering."""

import json
import os
from pathlib import Path
import stat
from tempfile import TemporaryDirectory

from backend import (
    BACKEND_RESULT_KEYS,
    CONFIDENCES,
    EVIDENCE_REQUIRED_STATUSES,
    STATUSES,
    USAGE_COMPLETENESS_VALUES,
    USAGE_KEYS,
)
from citations import CitationError
from errors import Rejected
from redaction import redact_value


SCHEMA_VERSION = 1
ENGINE_NAME = "task-verification-engine"
ENGINE_VERSION = "0.1.0"
MAX_LIST_ITEMS = 100
MAX_TEXT = 4000
MAX_INFERENCE = 20000
MAX_EVIDENCE = 64
OUTPUT_FILES = {
    "result": "result.json",
    "report": "report.md",
    "navigation_log": "navigation-log.jsonl",
    "evidence_index": "evidence-index.json",
    "provenance": "provenance.json",
}


def finding_id(criterion_id):
    return f"F-{criterion_id}"


DEFAULT_NEXT_STEP = (
    "Resolve the stated limitation and repeat this criterion only under an authorized execution envelope."
)


def placeholder_result(criterion, status, reason, basis, limitations, diagnostics=None, recommended_action=None):
    return {
        "finding_id": finding_id(criterion.id),
        "criterion_id": criterion.id,
        "requirement": criterion.requirement,
        "status": status,
        "confidence": "none",
        "confidence_basis": basis,
        "observed_facts": [],
        "inference": "",
        "evidence": [],
        "recommended_action": recommended_action or DEFAULT_NEXT_STEP,
        "limitations": list(limitations),
        "reason": reason,
        "diagnostics": list(diagnostics or []),
    }


def _text_list(value, label, errors, allow_empty=True):
    if not isinstance(value, list) or len(value) > MAX_LIST_ITEMS:
        errors.append(f"{label} must be a bounded list")
        return []
    if not allow_empty and not value:
        errors.append(f"{label} must not be empty")
    result = []
    for item in value:
        if not isinstance(item, str) or not item.strip() or len(item) > MAX_TEXT:
            errors.append(f"{label} entries must be bounded non-empty text")
            return []
        result.append(item)
    return result


def _parse_usage(value, errors, completeness=None):
    """Normalise backend usage without inventing measurements.

    TV-R86A-R9 correction (R8 gap G2): a missing/None usage object or a missing
    counter is *unknown* (``None``), never zero. Explicit zero remains valid
    when a backend confirms no consumption (for example the unavailable
    backend). Returns ``(usage, usage_completeness)`` where each counter is a
    non-negative int or ``None`` and completeness is one of
    ``complete|partial|unknown``.
    """
    keys = sorted(USAGE_KEYS)
    unknown_usage = {key: None for key in keys}
    if completeness is not None and completeness not in USAGE_COMPLETENESS_VALUES:
        errors.append("usage_completeness must be complete, partial or unknown")
        completeness = None
    if value is None:
        return unknown_usage, completeness or "unknown"
    if not isinstance(value, dict) or set(value) - USAGE_KEYS:
        errors.append("usage has unexpected fields")
        return unknown_usage, "unknown"
    usage = {key: None for key in keys}
    for key in keys:
        if key not in value or value[key] is None:
            continue
        item = value[key]
        if isinstance(item, bool) or not isinstance(item, int) or item < 0:
            errors.append(f"usage.{key} must be a non-negative integer or null")
            return unknown_usage, "unknown"
        usage[key] = item
    known = sum(item is not None for item in usage.values())
    if known == len(keys):
        derived = "complete"
    elif known == 0:
        derived = "unknown"
    else:
        derived = "partial"
    status = completeness or derived
    if completeness == "complete" and derived != "complete":
        errors.append("usage_completeness=complete requires every usage counter to be known")
        return unknown_usage, "unknown"
    if completeness == "unknown" and derived == "complete":
        errors.append("usage_completeness=unknown contradicts fully known usage")
        return usage, "partial"
    return usage, status


def normalize_backend_result(raw, criterion, citation_validator):
    """Validate one backend assessment; reject invalid claims and citations."""
    errors = []
    usage = {key: None for key in sorted(USAGE_KEYS)}
    usage_completeness = "unknown"
    if not isinstance(raw, dict):
        errors.append("backend result is not an object")
    else:
        if set(raw) - BACKEND_RESULT_KEYS or "recommended_action" not in raw:
            errors.append("backend result has missing or unexpected fields")
        usage, usage_completeness = _parse_usage(
            raw.get("usage"), errors, raw.get("usage_completeness")
        )
        status = raw.get("status")
        if status not in STATUSES:
            errors.append("status is not an allowed assessment status")
        confidence = raw.get("confidence")
        if confidence not in CONFIDENCES:
            errors.append("confidence is not allowed")
        basis = raw.get("confidence_basis")
        if not isinstance(basis, str) or not basis.strip() or len(basis) > MAX_TEXT:
            errors.append("confidence_basis must be bounded non-empty text")
        observed = _text_list(raw.get("observed_facts"), "observed_facts", errors)
        inference = raw.get("inference")
        if not isinstance(inference, str) or len(inference) > MAX_INFERENCE:
            errors.append("inference must be bounded text")
        evidence = raw.get("evidence")
        if not isinstance(evidence, list) or len(evidence) > MAX_EVIDENCE:
            errors.append("evidence must be a bounded list")
        action = raw.get("recommended_action")
        if action is not None and (not isinstance(action, str) or not action.strip() or len(action) > MAX_TEXT):
            errors.append("recommended_action must be null or bounded non-empty text")
        limitations = _text_list(raw.get("limitations"), "limitations", errors)
        reason = raw.get("reason")
        if reason is not None and (not isinstance(reason, str) or not reason.strip() or len(reason) > 500):
            errors.append("reason must be null or bounded non-empty text")
        if status in EVIDENCE_REQUIRED_STATUSES and confidence == "none":
            errors.append("confident statuses require non-none confidence")
        if (status in (*EVIDENCE_REQUIRED_STATUSES, "insufficient_evidence")
                and isinstance(inference, str) and not inference.strip()):
            errors.append("inference is required for an assessed status")
        if status in ("not_assessed", "error") and not reason:
            errors.append("not_assessed/error require a precise reason")
    if errors:
        return placeholder_result(
            criterion,
            "error",
            "invalid_backend_result",
            "Backend result failed the result schema contract.",
            ["Backend result rejected; no requirement conclusion is accepted."],
            errors,
        ), usage, usage_completeness
    if status in EVIDENCE_REQUIRED_STATUSES and not evidence:
        limitations = list(limitations) + [
            f"Backend claimed {status} without evidence; status downgraded to insufficient_evidence."
        ]
        return {
            "finding_id": finding_id(criterion.id),
            "criterion_id": criterion.id,
            "requirement": criterion.requirement,
            "status": "insufficient_evidence",
            "confidence": "none",
            "confidence_basis": "No supporting evidence citation was supplied.",
            "observed_facts": observed,
            "inference": inference,
            "evidence": [],
            "recommended_action": action or DEFAULT_NEXT_STEP,
            "limitations": limitations,
            "reason": "missing_evidence_citation",
            "diagnostics": [],
        }, usage, usage_completeness
    normalised_evidence = []
    for citation in evidence:
        try:
            normalised_evidence.append(citation_validator.validate(citation))
        except CitationError as exc:
            return placeholder_result(
                criterion,
                "error",
                "invalid_citation",
                "Backend evidence citation failed same-snapshot validation.",
                ["Assessment claim rejected because its evidence citation is invalid."],
                [f"claimed_status={status}", f"{exc.code}: {exc.message}"],
            ), usage, usage_completeness
    return {
        "finding_id": finding_id(criterion.id),
        "criterion_id": criterion.id,
        "requirement": criterion.requirement,
        "status": status,
        "confidence": confidence,
        "confidence_basis": basis,
        "observed_facts": observed,
        "inference": inference,
        "evidence": normalised_evidence,
        "recommended_action": action,
        "limitations": limitations,
        "reason": reason if reason else None,
        "diagnostics": [],
    }, usage, usage_completeness


def render_report(result):
    lines = [
        "# Task Verification assessment report",
        "",
    ]
    if result.get("synthetic"):
        lines += [
            "> **SYNTHETIC CONTRACT-TEST OUTPUT — NOT REAL SEMANTIC VERIFICATION.**",
            "",
        ]
    provenance = result["provenance"]
    execution = result["execution"]
    summary = result["summary"]
    backend = execution["backend"]
    lines += [
        f"**Engine:** {provenance['engine']['name']} {provenance['engine']['version']}  ",
        f"**Exit status:** `{provenance['exit_status']}`  ",
        f"**Backend:** `{backend['name']}` {backend['version']} ({backend['kind']}"
        + (", synthetic" if backend["synthetic"] else "") + ")  ",
        f"**Snapshot digest:** `{provenance['snapshot']['digest']}`  ",
        f"**Criteria:** {provenance['criteria']['version']} (`{provenance['criteria']['sha256']}`)  ",
        f"**Task:** {provenance['task']['version']} (`{provenance['task']['sha256']}`)  ",
        f"**Started (UTC):** {provenance['start_utc']}  ",
        f"**Ended (UTC):** {provenance['end_utc']}  ",
        f"**Duration:** {provenance['duration_ms']} ms",
        "",
        "## Summary",
        "",
        f"Criteria total: {summary['criteria_total']}",
        "",
        "| Status | Count |",
        "| --- | ---: |",
    ]
    for status in STATUSES:
        lines.append(f"| {status} | {summary['status_counts'].get(status, 0)} |")
    lines += [
        "",
        "## Criteria",
        "",
        "| Finding | Criterion | Status | Confidence | Evidence |",
        "| --- | --- | --- | --- | ---: |",
    ]
    for item in result["results"]:
        lines.append(
            f"| {item['finding_id']} | {item['criterion_id']} | {item['status']} | "
            f"{item['confidence']} | {len(item['evidence'])} |"
        )
    for item in result["results"]:
        lines += [
            "",
            f"### {item['finding_id']} — {item['criterion_id']} ({item['status']})",
            "",
            f"**Requirement:** {item['requirement']}",
            "",
        ]
        if item.get("reason"):
            lines.append(f"**Reason:** `{item['reason']}`")
            lines.append("")
        lines += [
            f"**Confidence:** {item['confidence']} — {item['confidence_basis']}",
            "",
            "**Observed facts:**",
            "",
        ]
        if item["observed_facts"]:
            lines += [f"- {fact}" for fact in item["observed_facts"]]
        else:
            lines.append("- None recorded.")
        lines += ["", "**Inference and reasoning:**", ""]
        lines.append(item["inference"] if item["inference"] else "None recorded.")
        lines += ["", "**Evidence:**", ""]
        if item["evidence"]:
            for citation in item["evidence"]:
                locator = f"{citation['path']}:{citation['line_start']}-{citation['line_end']}"
                symbol = f" symbol `{citation['symbol']}`" if citation.get("symbol") else ""
                lines.append(
                    f"- [{citation['context']}] [{citation['evidence_type']}] `{locator}`{symbol} — "
                    f"{citation['description']}"
                )
        else:
            lines.append("- None.")
        lines += ["", "**Recommended action:**", ""]
        lines.append(item["recommended_action"] if item["recommended_action"] else "None.")
        lines += ["", "**Limitations and uncertainty:**", ""]
        if item["limitations"]:
            lines += [f"- {limitation}" for limitation in item["limitations"]]
        else:
            lines.append("- None recorded.")
        if item.get("diagnostics"):
            lines += ["", "**Engine diagnostics:**", ""]
            lines += [f"- {diagnostic}" for diagnostic in item["diagnostics"]]
    lines += [
        "",
        "## Execution metadata",
        "",
        "```json",
        json.dumps(execution, ensure_ascii=True, sort_keys=True, indent=2),
        "```",
        "",
        "## Boundary notes",
        "",
        "- Read-only source assessment core; no code from the snapshot is executed and the snapshot is not modified.",
        "- No real provider adapter is included in TV-R85; a fake backend output is synthetic contract-test material only.",
        "- This core does not provide OS-level isolation, arbitrary-code containment or a guarantee against hostile concurrent filesystem changes.",
        "",
    ]
    return "\n".join(lines)


def output_destinations(output):
    """Reject every unsafe existing member before any report file is created."""
    destinations = {key: output / name for key, name in OUTPUT_FILES.items()}
    for path in destinations.values():
        try:
            info = path.lstat()
        except FileNotFoundError:
            continue
        except OSError:
            raise Rejected("invalid_output", "output file cannot be inspected") from None
        if (not stat.S_ISREG(info.st_mode) or info.st_nlink != 1
                or getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT):
            raise Rejected("invalid_output", "output file must be a regular, unlinked destination")
    return destinations


def write_outputs(result, output):
    outputs = output_destinations(output)
    safe_result = redact_value(result)
    result_text = json.dumps(safe_result, ensure_ascii=True, sort_keys=True, indent=2) + "\n"
    report_text = render_report(safe_result)
    execution = safe_result["execution"]
    navigation_lines = [
        json.dumps(event, ensure_ascii=True, sort_keys=True, separators=(",", ":"))
        for event in execution["navigation"]["events"]
    ]
    navigation_text = "\n".join(navigation_lines) + ("\n" if navigation_lines else "")
    evidence = []
    for item in safe_result["results"]:
        for citation in item["evidence"]:
            evidence.append({
                "finding_id": item["finding_id"],
                "criterion_id": item["criterion_id"],
                "citation": citation,
            })
    evidence_text = json.dumps(
        {"schema": 1, "snapshot_digest": safe_result["provenance"]["snapshot"]["digest"],
         "evidence": evidence},
        ensure_ascii=True, sort_keys=True, indent=2,
    ) + "\n"
    provenance_text = json.dumps(safe_result["provenance"], ensure_ascii=True, sort_keys=True, indent=2) + "\n"
    texts = {
        "result": result_text,
        "report": report_text,
        "navigation_log": navigation_text,
        "evidence_index": evidence_text,
        "provenance": provenance_text,
    }
    output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix=".task-verify-", dir=output) as staging:
        for key, path in outputs.items():
            with (Path(staging) / path.name).open("x", encoding="utf-8", newline="\n") as stream:
                stream.write(texts[key])
        for path in outputs.values():
            # Replace the directory entry; never open a destination for writing.
            os.replace(Path(staging) / path.name, path)
    return outputs
