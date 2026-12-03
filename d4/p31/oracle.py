# SPDX-License-Identifier: Apache-2.0
"""Evaluator-only synthetic updater contract probe; never installs packages."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

from deeptutor.runtime.update_worker import run_update_worker
from deeptutor.services.app_update import UpdateJobStore


def run(scenario):
    with tempfile.TemporaryDirectory(prefix="d4-p31-", dir=sys.argv[1]) as tmp:
        root = Path(tmp)
        home = root / "home"
        home.mkdir()
        store = UpdateJobStore(root / "update")
        job = store.create(current_version="1.7.1", target_version="1.7.2")
        store.prepare_handoff(job.id, home=home, restart_argv=["start", "--home", str(home)])
        calls = []

        def runner(command, cwd, log):
            calls.append(command[command.index("--upgrade") + 1 :])
            return 0

        def restart(job, log):
            return subprocess.Popen([sys.executable, "-c", "import sys; sys.exit(23)"])

        with patch("deeptutor.modules.catalog.installed_distributions", return_value=scenario):
            result = run_update_worker(store_root=store.root, parent_pid=123,
                wait_for_parent=lambda _: None, command_runner=runner, restart_launcher=restart)
        state = store.load()
        observed = {"specs": calls[0], "result": result, "status": state.status, "error": state.error}
        expected = {"deeptutor==1.7.2", *(name + "==1.7.2" for name in scenario)}
        observed["modules_pass"] = set(calls[0]) == expected
        observed["failure_pass"] = result == 1 and state.status == "failed" and "23" in (state.error or "")
        return observed


results = {"installed": run(["deeptutor-server", "deeptutor-web"]), "core_only": run([])}
print(json.dumps(results, sort_keys=True))
if not all(value["modules_pass"] and value["failure_pass"] for value in results.values()):
    sys.exit(1)
