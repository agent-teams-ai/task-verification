# SPDX-License-Identifier: Apache-2.0
"""Synthetic updater comparison; does not execute package installation."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

from deeptutor.modules import catalog
from deeptutor.runtime.update_worker import run_update_worker
from deeptutor.services.app_update import UpdateJobStore


class LiveLauncher:
    def wait(self, timeout=None):
        raise subprocess.TimeoutExpired("synthetic-live", timeout)


def scenario(root, failure, installed):
    home = root / "home"
    home.mkdir(parents=True)
    store = UpdateJobStore(root / "update")
    job = store.create(current_version="1.7.1", target_version="1.7.2")
    store.prepare_handoff(job.id, home=home, restart_argv=["start", "--home", str(home)])
    commands, launches = [], []

    def runner(command, cwd, log):
        commands.append(command[command.index("--upgrade") + 1:])
        return 0

    def restart(job, log):
        launches.append(job.status)
        if not failure:
            return LiveLauncher()
        child = subprocess.Popen([sys.executable, "-c", "raise SystemExit(23)"])
        child.wait(timeout=10)
        return child

    def distribution(name):
        if name in installed:
            return object()
        raise catalog.metadata.PackageNotFoundError(name)

    with patch.object(catalog, "source_checkout", return_value=False), patch.object(
        catalog.metadata, "distribution", side_effect=distribution
    ):
        before = {name: catalog.installed(name) for name in ("server", "web")}
        result = run_update_worker(store_root=store.root, parent_pid=123,
            wait_for_parent=lambda _: None, command_runner=runner, restart_launcher=restart)
    state = store.load()
    return {"entry_reached": bool(commands), "inventory": before, "specs": commands,
        "launches": len(launches), "result": result, "status": state.status, "error": state.error}


with tempfile.TemporaryDirectory(prefix="p32-", dir=sys.argv[1]) as tmp:
    root = Path(tmp)
    try:
        result = {
            "failed": scenario(root / "failed", True, {"deeptutor-server", "deeptutor-web"}),
            "live": scenario(root / "live", False, {"deeptutor-server", "deeptutor-web"}),
            "core": scenario(root / "core", False, set()),
        }
        print(json.dumps({"category": "PRODUCT_BEHAVIOR_OBSERVED", "scenarios": result}, sort_keys=True))
    except Exception as exc:
        print(json.dumps({"category": "HARNESS_INCOMPATIBLE", "error": repr(exc)}))
        raise
