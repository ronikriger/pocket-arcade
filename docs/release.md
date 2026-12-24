# Putting a game in the App Store

`.github/ship.env` says which game and what to do. Pushing a change to it starts `.github/workflows/ship.yml`. The store script comes from Orbit; `register` and `leaderboards` are new here and haven't met Apple yet, so read their log the first time.

Every click in AdMob and App Store Connect, step by step: `docs/setup-admob-apple.md`.

## Once for all games (Roni)
1. The secrets `ASC_KEY_ID`, `ASC_ISSUER_ID` and `ASC_KEY_P8` in this repo (Settings, Secrets and variables, Actions). The same three as for Orbit.
2. An AdMob account.
3. A website with `app-ads.txt`, and its address as `"marketing"` in every `store/<game>/listing.json`, before the first release. AdMob limits ads without it. The site is in `site/`; from there: `npx firebase-tools deploy --only hosting`.

## Once per game
1. `GAME=<game>`, `UPLOAD=0`, `STEPS=register`: the bundle ID `com.ronikriger.<game>` with Game Center.
2. Roni, in App Store Connect: New App with that bundle ID and the name from `store/<game>/listing.json`; privacy answers (below), published; under Pricing and Availability no Mac version. The rest comes from `STEPS=contact` (review contact, copied from Orbit) and `STEPS=setup` (category, content rights, free, the same countries as Loop the Sheep).
3. Roni, in AdMob: an iOS app with one interstitial and one rewarded ad unit, and the European consent message under Privacy & messaging. The three ids go into `apps.json`:
   `"ads": { "app": "ca-app-pub-…~…", "interstitial": "ca-app-pub-…/…", "rewarded": "ca-app-pub-…/…" }`

4. Apple wants every age rating question answered. Copy the 13 `"NONE"` lines from `store/loopsheep/listing.json` only after checking what that game shows.

## Every release
1. Raise `version` and `build` in `apps.json` and in `store/<game>/listing.json`. After the first version, add `whatsNew`.
2. `npm run build && node scripts/icons.mjs && node scripts/store-shots.mjs`, and look at the pictures.
3. `UPLOAD=dry`, `STEPS=check`. Good when "Check the signed app" is green.
4. `UPLOAD=1`, `STEPS=listing leaderboards attach` (the first time also `setup`). Look at the page in App Store Connect.
5. `UPLOAD=0`, `STEPS=submit`. It goes live by itself after Apple's yes.

Release the games one at a time, a few days apart. Several alike from one account in one day look like spam to Apple (guideline 4.3).

## Privacy answers
We collect nothing ourselves; AdMob does. Compare with Google's current list for the Mobile Ads SDK before answering. For Third-Party Advertising and Analytics, not used for tracking: coarse location, device ID, product interaction, advertising data, crash data, performance data, other diagnostic data. Which are linked to the person: `docs/setup-admob-apple.md`, E4.
