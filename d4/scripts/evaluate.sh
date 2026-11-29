#!/usr/bin/env bash
# Reproducible D4-P2b evaluation.
#
# Usage: OCR_REPO=/path/to/open-code-review d4/scripts/evaluate.sh [work-dir]
#
# Steps, all model-free:
#   1. materialize the frozen fixture history (base + four candidates)
#   2. check that no evaluator material is visible in any candidate
#   3. run the black-box oracle over each candidate and record receipts
#   4. run the OCR end-to-end cases over the same candidates
#   5. compare the verifier's per-requirement verdicts with the oracle truth
#
# No network, no provider, no credential. The comparison happens outside the
# reviewing model's reach: step 4 never sees the truth file.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
d4="$(cd "$here/.." && pwd)"
repo_root="$(cd "$d4/.." && pwd)"
ocr="${OCR_REPO:?set OCR_REPO to the open-code-review checkout that carries P2b}"
work="${1:-$(mktemp -d)}"
fixtures="$work/fixtures"
results="$work/results"
receipts="$d4/receipts"
mkdir -p "$fixtures" "$results" "$receipts"

echo "== 1. materialize fixture history =="
for variant in S1 S2 S3 S7; do
  "$d4/tools/materialize.sh" "$fixtures/$variant" "$variant"
done

echo "== 2. evaluator isolation =="
"$d4/tools/check-isolation.sh" "$fixtures" "$receipts/isolation.json"

echo "== 3. independent oracle =="
(cd "$d4/oracle" && go build -o "$work/oracle" .)
for variant in S1 S2 S3 S7; do
  # The candidate identity is read from the frozen manifest. HEAD~1 is not the
  # base of a multi-commit candidate, and a receipt that describes the wrong
  # base cannot qualify anything.
  ident="$(node -e '
    const r = require(process.argv[1]);
    const v = r.variants[process.argv[2]];
    if (!v) { console.error("unknown variant " + process.argv[2]); process.exit(2); }
    console.log(v.base + " " + v.head);
  ' "$d4/candidates/match.json" "$variant")"
  base="${ident%% *}"
  head="${ident##* }"
  "$work/oracle" -repo "$fixtures/$variant" -variant "$variant" -base "$base" -head "$head" -out "$receipts/$variant.json"
  node -e '
    const fs = require("fs");
    const path = process.argv[1];
    const receipt = JSON.parse(fs.readFileSync(path, "utf8"));
    receipt.repository = "fixtures/" + receipt.variant;
    fs.writeFileSync(path, JSON.stringify(receipt, null, 2) + "\n");
  ' "$receipts/$variant.json"
done

echo "== 4. OCR end-to-end over the same candidates =="
(
  cd "$ocr"
  REQUIREMENTS_FIXTURE_ROOT="$fixtures" \
  REQUIREMENTS_FIXTURE_MANIFEST="$d4/candidates/match.json" \
  REQUIREMENTS_FIXTURE_TASK="$d4/tasks/quota-rollover.json" \
  REQUIREMENTS_E2E_OUT="$results" \
  REQUIREMENTS_QUALIFICATION="1" \
  go test -count=1 -run 'TestP2B' ./internal/requirementstask/
)

echo "== 5. compare with the frozen truth =="
node "$d4/scripts/compare-results.mjs" "$results" "$receipts" \
  "$d4/oracle/variants.json" "$d4/candidates/match.json" "$receipts/evaluate.json"

echo "== 6. the gate must fail closed =="
node "$d4/scripts/check-fail-closed.mjs" \
  "$d4/oracle/variants.json" "$d4/candidates/match.json" \
  "$d4/scripts/compare-results.mjs" "$work/fail-closed"

echo "== 7. justified uncertainty must be accepted, not smoothed over =="
node "$d4/scripts/check-uncertainty.mjs" "$d4/scripts/compare-results.mjs" "$work/uncertainty"

echo "done; receipts in $receipts"
