# D4-P4 — reader value, evidence presentation and cost reconciliation

Status: **`D4_P4_1_AWAITING_READER_RESPONSES`** — the P4 package is ready and was verified again
(`D4_P4_READER_PACKETS_READY`); no reader response exists yet, so nothing is scored. See §11.

This phase did not run inference. It turns the frozen P3 comparison into a study the owner
can actually answer, corrects the one presentation defect P3 found, and reconciles what the
programme has spent. No provider call was made, no reservation was opened, and the frozen
v6 outputs were not edited or regenerated.

| | |
| --- | --- |
| Frozen evidence | `d4/p3/runs/live-v6/` at research commit `69a34ce8b13bb30ab339cbc684ec9302d4f411c4`; six hashes in `d4/p3/runs/live-v6/freeze.sha256` |
| P3 report | [`d4-p3-live-comparison.md`](d4-p3-live-comparison.md) (result of record, unchanged except commit references) |
| OCR at P3 | `b7b11802c5b963d51bdd3b06306ac4979eadbf4d` (Draft PR #15) |
| OCR presentation fix | `5ca4fa044b44d0f2ae1f4f6a4d61a11493a73a06` (added to PR #15, unmerged) |
| Model under test in P3 | `z-ai/glm-5.3`, reasoning effort `medium`; both report types used it |
| Spend, measured batch | USD 0.13884584 reported by the provider |
| Spend, whole programme | USD 0.870055478 of the key's USD 10.00 |
| Unresolved liability | none |
| Owner responses collected | **none yet** — this is the stopping point |

## 1. What is now available

**Reader material** (safe to read in any order; the packets are meant to be read in file-name
order):

| Material | Path |
| --- | --- |
| Six packets | [`d4-p4/packets/`](d4-p4/packets/) — `01`…`06` |
| Reading instructions | [`d4-p4/reader/how-to-review.md`](d4-p4/reader/how-to-review.md) |
| Response template | [`d4-p4/reader/response-template.md`](d4-p4/reader/response-template.md) |
| Raw output appendix | [`d4-p4/appendix/raw-output-index.md`](d4-p4/appendix/raw-output-index.md) |

**Evaluator material** (not part of the reader package):

| Material | Path |
| --- | --- |
| Frozen scoring rubric | [`d4-p4/evaluator/rubric.md`](d4-p4/evaluator/rubric.md) |
| Presentation order and label mapping | [`d4-p4/evaluator/presentation-order.md`](d4-p4/evaluator/presentation-order.md) |
| Answer-leakage and integrity checks | this document §4 and `d4/p4/tests/p4.test.mjs` |
| Freeze of the reader material | [`d4-p4/freeze.sha256`](d4-p4/freeze.sha256) |

Packets are generated from the frozen results by `d4/p4/render-packets.mjs`; nothing in them
is typed by hand, so no packet can carry a fact the run did not produce. `d4/p4/freeze.mjs`
hashes the packets, the template, the rubric and the appendix index, and the check suite
fails if any of them changes afterwards.

## 2. How the packets are built, and what they deliberately omit

- **Requirements packets** carry the owner task verbatim, the accepted base contract, the
  candidate identity, the native one-line decision, every requirement with the status the
  run derived, the violated and unresolved clauses named under their parent, the accepted
  findings with `path:start-end`, side and revision, the coverage counters, and the action
  the verdict supports.
- **Review packets** carry the same owner task and contract, the same candidate identity, the
  native comments with their locations, classification and code, the run's own note that its
  second round hit the request allowance, and an explicit statement that the report type
  states no requirement-level status or completion verdict. Nothing was converted into the
  requirements schema.
- Neither family contains the oracle, an expected verdict, a candidate role, a planted-defect
  label, a previous score, the model name, or the study's own vocabulary. The appendix is the
  only place the underlying run files are named, and it is meant to be opened after the six
  packets are read.
- Two native texts were not shown to the reader, and both omissions are disclosed in the
  packet or here:
  - S3's `R6` reason named the obligation as evaluator-supplied provenance. That is study
    design, not decision material, so the phrase was removed and the rest of the native
    reasoning kept word for word.
  - The S2 review comment's stored `suggestion_code` ends with a block of unrelated
    characters — a wallet address, Chinese prose and script markup. The packet shows the
    review content, states that the block was omitted, and the untouched raw file stays in
    the appendix. See §6.

## 3. Order, labels and blinding

The three scenarios are shown as **Candidate A, B, C**; the mapping is only in the evaluator
record. Presentation order is fixed and recorded:

| Candidate | Order shown |
| --- | --- |
| A | requirements investigation → code review |
| B | code review → requirements investigation |
| C | requirements investigation → code review |

With three candidates an exact counterbalance is impossible: two pairs see the investigation
first, one sees the review first. That imbalance is recorded rather than hidden, and no
candidate-level aggregate is computed from three pairs.

**This study is probably not genuinely blinded.** The owner wrote the task text the fixture is
built from, and the scenario family (quota rollover) is his. If he recognises a candidate, the
packets do not tell him which one contains a planted defect, but recognition is possible and
is asked about explicitly in the template. Agreement with the known intent will then be
reported as recognition, not as evidence that the report was decisive.

## 4. Answer-leakage and integrity checks

`node --test d4/p4/tests/p4.test.mjs` (11 checks, all passing) enforces:

- the six raw outputs still match `d4/p3/runs/live-v6/freeze.sha256`, and those are exactly the
  six documents the batch manifest claims;
- one base commit and one owner-task digest across all six runs, and each result's head agrees
  with its receipt;
- every one of the 19 requirements findings cites one of the 13 authorized files, with a valid
  line range, claim kind, observation id and evidence hash, and is listed under its own
  requirement, run and candidate;
- no run exceeded its request envelope, every run settled, and the batch ledger has no
  unresolved or overrun amount;
- no packet contains a scenario id (`S1`…`S3`), the oracle, an expected verdict, an injected
  defect label, a candidate role, an evaluator term, a phase id, the model or provider name,
  or grading vocabulary;
- requirements packets reproduce every native status and every citation, and relabel exactly
  the claims that need it (one, in Candidate B);
- review packets keep every native comment and add no requirement status;
- the template asks for six responses with all seven fields each;
- no file in the package contains a provider key or bearer token.

## 5. Cost and provenance audit

The P3 report stated that provider-reported cost exceeds the frozen list price. That is
correct, and it is now reconciled exactly from retained records — no paid request was made to
do it, and no historical figure was rewritten.

**Rates.** The freeze priced `z-ai/glm-5.3` at USD 0.0699 per million input tokens, the same
for cached input, and USD 1.40 per million output tokens, from `GET /api/v1/models`. The
provider's per-request `cost_details` decompose each charge into an upstream input cost and an
upstream output cost that sum exactly to `usage.cost`, and those effective rates are not the
list rates.

**What each figure is:**

| Quantity | USD | What it means |
| --- | --- | --- |
| Reserved maximum liability (frozen) | 2.96014465 | worst case at the list rates: 85 requests, R 16 × 8,192 output, O 12 × 16,384, one probe |
| Charge at the frozen list rates, measured batch | 0.06700443 | the ledger's own computation from reported tokens |
| Provider-reported charge, measured batch | 0.13884584 | sum of `usage.cost` over the 63 admitted requests |
| Superseded v2 batch | 0.21447265 | 24 admitted requests, refused final submissions |
| Offline smoke against the scripted upstream | 0.01270272 | no provider contact; recorded cost is the scripted figure |
| Superseded v3 batch | 0.26799000 | 13 admitted requests, stopped on body size |
| Superseded v4 batch | 0.05317703 | 41 admitted requests, unparsed tool calls |
| Superseded v5 batch | 0.18119404 | 82 admitted requests, unparsed tool calls |
| Sum of every retained proxy ledger | 0.86838228 | v2, smoke, v3, v4, v5, v6 |
| Four single-request probes | 0.00167321 | gpt-5.2, gpt-5.1, codex-mini, glm-5.3 |
| **Account usage, `GET /api/v1/key`** | **0.870055478** | authoritative, non-billable read |
| Residual unattributed | 0.000000012 | rounding; no unexplained spend |

So: **USD 0.870055478 is fully attributed.** USD 0.86838228 of it is in retained proxy
ledgers, USD 0.00167321 in the probe records, and the remainder is float rounding. Nothing is
unresolved, and no reservation is open.

**Why the batch cost 2.07× the list computation.** The ratio is not a constant multiple of
list price: per admitted request, provider-reported cost divided by the same tokens at the
frozen rates ranges from 0.987 to 9.736, median 2.016; per run it ranges from 0.99 (R-S2) to
2.63 (O-S3). Every ledger record has `observedProvider: null`, so the upstream provider that
actually served each request is not recorded, and its price list cannot be recovered from the
evidence. The honest statement is: the frozen list rate is not the bill, the variance is
per-request, and the evidence does not identify the upstream that set it.

**Reservation adequacy — a limitation worth keeping.** The largest single charge was USD
0.0200246 (R-S3, request 5: 13,026 input and 5,060 output tokens), 67% of an R run's USD
0.02983293 per-request reservation. But that request used 5% of its 262,720-token input
ceiling; at the same effective rate, a request that used the full ceiling would bill about USD
0.30 — ten times the per-request reservation. The byte cap and the request cap bounded the work
as designed; the **dollar reservation, priced at list, does not bound what the provider
charges.** The frozen envelope stays as executed. Add to that the provider side: the key itself
carries `limit: 10`, so an account-level spending limit was a second, independently enforced
safeguard for the whole programme — not the proxy reservation.

So the reservation is **not** a demonstrated hard monetary guarantee under arbitrary provider
pricing, and must not be described as one. Provider-reported charges are preserved in the
ledgers, historical account totals reconcile, and the exact upstream price basis remains
unidentified wherever `observedProvider` is absent. If a later paid experiment becomes
necessary, correcting the reservation assumption is a prerequisite: price it from the observed
maximum effective rate (roughly 3× list), cap tokens rather than dollars, or obtain an
independently enforceable provider-side ceiling. No ledger value is changed and no paid request
was made to investigate this.

## 6. Evidence presentation correction (OCR `5ca4fa0`)

**What P3 observed.** R-S2 contains a parent-level finding on `R1` that reads *"Rollover happens
without operator action: the Sweeper periodically re-arms every expired window…"* — a
satisfaction claim — while the derived status of `R1` is `confirmed_violation`, because clause
`R1.1` (the startup sweep) was removed.

**What it actually is.** Three separate facts, only one of which was wrong to a reader:

1. The finding is an **intentionally retained historical record**. `RequirementStatus.assess`
   accumulates findings and keeps each claim's polarity; a result may legitimately hold a
   satisfaction and a violation on the same obligation. It was not deleted and must not be.
2. The **derived parent status is authoritative and was already correct** in the frozen output:
   `finalizeStatuses` gives a mandatory child's violation precedence over the parent's own
   evidence. There was no semantic bug to reproduce.
3. What was missing was an **owner-facing projection**. `result.json` showed the status and a
   pointer to a positive claim with no label, and the command printed only counts. A reader
   could take the parent claim as the parent verdict.

**What was done.** A derived view, not a second result engine: `internal/requirementstask/ownerview.go`
projects an existing `Result` without recomputing any status, and `ocr requirements` prints it.
It shows the authoritative status per requirement, names the violated and unresolved clauses
under their parent, marks a satisfaction claim that cannot decide its requirement (violated, or
finally unproven) as retained history with a one-clause reason, and keeps optional and ambiguous
rows qualified rather than promoted. The stored `Result`, the findings and every artifact are
unchanged.

**Verification.** `go build ./...`, `go vet`, `gofmt`, `go test ./internal/requirementstask/`
and `./cmd/opencodereview/` pass under `golang:1.26.11`, including a `-race` pass over the new
view, the parent/child aggregation tests and the P2b fixture E2E tests. A throwaway harness then
decoded the **frozen R-S2 `result.json`** through `Result` and rendered it: the parent line reads
`R1 confirmed_violation`, `violated clause: R1.1`, the parent claim appears as *superseded …
not the verdict*, and `R5`/`R6` remain unresolved. The harness was removed after the check and
is not committed; the six frozen outputs were not touched.

## 7. Evidence integrity

- **Hashes.** Six of six match `freeze.sha256`; the same six are what the manifest lists.
- **Identity.** One base revision (`edca0d5…`), one owner-task digest (`8adefdda…`), three
  distinct candidate heads that agree with their receipts.
- **Citations.** 19 findings, all within the 13 authorized files, each with side, revision,
  observation id and evidence hash; the per-finding observation binding is what makes the
  citation checkable rather than plausible.
- **The guard fired live.** R-S3's rejected list contains
  `cited evidence is not an observation of this run: unknown observation "obs-25ff3dec467d9e9c"`.
  The model then resubmitted with in-run evidence. Preserved as-is.
- **No evaluator-only disclosure.** Every run reports 13/13 authorized files, 0 refusals, and
  `narrower_than_repository: false`; the evaluator-supplied obligation appears as
  `insufficient_evidence` with a reason stating that its source is outside the repository.
- **Ordinary OCR output quality.** O-S2's stored comment carries an appended block of unrelated
  text (wallet address, Chinese prose, script markup) inside `suggestion_code`. Its hash matches,
  so this is the model's own output, not tampering. It is an observation about the ordinary path
  and a reminder that review output is untrusted text; the packet redacts it and says so.
- **Credential.** No key, header or token appears in any artifact; the check suite enforces this.

## 8. What this phase does not establish

- Anything about reader value. No response exists yet, so no aggregate, no preference and no
  "less effort" claim is made. The rubric is frozen precisely so it cannot drift once real
  answers arrive.
- Blinding. The owner is likely to recognise the fixture family; the study asks him and will
  report recognition rather than treat it as signal.
- Generalization. Three candidates, one model, one reasoning effort, one fixture family.
- That ordinary review is finished at 12 requests: it used its full allowance in all three
  runs, and a larger allowance might produce more comments — including more speculative ones.
- That the model-independent behaviour holds; the gpt-5.x configuration was refused on body
  size before its quality could be measured.
- Anything about the Next-family SDK suite, which remains unrunnable outside CI.

## 9. Follow-up priority (nothing executed)

1. **The owner's responses** to the six packets. This is the only evidence that can answer the
   adoption question; no model run can substitute for it.
2. **Cases where ordinary review fails** — ambiguous intent, obligations spanning two
   components, a defect visible only in an unchanged file. S3 was the closest and ordinary
   review still found it, so this needs a harder fixture, not another run over these three.
3. **Model independence** — one `openai/gpt-5.x` run at roughly a 128 KiB body cap. Optional
   card, not started: scope one candidate pair (the cross-component case and the clean
   control), a 128 KiB cap, 8 requests, and a reservation priced at the observed maximum
   effective rate. At the rates this programme actually paid, that is roughly USD 1–3 rather
   than the USD 1–2 the list price implied. Run it only if the adoption decision turns on
   "method or model", and only as a new frozen configuration with its own finite reservation.

## 10. What is needed from the owner

Read `d4-p4/packets/01` … `06` in order, fill in `reader/response-template.md` one packet at a
time, and return the file. Nothing else is needed, and no further paid inference is planned.
The moment the returned file exists it is hashed, and only then is it compared with the known
intent of each candidate under the frozen rubric.

## 11. P4.1 verification — no reader response yet

Re-checked on 2026-11-29 against research `871f9cc` and OCR `5ca4fa0`:

- Six packets exist, and each cites its own appendix entry; all six cited hashes equal the
  hash of the frozen file itself. The appendix is numbered `01`–`06` once each.
- All eleven package checks and all thirty-seven P3 checks pass; the six raw outputs still match
  `d4/p3/runs/live-v6/freeze.sha256` and were not touched.
- Packet identity and order are stable: every packet, the rubric, the template and the appendix
  index still match `d4-p4/freeze.sha256`, which was written before any response existed.
- No executable markup, wallet address or instruction-like text appears in any packet. The
  ordinary-review contamination stays untrusted data: the sanitiser removed only a 257-character
  tail of unrelated text (wallet address, Chinese prose, script markup) from one
  `suggestion_code`, kept the rest of the code and the review claim verbatim, and left the raw
  file unchanged. The original claim is preserved in `d4/p3/runs/live-v6/O-S2/review.json` and in
  the appendix link.
- **No reader response exists.** The template is unfilled, there is no response file in
  `docs/experiments/d4-p4/reader/` or anywhere else in the research or OCR tree, and no owner
  comment on PR #15 carries template content. Maintainer engineering approvals are not treated
  as reader-study responses.

Consequently no scoring was performed, no oracle comparison was run against reader answers, and
no adoption recommendation is made. The reader-value assessment stops at this boundary.
