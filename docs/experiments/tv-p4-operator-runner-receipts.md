# TV-P4 — Operator-bound runner and evidence receipts

**Status: `TV_P4_COMPLETE — OPERATOR_RUNNER_AND_RECEIPTS_OFFLINE_QUALIFIED`.**
A small research-local Node runner now composes TV-P3's Operator authority preflight
with the existing native OCR CLI. It does not implement requirements investigation,
semantic adjudication, plan approval, a service, database, provider integration or
CI gate. OCR remains the only Requirements engine. The runner is qualified only for
an explicitly trusted local Operator/process boundary and deterministic offline mode.

## Trust and invocation boundary

Trusted: deliberate Operator selection of authority artifact/repository/base/head/
scope; the runner code and OCR executable; local Git object database; controlled
process/environment and private artifact directory. Untrusted: Agent plans,
completion claims, flags, JSON, test prose, self-approval, output paths and candidate
strings. The runner uses argument arrays, full immutable Git commits, a generated
mode-0600 staging task and unique staging/output directory. It rejects existing or
unsafe output paths, writes a receipt only after preflight and subprocess completion,
and atomically renames the staging directory on success. No retry, fallback or live
provider route exists. It does not defend against a malicious Operator or an Agent
with privilege to change the trusted executable, Git objects, authority files,
process environment or filesystem. That is an operational assumption, not an
identity proof.

Plan input is rejected. There is no fallback from a plan-bearing request to an
approved owner-only claim. Agent Teams owner/plan approval remains unauthenticated;
D4 semantic research remains paused.

## Receipt contract

`tv.operator-receipt/v1` retains: run ID, `tv.operator-invocation/v1` binding,
execution mode and sanitized arguments, tool start/end time, exit/signal/timeout
status, stdout/stderr, native OCR result and findings, and SHA-256 for every retained
artifact. Inputs and OCR result are checked against binding task/candidate/scope
identities. `verify-receipt.mjs <bundle>` refuses missing manifests/files, hash
tampering, substituted invocation, missing completed result, result head mismatch or
requirement identity mismatch. A manifest verifies internal integrity only; it does
not authenticate an arbitrary caller. Private owner data, credentials and raw model
traces must remain in the Operator-controlled bundle directory or another protected
store; safe public reporting must be a distinct sanitized summary with new hashes.

## Tests and fresh offline receipt

- `node --test synthetic/tools/authority-preflight/operator.test.mjs`: 4/4 pass:
  real temporary Git commits, candidate/repository/scope rejection, owner mutation,
  plan/self-approval rejection and invocation substitution.
- `node --test synthetic/tools/authority-preflight/preflight.test.mjs`: 6/6 pass.
- `node --test synthetic/tools/authority-preflight/runner.test.mjs`: 2/2 pass:
  verified bundle and tamper detection; unsafe output rejection and exit-7
  subprocess preservation. The runner captures timeout state but no timeout or
  interruption control was executed; OS privilege separation and symlink races
  beyond staging/output checks are not claimed.
- `node d4/corpus/validate.mjs`: unchanged 7 qualified cases.

Fresh real offline receipt bundle (private local path, not committed):
`C:/Users/Adak/AppData/Local/Temp/opencode/tv-p4-real/bundle`, verified after OCR.
OCR source was `f504f018ab842dc919ae3091650d4a924dc6f84c`; Go `1.26.11`; temporary
Git base `cdb5a4a485cd9ee483559cd4f3622e1e900cba2a`, head
`ac0ecd8ae7c1e5b895df45f3eb17d12c9f068f00`; scope `service.txt`; task R1 exact
owner text "The service must use the new value." The actual runner invoked OCR with
`--offline-fake`, `--max-requests 4` and generated `input/task.json`; it completed
exit 0, 3/4 requests, one authorized read, one typed `supported_satisfaction` finding
and a head-bound citation. Receipt manifest listed seven retained artifacts and
`verify-receipt.mjs` passed. The fake provider scripted satisfaction; this proves
binding and receipt plumbing, not semantic accuracy, a trusted external owner,
partial/budget behavior, real provider cost, or plan approval.

The initial post-run verifier invocation used the OCR workdir and could not locate
this research script. OCR had already completed and its retained bundle was then
verified from the research worktree without rerunning OCR. This is a command-path
error, not a second result or a product failure.

## Manual use and next gate

1. Operator prepares an exact owner-only artifact and trusted authority JSON.
2. Operator pins a local repository/base/head and selects minimal scope.
3. Operator invokes the runner in a protected local environment.
4. Operator runs the receipt verifier and reviews typed verified/violated/
   insufficient/unassessed states before any completion decision.
5. Operator preserves private raw bundle and publishes only a separately sanitized
   summary when safe.

No genuine upcoming task was selected: no authenticated owner task/scope source is
available. A future advisory pilot requires authentic criteria, explicit Operator
authorization, frozen candidate/scope and evaluation before completion; fair baseline
CI/tests/completion report, named reader, current model/price/quota/enforceable
budget verification and provider authorization. No live inference is authorized.

Smallest next operational step: use this manual runner once an Operator has an actual
qualifying task, or integrate a final launch-time candidate/scope recheck into a
future local wrapper. Do not add a service, approval platform, automatic repair,
P21/P23 treatment, merge or deployment.
