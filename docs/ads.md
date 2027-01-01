# Ads: Unity LevelPlay

Since December 28, 2026. LevelPlay asks every ad network that is switched on and shows the ad that pays most. Google's AdMob declined the account on December 27, 2026, without a reason. If Google ever says yes, AdMob can join in here as one more network, without another ad software in the games.

**Never:** tap our own real ads, watch them just to test, or let a bot do either. Unity calls all of that invalid activity (https://unity.com/legal/invalid-activity-policy), and it can cost the account with the income in it. Don't ask friends to, either. **Only Roni:** signs in, creates and pastes keys, enters payment and tax details, accepts terms.

## The five games
| Game | LevelPlay app key | Between rounds (interstitial) | By choice (rewarded) | Game ID at Unity Ads |
|---|---|---|---|---|
| Loop the Sheep | `2b105e9e5` | `z16gwftmhciv3ae3` | `crz0vqkx47yu6rdb` | 800562646 |
| Dangle | `2b1aaddd5` | `mlmxozz7qbn7a0gy` | `0vgb7cka6rqsn6nu` | 800562651 |
| Gum Panic | `2b1abc3f5` | `lbolt8x5tw1vk4sv` | `apv9t7mtzqybbetq` | 800563992 |
| Cuddle Pile | `2b1ac3705` | `ylajocj113xzqu7r` | `9u5wcdagjj5fdr7t` | 800563998 |
| Clean Cut | `2b1acaa15` | `wfen1fwgolrovttf` | `po3c94h4iqpiw1xk` | 800564007 |

The first three columns are in `apps.json`. At Unity Ads every game has the placements `BP_Interstitial_iOS` and `BP_Rewarded_iOS`; they belong to the network "UnityAds" inside LevelPlay (Setup, Instances). It bids in all five games since December 28, 2026. All of these ids are in the finished apps anyway, so they aren't secret. Keys for reports are: they only ever go from Unity's page into LevelPlay's form, by Roni's hand.

## Where everything is
- LevelPlay: https://platform.ironsrc.com/partners/next/mediation/apps (apps, ad units, networks, reports). In the first months of 2027 it moves into Unity's dashboard by itself.
- Unity Ads: https://cloud.unity.com/home/monetization (placements, payments; Settings has the website for `app-ads.txt` and the API key).
- `site/public/app-ads.txt`: Google's line, then Unity's list. Unity shows the current list under Settings, Organization, App-ads.txt, and says there whether ours is complete. After a new network add its lines too, and deploy: `cd site && npx firebase-tools deploy --only hosting`.

## A new game
1. LevelPlay, Add app: "Not live yet", iOS, COPPA "Not directed". Two ad units: `Between rounds` (Interstitial) and `By choice` (Rewarded, reward `Second chance or coins`, 1). The app key and both ids go into `apps.json` as `"ads": { "key": …, "interstitial": …, "rewarded": … }`.
2. Unity Ads: the same game with both placements. Then in LevelPlay, Setup, Instances, UnityAds: the Game ID, and two instances for "All Countries", `Between rounds` (Interstitial) and `By choice` (Rewarded), each with its placement.
3. When it is in the App Store: open the game in LevelPlay and add its store link.

## In the games
- `native/ads` is our own plugin around the LevelPlay kit (`region`, `start`, `choose`, `load`, `show`), `src/native.js` decides when. Without an answer or without internet the games just go on without ads and ask again every minute.
- **How long an ad is, the network alone decides.** Unity Ads has no setting for it any more, and none for skipping: in the new dashboard a placement only has a name (looked on December 29, 2026; others don't find one either: https://discussions.unity.com/t/1742173, https://discussions.unity.com/t/1690286). Its help still describes "Allow skip". Ad Controls, Ad Review shows the videos that ran: of the first four real ads two had one of 97 and one of 115 seconds. So the game measures how long an ad was in the way (`adTook` in `src/native.js`, `took` in what it keeps about ads), and after a long one there is a longer break: the next ad between rounds comes after four times as long at the earliest, three times as long of it played (`adDue`). An ad of up to 30 seconds changes nothing. An ad counts as soon as it is on the screen: whoever quits the game out of a long one isn't met by the next. Never call them short videos in a text.
- No question about tracking (ATT): the games never ask for the advertising identifier. In the EU, the EEA, the UK and Switzerland they ask once whether ads may be picked for the player (`mustAsk` in `src/native.js`, the page is `askAboutAds` in `src/kit.js`); the answer can be changed under Privacy, Ad choices.
- **Test ads are our own since January 1, 2027.** Unity's public demo app gave "Mediation No fill" from December 31, 2026 on, here and at GitHub: that was the day Unity had announced for the end of the ironSource Exchange (https://unity.com/products/ironsource-ads-sunset). Real ads come from Unity Ads, which goes on. With `PA_TESTADS=1`, `scripts/ios.mjs` puts `scripts/ad-bot/StandIn.swift` into a copy of our plugin in the place of LevelPlay's ad classes. So a test shows that everything of ours works (loading, covering, closing, late rewards, no ad), but nothing about Unity's own part: after a new version of LevelPlay or an adapter, somebody has to see real ads load (next line), and the income afterwards. `native/ads` itself never contains the stand-in.
- Do ads load with the real keys? Build without `PA_TESTADS`, start the game in the simulator and read the console: `ads: full ad from unityads`, `ads: rewarded ad from unityads`. Only let them load. On December 28, 2026 both came within seconds in all five games. Take the game off the simulator afterwards, so that nobody taps a real ad. The line about "new privacy APIs" is Unity's hint that nobody was asked about ads, which is right outside Europe.
- On an iPad the ad fills the game's own window, and its close button is at the top right, away from the window's buttons (iPadOS 26.3, tried on December 28, 2026 with a test ad; the round went on afterwards).
- GitHub sometimes refuses to hand out the ad kits (error 429). `scripts/kits.sh` fetches them signed in.
- Another network needs: an account there (Roni), its adapter in `native/ads/Package.swift`, its SKAdNetwork ids in `scripts/ios.mjs`, its lines in `app-ads.txt`, its name in `PRIVACY.md`, and a look at Apple's privacy answers.

## Does it work?
- **Real ads:** LevelPlay, Reports, "Real time pivot" shows every view within minutes, and with "Add" also the game, the app version and the hour. Its clock is UTC. The page "Performance" is hours behind: $0 there doesn't mean that nothing was counted. The first real views from the App Store were there on December 29, 2026: ads by choice and an ad between two rounds in Loop the Sheep 2.0.2, on iOS 27.3.1, and they paid.
- **Everything around the ads:** `npm run build && scripts/ad-bot.sh loopsheep 8`. Two bots play in the simulator, one on an iPhone, one on an iPad, and watch test ads: does it open and close, does the reward come, does the round go on, does no ad come too early? Works for all five games. `STARS=1` in front starts them where Apple's question for stars and an ad come at the same moment. That is how they found, on December 29, 2026, that the question could lie on top of an ad, or over a round that went on underneath. Since then an ad waits until the question is gone or isn't coming (three seconds), whoever was asked gets no ad between rounds in that break, and a round under the question pauses. Apple's question has a window of its own, which only announces itself: `covered` in `native/game-center`. Should iOS ever go on reporting a question that is gone, a finger that reaches the game ends the wait. With `STARS=1` the script also reads in the game's own log that the question came and was gone before the first ad. Right on iOS 26.3 and on iOS 27.2 at GitHub, where `.github/workflows/bots.yml` repeats it after every change to ads. Unity often has no test ad there: "No fill" in that log is not our mistake. Once, on iOS 27.2, a video ad stayed black there with a spinner and never got a close button, although a plain video plays fine on those machines. The test ads come from ironSource. All real views up to December 29, 2026 came from Unity Ads ("Ad Source" in the pivot), which has a player of its own, and ironSource stops on December 31. Should an ad from Unity ever hang like that, look closer. `scripts/ios.mjs` refuses to build the bot into an app with real ads.
- **Test ads on a real iPhone, in the version from the App Store:** no good way known. Unity's list of test devices needs the advertising identifier, which the games never ask for, and the switch "Force test mode ON for all devices" did nothing for a developer whose game doesn't ask for it either (https://discussions.unity.com/t/1742885).

## Money
- What LevelPlay itself and Unity Ads earn, Unity pays about 60 days after the end of the month, from 100 US dollars on. Every other network pays by itself. Roni enters the bank account and tax details at Unity under Payments.
- ironSource Exchange, the network that came with LevelPlay, stops on December 31, 2026. So Unity Ads has to be on.
- More networks that bid mean more money per ad (Liftoff, InMobi, Mintegral, AppLovin). Most want to see players first: add them when a game has some.
