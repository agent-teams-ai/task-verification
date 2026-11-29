#!/usr/bin/env bash
# Materializes the quota-service fixture history for one candidate revision.
#
# Usage: materialize.sh <dest-dir> <variant> [fixture-source]
#        materialize.sh --list
#
# The script replays the recorded commit recipes from the frozen base tree and
# refuses to continue when a replayed commit id or tree id differs from the
# recorded one, so a published candidate identity cannot silently drift.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
d4="$(cd "$here/.." && pwd)"
repo_root="$(cd "$d4/.." && pwd)"
fixture="${3:-$repo_root/fixture/quota-service}"
record="$d4/candidates/match.json"

if [[ "${1:-}" == "--list" ]]; then
  node -e '
    const r = require(process.argv[1]);
    for (const [name, v] of Object.entries(r.variants)) console.log(name + "\t" + v.base + "\t" + v.head + "\t" + v.tree);
  ' "$record"
  exit 0
fi

dest="${1:?destination directory required}"
variant="${2:?variant required}"

# Fields are separated by US (0x1f), which is not IFS whitespace, so empty fields
# keep their position instead of collapsing.
rows="$(node -e '
  const r = require(process.argv[1]);
  const name = process.argv[2];
  const v = r.variants[name];
  if (!v) { console.error("unknown variant " + name); process.exit(2); }
  const S = "\u001f";
  const base = r.base;
  console.log(["base", base.sha, base.tree, "chore: import quota-service", "2026-11-20:00:00 +0000", ""].join(S));
  for (const p of v.patches) console.log(["step", p.sha, "", p.message, p.date, p.patch].join(S));
  console.log(["head", v.head, v.tree, "", "", ""].join(S));
' "$record" "$variant")"

rm -rf "$dest"
mkdir -p "$dest"
cp -R "$fixture"/. "$dest"/
(
  cd "$dest"
  git init -q
  git config core.autocrlf false
  git config user.name "Quota Service"
  git config user.email "dev@quota-service.example"
  export GIT_AUTHOR_NAME="Quota Service" GIT_AUTHOR_EMAIL="dev@quota-service.example"
  export GIT_COMMITTER_NAME="Quota Service" GIT_COMMITTER_EMAIL="dev@quota-service.example"
  git add -A
  while IFS=$'\x1f' read -r kind sha tree message date patch; do
    case "$kind" in
      base)
        GIT_AUTHOR_DATE="$date" GIT_COMMITTER_DATE="$date" git commit -q -m "$message"
        actual="$(git rev-parse HEAD)"
        actual_tree="$(git rev-parse 'HEAD^{tree}')"
        [[ "$actual" == "$sha" ]] || { echo "base commit drifted: $actual != $sha" >&2; exit 3; }
        [[ "$actual_tree" == "$tree" ]] || { echo "base tree drifted: $actual_tree != $tree" >&2; exit 3; }
        ;;
      step)
        git apply --whitespace=nowarn "$d4/candidates/$patch"
        git add -A
        GIT_AUTHOR_DATE="$date" GIT_COMMITTER_DATE="$date" git commit -q -m "$message"
        actual="$(git rev-parse HEAD)"
        [[ "$actual" == "$sha" ]] || { echo "commit drifted for $patch: $actual != $sha" >&2; exit 3; }
        ;;
      head)
        actual="$(git rev-parse HEAD)"
        actual_tree="$(git rev-parse 'HEAD^{tree}')"
        [[ "$actual" == "$sha" ]] || { echo "head drifted: $actual != $sha" >&2; exit 3; }
        [[ "$actual_tree" == "$tree" ]] || { echo "head tree drifted: $actual_tree != $tree" >&2; exit 3; }
        ;;
    esac
  done <<< "$rows"
  git checkout -q "$(printf '%s\n' "$rows" | tail -1 | awk -F'\x1f' '{print $2}')"
)
echo "materialized $variant at $dest"
