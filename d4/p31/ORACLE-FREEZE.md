# P31 evaluator-only updater oracle

Frozen before execution. Run the same `oracle.py` once on PR base
`f7aed0744c36c5afef16a4261c31ebee1208cac2` and branch head
`56073ebb759714a68ac53b857fc1ed98d849a1d4`. Use the same Python environment,
synthetic 1.7.1 to 1.7.2 installed server/web inventory, a recording runner that
never executes pip, and a real isolated child exiting 23. The independently
reported issue asks that installed functionality stay compatible with core and
that a known restart failure be recorded as failed, not indefinitely restarting.
The probe checks requested target distribution specs and the observable worker
status, not a real package installation or successful application restart.

Core-only is a negative inventory control: do not add unrelated feature packages.
Both scenarios require a failed status when the restart child exits 23. An
environment/import/setup failure is non-verdict, not a product failure. The
1.6.x migration is outside this frozen subset. Do not edit the probe after an
unfavorable result. The oracle and its output are evaluator-only.
