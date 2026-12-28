# Pocket Arcade

Loop the Sheep, Cuddle Pile, Gum Panic, Dangle and Clean Cut: small one-finger games for iPhone, each its own app, paid for by ads. What counts is people who come back, not downloads.

## Where everything stands
Evening of December 28, 2026. Update this with every release.

| Game (Apple's number) | People have | Waits for Apple's review | Ready |
|---|---|---|---|
| Loop the Sheep (6851389749) | [2.0.1, build 9](https://apps.apple.com/app/id6851389749), since December 28 | | 2.0.2, build 10: the first with ads that work |
| Dangle (6851418035) | nothing yet | 1.0, build 4, since December 26 | 1.0.1, build 7 |
| Gum Panic (6851417726) | nothing yet | 1.0, build 5, since December 26 | 1.0.1, build 7 |
| Cuddle Pile (6851417794) | nothing yet | not submitted; build 4 is on its page | 1.0, build 5 |
| Clean Cut (6851418098) | nothing yet | not submitted; build 4 is on its page | 1.0, build 5 |

- What is submitted goes live by itself after Apple's yes. All five: free, 147 countries (not the EU, not mainland China), no Mac version, privacy answers published.
- **Ads come from Unity LevelPlay since December 28, 2026 (`docs/ads.md`).** Google's AdMob declined the account on December 27. All older builds ask AdMob, get nothing and earn nothing: Loop the Sheep up to 2.0.1, Dangle and Gum Panic 1.0 and build 6, build 4 of the other two. **Never submit one of those again:** the notes for Apple and the privacy text already speak of LevelPlay. The versions under "Ready" have it.
- The ready versions also have the pause button, second chances that last, a gentler moon in Dangle, and room on small screens and in iPad windows. Loop the Sheep has a Japanese store page, because 2027 is the Year of the Sheep there from January 1. Nobody who speaks Japanese has read it yet.
- One branch: `v2/sheep`. `launch/loopsheep` is 1.0, which nobody gets any more: leave it alone. The privacy text that the games and the store link to is `PRIVACY.md` on the default branch `claude/magical-keller-vn2wlq`: after a change put it there, too.
- The US search finds "loop the sheep" in first place, "lasso game" in fifth (December 27). New games take a day or two to appear in every country's search.

## What comes next
1. Loop the Sheep 2.0.2 to Apple, once the privacy answers in App Store Connect name what Unity's ad software collects (the list is in `docs/release.md`). They are public and in Roni's name: publish them with Roni's yes.
2. Apple says yes to Dangle or Gum Panic: submit its 1.0.1 (build 7) at once (`scripts/ship/go.sh dangle 0 "listing leaderboards attach submit check" "…"`), put its App Store link on the website (`site/`) and into LevelPlay. Then submit Cuddle Pile and Clean Cut (build 5). Each needs a recording from Roni's iPhone first that begins with the tap on the icon.
3. Apple says no: read the message together with Roni, repair it in all five games, and send the ready version instead of the old one. The recordings of Dangle and Gum Panic begin inside the game, and the notes say so. If Apple asks for the launch, Roni records again.
4. The first ads: look at LevelPlay's reports a day after 2.0.2 is out. Before the first payout Roni enters the bank account and tax details at Unity. Once a game has players, add more networks that bid (`docs/ads.md`).
5. AdMob: Roni may press "Resubmit" there, never open a second account. If Google says yes one day, it joins LevelPlay as one more network. The task in the Claude app that looks twice a day still asks for AdMob; its text is Roni's to change.
6. The website still shows pictures of Loop the Sheep 1.0.
7. **Parked:** the plan for players who come back. Roni likes it, but said on December 27, 2026: "just pin that for now". Don't start it without a word from Roni. It is a private page, only Roni can open it: https://claude.ai/artifact/BNz5YRdS4c3h3gPTF7NQdu. In short: version 2.1 with reasons to return (daily run first, a better reminder, a protected streak, weekend sheep, rounds that wait), a result line that friends can play in the browser, browser game sites, suggestion to Apple's editors by January 8, festival version 2.2 at Apple by January 19, event card in the App Store from January 23, Lunar New Year on February 6, choice of the winning game in the week of February 8.
8. Roni would also like campaigns or bots that advertise. Fine: paid campaigns that we set up and adjust (Roni adds the payment method and the budget, and only once ads in the games pay), and posts that go out by schedule on Roni's own channels, with Roni's yes for each batch. Never: fake accounts, comments or messages by bots, bought downloads or ratings. That costs the developer account, and with it all games and Orbit.

## How Roni wants it
- Decide without asking, and go fast: Apple should be the bottleneck, not we. Stop only for sign-ins, terms, money, and what can't be undone. All five games may be submitted without asking again, each once it is really finished. Spend money only when Roni says so.
- As little work for Roni as possible. If something needs Roni, say exactly what and how many minutes.
- The name stays "Loop the Sheep: Lasso Game". For one day 2.0 was called BaaLoop, and Roni liked the old name much better: never rename without asking. Only the label under the icon is shorter, "Loop Sheep" (`label` in `apps.json`).
- What waits at Apple stays there. Repairs go in as an update right after the yes, unless the waiting version is broken. Loop the Sheep 2.0.1 was the one exception: it was swapped for the pause button after an hour.
- Keys (`*.p8`, `.env`) stay out of chat, logs and commits. This repo is public: everything pushed can be read by anyone, also by Apple. No personal notes, addresses or recordings from a private phone in here.

## Promises to players
- No ad in the first five rounds, never in the middle of a round, at most one per three rounds and per two minutes (`adDue` in `src/kit.js`, tested).
- A rewarded ad is always the player's choice. No fake close buttons, no countdown tricks.
- Scores stay on the phone. No account.

## How it fits together
- `src/kit.js` is the engine, `src/games/*.js` one file per game, `src/native.js` ads, haptics and sharing. `apps.json` has names, versions and ad ids.
- Ads: `src/native.js` decides when, `native/ads` is our own plugin around Unity LevelPlay, `docs/ads.md` has all ids. Without `ads` in `apps.json` a game uses Unity's public test ads. Never ship that, and never tap your own real ads.
- `src/deck.js` deals the surprises: kinds of day, places, flavours, nights, shapes. Every round gets another order, what a player hasn't met yet comes early, and once everything has been there two come together. Each game has a table of them, and `fits` says what doesn't go together. `g.jump(6, ['ufo'])` brings a certain one, for pictures and tests. A new surprise needs a name, one line that explains it, a look of its own that is seen at once, a bot that can deal with it, and tests.
- Loop the Sheep has an album: one rare sheep for every kind of day (`album` and `portrait` in the game, `k.collect` in the engine). `src/games/sheep-art.js` draws everybody.
- `src/progress.js` has the goals and levels. New goals only go to the end of the list: what people have saved counts them by their place. Every game needs something new within 30 seconds and at every stage after that; the tests check it.
- Boosts last one round, upgrades stay. Today's run ignores upgrades and unlocks, and chance comes from `k.dice(what)` instead of `Math.random`, so that it's equal for everyone. Use one die for each thing: what a player does with one must not change another. After a change, look at the pacing: `PACE=1 npm test` prints the rounds in which a typical player gets something new.
- The pause (`pause`, `resume`, `startOver` in `src/kit.js`): Roni asked for a button on December 27, 2026. It sits at the top right while a round is running. The field behind it is blurred, and after Continue the first touch ends the "Ready?", or a pause would be a free move. Starting over counts the old round and shows no ad. Only Cuddle Pile can keep a round (`save`); in the others the way out is called "End round".
- `g.jump(n)` starts at a later stage, for pictures and tests only.
- `native/game-center` is our own plugin: rankings, the star question, and telling the game that something of Apple's covers it. `store/<game>/` has the store page, one block per language in `listing.json`; `node scripts/store-shots.mjs loopsheep ja` makes the pictures with Japanese words. Releasing: `docs/release.md`, from this Mac with `scripts/ship/go.sh`.
- Saves go through `repair`, `amounts` and `number` in `src/progress.js`: an update must be able to open what people have. On the phone everything is kept twice (`keep`, `restore` in `src/native.js`), because iOS may empty a web view's storage.
- `scripts/csp.mjs` lets a page run only the script it was built with. Whoever adds a script changes the page before `lock`.
- Icons and launch screens come from `scripts/icons.mjs`: one big character each. On a Mac the browser scripts need `NODE_PATH` to a folder with Playwright (`npm i --prefix <folder> playwright@1.58.2`, that version's browser is already on this Mac). Look at every game in the iPhone simulator before a release: the camera cutout hides mistakes a browser never shows. Also on an iPad: Apple reviews there too, and from iPadOS 27 on the game gets a window of its own there: as tall as the iPad (about 400 x 1,180), in any shape people drag it to, and with the window's own buttons at its top left (`.pa.pad` in `src/kit.js` moves the way out to the right). So sizes follow `--w`, the game's width, never `vw`, and a field stops growing at the height of an iPhone, or the game is another one there. The iOS 26.3 simulator on this Mac draws every emoji as a boxed "?", also in Safari: not our bug.
- `build/` is generated by `scripts/ios.mjs`. Change the script, not the Xcode project. On one machine prepare and build one game at a time: they share a folder.
- All five in the browser, for Roni: `dist/arcade.html` is the private page https://claude.ai/artifact/LCQ7em3ZsHBRGKjxiZsB99. Update it when the games change.
- Each game needs its own mechanic, look and font. Apple rejects lookalikes (guideline 4.3), and that can hurt the whole account, also Orbit.

## Checking your work
- `npm test`: rules, bots that play every game, and `byHand`, a hand that isn't quite steady: bots draw too well to find what bothers people. `npm run build && node scripts/look.mjs`: touch run and pictures in `shots/`. Look at them.
- `node scripts/people.mjs [game] [part of a test's name]`: what people really do, like leaving in the middle, tapping twice, or coming back after midnight. `node scripts/phone.mjs`: a pretend iPhone with ads, the question about them, Game Center and interruptions. Run both after any change to `src/kit.js` or `src/native.js`, and not next to other heavy work: on an overloaded computer clicks time out.
- `scripts/sim.sh <game>` builds for the simulator with Unity's test ads. By hand, before `node scripts/ios.mjs <game>`: `PA_TESTADS=1` (Unity's test ads, safe to tap; the app is then called `com.unity3d.levelPlayDemo`), `PA_TOUCHES=1` (logs every touch), `PA_SEED='{…}'` (starts as a returning player). Never upload such a build.
- `node scripts/crowd.mjs 300 gumpanic [first number]`: hundreds or thousands of pretend people live with the finished app for days: every size of phone, good and bad ads, calls, pauses, closing in the middle, buying, coming back the next morning. Only the clock is ours. 300 take half a minute and already find most, 10,000 take 10 to 45 minutes. Take a new first number for new people. `HANDS=5` leaves room for other work, `DIST=<folder>` tests a frozen build. Run it after any change to `src/kit.js` or to a game, and read WRONG, how second chances go, and where rounds end. Its players use `hands` in `tests/harness.mjs` where a game has one: hands like ours, not a bot's. `TELL=1 node scripts/crowd.mjs 1 gumpanic 4711` replays one of them.
- On December 27, 2026 about 64,000 of them played all five games, 5,800 with the pause button. In the final versions nothing broke, nobody got stuck, nothing got lost. What they found is repaired and has tests: second chances that were over at once, the moon in Dangle, wasps and tacks outside the box in Gum Panic, buttons too small or cut off. In Dangle and Clean Cut a round used to stop after 90 places or 600 cuts; now what lies ahead is dealt when somebody gets there (`road.to`, `stage`). Gum Panic has only plain levels after 150 on purpose: otherwise a round with every upgrade never ends.
- A second chance costs an ad, so it has to be one: whoever gets it may make one more mistake (a net, a life, no wolves for a while, a free miss). Before, up to a third were out again within three seconds.
- `node scripts/monkey.mjs`: random fingers on every game, and broken saves. `node scripts/stages.mjs`: can every stage be beaten? Run both after a change to a game.
- `node scripts/watch.mjs <game> <stage> [seconds] [height] [surprise]` films an autopilot in real time: look at the film after every change to how things move. `node scripts/jitter.mjs` finds what trembles, jumps or gets stuck. Bots may only do what a finger on a phone can do: a bot that drew outside the screen once hid that sheep got stuck at the edge.
- `node scripts/balance.mjs [game]`: how long rounds last for a beginner, a regular and an expert. Run it after any change to difficulty. `node scripts/surprises.mjs <game>`: how hard each surprise is. `node scripts/players.mjs 80 10 <game>`: a crowd of ordinary people.
- Roni's recording of December 24, 2026 is the one real measurement of a good player: about one loop a second, six seconds a day, day 21 after three minutes. In 1.0 the last new thing came on day 9. A bot with skill 1 and `k.slow = 5` plays the sheep game like that. In 2.0 it gets to about day 18 in two and a half minutes, with something new almost every day.
- `node scripts/rate.mjs <game>`: is a round the same at 30, 60 and 120 pictures a second? Physics needs equally fine steps on every phone.
- For the simulator also `PA_EEA=1` (the question about ads, as in Europe) and `PA_DEMO=1` (plays by itself).
- One heavy job at a time on this Mac (10 cores): bots next to a simulator build slowed everything to a crawl. Uploads run at GitHub and survive an outage here.
- A push builds all five iPhone apps on rented Macs and starts them (25 to 40 minutes, a newer push cancels the older run). The job `newest` lets them play by themselves on the newest iOS, each on another device (iPhones, iPad, the folding iPhone): `gh run download <run> -n newest-<game>` brings the pictures. Look at them before a release: Apple reviews on that iOS, and this Mac only has 26.3. The folding iPhone sends only its log: no pictures can be taken there.
