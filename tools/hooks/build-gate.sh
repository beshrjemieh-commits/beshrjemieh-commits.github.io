#!/usr/bin/env bash
# Build gate: PreToolUse hook for Write|Edit|MultiEdit|NotebookEdit, and Bash ("bash" arg).
# Blocks writing app files (*.html, *.js, *.css, *.webmanifest outside tests/, vendor/,
# supabase/, fonts/, backup*/, tools/, .claude/) unless BRIEF.md at the repo root has
# Goal, Output, Limits and Done when, and is either newer than 7 days or names the
# current version (CACHE "wallet-vNNN" in sw.js).
# Exit 0 = allow, exit 2 = block (the message on stderr goes back to Claude).
set -uo pipefail
input=$(cat)
here=$(cd "$(dirname "$0")" && pwd)
root="${CLAUDE_PROJECT_DIR:-$(cd "$here/../.." && pwd)}"
if [ "${1:-}" = bash ]; then
  cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null)
  cwd=$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null)
  for path in $(python3 -I "$here/build-gate-targets.py" "$cmd" 2>/dev/null | sort -u); do
    case "$path" in /*) ;; *) path="${cwd:-$PWD}/$path" ;; esac
    jq -nc --arg f "$path" '{tool_input:{file_path:$f}}' | "$0" || exit 2
  done
  exit 0
fi
fp=$(printf '%s' "$input" | jq -r '.tool_input.file_path // .tool_input.notebook_path // .tool_input.path // empty' 2>/dev/null)
[ -z "$fp" ] && exit 0
case "$fp" in "$root"/*) rel="${fp#"$root"/}" ;; /*) exit 0 ;; *) rel="$fp" ;; esac
case "$rel" in tests/*|vendor/*|supabase/*|fonts/*|backup*|tools/*|.claude/*) exit 0 ;; esac
case "$rel" in *.html|*.js|*.css|*.webmanifest) ;; *) exit 0 ;; esac
brief="$root/BRIEF.md"
block() { echo "BUILD GATE: blocked writing $rel. $1 Update BRIEF.md (Goal, Output, Limits, Done when) for this release first, then build." >&2; exit 2; }
[ -f "$brief" ] || block "There is no BRIEF.md."
missing=""
for k in "Goal" "Output" "Limits" "Done when"; do
  grep -qiE "^[#*[:space:]-]*${k}[*[:space:]]*:" "$brief" || missing="$missing $k;"
done
[ -n "$missing" ] && block "BRIEF.md is missing:$missing"
bt=$(git -C "$root" log -1 --format=%ct -- "$brief" 2>/dev/null); [ -z "$bt" ] && bt=$(date +%s); age_days=$(( ($(date +%s) - bt) / 86400 ))
[ "$age_days" -lt 7 ] && exit 0
ver=$(grep -oE 'wallet-v[0-9]+' "$root/sw.js" 2>/dev/null | head -1 | sed 's/wallet-//')
[ -n "$ver" ] && grep -qiF "$ver" "$brief" && exit 0
block "BRIEF.md is $age_days days old and does not name the current version${ver:+ ($ver)}."
