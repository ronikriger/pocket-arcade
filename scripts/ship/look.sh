#!/bin/bash
# What Apple says about all five games, in about a minute: scripts/ship/look.sh
# Changes and commits nothing: it repeats the newest run of Ship that only looked. GitHub allows that for 30 days after that run.
# Then a new one is needed: scripts/ship/go.sh loopsheep 0 overview "at rest, only looks at all five games"
cd "$(dirname "$0")/../.." || exit 1
ship() { gh run list -w Ship -L 40 --json databaseId,headSha,displayTitle,status --jq "$1"; }
for _ in $(seq 40); do busy=$(ship '[.[] | select(.status != "completed")] | length') || exit 1; [ "$busy" = 0 ] && break; sleep 15; done
[ "$busy" = 0 ] || { echo "A release is still running at GitHub. Look again later."; exit 1; } # two waiting runs would push each other out
read -r run sha <<< "$(ship '[.[] | select(.displayTitle == "Ship: at rest, only looks at all five games")][0] | "\(.databaseId) \(.headSha)"')"
does=$(git show "$sha:.github/ship.env" 2>/dev/null | grep -E '^(UPLOAD|STEPS)=' | tr '\n' ' ')
[ "$does" = "UPLOAD=0 STEPS=overview " ] || { echo "There is no run that only looks. Line 4 of this file says how to start one."; exit 1; }
next=$(($(gh run view "$run" --json attempt --jq .attempt) + 1))
gh run rerun "$run" || { echo "GitHub doesn't repeat run $run any more. Line 4 of this file says how to start a new one."; exit 1; }
for _ in $(seq 60); do [ "$(gh run view "$run" --json attempt,status --jq '"\(.attempt) \(.status)"' 2>/dev/null)" = "$next completed" ] && break; sleep 5; done
how=$(gh run view "$run" --attempt "$next" --json status,conclusion --jq '"\(.status) \(.conclusion)"')
gh run view "$run" --attempt "$next" --log 2>/dev/null | grep "	Run steps	" | sed 's/^[^Z]*Z *//' | grep -E "^(version|submission) |[Ee]rror:|SystemExit" | cut -c1-200
echo "looked at $(date '+%B %-d, %H:%M'), run $run: $how"; [ "$how" = "completed success" ]
