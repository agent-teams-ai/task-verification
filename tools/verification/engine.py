# SPDX-License-Identifier: Apache-2.0

"""Assessment orchestration for the independent read-only engine core."""

from datetime import datetime, timezone
import hashlib
import os
from pathlib import Path
import time

from backend import (
    USAGE_KEYS,
    BackendUnavailable,
    CriterionRequest,
    UnavailableBackend,
)
from citations import CitationValidator
from errors import Rejected
from limits import RunControl
from navigation import Navigator
from redaction import redact_text, redact_value
from schema import (
    ENGINE_NAME,
    ENGINE_VERSION,
    normalize_backend_result,
    output_destinations,
    placeholder_result,
    write_outputs,
)
from snapshot import Snapshot, load_config, load_criteria, load_manifest, load_task


ENGINE_MODULES = (
    "errors.py",
    "limits.py",
    "snapshot.py",
    "redaction.py",
    "navigation.py",
    "citations.py",
    "backend.py",
    "schema.py",
    "engine.py",
    "task_verify.py",
)


def _utc_now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def compute_build_digest():
    """SHA-256 over the ordered engine source files (excludes tests/fixtures)."""
    base = Path(__file__).resolve().parent
    digest = hashlib.sha256()
    for name in ENGINE_MODULES:
        path = base / name
        digest.update(name.encode("ascii"))
        digest.update(b"\0")
        digest.update(path.read_bytes())
        digest.update(b"\0")
    return digest.hexdigest()


def _validate_output_dir(output_dir, snapshot):
    if output_dir is None or str(output_dir) == "":
        raise Rejected("missing_output", "an output directory outside the snapshot is required")
    output = Path(output_dir)
    snapshot_root = snapshot.root
    try:
        lexical_output = Path(os.path.abspath(output))
        resolved_output = output.resolve(strict=False)
    except (OSError, RuntimeError, ValueError):
        raise Rejected("invalid_output", "output path cannot be resolved") from None
    if any(path.is_relative_to(root) for path in (lexical_output, resolved_output)
           for root in (snapshot_root, snapshot.lexical_root)):
        raise Rejected("output_inside_snapshot", "output directory must be outside the snapshot root")
    if resolved_output.exists() and not resolved_output.is_dir():
        raise Rejected("invalid_output", "output path must be a directory")
    output_destinations(resolved_output)
    return resolved_output


def _normalise_identity(backend):
    identity = getattr(backend, "identity", None)
    if not callable(getattr(backend, "assess_criterion", None)):
        raise Rejected("invalid_backend", "assessment backend must define assess_criterion")
    if not isinstance(identity, dict):
        raise Rejected("invalid_backend", "assessment backend identity must be an object")
    required = {"name", "version", "kind", "synthetic"}
    allowed = {"name", "version", "kind", "synthetic", "provider", "model"}
    if not required.issubset(identity) or set(identity) - allowed:
        raise Rejected("invalid_backend", "assessment backend identity has missing or unexpected fields")
    for key in ("name", "version", "kind"):
        if not isinstance(identity[key], str) or not identity[key].strip():
            raise Rejected("invalid_backend", f"assessment backend identity {key} must be non-empty text")
    if not isinstance(identity["synthetic"], bool):
        raise Rejected("invalid_backend", "assessment backend identity synthetic must be boolean")
    for key in ("provider", "model"):
        value = identity.get(key)
        if value is not None and (not isinstance(value, str) or not value.strip()):
            raise Rejected("invalid_backend", f"assessment backend identity {key} must be null or non-empty text")
    return {
        "name": identity["name"],
        "version": identity["version"],
        "kind": identity["kind"],
        "synthetic": identity["synthetic"],
        "provider": identity.get("provider"),
        "model": identity.get("model"),
    }


def _aggregate_usage_completeness(rank, unknown_keys):
    """Aggregate per-call completeness without treating unknown as zero."""
    if not unknown_keys:
        return ("complete", "partial", "unknown")[min(rank, 2)]
    if len(unknown_keys) >= len(USAGE_KEYS):
        return "unknown"
    return "partial"


def _remaining_not_assessed(criteria, start, status, reason, basis, limitation):
    rows = []
    for criterion in criteria[start:]:
        rows.append(placeholder_result(criterion, status, reason, basis, [limitation]))
    return rows


def run_assessment(
    *,
    task_path,
    criteria_path,
    snapshot_root,
    manifest_path,
    config_path,
    output_dir,
    backend=None,
    cancel_event=None,
    source_commit=None,
    clock=None,
    utcnow=None,
):
    """Validate inputs, run the configured backend and write deterministic outputs.

    Input validation failures raise Rejected and write no assessment output.
    Deadline, cancellation and budget stops still write partial results with
    explicit per-criterion not_assessed metadata.
    """
    task = load_task(task_path)
    criteria = load_criteria(criteria_path)
    limits, config_digest, policy = load_config(config_path)
    manifest = load_manifest(manifest_path)
    snapshot = Snapshot.validate(snapshot_root, manifest, limits)
    output = _validate_output_dir(output_dir, snapshot)
    if backend is None:
        backend = UnavailableBackend()
    identity = _normalise_identity(backend)
    clock = clock or time.monotonic
    utcnow = utcnow or _utc_now
    start_time = clock()
    start_utc = utcnow()
    control = RunControl(limits.wall_clock_seconds, cancel_event=cancel_event, clock=clock)
    navigator = Navigator(snapshot, limits, control, policy)
    validator = CitationValidator(snapshot, policy)
    results = []
    errors = []
    limit_events = []
    # Known integer sums plus an explicit unknown-set. A counter in
    # usage_unknown is represented as null in the output and never treated as 0
    # for budget decisions (TV-R86A-R9).
    usage_totals = {key: 0 for key in sorted(USAGE_KEYS)}
    usage_unknown = set()
    completeness_rank = 0  # 0=complete, 1=partial, 2=unknown (worst observed)
    completeness_rank_by_value = {"complete": 0, "partial": 1, "unknown": 2}
    steps = 0
    exit_status = "completed"
    criteria_list = list(criteria.criteria)

    cost_unverifiable_recorded = False

    def unknown_budget_reason():
        """Fail closed when a positive request/token budget cannot be proven.

        Cost is deliberately separate: the bridge never supplies authoritative
        ``cost_micros`` (cost status stays NOT_AVAILABLE), so an unknown cost
        cannot be compared numerically. It is reported once as
        ``cost_budget_unverifiable_not_available`` and cost caps must instead be
        enforced by the upstream gateway/account quota. Request, attempt and
        token unknowns still stop the run rather than being treated as zero.
        """
        if limits.max_requests > 0 and ({"requests", "attempts"} & usage_unknown):
            return "usage_unknown_request_budget_unverifiable"
        if limits.max_tokens > 0 and ({"input_tokens", "output_tokens"} & usage_unknown):
            return "usage_unknown_token_budget_unverifiable"
        return None

    def record_stop(stop, start):
        event_criterion = criteria_list[min(start, len(criteria_list) - 1)]
        limit_events.append({"event": stop, "criterion_id": event_criterion.id})
        results.extend(_remaining_not_assessed(
            criteria_list, start, "not_assessed", stop,
            f"Assessment did not run: {stop}.",
            "No assessment performed after the run stopped.",
        ))
        return stop

    for index, criterion in enumerate(criteria_list):
        stop = control.check()
        if stop:
            exit_status = record_stop(stop, index)
            break
        if steps >= limits.max_assessment_steps:
            exit_status = "budget_exhausted"
            limit_events.append({
                "event": "assessment_step_budget_exhausted",
                "criterion_id": criterion.id,
                "limit": limits.max_assessment_steps,
            })
            results.extend(_remaining_not_assessed(
                criteria_list, index, "not_assessed", "assessment_step_budget_exhausted",
                "Assessment did not run because the step budget was exhausted.",
                "No assessment performed after the step budget limit.",
            ))
            break
        if not isinstance(backend, UnavailableBackend):
            pre_budget_reason = unknown_budget_reason()
            if pre_budget_reason is None:
                if (usage_totals["requests"] >= limits.max_requests
                        or usage_totals["attempts"] >= limits.max_requests):
                    pre_budget_reason = "request_budget_exhausted"
                elif (usage_totals["input_tokens"] + usage_totals["output_tokens"]
                        >= limits.max_tokens):
                    pre_budget_reason = "token_budget_exhausted"
                elif ("cost_micros" not in usage_unknown
                        and usage_totals["cost_micros"] >= limits.max_cost_micros):
                    pre_budget_reason = "cost_budget_exhausted"
            if pre_budget_reason:
                exit_status = "budget_exhausted"
                limit_events.append({
                    "event": pre_budget_reason,
                    "criterion_id": criterion.id,
                    "max_requests": limits.max_requests,
                    "max_tokens": limits.max_tokens,
                    "max_cost_micros": limits.max_cost_micros,
                })
                results.extend(_remaining_not_assessed(
                    criteria_list, index, "not_assessed", pre_budget_reason,
                    "Assessment did not run because no provider budget remained for another call.",
                    "No assessment performed after the provider budget limit.",
                ))
                break
        steps += 1
        request = CriterionRequest(
            task=task,
            criteria=criteria,
            criterion=criterion,
            snapshot_digest=snapshot.snapshot_digest,
            snapshot_files=len(snapshot.files),
            snapshot_bytes=snapshot.total_bytes,
            limits=limits,
            navigator=navigator,
            control=control,
        )
        try:
            raw = backend.assess_criterion(request)
        except BackendUnavailable as exc:
            stop = control.check()
            if stop:
                exit_status = record_stop(stop, index)
                break
            reason = redact_text(str(exc.reason)) or "assessment_backend_unavailable"
            results.extend(_remaining_not_assessed(
                criteria_list, index, "not_assessed", reason,
                "Assessment backend is unavailable; no semantic assessment was performed.",
                f"Assessment backend unavailable: {reason}",
            ))
            break
        except Exception as exc:  # backend contract failure stays per-criterion
            stop = control.check()
            message = redact_text(str(exc))[:500]
            results.append(placeholder_result(
                criterion, "error", "backend_exception",
                "Backend raised an exception before returning an assessment.",
                ["Assessment failed before a requirement conclusion could be validated."],
                [type(exc).__name__, message],
            ))
            errors.append({"criterion_id": criterion.id, "error": "backend_exception"})
            if stop:
                exit_status = record_stop(stop, index + 1)
                break
            continue
        stop = control.check()
        result, usage, usage_completeness = normalize_backend_result(raw, criterion, validator)
        completeness_rank = max(
            completeness_rank,
            completeness_rank_by_value.get(usage_completeness, 2),
        )
        for key in usage:
            value = usage[key]
            if value is None:
                usage_unknown.add(key)
            else:
                usage_totals[key] += value
        if ("cost_micros" in usage_unknown and limits.max_cost_micros > 0
                and not cost_unverifiable_recorded):
            cost_unverifiable_recorded = True
            limit_events.append({
                "event": "cost_budget_unverifiable_not_available",
                "criterion_id": criterion.id,
                "max_cost_micros": limits.max_cost_micros,
                "note": "Authoritative cost is NOT_AVAILABLE; enforce spend upstream.",
            })
        results.append(result)
        if result["reason"] in ("invalid_backend_result", "invalid_citation"):
            errors.append({"criterion_id": criterion.id, "error": result["reason"]})
        budget_reason = unknown_budget_reason()
        if budget_reason is None:
            if (usage_totals["requests"] > limits.max_requests
                    or usage_totals["attempts"] > limits.max_requests):
                budget_reason = "request_budget_exhausted"
            elif usage_totals["input_tokens"] + usage_totals["output_tokens"] > limits.max_tokens:
                budget_reason = "token_budget_exhausted"
            elif ("cost_micros" not in usage_unknown
                    and usage_totals["cost_micros"] > limits.max_cost_micros):
                budget_reason = "cost_budget_exhausted"
        if budget_reason:
            exit_status = "budget_exhausted"
            limit_events.append({
                "event": budget_reason,
                "criterion_id": criterion.id,
                "max_requests": limits.max_requests,
                "max_tokens": limits.max_tokens,
                "max_cost_micros": limits.max_cost_micros,
            })
            results.extend(_remaining_not_assessed(
                criteria_list, index + 1, "not_assessed", budget_reason,
                "Assessment did not run because a future provider budget was exhausted.",
                "No assessment performed after the provider budget limit.",
            ))
        stop = stop or control.check()
        if stop:
            exit_status = record_stop(stop, len(results))
            break
        if budget_reason:
            break
    snapshot.verify_unchanged()
    output = _validate_output_dir(output_dir, snapshot)
    stop = control.check()
    if stop and exit_status not in ("cancelled", "deadline_exceeded"):
        exit_status = record_stop(stop, len(results))
    end_time = clock()
    end_utc = utcnow()
    duration_ms = max(0, int(round((end_time - start_time) * 1000)))
    status_counts = {status: 0 for status in (
        "satisfied", "violated", "partial", "insufficient_evidence", "not_assessed", "error"
    )}
    for item in results:
        status_counts[item["status"]] = status_counts.get(item["status"], 0) + 1
    synthetic = bool(identity["synthetic"])
    result = {
        "schema": 1,
        "kind": "task-verification-assessment",
        "synthetic": synthetic,
        "provenance": {
            "engine": {"name": ENGINE_NAME, "version": ENGINE_VERSION},
            "source_commit": source_commit or "UNKNOWN",
            "build_digest": compute_build_digest(),
            "configuration_digest": config_digest,
            "task": {"version": task.version, "sha256": task.sha256},
            "criteria": {"version": criteria.version, "sha256": criteria.sha256},
            "snapshot": {
                "digest": snapshot.snapshot_digest,
                "manifest_sha256": snapshot.manifest_sha256,
                "files": len(snapshot.files),
                "bytes": snapshot.total_bytes,
            },
            "start_utc": start_utc,
            "end_utc": end_utc,
            "duration_ms": duration_ms,
            "exit_status": exit_status,
        },
        "execution": {
            "backend": identity,
            "invocation": {
                "command": "assess",
                "entry_point": "tools/verification/task_verify.py",
                "input_names": {
                    "task": Path(task_path).name,
                    "criteria": Path(criteria_path).name,
                    "snapshot": Path(snapshot_root).name,
                    "manifest": Path(manifest_path).name,
                    "config": Path(config_path).name,
                },
            },
            "policy": policy.to_dict(),
            "provider_model": {
                "provider": identity.get("provider"),
                "model": identity.get("model"),
            },
            "usage": {
                key: (None if key in usage_unknown else usage_totals[key])
                for key in sorted(USAGE_KEYS)
            },
            "usage_completeness": _aggregate_usage_completeness(
                completeness_rank, usage_unknown
            ),
            "cost": {
                "status": "NOT_AVAILABLE",
                "micros": None,
                "basis": "No authoritative provider billing is available; estimated cost is never converted to cost_micros.",
            },
            "retries": {"policy": "no_implicit_retries", "count": 0},
            "errors": errors,
            "limit_events": limit_events,
            "steps_executed": steps,
            "limits": limits.to_dict(),
            "concurrency": {
                "configured_limit": limits.max_concurrency,
                "effective": 1,
                "mode": "sequential",
            },
            "navigation": {
                "search_count": navigator.search_count,
                "bytes_read": navigator.bytes_read,
                "events": navigator.events,
            },
        },
        "summary": {
            "criteria_total": len(criteria_list),
            "status_counts": status_counts,
        },
        "results": results,
    }
    safe_result = redact_value(result)
    write_outputs(safe_result, output)
    return safe_result
