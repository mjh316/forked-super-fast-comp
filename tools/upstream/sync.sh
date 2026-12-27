#!/usr/bin/env bash
# Usage: tools/upstream/sync.sh [<commit>]: merges a version of upstream FTLC (default: the newest) into this branch.
# docs/upstream.md says how it works and what to do afterwards.
set -euo pipefail
url=https://github.com/rysana-os/ftlc.git
frozen="src/version.h checksums.txt"   # ours alone: the renamed copy never changes them
here=$(cd "$(dirname "$0")" && pwd); cd "$here/../.."
[ -z "$(git status --porcelain)" ] || { echo "sync: commit or stash your changes first" >&2; exit 2; }
git fetch --quiet --no-tags "$url" master
want=$(git rev-parse --verify --quiet "${1:-FETCH_HEAD}^{commit}") || { echo "sync: upstream has no commit $1" >&2; exit 2; }

# The renamed copy that this branch merged last, and the upstream commit it was made from.
last=$(git log -1 --format=%H --grep='^Upstream-Commit: ' HEAD)
[ -n "$last" ] || { echo "sync: no commit with an Upstream-Commit line in this branch's history" >&2; exit 2; }
from=$(git log -1 --format='%(trailers:key=Upstream-Commit,valueonly)' "$last" | head -1)
if git merge-base --is-ancestor "$want" "$from"; then echo "sync: $(git log -1 --format=%s "$want") is merged already"; exit 0; fi
git merge-base --is-ancestor "$from" "$want" || { echo "sync: upstream rewrote its history: ${from:0:7} is not in it" >&2; exit 1; }
echo "sync: upstream's new versions:"; git log --reverse --format='  %h %s' "$from..$want"

# The new version under our name, as a child of the last one: the merge then sees only what upstream changed.
tmp=$(mktemp -d); trap 'git worktree remove --force "$tmp/tree" 2> /dev/null || true; rm -rf "$tmp"' EXIT
git worktree add --quiet --detach "$tmp/tree" "$want"
python3 "$here/rename.py" "$tmp/tree" > "$tmp/log"
git -C "$tmp/tree" checkout --quiet "$last" -- $frozen
git -C "$tmp/tree" add -A
subject=$(git log -1 --format=%s "$want")
copy=$(git commit-tree "$(git -C "$tmp/tree" write-tree)" -p "$last" -p "$want" \
    -m "Upstream $subject, renamed" -m "Upstream-Commit: $want")
grep '^LENGTH' "$tmp/log" && echo "sync: ^ check these lengths: they may count the old name" || true

status=0
git -c merge.conflictStyle=diff3 merge --no-ff -m "Merge upstream $subject" "$copy" || status=$?
echo "sync: lines upstream added that name FTLC or its site (add a rule to rename.py, or edit them here):"
git diff "$last" "$copy" | grep -E '^\+[^+]' | grep -iE 'ftlc|rysana\.com' | grep -vE '__FTLC__|__has_ftlc_plugin' || echo "  none"
[ $status -eq 0 ] || echo "sync: resolve the conflicts, then git add and git commit"
echo "sync: next: tests/bootstrap.sh, tests/run.sh, tests/driver.sh, web/build.sh, tools/checksums.sh (docs/upstream.md)"
exit $status
