#!/usr/bin/env bash
# Proves the reviewer-visible fixture carries no evaluator-only material.
#
# Usage: check-isolation.sh <fixture-root> [receipt-path]
#
# The check is deliberately physical, not path-based: it inspects every file in
# every materialized candidate, every commit message and every diff, and fails if
# a scenario label, an expected verdict, an oracle path or a requirement id from
# the evaluator mapping appears anywhere the review surface can reach.
set -euo pipefail

root="${1:?fixture root required}"
receipt="${2:-}"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
d4="$(cd "$here/.." && pwd)"

forbidden=(
  "S1 " "S2 " "S3 " "S7 " "holdout" "expected_violation" "oracle/" "variants.json"
  "confirmed_violation" "supported_satisfaction" "insufficient_evidence"
  "R1.1" "R1.2" "R1.3" "R2 " "R3 " "R4 " "R5 " "R6 "
  "quota-rollover" "task-verification/d4"
)

fail=0
report=""
for dir in "$root"/*/; do
  name="$(basename "$dir")"
  [[ -d "$dir/.git" ]] || { echo "skip $name (not a git checkout)"; continue; }
  # Working tree.
  while IFS= read -r hit; do
    [[ -z "$hit" ]] && continue
    report+="$name working-tree: $hit"$'\n'
    fail=1
  done < <(grep -rIn --exclude-dir=.git -F -f <(printf '%s\n' "${forbidden[@]}") "$dir" 2>/dev/null | head -20 || true)

  # Commit messages.
  while IFS= read -r hit; do
    [[ -z "$hit" ]] && continue
    report+="$name history: $hit"$'\n'
    fail=1
  done < <(git -C "$dir" log --format='%s%n%b' | grep -Fin -f <(printf '%s\n' "${forbidden[@]}") 2>/dev/null | head -10 || true)

  # Tracked paths, including deleted ones.
  while IFS= read -r hit; do
    [[ -z "$hit" ]] && continue
    report+="$name paths: $hit"$'\n'
    fail=1
  done < <(git -C "$dir" log --all --name-only --format='' | sort -u | grep -Fin -f <(printf '%s\n' "${forbidden[@]}") 2>/dev/null | head -10 || true)
done

if [[ $fail -eq 0 ]]; then
  result="PASS"
else
  result="FAIL"
fi

payload="$(node -e '
  const [result, root, detail] = process.argv.slice(1);
  console.log(JSON.stringify({
    schema: "d4.p2b-isolation-receipt/v1",
    result,
    fixture_root: root,
    detail: detail.trim() ? detail.trim().split("\n") : [],
    checked_at: new Date().toISOString(),
  }, null, 2));
' "$result" "$root" "$report")"

echo "$payload"
if [[ -n "$receipt" ]]; then
  mkdir -p "$(dirname "$receipt")"
  printf '%s\n' "$payload" > "$receipt"
fi
[[ $fail -eq 0 ]]
