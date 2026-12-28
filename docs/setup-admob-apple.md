# AdMob and Apple, click by click

**Since December 28, 2026 the ads come from Unity LevelPlay: `docs/ads.md`.** AdMob declined the account on December 27, 2026. So A, H1 to H3 and "Getting paid" only matter if Google changes its mind. In B the website stays, but the lines for `app-ads.txt` now come from Unity too. In E4 the list in `docs/release.md` counts. Everything about Apple is still right.

For Loop the Sheep first. For the other games repeat A2 to A6 and D to H with the table at the end. The key (C) and the website (B) are needed only once.
Checked against Google's and Apple's help on December 23, 2026, partly through search summaries, so a button may have a slightly different name.

**Who does what:** 👤 = Roni (sign-in, keys, terms, anything final). 🤖 = Claude.

**Never share:** the `.p8` file and passwords. **Fine to share:** AdMob ids, the bundle ID, the SKU.

## The order at a glance
1. 👤 AdMob: app, two ad units, European message (A)
2. 👤 Website for `app-ads.txt`, 🤖 can do most of it (B)
3. 👤 App Store key into GitHub (C)
4. 🤖 Register the game with Apple (D)
5. 👤 Create the app and answer Apple's questions (E)
6. 🤖 Upload, 👤 try it with TestFlight (F)
7. 👤 says yes, 🤖 submits (G)
8. 👤 After it's live: link it in AdMob and verify (H)

---

## A. AdMob 👤 https://apps.admob.com

### A1. Account, once
1. Finish the sign-up: country, time zone, currency. **The country and currency are hard to change later.**
2. Under **Payments**, use your real name and an address where post reaches you.
3. Answer identity checks and tax questions if AdMob asks.

### A2. Add the app
1. **Apps** on the left → **Add app**.
2. Platform **iOS**. Is it listed on a supported app store? **No**.
3. Name `Loop the Sheep` → **Add app**.

### A3. Ad between rounds
1. Open the app → **Ad units** → **Add ad unit** → **Interstitial**.
2. Name `Between rounds` → **Create ad unit**.
3. Copy the ad unit ID. It looks like `ca-app-pub-1234567890123456/1234567890`.

Leave the advanced settings (eCPM floor, frequency) alone. The game already limits how often ads appear.

### A4. Ad the player chooses
1. **Add ad unit** → **Rewarded**. Not "Rewarded interstitial", that's something else.
2. Name `Keep going`, reward amount `1`, reward item `Continue`.
3. **Create ad unit**, and copy this ID too.
4. **App settings** → copy the **App ID**. It looks like `ca-app-pub-1234567890123456~1234567890`, with a `~`.

### A5. Message for Europe
1. **Privacy & messaging** on the left → **European regulations** → **Create message** (under **Manage** if one exists).
2. **Select apps** → Loop the Sheep.
3. Privacy policy: `https://github.com/ronikriger/pocket-arcade/blob/HEAD/PRIVACY.md`
4. Language English. Show it to people in the EEA, the UK and Switzerland.
5. Choices: **Consent**, **Do not consent**, **Manage options**.
6. **Publish**. A draft doesn't count.

Skip the message about the advertising identifier (IDFA). The games don't ask for tracking.

### A6. Give Claude three ids
```
App ID:         ca-app-pub-…~…
Between rounds: ca-app-pub-…/…
Keep going:     ca-app-pub-…/…
```
🤖 puts them into `apps.json`.

### Never
- Tap your own real ads, or ask friends to. Google can close the account.
- To look at ads yourself, register your iPhone as a test device in AdMob's settings first.

---

## B. The website for app-ads.txt
**Why:** AdMob limits ads until the app is in a store, linked, verified with this file, and reviewed. AdMob finds the website through the **Marketing URL** on the App Store page. It has to be there **before** the first release, so that you don't need an update just for that.

**Where:** Google's own guide uses Firebase Hosting, which has a free plan. One site is enough for all five games. An address like `name.github.io` is not a safe choice: reports contradict each other on whether AdMob accepts it. A domain of your own works too.

1. 👤 https://console.firebase.google.com → **Create a project**, for example `roni-pocket-arcade`. Google Analytics: off. The project ID becomes the address: `https://PROJECT-ID.web.app`.
2. 👤 In AdMob: **Apps → View all apps → app-ads.txt**, and copy your line. It looks like this, with your own number:
   ```
   google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0
   ```
3. 🤖 or 👤 on the Mac:
   ```
   mkdir -p ~/pocket-arcade-site/public && cd ~/pocket-arcade-site
   npx firebase-tools login
   npx firebase-tools init hosting
   ```
   Choose the existing project, folder `public`, single-page app **No**, GitHub deploys **No**. Put the line into `public/app-ads.txt` and a simple page with the five games into `public/index.html`. Then:
   ```
   npx firebase-tools deploy --only hosting
   ```
4. Open `https://PROJECT-ID.web.app/app-ads.txt`. You must see the line and nothing else.
5. 🤖 adds `"marketing": "https://PROJECT-ID.web.app"` to every `store/<game>/listing.json`. The step `listing` sends it to Apple.

---

## C. App Store key 👤, once for all games
1. https://appstoreconnect.apple.com/access/integrations/api (Users and Access → Integrations → App Store Connect API) → **Team Keys**. Not "Individual Keys".
2. If it says you have to request access first, the account holder does that. Orbit's account should already have it.
3. **+** or **Generate API Key**: name `Pocket Arcade`, access **Admin** → **Generate**.
4. **Download**. This works only once, and a key's name and access can't be changed afterwards. Keep `AuthKey_XXXXXXXXXX.p8` somewhere safe, not in the project folder.
5. In the Mac's Terminal. For the first line type it with a space at the end, drag the file into the window, press Enter:
   ```
   gh secret set ASC_KEY_P8 --repo ronikriger/pocket-arcade < 
   gh secret set ASC_KEY_ID --repo ronikriger/pocket-arcade
   gh secret set ASC_ISSUER_ID --repo ronikriger/pocket-arcade
   gh secret list --repo ronikriger/pocket-arcade
   ```
   The second asks for the **Key ID** (next to the key), the third for the **Issuer ID** (above the list). The last one must show all three names.

Without Terminal: https://github.com/ronikriger/pocket-arcade/settings/secrets/actions → **New repository secret**, three times.

**Lost or shown to someone?** Revoke the key on Apple's page and make a new one.

---

## D. Register the game 🤖
1. Ids from A6 into `apps.json`.
2. `.github/ship.env`: `GAME=loopsheep`, `UPLOAD=0`, `STEPS=register`. The file already says that, and only a changed file starts the workflow, so change a comment line too.
3. Push, and read the log of **Ship** at https://github.com/ronikriger/pocket-arcade/actions. It must say that the bundle ID is registered and Game Center is on. This step has never run against Apple before.

---

## E. Create the app 👤 https://appstoreconnect.apple.com/apps

### E1. New App
If Apple shows a new agreement under **Business**, the account holder accepts that first. Then **+ → New App**:

| Field | Enter |
|---|---|
| Platforms | iOS |
| Name | `Loop the Sheep: Lasso Game` |
| Primary language | English (U.S.) |
| Bundle ID | `com.ronikriger.loopsheep` (appears after step D) |
| SKU | `loopsheep` (can't be changed later) |
| User access | Full Access |

**Name taken?** Tell Claude. The name in `store/loopsheep/listing.json` has to match.

### E2. App Information
- Category: **Games**, with **Casual** and **Action**.
- Content rights: the game contains no third-party content.
- Age rating: 🤖 fills it in.

### E3. Pricing and Availability
- **Pricing and Availability** on the left. Price: **0.00 (Free)**.
- **App Availability → Set Up Availability → All Countries or Regions → Confirm**, except as decided in E5. Apple requires this before you can submit.
- The Paid Apps agreement isn't needed for free apps.

### E4. App Privacy
1. Privacy policy: 🤖 fills it in.
2. **Get Started** → do you or your partners collect data? **Yes** (AdMob does).
3. Tick:

| Apple's name | Why |
|---|---|
| Coarse Location | estimated from the IP address |
| Device ID | ads |
| Product Interaction | ads and measurement |
| Advertising Data | ads |
| Crash Data | the ad software |
| Performance Data | the ad software |
| Other Diagnostic Data | the ad software |

4. Purposes: **Third-Party Advertising**, **Developer's Advertising** and **Analytics**. Crash Data: only **Analytics**. Used for tracking: **No**, because the games never ask for the advertising identifier. Google's file says yes for Device ID, so Roni decides that one.
5. Linked to the person, from the privacy file in Google's ad software 13.13.0: **Yes** for Coarse Location, Device ID, Product Interaction and Advertising Data, **No** for the three diagnostics. After an update of the ad software compare again, also with Google's list: https://developers.google.com/admob/ios/privacy/data-disclosure
6. **Publish**.

### E5. European trader status
Apple asks every developer, for the whole account: **Business → Agreements → Compliance → Digital Services Act → Complete Compliance Requirements**. It may already be answered because of Orbit. For a single app: the app → **App Compliance → Digital Services Act → Edit**.
- A **trader's** address, phone number and email are shown publicly on the App Store page in the EU.
- Apple names an ad-sponsored app as one of the signs of a trader, so these games probably count. This isn't legal advice: read [Apple's explanation](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-compliance-information), and ask someone if you're unsure.
- **Don't want your home address there?** Apple accepts a PO box for individuals. Or leave the 27 EU countries out in E3.

### E6. App Review
On the page of version 1.0, under **App Review Information**: your first and last name, phone number and email. Sign-in required: **No**. The notes for Apple come from 🤖.

---

## F. Upload and try
1. 🤖 `UPLOAD=dry`, `STEPS=check`: builds and signs without uploading.
2. 🤖 `UPLOAD=1`, `STEPS=listing leaderboards attach`: uploads the app, texts, pictures and rankings.
3. 👤 App Store Connect → Loop the Sheep → **TestFlight** → **+** next to **Internal Testing** → group `Me`, automatic distribution on → **Create**. Then the group → **Invite Testers** → tick yourself → **Add**. A build can be tested for 90 days.
4. 👤 Install Apple's **TestFlight** app on the iPhone, open the invitation email, install the game.
5. 👤 Try this list:
   - [ ] The game opens, no black box with technical text at the top
   - [ ] Play ten minutes. Nothing jumps, gets stuck or ignores your finger
   - [ ] No ad in the first five rounds
   - [ ] After losing, **Keep going** shows an ad and then the round continues
   - [ ] An ad between rounds can be closed, and the game goes on, with sound
   - [ ] Close the app and open it again: scores and coins are still there
   - [ ] Airplane mode: the game still works
   - [ ] Game Center shows the rankings, a reminder can be switched on
   - [ ] **Privacy** opens
6. No ads at all? That can be normal before the release, because AdMob limits apps that aren't in a store. Try with your iPhone registered as a test device, so that you've seen an ad play at least once.
7. 👤 Read the store page in App Store Connect: name, pictures, texts.

---

## G. Submit
1. 👤 Say clearly in the chat: "Submit Loop the Sheep."
2. 🤖 `UPLOAD=0`, `STEPS=submit`.
3. Apple emails the result. After a yes, **the game goes live by itself**.
4. After a no: copy Apple's message from App Store Connect to Claude. Don't submit again without a change.

---

## H. When it's live 👤
0. **The link works at once, search comes later, country by country.** Loop the Sheep came out on December 26, 2026 at 1 PM (New York). Seven hours later the App Store's search found it in Israel and Brazil, but not yet in the US and the UK. After twenty hours it was there, too, in the US in first place for its name. A link belongs into Safari, not into the search field of the App Store. To look without a phone: `https://apps.apple.com/us/iphone/search?term=loop%20the%20sheep` (`br`, `il`, `gb` for other countries). If a game is still missing for its exact name after three days, write to Apple's developer support. Don't rename a game that has just come out: search would have to learn it again.
1. **AdMob → Apps → View all apps → Add store, next to the game.** Paste the whole App Store address into the search. On the first day only the address finds the game, not its number or its name (seen on December 26, 2026). It works before Google has approved the account, too. If nothing is found, try again after 24 to 48 hours.
2. **Verify app** starts by itself after saving. "Your details don't match" on the first day only means that Google hasn't read `app-ads.txt` yet. It does that by itself within about 24 hours. If it still says so after two days, compare the file with the line AdMob shows, and the website in the App Store page.
3. AdMob then reviews the app, usually within a few days, and emails you. **Until then it shows only a few ads.**
4. **Every day for a week:** App Store Connect → Analytics → how many people return the next day. Above 30% is strong. Well below 20%: improve it before the next game.
5. A few days later: the next game, from A2.

### Getting paid
- At 10 US dollars Google mails a letter with a 6-digit PIN to your address. Enter it within 4 months.
- Google pays on the 21st of the month once your balance reaches the payment threshold, usually 100 US dollars. The exact amount for your currency is under **Payments**.
- Add your bank account when AdMob offers it. Apple needs no bank account for free games with ads.
- Ad income is taxable. Check what applies where you live.

---

## All five games

| Order | AdMob name | Store name | Bundle ID | SKU | Second category |
|---|---|---|---|---|---|
| 1 | Loop the Sheep | Loop the Sheep: Lasso Game | com.ronikriger.loopsheep | loopsheep | Casual, Action |
| 2 | Cuddle Pile | Cuddle Pile: Merge Animals | com.ronikriger.cuddlepile | cuddlepile | Casual, Puzzle |
| 3 | Dangle | Dangle: Spider Swing | com.ronikriger.dangle | dangle | Casual, Action |
| 4 | Gum Panic | Gum Panic: Bubble Blow | com.ronikriger.gumpanic | gumpanic | Casual, Action |
| 5 | Clean Cut | Clean Cut: Slice in Half | com.ronikriger.cleancut | cleancut | Casual, Puzzle |

The order after the first game is a suggestion. The key (C) and the website (B) are done once. Everything else is per game.

## When something goes wrong
| What you see | What to do |
|---|---|
| Bundle ID isn't in the list | Step D hasn't run or failed. Read its log, then reload the page |
| "The App Store key is not in this repo's secrets yet" | A name is misspelled. Compare with `gh secret list` |
| Error 401 from Apple | Key ID, Issuer ID and file don't belong together. Set all three again |
| Error 403 from Apple | The key isn't Admin, or an agreement under Business is waiting |
| "has no AdMob ids in apps.json yet" | Step A6 is missing |
| app-ads.txt not found | Open the address in a browser. Marketing URL and website must be exactly the same. Wait 24 hours |
| Rejected because of 4.3 (similar apps) | Don't argue in a hurry. Explain the game's own mechanic, and wait with the next game |
