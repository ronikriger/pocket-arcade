#!/bin/bash
# Fetches Unity's ad kits before Xcode does: scripts/kits.sh
# Xcode gets them from raw.githubusercontent.com without signing in, and GitHub often refuses that ("429"), above all on its own rented Macs.
# Signed in it always works. They go where Xcode looks first, and it still compares every kit with the checksum of its package.
cd "$(dirname "$0")/.." || exit 1
cache="$HOME/Library/Caches/org.swift.swiftpm/artifacts"; mkdir -p "$cache"
token=${GH_TOKEN:-$(gh auth token 2>/dev/null)}
for url in $(sed -n 's/^kit: //p' native/ads/kits.txt); do
  file="$cache/$(echo -n "$url" | tr -c 'A-Za-z0-9' '_')"; [ -s "$file" ] && continue
  IFS=/ read -r _ _ _ owner repo ref path <<< "$url"
  curl -sSfL --retry 4 --retry-delay 3 -m 120 -H "Authorization: Bearer $token" -H "Accept: application/vnd.github.raw+json" -o "$file.part" "https://api.github.com/repos/$owner/$repo/contents/$path?ref=$ref" && mv "$file.part" "$file" && echo "fetched ${url##*/}" || { rm -f "$file.part"; echo "could not fetch $url, Xcode will try it itself"; }
done
