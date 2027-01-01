#!/bin/bash
# Bots play a game in the simulator and watch every ad they get, on an iPhone and an iPad at the same time: scripts/ad-bot.sh <game> [minutes]
# STARS=1: they start where a new record is close and an ad is due, so Apple's question for stars and an ad come at the same time.
# DEVICES='name:model', one per line: other simulators than these two. GitHub does that on the newest iOS (.github/workflows/bots.yml).
# Only Unity's test ads. Bots on real ads are fraud: Unity's Invalid Activity Policy names them, and it costs the account.
# Before: npm run build. Afterwards: build/ad-bot/<device>.log (the game), <device>.finger.log (who closed the ads), <device>/*.jpg (pictures)
cd "$(dirname "$0")/.." || exit 1; g=$1 seconds=$(( ${2:-10} * 60 )) out=$PWD/build/ad-bot app=com.unity3d.levelPlayDemo
[ -f "store/$g/listing.json" ] || { sed -n 2,4p "$0"; exit 1; }
rm -rf "$out"; mkdir -p "$out"; trap 'trap - TERM; kill 0' INT TERM # stopped: nothing plays on by itself
finger() { cp scripts/ad-bot/{AdBot.swift,project.yml} "$out" && cd "$out" && xcodegen -q && xcodebuild build-for-testing -project "$out/AdBot.xcodeproj" -scheme AdBot -destination 'generic/platform=iOS Simulator' -derivedDataPath "$out/dd" ARCHS=arm64 CODE_SIGNING_ALLOWED=NO > "$out/build.log" 2>&1 || { grep -E "error:" "$out/build.log" | sort -u | head; return 1; }; }
(finger) || exit 1
seed=""; [ -n "$STARS" ] && seed="{\"$g.games\":9,\"$g.best.main\":1,\"ads\":{\"games\":9,\"at\":1,\"played\":999}}"
PA_BOT=1 scripts/sim.sh "$g" "$seed" || exit 1
run=$(ls "$out"/dd/Build/Products/*.xctestrun)
device() { # one device: what it is called here, and its number
  mkdir -p "$out/$1"; xcrun simctl bootstatus "$2" -b > /dev/null; scripts/ad-bot/quiet.sh "$2"; xcrun simctl uninstall "$2" $app 2> /dev/null; xcrun simctl install "$2" "build/sim/$g.app" || return 1
  TEST_RUNNER_SECONDS=$seconds TEST_RUNNER_SHOTS="$out/$1" xcodebuild test-without-building -xctestrun "$run" -destination "id=$2" -resultBundlePath "$out/$1.xcresult" > "$out/$1.finger.log" 2>&1 & local finger=$!
  for _ in $(seq 300); do grep -q "FINGER: ready" "$out/$1.finger.log" && break; kill -0 $finger 2> /dev/null || break; sleep 1; done
  xcrun simctl launch --console-pty "$2" $app > "$out/$1.log" 2>&1 & local game=$!
  for _ in $(seq 90); do grep -q "bot: starts" "$out/$1.log" && break; sleep 1; done # a finger that comes too early starts the game anew, and its log is lost
  touch "$out/$1/started"; wait $finger
  xcrun simctl terminate "$2" $app 2> /dev/null; wait $game 2> /dev/null
  # what iOS told the game itself: the question came and was gone before the first ad was asked for (the bot looks too rarely to see a short gap)
  if [ -n "$STARS" ] && ! grep -q "GameCenter askForReview" "$out/$1.log"; then echo "bot: the game never asked for stars, so this run says nothing about the question" >> "$out/$1.log"
  elif [ -n "$STARS" ]; then awk '/GameCenter askForReview/ { asked = 1 } asked && /"covered":true/ { came = 1 } came && /"covered":false/ { gone = 1; exit } asked && /Ads show/ { exit } END { exit !gone }' "$out/$1.log" || echo "bot: WRONG: the game didn't wait until Apple's question for stars was gone" >> "$out/$1.log"; fi
}
number() { xcrun simctl list devices available | grep -E "^ +$1 \(" | tail -1 | grep -oE '[0-9A-F-]{36}'; }
devices=${DEVICES:-$'iphone:iPhone 17 Pro\nipad:iPad Air 11-inch \\(M3\\)'}
while IFS=: read -r name model; do device "$name" "$(number "$model")" < /dev/null & done <<< "$devices"; wait
for d in $(cut -d: -f1 <<< "$devices"); do
  echo "== $d"; grep -oE "bot: .*" "$out/$d.log" | grep -vE "^bot: so far" ; grep -oE "bot: so far.*" "$out/$d.log" | tail -1; grep -E "ad failed|not started" "$out/$d.log" | sort | uniq -c | head -5; grep -oE "FINGER: (done|the ad led|Apple|WRONG).*" "$out/$d.finger.log" | sort | uniq -c
done
! grep -qE "(bot|FINGER): WRONG" "$out"/*.log
