# Loop the Sheep on websites for games

Two sites: **Playgama** can start at once and pays from the first ad; **CrazyGames** opens for new developers on January 10, 2027 and tests for weeks without income. Neither wants the game for itself alone.

## Playgama: can start now
Read on January 1, 2027: their developer terms of December 30, 2026 (developer.playgama.com/terms) and their wiki (wiki.playgama.com/playgama). The company is LeadToChanges L.L.C-FZ in Dubai.
- **Two steps.** First the "Sandbox" on playgama.ai (terms, article XI): online after automatic checks, nobody has to say yes, **with ads and our share from the start**, and we can take it down at any time. Then, if the numbers are good, we can apply for the catalog: playgama.com and the sites of their partners.
- **Our share** (terms, 6.1): 50 % of what is left after their costs on their own sites and small partner sites, 70 to 90 % on large platforms, 75 % on YouTube.
- **Paid** from 100 dollars on, 60 working days after the advertisers have paid them (6.2, 6.3), so money comes after three months at the earliest. Whoever leaves with less than 100 dollars loses it.
- **Not exclusive** (3.1, 3.3). The App Store, our own page and CrazyGames may stay.
- **What to be careful about.** In the catalog they may hand the game on to any platform without asking, also to CrazyGames and Poki: exclude both in the form and in writing, so that two versions never meet at CrazyGames. Leaving the catalog takes three months' notice (9.3). We are liable without a limit if somebody else owns something in the game (7.3, 11.20): everything in it is drawn and written for it, the font is free (`THIRD-PARTY.md`). Updates have to come to them as soon as to anybody else (4.6). Roni has to tick the box for the terms in person: a program is not allowed to (11.2).
- **Good numbers for the catalog** (the newest 200 rounds of play of at least 30 seconds, kind "Arcade"): 100 visits, 5:30 minutes on average, one ad per visit. Below that the game goes offline after 30 days in which nothing happens.
- Free advertising for a new game ("Free Boost") can be asked for. Paid packages from 9 dollars on: only if Roni says so.

**Ready:** `node scripts/portals.mjs` makes `dist/portals/playgama/game.zip`, `node scripts/portal-art.mjs covers` the three covers in `dist/portals/playgama/art/`. `src/playgama.js` translates between their kit and the bridge for CrazyGames, so both sites follow the same rules about ads. There nothing may be kept in the browser itself: `localStorage` is replaced while building, and the build stops if something is left.

**Tried on January 1:** with their real kit 2.5.4 the game starts, their logo goes away by itself, and what a player has comes back after a new start. Outside their site that kit has no ads, so **a real ad there is untested**; pretend ads pay, fail and come too late in `tests/playgama.test.mjs`, and `node scripts/portal-look.mjs playgama` plays every window size, a square one, and four phones.

**What Roni does (about 5 minutes):** sign in at developer.playgama.com, accept the terms, and later tick the box before publishing. The rest is filled in from here, and Roni sees it before it goes online. Payment details only before the first payout.

**The form:** title Loop the Sheep. Category Arcade. Engine: plain HTML5. Devices: computer, phone and tablet; portrait on phones. Language English. Ads: between rounds and for a reward. No purchases. Description and controls as below. Existing links: the App Store page. Excluded platforms: CrazyGames, Poki.

Checked on January 1, 2027, in CrazyGames' own documents (docs.crazygames.com) and in its developer terms of April 14, 2026 (the ones its sign-up page links to; the company behind it is called Maxflow).

## CrazyGames
- **Not exclusive.** The game may stay in the App Store and on our own page. Whoever gives them a game for two months as the only *website* earns 50 % more in that time (terms, 5.5). Our page /sheep/ would be in the way, so we leave that off for now.
- **Two steps.** First a test for 7 to 21 days, with a limited audience and **without any ads or income**. If people play long enough and come back, they invite the game to the full launch, with ads and a share for us. What share isn't written anywhere we could read. They call good: 10 minutes of play, 10 to 15 % back the next day, 80 % of visitors who play at least a minute.
- **Paid** from 100 euros on, monthly, by bank transfer or PayPal (terms, 5.6). Money nobody collects for about two years is lost. Disputes go to the courts of Leuven, Belgium.
- The terms run for a year after the full launch and then renew themselves. After the end they may keep the game online for up to one more year (terms, 9).
- Links to the App Store are forbidden inside the game. The form has its own field for them.

## What is ready
`node scripts/portals.mjs` makes `dist/portals/crazygames/test.zip` (for the test: no ads, a second chance is free every other round) and `full.zip` (for the full launch, with their ads). `node scripts/portal-art.mjs` draws the covers and films the game into `dist/portals/crazygames/art/`. `node scripts/portal-look.mjs` plays both packages in a pretend page of theirs, at every window size they test.

Their rules in our game (`src/portal.js`): ads only through their kit, never a break ad and an offer at the same result, never a second chance for an ad after every loss, silence while an ad runs, no reward without an ad. Our own promises stay: nothing in the first five rounds and never in the middle of one.

Tried with their real kit on January 1, in their preview page: the game starts, tells them when play begins and ends, and keeps what a player has, also after a restart. **Ads can't be tried there before the full launch:** in the basic launch their kit answers every request with `adsDisabled`, also for test ads. The game then goes straight on, without offers. Right after an upload the first opening mostly says "Uh-oh, there's an issue in this game"; every reload after that works, so their server is probably just not ready yet: open it once and reload before anybody looks.

## What Roni does (about 10 minutes)
1. Open developer.crazygames.com, create the account and accept the terms. Nobody else can do that.
2. Say "signed in". The rest of the form is filled in from here, and Roni sees it before it is sent.
3. Only before the first payout: payment details.

## The draft (January 1, 2027)
- New developers can't submit before **January 10, 2027** (holiday pause). Step 1 of the form is filled in and saved, with the version without ads; steps 3 (texts, covers, films) and 4 (submit) open only then. Until that day the newest `test/index.html` can still replace the one in the draft.
- One game at a time until three games have been reviewed, and after three refusals in a row 14 days' wait. So Loop the Sheep goes alone, and nothing else before their answer.
- Submitting needs Roni's yes.

## The form
- **Title:** Loop the Sheep
- **Category:** Casual. **Tags:** animal, drawing, skill, mouse, one button, cute
- **File:** test.zip. HTML5. Phones: yes, portrait. Progress Save: yes. Language: English
- **Short:** Draw a loop around the sheep, and never around the wolf.
- **Description:** Draw a rope around the flock before time runs out. The more sheep in one loop, the more points. But keep the wolf out! Every day on the meadow brings something new: a UFO that steals sheep, nights in which you only see what is near your pointer, a rope on fire, sheep with umbrellas. Collect rare sheep for your flock, choose a boost for every round, and come back for today's run, which is the same for everybody.
- **Controls:** Hold the mouse button or your finger down and draw a loop around the sheep. Close the loop to catch them. Esc pauses.
- **App Store field:** https://apps.apple.com/app/id6851389749
- **Covers:** art/landscape.png, art/portrait.png, art/square.png. **Films:** art/landscape.mp4, art/portrait.mp4 (the browser pane takes 10 MB at most: `ffmpeg -i landscape.mp4 -c:v libx264 -preset slow -b:v 4000k -maxrate 6000k -bufsize 8000k -an -movflags +faststart landscape-small.mp4`)
