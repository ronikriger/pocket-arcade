#!/bin/bash
# Builds one game for the iPhone simulator, with Google's test ads: scripts/sim.sh <game> ['{"coins":300}']   The app: build/sim/<game>.app
cd "$(dirname "$0")/.." || exit 1; here=$PWD out=$PWD/build/sim g=$1; mkdir -p "$out"
PA_TESTADS=1 PA_SEED="$2" npx -y node@24 scripts/ios.mjs "$g" > "$out/$g.log" 2>&1 || { tail -5 "$out/$g.log"; exit 1; }
cd "build/$g/ios/App" && xcodebuild build -project App.xcodeproj -scheme App -configuration Debug -destination 'generic/platform=iOS Simulator' -derivedDataPath "$out/dd" ARCHS=arm64 CODE_SIGNING_ALLOWED=NO COMPILER_INDEX_STORE_ENABLE=NO >> "$out/$g.log" 2>&1 || { grep -E "error:|FAILED" "$out/$g.log" | sort -u | head; exit 1; }
rm -rf "$out/$g.app"; cp -R "$out/dd/Build/Products/Debug-iphonesimulator/App.app" "$out/$g.app"; echo "$out/$g.app"
