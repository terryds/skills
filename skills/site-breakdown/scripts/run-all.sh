#!/bin/bash
# Run all stage prompts detached, in two lanes, then notify.
# Usage: run-all.sh <site_dir> "<chain ids space-separated>" "<independent ids>" [notify command...]
# Example (from the skill dir):
#   setsid nohup scripts/run-all.sh ~/my-breakdown "textures renderer look" "plan audio" bin/notify --channel 123 >/dev/null 2>&1 </dev/null &
# The notify command (optional) receives the summary text as its last argument.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; SITE="$(cd "$1" && pwd)"; A="$2"; B="$3"; shift 3
python3 -I "$HERE/runner.py" "$SITE" $A > "$SITE/laneA.log" 2>&1 &
[ -n "$B" ] && python3 -I "$HERE/runner.py" "$SITE" $B > "$SITE/laneB.log" 2>&1 &
wait
SUM=$(cat "$SITE"/lane*.log 2>/dev/null | grep -E ' (done|failed)$' | sed 's/ done/ ✅/; s/ failed/ ⚠️/' | tr '\n' ' ')
echo "$SUM" > "$SITE/run-summary.txt"
[ $# -gt 0 ] && "$@" "All stage outputs finished: $SUM"
exit 0
