# Putting a game in the App Store

`.github/ship.env` says which game and what to do. Pushing a change to it starts `.github/workflows/ship.yml`. The store script comes from Orbit; every step but `unlock` and the ones for events and purchases has run for these games.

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
4. `UPLOAD=1`, `STEPS=listing leaderboards attach` (the first time also `setup` and `testflight`). Look at the page in App Store Connect, and play the build on a real iPhone.
5. A new game: put it on the website too (`site/public/`, with its App Store link and `app-id` for the banner in Safari), every store page links there.
6. `UPLOAD=0`, `STEPS=submit`. It goes live by itself after Apple's yes.

A better build while the old one still waits for review: raise `build`, `UPLOAD=1` with `STEPS=check`, then `UPLOAD=0` with `STEPS=withdraw listing leaderboards attach check`, look at the page, then `STEPS=submit`. It goes to the end of the queue. `withdraw` does nothing when Apple is already looking at it, or when the new build isn't ready.

From April 2027 Apple takes only builds made with Xcode 27 (iOS 27 SDK); until then upload warning 90725 is harmless.

The first plan was one game a week, so that whatever Apple finds in one is repaired in the next. On December 26, 2026 Roni decided that Apple should be the bottleneck: Dangle and Gum Panic went in together, the last two follow after Apple's first answer on them.

## Loop the Sheep 2.0
Went to App Review on December 26, 2026 (build 7), and goes live by itself after Apple's yes. Loop the Sheep 1.0 stays in the store until then. If something is wrong with 2.0: `STEPS=withdraw` needs a newer build first, so raise `build`, `UPLOAD=1`, `STEPS=check`, then `UPLOAD=0`, `STEPS=withdraw listing leaderboards attach check submit`.
Once it is out: bring `launch/loopsheep` up to `v2/sheep`, and put the new pictures on the website (`site/public/`).
Going from 2.0 (TestFlight) to 1.0 (App Store) and back on the same phone loses nothing: best score, rank, coins and album stay (tried on December 26, 2026).

## What App Review asks about a new app
On December 24, 2026 Apple answered Loop the Sheep with Guideline 2.1, "Information Needed - New App Submission". No mistake was named; they want to know more before they look. So every new game brings this along from the start:
1. **A screen recording from a real iPhone with the newest iOS.** Apple's words: "must begin with launching the app and show the typical user flow". So it begins on the Home Screen with a tap on the icon. No music while recording: it is in the sound and shows at the top (`-an` takes the sound out). Only Roni can make it, through TestFlight: `STEPS=testflight` makes the group; if Apple refuses the tester there (it did for Loop the Sheep), add the account holder by hand under TestFlight, Our own phones. Look through the video for anything private, and say in the text only what can be seen in it. It shows a private phone, so it never goes into this repo. Under 10 MB it still looks sharp: `ffmpeg`, 590 pixels wide, 30 pictures a second, x265 in two passes at 385 kbit/s, `-tag:v hvc1`. Attach it in App Store Connect under App Review Information; Apple lets that be edited at any time, also while a game waits for review, and the game keeps its place in the queue. On that page: first choose the file and wait until its name stands there, then change the notes and save. When a file arrives, the page throws away what isn't saved yet. `attach` can't do it for a waiting game, so change `reviewNotes` in `store/<game>/listing.json` the same way.
2. **The answers in writing:** purpose, audience, how to reach everything, outside services, regions, rights, purchases. They are the `reviewNotes` in `store/<game>/listing.json`, and `attach` sends them.

With both, Apple said yes to build 5 on December 26, 2026, two days later and over the holidays.

If Apple asks again: put the new build in with `UPLOAD=1`, `STEPS=attach`, answer in the message thread on the App Review page with the recording, then Update Review on the version's page, and only then Resubmit to App Review becomes active. `STEPS=submit` would take the submission back and start a new one without the thread.

## After Google has verified the AdMob account
Google's server doesn't hand out our European consent form yet, although it is published for all five games (seen on December 24, 2026; most likely because the account isn't verified). Ask again: `PA_EEA=own PA_TESTADS=1 node scripts/ios.mjs loopsheep`, build, start in the simulator. "Pocket Arcade" has to ask for consent. If it doesn't, people in the UK, Switzerland, Norway and Iceland see few or no ads. `PA_EEA=1` shows Google's demo form instead, to look at how the game behaves with one.

## Privacy answers
We collect nothing ourselves; AdMob does. Compare with Google's current list for the Mobile Ads SDK before answering. For Third-Party Advertising and Analytics, not used for tracking: coarse location, device ID, product interaction, advertising data, crash data, performance data, other diagnostic data. Which are linked to the person: `docs/setup-admob-apple.md`, E4.

## Ideas for an update
- Vietnam asks for a licence for games (App Store Connect, App Compliance). Without one Apple may take a game off the store there.
- Help goes through GitHub issues, which needs an account there. An email address of its own would be easier for players.
