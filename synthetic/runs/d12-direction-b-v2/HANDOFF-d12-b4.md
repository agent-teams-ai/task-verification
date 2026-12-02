# D12-B4 — Discord-ready handoff for Iliya

**Status: `D12_B4_COMPLETE — VALID_V2_COMPARISON_MEASURED`**
**Interpretation: no measured accuracy gain from checks.**

What happened: V1 AFTER was invalid only because the frozen renderer printed
`package.json#scripts.test` and never the admitted check id `ordinary-checks`.
The model cited what it could see; the validator correctly rejected it. I fixed
that in a separately frozen V2 harness (`synthetic/runs/d12-direction-b-v2/`)
without touching any V1 artifact, re-ran one BEFORE and one AFTER through the
existing bounded proxy and local Sub2API `gpt-6.1-terra`.

- Both V2 arms: **validator valid**, **3/3 correct** vs the independent oracle
  (R1 satisfied, R2 satisfied, R3 violated). AFTER cites `ordinary-checks` on
  R1/R2 — the contract repair works live.
- BEFORE was already 3/3 correct without checks. Accuracy delta **0**. This is
  **protocol correctness, not a product improvement**.
- Tokens BEFORE 4,565/661 in/out (14.3 s); AFTER 5,564/953 (18.3 s). Nominal
  USD 0.0207 total against a USD 0.15 ceiling; Sub2API gives no USD price.
- Native check citation live remains **unmeasured**: the pre-registered native
  run hit a launcher 1-request cap on its second call, so all requirements are
  `unassessed`, zero findings. No retry. B3's safety rule is intact and
  deterministically verified; native control/incomplete/missing-source B3
  results untouched.
- Engineering: 12/12 new contract tests, 14/14 V1 evidence, 20/20 proxy audit,
  19/19 freeze hashes; Go build/vet/gofmt pass, owned files ≤400 lines, race
  passes with the local mingw cgo toolchain; four source-search tests are
  blocked by host git 2.35.3 (`git grep --max-count`), unrelated to this change.
  Secret scan 0 hits. **No hosted CI** (no research PR).
- Exact SHAs: OCR `cdc8ca923f1bb54c00de25c45b951daf8a5b880f`; research B3
  checkpoint `1c41fd860d7bc4bf4fb9a0ce66f7f9c808cfa12f` plus independent
  verification `2ca9d5f7c0f4a160f2a57d76853a61d6300cded0`; D12-B4
  implementation commit `2a2d01bf15a0abcf0ebfb4cb9977d7c4b8f54e8d`.
- PR #15 remains Draft at `f504f018`, unmerged. No deployment, no second
  engine, no Sub2API product integration, no OpenRouter fallback.

**Recommendation (Iliya, option 3):** retain the B3 safety rule as a
research-only correction inside the existing adaptive investigator — a check
corroborates an independently observed behaviour and never settles satisfaction
alone — but **defer adopting the full evidence representation** until
independent cases show it changes a decision. One case selected with prior
knowledge of the defect cannot establish value or reliability. Full report:
`synthetic/runs/d12-direction-b-v2/REPORT-d12-b4.md`.
