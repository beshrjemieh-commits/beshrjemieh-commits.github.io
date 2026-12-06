#!/usr/bin/env bash
# Version check: a release commit must raise sw.js CACHE "wallet-vNNN" above origin/main's.
# Why: two sessions once fixed the same bug and their version numbers collided.
# Use:
#   Claude hook (PreToolUse, Bash):  bash tools/hooks/version-check.sh claude   (reads the tool call on stdin)
#   git pre-commit:                  bash tools/hooks/version-check.sh
# A "release commit" = staged changes to app files (anything except tests/, tools/, supabase/, *.md, .claude/, .github/).
# Exit 0 = allow, exit 2 (Claude) / 1 (git) = block.
set -uo pipefail
mode="${1:-git}"
fail=1; [ "$mode" = claude ] && fail=2

if [ "$mode" = claude ]; then
  cmd=$(jq -r '.tool_input.command // empty' 2>/dev/null)
  printf '%s' "$cmd" | grep -qE '(^|[;&|[:space:]])git([[:space:]]+-C[[:space:]]+[^[:space:]]+)?[[:space:]]+commit\b' || exit 0
  dir=$(printf '%s' "$cmd" | grep -oE 'git[[:space:]]+-C[[:space:]]+[^[:space:]]+' | head -1 | awk '{print $3}')
  [ -z "$dir" ] && dir="${CLAUDE_PROJECT_DIR:-$PWD}"
  cd "$dir" 2>/dev/null || exit 0
  # only this repo
  [ -f sw.js ] && git remote get-url origin 2>/dev/null | grep -q 'beshrjemieh-commits.github.io' || exit 0
fi

staged=$(git diff --cached --name-only 2>/dev/null)
# with "commit -a"/"-am" nothing may be staged yet: count tracked changes too
[ "$mode" = claude ] && printf '%s' "${cmd:-}" | grep -qE 'commit[^;&|]*[[:space:]]-[a-zA-Z]*a' && staged="$staged
$(git diff --name-only 2>/dev/null)"
app=$(printf '%s\n' "$staged" | grep -vE '^(tests|tools|supabase|\.claude|\.github)/|\.md$|^$' || true)
[ -z "$app" ] && exit 0

num() { grep -oE 'wallet-v[0-9]+' | head -1 | grep -oE '[0-9]+$'; }
git fetch -q --depth=1 origin main 2>/dev/null
main=$(git show origin/main:sw.js 2>/dev/null | num)
if [ -n "$(printf '%s\n' "$staged" | grep -x sw.js)" ] || [ "$mode" = git ]; then
  mine=$(git show :sw.js 2>/dev/null | num)
else
  mine=$(num < sw.js)
fi
[ "$mode" = claude ] && printf '%s' "${cmd:-}" | grep -qE 'commit[^;&|]*[[:space:]]-[a-zA-Z]*a' && mine=$(num < sw.js)

if [ -z "$main" ]; then echo "VERSION CHECK: could not read origin/main sw.js (offline?). Fetch main, then commit again." >&2; exit $fail; fi
if [ -z "$mine" ] || [ "$mine" -le "$main" ]; then
  echo "VERSION CHECK: blocked. App files changed but sw.js CACHE is wallet-v${mine:-?}; main is wallet-v$main. Set CACHE to wallet-v$((main+1)) or higher (check open PRs too), then commit." >&2
  exit $fail
fi
exit 0
