#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0

"""Command-line entry point for the read-only Task Verification engine core.

Usage (from the repository root):
    python -E -s -B tools/verification/task_verify.py assess \
        --task task.json --criteria criteria.json --snapshot <dir> \
        --manifest manifest.json --config limits.json --output <dir>

No provider adapter is included. Without an explicitly supplied backend the
assessment returns `not_assessed` for every criterion; this command never makes
network or model requests.
"""

import argparse
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import threading

from errors import Rejected
from redaction import redact_text
from engine import run_assessment


EXIT_CODES = {
    "completed": 0,
    "deadline_exceeded": 3,
    "cancelled": 4,
    "budget_exhausted": 5,
}


def _detect_source_commit():
    repo_root = Path(__file__).resolve().parents[2]
    try:
        completed = subprocess.run(
            ["git", "-C", str(repo_root), "rev-parse", "HEAD"],
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return "UNKNOWN"
    candidate = completed.stdout.strip()
    if completed.returncode == 0 and re.fullmatch(r"[0-9a-f]{7,64}", candidate):
        return candidate
    return "UNKNOWN"


def _required(value, code, message):
    if not value:
        raise Rejected(code, message)
    return value


def build_parser():
    parser = argparse.ArgumentParser(
        prog="task-verify",
        description="Experimental read-only Task Verification engine core (no provider adapter).",
    )
    subparsers = parser.add_subparsers(dest="command", required=True)
    assess = subparsers.add_parser(
        "assess",
        help="Assess one immutable source snapshot against neutral task and approved criteria.",
    )
    assess.add_argument("--task", help="Neutral task JSON file")
    assess.add_argument("--criteria", help="Structured criteria JSON file")
    assess.add_argument("--snapshot", action="append", help="Exactly one immutable snapshot root")
    assess.add_argument("--manifest", help="Snapshot manifest JSON file")
    assess.add_argument("--config", help="Execution limits/configuration JSON file")
    assess.add_argument("--output", help="Output directory outside the snapshot")
    assess.add_argument("--source-commit", help="Optional source commit override recorded in provenance")
    return parser


def main(argv=None):
    parser = build_parser()
    args = parser.parse_args(argv)
    if args.command != "assess":
        parser.error("unknown command")
    cancel_event = threading.Event()
    previous_handler = None
    try:
        if hasattr(signal, "SIGINT") and threading.current_thread() is threading.main_thread():
            previous_handler = signal.getsignal(signal.SIGINT)
            signal.signal(signal.SIGINT, lambda *_: cancel_event.set())
    except (ValueError, OSError):
        previous_handler = None
    try:
        task_path = _required(args.task, "missing_task", "a neutral task file is required")
        criteria_path = _required(args.criteria, "missing_criteria", "a criteria file is required")
        manifest_path = _required(args.manifest, "missing_manifest", "a snapshot manifest file is required")
        config_path = _required(args.config, "missing_config", "an execution configuration file is required")
        output_dir = _required(args.output, "missing_output", "an output directory is required")
        snapshots = args.snapshot or []
        if not snapshots:
            raise Rejected("missing_snapshot", "exactly one snapshot root is required")
        if len(snapshots) != 1:
            raise Rejected("multiple_snapshots", "exactly one snapshot root is required; received multiple")
        source_commit = args.source_commit or _detect_source_commit()
        result = run_assessment(
            task_path=task_path,
            criteria_path=criteria_path,
            snapshot_root=snapshots[0],
            manifest_path=manifest_path,
            config_path=config_path,
            output_dir=output_dir,
            cancel_event=cancel_event,
            source_commit=source_commit,
        )
    except Rejected as exc:
        print(f"REJECTED: {exc.code}: {exc.message}", file=sys.stderr)
        return 2
    except KeyboardInterrupt:
        print("CANCELLED: interrupted before assessment completed", file=sys.stderr)
        return 4
    except Exception as exc:
        detail = redact_text(str(exc))[:300]
        print(f"ERROR: internal engine failure ({type(exc).__name__}): {detail}", file=sys.stderr)
        return 1
    finally:
        if previous_handler is not None:
            try:
                signal.signal(signal.SIGINT, previous_handler)
            except (ValueError, OSError):
                pass
    exit_status = result["provenance"]["exit_status"]
    counts = result["summary"]["status_counts"]
    non_zero = ", ".join(f"{name}={count}" for name, count in counts.items() if count)
    print(f"Assessment {exit_status}: {result['summary']['criteria_total']} criteria ({non_zero})")
    if result.get("synthetic"):
        print("WARNING: synthetic contract-test backend output; not real semantic verification")
    output = Path(output_dir)
    print(f"Result: {(output / 'result.json').as_posix()}")
    print(f"Report: {(output / 'report.md').as_posix()}")
    return EXIT_CODES.get(exit_status, 1)


if __name__ == "__main__":
    raise SystemExit(main())
