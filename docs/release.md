# Putting a game in the App Store

`.github/ship.env` says which game and what to do. Pushing a change to it starts `.github/workflows/ship.yml`. From a Mac, `scripts/ship/go.sh <game> <0|1|dry> "<steps>" "<note>"` does that, waits, and shows what Apple said. `scripts/ship/look.sh` shows the state of all five games and changes nothing: it repeats the newest run with `STEPS=overview`, so leave `ship.env` like that at the end of a release. GitHub repeats a run for 30 days only. The store script comes from Orbit; every step but `unlock` and the ones for events and purchases has run for these games.

The ads: `docs/ads.md`. Every click in App Store Connect, step by step: `docs/setup-admob-apple.md` (its parts about AdMob are history, see the note at its top).

## Once for all games (Roni)
1. The secrets `ASC_KEY_ID`, `ASC_ISSUER_ID` and `ASC_KEY_P8` in this repo (Settings, Secrets and variables, Actions). The same three as for Orbit.
2. An account at Unity for the ads.
3. A website with `app-ads.txt`, and its address as `"marketing"` in every `store/<game>/listing.json`, before the first release. Ad networks pay less or nothing without it. How the site is built and put online: "The website" below.

## Once per game
1. `GAME=<game>`, `UPLOAD=0`, `STEPS=register`: the bundle ID `com.ronikriger.<game>` with Game Center.
2. Roni, in App Store Connect: New App with that bundle ID and the name from `store/<game>/listing.json`; privacy answers (below), published; under Pricing and Availability no Mac version. The rest comes from `STEPS=contact` (review contact, copied from Orbit) and `STEPS=setup` (category, content rights, free, the same countries as Loop the Sheep).
3. The game at LevelPlay and at Unity Ads, with two ad units: "A new game" in `docs/ads.md`. Claude can do that once Roni is signed in. The three ids go into `apps.json`:
   `"ads": { "key": "…", "interstitial": "…", "rewarded": "…" }`

4. Apple wants every age rating question answered. Copy the 13 `"NONE"` lines from `store/loopsheep/listing.json` only after checking what that game shows.

## Every release
1. Raise `version` and `build` in `apps.json` and in `store/<game>/listing.json`. After the first version, add `whatsNew`.
2. `npm run build && node scripts/icons.mjs && node scripts/store-shots.mjs`, and look at the pictures.
3. The bots: `people.mjs`, `phone.mjs`, `crowd.mjs` (see `CLAUDE.md`). Then `UPLOAD=dry`, `STEPS=check`. Good when "Check the signed app" is green.
4. `UPLOAD=1`, `STEPS=listing leaderboards attach` (the first time also `setup` and `testflight`). Look at the page in App Store Connect, and play the build on a real iPhone.
5. A new game: put it on the website too (`site/pages/index.html`, with its App Store link and `app-id` for the banner in Safari), every store page links there.
6. `UPLOAD=0`, `STEPS=submit`. It goes live by itself after Apple's yes.

A better build while the old one still waits for review: raise `build`, `UPLOAD=1` with `STEPS=check`, then `UPLOAD=0` with `STEPS=withdraw listing leaderboards attach check`, look at the page, then `STEPS=submit`. It goes to the end of the queue. `withdraw` does nothing when Apple is already looking at it, or when the new build isn't ready.

From April 2027 Apple takes only builds made with Xcode 27 (iOS 27 SDK); until then upload warning 90725 is harmless.

The first plan was one game a week, so that whatever Apple finds in one is repaired in the next. On December 26, 2026 Roni decided that Apple should be the bottleneck: Dangle and Gum Panic went in together, the last two follow after Apple's first answer on them.

## What is where
The table at the top of `CLAUDE.md`. On December 27, 2026 Apple said yes to Loop the Sheep 2.0 after 14 hours, over the holidays, and on December 29 to 2.0.2 after 15.
Going from 2.0 (TestFlight) to 1.0 (App Store) and back on the same phone loses nothing: best score, rank, coins and album stay (tried on December 26, 2026).

## The website
https://pocket-arcade-games.web.app has a start page, the browser version of Loop the Sheep at `/sheep/`, facts and pictures at `/press/`, and `app-ads.txt`, which must stay at the root as it is.
- `site/pages/` are the pages, `site/public/` goes online as it is. `node scripts/site.mjs` puts everything together in `dist/site`. The pictures come from `node scripts/site-pictures.mjs` (after `npm run build`); it needs Playwright, and what it makes is in the repo.
- Check, then put online: `npm test && node scripts/site.mjs && node scripts/web.mjs`, look at `shots/web-*.png`, then `cd dist && npx firebase-tools deploy --only hosting`. A repaired page reaches everybody within ten minutes, a new picture within a day.
- A link such as `/sheep/?d=11&s=1240` opens the run of day 11 (day 1 is December 20, 2026) with a score to beat. App and browser must deal the same days: `tests/web-page.test.mjs` compares with the version in the App Store. Whoever changes `deal`, `day` or `start` in `src/games/loopsheep.js` gives people with the old and the new version different runs, and breaks older links.
- `src/web.js` is what the browser version has of its own: no ads, no reminder, no rankings. In the EU and in mainland China, by the clock's time zone, it shows no way to the App Store. If the game comes to more countries, change `NOT_THERE` there and the sentences in `site/pages/`.

## What App Review asks about a new app
On December 24, 2026 Apple answered Loop the Sheep with Guideline 2.1, "Information Needed - New App Submission". No mistake was named; they want to know more before they look. So every new game brings this along from the start:
1. **A screen recording from a real iPhone with the newest iOS.** Apple's words: "must begin with launching the app and show the typical user flow". So it begins on the Home Screen with a tap on the icon. No music while recording: it is in the sound and shows at the top (`-an` takes the sound out). Only Roni can make it, through TestFlight: `STEPS=testflight` makes the group; if Apple refuses the tester there (it did for Loop the Sheep), add the account holder by hand under TestFlight, Our own phones. Look through the video for anything private, and say in the text only what can be seen in it. It shows a private phone, so it never goes into this repo. Under 10 MB it still looks sharp: `ffmpeg`, 590 pixels wide, 30 pictures a second, x265 in two passes at 385 kbit/s, `-tag:v hvc1`. Attach it in App Store Connect under App Review Information; Apple lets that be edited at any time, also while a game waits for review, and the game keeps its place in the queue. On that page: first choose the file and wait until its name stands there, then change the notes and save. When a file arrives, the page throws away what isn't saved yet. `attach` can't do it for a waiting game, so change `reviewNotes` in `store/<game>/listing.json` the same way.
2. **The answers in writing:** purpose, audience, how to reach everything, outside services, regions, rights, purchases. They are the `reviewNotes` in `store/<game>/listing.json`, and `attach` sends them.

With both, Apple said yes to build 5 on December 26, 2026, two days later and over the holidays.

If Apple asks again: put the new build in with `UPLOAD=1`, `STEPS=attach`, answer in the message thread on the App Review page with the recording, then Update Review on the version's page, and only then Resubmit to App Review becomes active. `STEPS=submit` would take the submission back and start a new one without the thread.

## Privacy answers
We collect nothing ourselves; Unity's ad software does. The list below puts together Unity's two pages for Apple's questions, [LevelPlay](https://docs.unity.com/en-us/grow/levelplay/sdk/ios/apple-privacy-questionnaire) and [Unity Ads](https://docs.unity.com/en-us/grow/ads/privacy/apple-privacy-survey), and the privacy files inside the kits (`PrivacyInfo.xcprivacy`), read on December 28, 2026. Used for tracking: **No** everywhere. Unity's pages say yes for Device ID, but only for apps that ask for the permission to track, and the games never do. After an update of the kits, or with a new network, compare again.

Published like this for all five games on December 28, 2026. Apple's API can't do it: it takes App Store Connect, the game, App Privacy, with Roni signed in and Roni's yes. Afterwards read "See Details" on that page: each type may only be in one of the two lists. Device ID was in both at first, because Apple counts a purpose added to a linked type as not linked until the answer is chosen anew (first No, then Yes).

| Apple's name | What for | Linked to the person |
|---|---|---|
| Coarse Location | third-party advertising, analytics | yes |
| User ID (Unity's own number) | app functionality | yes |
| Device ID | third-party advertising, analytics, app functionality | yes |
| Product Interaction | third-party advertising, analytics | yes |
| Advertising Data | third-party advertising, analytics | yes |
| Other Usage Data | third-party advertising, analytics | yes |
| Performance Data | third-party advertising, analytics, app functionality | yes |
| Other Diagnostic Data | analytics, app functionality | no |
| Other Data Types (language, model, screen size, kind of connection) | third-party advertising, analytics, app functionality | yes |

Unity also names Purchase History; the games sell nothing, so there is none.

Still there from AdMob, and to be taken out once nobody has a version with AdMob any more (Loop the Sheep up to 2.0.1, Dangle and Gum Panic 1.0): Crash Data (analytics, not linked), the purpose "Developer's Advertising or Marketing" at six types, and third-party advertising at Other Diagnostic Data.

## Ideas for an update
- Vietnam asks for a licence for games (App Store Connect, App Compliance). Without one Apple may take a game off the store there.
- Help goes through GitHub issues, which needs an account there. An email address of its own would be easier for players.
