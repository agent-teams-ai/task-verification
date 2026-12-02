# Blocked attempt — retained path mapping

The frozen `command.json` records the original output paths:

- `--out` → `d4/p21/runs/quota-s1/before/requirements`
- `--record-tool-trace` → `d4/p21/runs/quota-s1/before/private-tool-trace.jsonl`

The provider returned HTTP 503 before account selection, so the batch halted. The
run directory was preserved under
`d4/p21/blocked/provider-unavailable-quota-s1-before/` instead of the original
`runs/` location. The command file was **not** rewritten; this note is the
immutable path mapping:

| Frozen command path | Retained path |
|---|---|
| `d4/p21/runs/quota-s1/before/requirements/` | `d4/p21/blocked/provider-unavailable-quota-s1-before/requirements/` |
| `d4/p21/runs/quota-s1/before/private-tool-trace.jsonl` | `d4/p21/blocked/provider-unavailable-quota-s1-before/private-tool-trace.jsonl` (empty; no tool call) |

The native CLI recorded HTTP 402 `proxy_halted` from the local proxy; the proxy's
upstream gateway response was HTTP 503. Neither is a semantic verdict.
