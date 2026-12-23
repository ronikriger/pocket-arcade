# Pocket Arcade: handoff

State: December 23, 2026, the newest commit of the branch. The game code is that of `9f35d72`; only guides and one line for the store page came after it. Written for Roni and for the next Claude chat. Nothing in here is a key or a password.

## 1. In short
- Five one-finger iPhone games, each its own app, paid for by ads (AdMob). What counts most is **people who come back**.
- All five are built, tested and run on a simulated iPhone. Test ads load in all five.
- **None is in the App Store yet.** What's missing needs Roni: the App Store key, the AdMob ids, and creating the app at Apple (section 6).
- Loop the Sheep goes first. The others follow one at a time, a few days apart.
- Code: https://github.com/ronikriger/pocket-arcade (PUBLIC), only branch: `claude/magical-keller-vn2wlq`.

## 4. The five games
| | Store name | Bundle ID | What you do |
|---|---|---|---|
| Loop the Sheep | Loop the Sheep: Lasso Game | com.ronikriger.loopsheep | Draw a loop around sheep, never around a wolf. Bigger loops pay far more |
| Cuddle Pile | Cuddle Pile: Merge Animals | com.ronikriger.cuddlepile | Send animals to the fire. Two of a kind merge into a bigger one |
| Gum Panic | Gum Panic: Bubble Blow | com.ronikriger.gumpanic | Hold to blow a bubble, let go before a wasp hits it. Fill the box |
| Dangle | Dangle: Spider Swing | com.ronikriger.dangle | Swing a spider from lantern to lantern. Hold to hang on, let go to fly |
| Clean Cut | Clean Cut: Slice in Half | com.ronikriger.cleancut | One swipe, cut the shape into exactly the right parts |

A web search found no games with exactly these names. Only App Store Connect can confirm they're free. Clean Cut has a close rival, Halvsies, so its twists (below) matter.

### How they get harder
- **Loop the Sheep:** a day lasts 30 seconds. Day 2 wolves, 3 black sheep only, 4 bulls that snap the rope, 5 darkness, 7 hedges, 9 stampede. From day 11 two rules at once.
- **Cuddle Pile:** every night asks for certain animals before a storm comes. Night 2 snowballs, 3 frozen animals, 4 wind, 6 a wandering fire, 7 gusts. The ring shrinks.
- **Gum Panic:** level 3 more wasps, 4 tacks, 7 hornets that chase the bubble, 8 tight boxes, 9 moving tacks. Levels 5, 15, 25… are jackpots, 10, 20, 30… the queen.
- **Dangle:** every 16 lanterns a new place: Rooftops, Harbour (swaying), Belfry (bats), The pass (wind), Old mine (dark), Clock tower (circling), Funfair (blinking). After that, mixtures.
- **Clean Cut:** every 6 cuts a new twist: uneven parts, turning, nails, drifting, vanishing, covered, jelly. After that, mixtures. Each stage forgives one bad cut.

### What brings people back (all games)
- **Goals and ranks.** Five looks per game, unlocked at ranks 1, 3, 6, 10 and 15.
- **Boosts:** pick one of three between stages, only for this round. Nine per game.
- **Coins and upgrades:** three permanent upgrades per game, seven steps each, for 25, 50, 90, 160, 280, 500 and 850 coins.
- **Day streak:** 5 coins per day in a row, up to 35 a day.
- **Today's run** ("Today's five" in Clean Cut): the same for everyone, three tries a day, without upgrades.
- **Head start:** good players may start further in.
- **Only in the iPhone apps:** two Game Center rankings per game (best score, today's run) and optional reminders.

## 5. Ads
- **Between rounds (interstitial):** none in the first five rounds, then at most one per three rounds and per two minutes, never in the middle of a round.
- **By choice (rewarded):** to keep going after losing, or to double the coins.
- Until real ids are in `apps.json`, the games use Google's public test ads. The upload refuses to run without real ids.
- Roni must never tap his own real ads. Google can close the account for that.
- In the simulator, consent and loading of both ad types work. **Nobody has seen an ad actually play on a real iPhone yet.** Check that before submitting.

## 6. What to do now, in this order
Every click is in `docs/setup-admob-apple.md`. In short:

| | Who | What | Part |
|---|---|---|---|
| 1 | Roni | AdMob: the app Loop the Sheep, two ad units, the European message. Gives Claude three ids | A |
| 2 | Roni and Claude | A free Firebase website with `app-ads.txt`. Its address goes into `store/*/listing.json` as `"marketing"` | B |
| 3 | Roni | The App Store key into the GitHub secrets | C |
| 4 | Claude | Ids into `apps.json`, then `register` | D |
| 5 | Roni | Create the app at Apple, price, availability, privacy, trader status, contact | E |
| 6 | Claude, then Roni | Upload, then try it on the iPhone with TestFlight | F |
| 7 | Roni says yes, then Claude | Submit | G |
| 8 | Roni | After the release: link the app in AdMob and verify it | H |

**Status on December 23:** Roni has an AdMob account. Nothing else was confirmed yet, so check first. Roni's Mac has GitHub's `gh` signed in and Xcode 26.3.

**Good to know:** until step 8 is done, AdMob shows only a few ads. That's normal and not a bug.

## 7. What the tests say
- 34 automatic tests pass, and all five iPhone builds start and keep running (commit `9f35d72`).
- 1,000 simulated players per game and version, eight rounds each: 80,000 rounds. 30 AI playtesters in two rounds.
- First rounds over within 10 seconds: Clean Cut 49% → 2%, Dangle 41% → 6%. Cuddle Pile players who typically played over four minutes without losing: 55% → 6%.
- The 15 AI playtesters of the second test would open a game again tomorrow with a likelihood of 41% on average. That is a guess, not a measurement.
- **Those numbers are older than the last fixes** (new sheep behaviour, a speed limit in Dangle). After them, only smaller runs of 160 players for these two games were done. Rerun the crowd before relying on the numbers.
- Bots can't feel fun. Ten real people for ten minutes each would tell more than any of this.

### The bugs from the recording
- Sheep stuck at the edge: 55–57% of the time on days 6 and 11, now 0%. On stampede days they still run across the edge, on purpose.
- Sheep flipping: 309 turns per animal and minute, now 18, and they turn smoothly.
- Why they were missed: the bots drew loops partly outside the screen. Now they can't.
- Also fixed: a lost touch could block all later touches; the text magnifier on long holds; wasps flipping and leaving the box; Dangle without a speed limit; praise covering the spider; titles covering the storm countdown; dark text at night; the bonus for finishing early being too big.

## 8. Still open
- The steps `register`, `leaderboards` and the new marketing address have never run against Apple.
- Google's list of what its ad software collects couldn't be opened from the cloud. Compare it before publishing the privacy answers.
- "Privacy" slips onto a line of its own on the first screen. Small, not fixed.
- Did Roni's finger stop working in the recording? Never answered. One possible cause is fixed.
- No game has been tried as an installed app on a real iPhone.
- Three AI playtesters per game is too few for exact statements.
- Loop the Sheep's day 11 was the steepest step (12% got past it), measured before the new sheep behaviour.
- Rockfall is gone. The old folders `halve`, `huddle`, `puff`, `silk` were earlier names and aren't part of the project.

## 9. Rules that must not be broken
- Submit, publish or spend money only when Roni says so.
- Keys only in the GitHub secrets. The repo is public.
- Never ship test ads. Keep the ad promises in section 5.
- Never touch the repo `repo1`: that's Roni's live Limud site. The earlier chat only happened to be started there.
- One place at a time: don't work on the games in two chats at once.
- Release the games one at a time.

## 10. For Claude: working on the code
- Read `CLAUDE.md` and `docs/release.md` first. Start with `npm ci`, `npm test`, `npm run build`. Plain JavaScript and Canvas, built into one HTML file per game, wrapped with Capacitor 9 (needs Node 24 for the iPhone part).
- `src/kit.js` engine, `src/progress.js` goals and coins, `src/native.js` ads and Game Center, `src/games/` one file per game, `store/` App Store pages, `scripts/ship/store.py` talks to Apple.
- After a change to how things move: `node scripts/watch.mjs <game> <stage>` and look at the film. Also `jitter.mjs`, `look.mjs`, `monkey.mjs`, `stages.mjs`, `blind.mjs`, and `players.mjs <players> <rounds> <game>` for the crowd.
- Every push builds and starts all five iPhone apps on GitHub's Macs. That's free because the repo is public.
- The browser tests need Playwright with Chromium, which was preinstalled in the cloud. On the Mac, install it first.
