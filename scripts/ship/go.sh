#!/bin/bash
# One step at Apple from a Mac, and what Apple said: scripts/ship/go.sh <game> <0|1|dry> "<steps>" "<note>"
# Changes .github/ship.env, pushes it and waits for the run (an upload takes 10 to 20 minutes). The steps: docs/release.md
# Only looks: scripts/ship/go.sh loopsheep 0 overview "at rest, only looks at all five games" (leave it like this at the end; look.sh repeats that run)
cd "$(dirname "$0")/../.." || exit 1
[ $# = 4 ] || { sed -n 2,4p "$0"; exit 1; }
[ -z "$(git status --short)" ] || { echo "Save these changes first:"; git status --short; exit 1; }
day=$(LC_ALL=C date '+%B %-d, %Y')
sed -i "" -e "s/^GAME=.*/GAME=$1/" -e "s/^UPLOAD=.*/UPLOAD=$2/" -e "s/^STEPS=.*/STEPS=$3/" -e "s|^# [A-Z][a-z]* [0-9]*, 20[0-9]*: .*|# $day: $4|" .github/ship.env
git commit -qam "Ship: $4" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" || { echo "Nothing has changed, so nothing would start. Take another note."; exit 1; }
git -c credential.helper= -c credential.helper='!gh auth git-credential' push -q 2>&1 | grep -v remote # with the login of the GitHub program
run=""; for _ in $(seq 20); do run=$(gh run list -w Ship -c "$(git rev-parse HEAD)" -L 1 --json databaseId --jq '.[0].databaseId // empty' 2>/dev/null); [ -n "$run" ] && break; sleep 3; done
[ -n "$run" ] || { echo "GitHub shows no run. Is the internet there? Look with: gh run list -w Ship"; exit 1; }
echo "run $run: $1, upload $2, $3"
until [ "$(gh run view "$run" --json status --jq .status 2>/dev/null)" = completed ]; do sleep 15; done
how=$(gh run view "$run" --json conclusion --jq .conclusion)
gh run view "$run" --log 2>/dev/null | grep -E "	(Run steps|Check the signed app|Upload)	" | sed 's/^[^Z]*Z//' | grep -E "attached|refused|taken back|Nothing|waiting for Apple|pictures|UPLOAD SUCCEEDED|^ ?version [0-9]|^ ?build [0-9]+ [A-Z]|^ ?submission|^ ?nomination|[Ee]rror:|SystemExit" | cut -c1-400 | tail -24
echo "$1: $how, $(date +%H:%M)"; [ "$how" = success ]
