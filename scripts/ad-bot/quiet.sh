#!/bin/bash
# Turns the sound off in the simulators that are running: scripts/ad-bot/quiet.sh [id], without an id in all of them.
# They play through whatever Roni has on, headphones too. A simulator forgets its volume at every start, so this comes right after the start and before the app.
for id in ${1:-$(xcrun simctl list devices booted | grep -oE '[0-9A-F-]{36}')}; do
  settings=~/Library/Developer/CoreSimulator/Devices/$id/data/var/run/simulatoraudio/audiosettings.plist # from 0 to 100, the volume keys change it here, too
  plutil -replace sim_volume -integer 0 "$settings" 2> /dev/null && [ "$(plutil -extract sim_volume raw "$settings")" = 0 ] && echo "$id is silent" || echo "$id: the volume cannot be set, so it may be heard"
done
