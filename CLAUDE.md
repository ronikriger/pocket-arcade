# Pocket Arcade

Loop the Sheep, Cuddle Pile, Gum Panic, Dangle and Clean Cut: small one-finger games for iPhone, each its own app, paid for by ads. What counts is people who come back, not downloads.

## Before you change anything
- What people have now: Loop the Sheep 1.0 (build 5), in the App Store since December 26, 2026: https://apps.apple.com/app/id6851389749. Update this line with every release.
- Two branches. `launch/loopsheep` is exactly what people have (Loop the Sheep 1.0, build 5): only an urgent repair goes in there. `v2/sheep` is everything newer, also what waits at Apple. It becomes the only one once Loop the Sheep 2.0 is out.
- At Apple since the evening of December 26, 2026, all "Waiting for Review", each goes live by itself after a yes: Dangle 1.0 (build 4), Gum Panic 1.0 (build 5) and Loop the Sheep 2.0 (build 7). Roni asked for 2.0 because the game got boring after a while.
- The name stays "Loop the Sheep: Lasso Game". For one day 2.0 was called BaaLoop, and Roni liked the old name much better. Only the label under the icon is shorter, "Loop Sheep" (`label` in `apps.json`): the whole name is wider than the icon.
- Ads in Loop the Sheep: linked to its App Store page in AdMob on December 26, 2026, but none are shown yet. Google still has to approve the account (waiting since December 23), read app-ads.txt, and review the app. All three happen by themselves. The game asks for ads again every minute while it is open, so they start without an update.
- Dangle and Gum Panic went in without a recording, because Roni didn't want to wait. Both have had one since December 27, 2026, added while they waited; they kept their place in the queue. The two recordings begin inside the game, not with the tap on the icon as Apple wants it, and the notes say so. If Apple asks for the launch, Roni has to record again.
- Cuddle Pile and Clean Cut (1.0, build 4) are ready at Apple like the others were: store page, answers for App Review, rankings, free, 147 countries without the EU and mainland China, no Mac version, privacy answers published, on Roni's iPhone through TestFlight. Not submitted yet; each needs its recording, too.
- The pace: on December 26, 2026 Roni said that Apple should be the bottleneck, not we. So no more waiting for a week between games: what is ready goes in. The last two follow after Apple's first answer on Dangle or Gum Panic, so that whatever Apple finds there is repaired in them first.
- A scheduled task in the Claude app looks twice a day whether Google has approved the AdMob account, and links live games there. For Apple's state of the sheep game: rerun Ship run 51484704317, which only reads.
- Roni said on December 23, 2026 that all five may be created and submitted without asking again, each once it is really finished. Spend money only when Roni says so.
- Keys (`*.p8`, `.env`) stay out of chat, logs and commits. This repo is public: everything pushed can be read by anyone.

## Promises to players
- No ad in the first five rounds, never in the middle of a round, at most one per three rounds and per two minutes (`adDue` in `src/kit.js`, tested).
- A rewarded ad is always the player's choice. No fake close buttons, no countdown tricks.
- Scores stay on the phone. No account.

## How it fits together
- `src/kit.js` is the engine, `src/games/*.js` one file per game, `src/native.js` ads, haptics and sharing. `apps.json` has names, versions and ad ids.
- Without `ads` in `apps.json` a game uses Google's public test ads. Never ship that, and never tap your own real ads.
- `src/deck.js` deals the surprises: kinds of day, places, flavours, nights, shapes. Every round gets another order, what a player hasn't met yet comes early, and once everything has been there two come together. Each game has a table of them, and `fits` says what doesn't go together. `g.jump(6, ['ufo'])` brings a certain one, for pictures and tests. A new surprise needs a name, one line that explains it, a look of its own that is seen at once, a bot that can deal with it, and tests.
- Loop the Sheep has an album: one rare sheep for every kind of day (`album` and `portrait` in the game, `k.collect` in the engine). `src/games/sheep-art.js` draws everybody.
- `src/progress.js` has the goals and levels. New goals only go to the end of the list: what people have saved counts them by their place. Every game needs something new within 30 seconds and at every stage after that; the tests check it.
- Boosts last one round, upgrades stay. Today's run ignores upgrades and unlocks, and chance comes from `k.dice(what)` instead of `Math.random`, so that it's equal for everyone. Use one die for each thing: what a player does with one must not change another. After a change, look at the pacing: `PACE=1 npm test` prints the rounds in which a typical player gets something new.
- `g.jump(n)` starts at a later stage, for pictures and tests only.
- `native/game-center` is our own plugin: rankings, the star question, and telling the game that something of Apple's covers it. `store/<game>/` has the store page. Releasing: `docs/release.md`.
- Saves go through `repair`, `amounts` and `number` in `src/progress.js`: an update must be able to open what people have. On the phone everything is kept twice (`keep`, `restore` in `src/native.js`), because iOS may empty a web view's storage.
- `scripts/csp.mjs` lets a page run only the script it was built with. Whoever adds a script changes the page before `lock`.
- Icons and launch screens come from `scripts/icons.mjs`: one big character each. On a Mac the browser scripts need `NODE_PATH` to a folder with Playwright. Look at every game in the iPhone simulator before a release: the camera cutout hides mistakes a browser never shows. Also on an iPad: Apple reviews there too, and from iPadOS 27 on the game gets a window of its own there: as tall as the iPad (about 400 x 1,180), in any shape people drag it to, and with the window's own buttons at its top left (`.pa.pad` in `src/kit.js` moves the way out to the right). So sizes follow `--w`, the game's width, never `vw`, and a field stops growing at the height of an iPhone, or the game is another one there. The iOS 26.3 simulator on this Mac draws every emoji as a boxed "?", also in Safari: not our bug.
- `build/` is generated by `scripts/ios.mjs`. Change the script, not the Xcode project. On one machine prepare and build one game at a time: they share a folder.
- Each game needs its own mechanic, look and font. Apple rejects lookalikes (guideline 4.3), and that can hurt the whole account, also Orbit.

## Checking your work
- `npm test`: rules, bots that play every game, and `byHand`, a hand that isn't quite steady: bots draw too well to find what bothers people. `npm run build && node scripts/look.mjs`: touch run and pictures in `shots/`. Look at them.
- `node scripts/people.mjs`: what people really do, like leaving in the middle, tapping twice, or coming back after midnight. `node scripts/phone.mjs`: a pretend iPhone with ads, consent form, Game Center and interruptions. Run both after any change to `src/kit.js` or `src/native.js`, and not next to other heavy work: on an overloaded computer clicks time out.
- For the simulator only, before `node scripts/ios.mjs <game>`: `PA_TESTADS=1` (Google's test ads, safe to tap), `PA_TOUCHES=1` (logs every touch), `PA_SEED='{…}'` (starts as a returning player). Never upload such a build.
- `node scripts/crowd.mjs 300 gumpanic`: hundreds or thousands of pretend people live with the finished app for days: every size of phone, good and bad ads, calls, closing in the middle, buying, coming back the next morning. Only the clock is ours. 300 take half a minute and already find most, 10,000 take 10 to 45. Run it after any change to `src/kit.js` or to a game, and read WRONG, how second chances go, and where rounds end. `TELL=1 node scripts/crowd.mjs 1 gumpanic 4711` replays one of them.
- A second chance costs an ad, so it has to be one: whoever gets it may make one more mistake (a net, a life, no wolves for a while). Before, up to a third were out again within three seconds.
- `node scripts/monkey.mjs`: random fingers on every game, and broken saves. `node scripts/stages.mjs`: can every stage be beaten? Run both after a change to a game.
- `node scripts/watch.mjs <game> <stage> [seconds] [height] [surprise]` films an autopilot in real time: look at the film after every change to how things move. `node scripts/jitter.mjs` finds what trembles, jumps or gets stuck. Bots may only do what a finger on a phone can do: a bot that drew outside the screen once hid that sheep got stuck at the edge.
- `node scripts/balance.mjs [game]`: how long rounds last for a beginner, a regular and an expert. Run it after any change to difficulty. `node scripts/surprises.mjs <game>`: how hard each surprise is. `node scripts/players.mjs 80 10 <game>`: a crowd of ordinary people.
- Roni's recording of December 24, 2026 is the one real measurement of a good player: about one loop a second, six seconds a day, day 21 after three minutes. In 1.0 the last new thing came on day 9. A bot with skill 1 and `k.slow = 5` plays the sheep game like that. In 2.0 it gets to about day 18 in two and a half minutes, with something new almost every day.
- `node scripts/rate.mjs <game>`: is a round the same at 30, 60 and 120 pictures a second? Physics needs equally fine steps on every phone.
- For the simulator also `PA_EEA=1` (Google's consent form, as in Europe) and `PA_DEMO=1` (plays by itself).
- A push builds all five iPhone apps on rented Macs and starts them. The job `newest` lets them play by themselves on the newest iOS, each on another device (iPhones, iPad, the folding iPhone): `gh run download <run> -n newest-<game>` brings the pictures. Look at them before a release: Apple reviews on that iOS, and this Mac only has 26.3.
