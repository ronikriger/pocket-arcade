// What the phone does better than a web page: ads, haptics, the share sheet.
// In a browser every call has a harmless stand-in, so the games play the same.
import { Capacitor, registerPlugin } from '@capacitor/core';

export const isNative = Capacitor.isNativePlatform();
const plugins = isNative ? Object.fromEntries(['AdMob', 'Haptics', 'Share', 'LocalNotifications', 'GameCenter', 'Preferences'].map((name) => [name, registerPlugin(name)])) : {};
const plugin = (name) => plugins[name];

// Google's public test ads. The real ids replace them per game, when Roni has an AdMob account.
const ADS = globalThis.PA_ADS || { interstitial: 'ca-app-pub-3940256099942544/4411468910', rewarded: 'ca-app-pub-3940256099942544/1712485313', test: true };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const said = [];
function say(line) {
  console.log(line);
  if (!globalThis.PA_DEBUG) return;
  said.push(line);
  let box = document.getElementById('pa-debug');
  if (!box) document.body.append(box = Object.assign(document.createElement('pre'), { id: 'pa-debug', style: 'position:fixed;z-index:99;left:0;right:0;top:120px;margin:0;padding:8px;background:#000;color:#fff;font:15px/1.3 monospace;white-space:pre-wrap' }));
  box.textContent = said.slice(-14).join('\n');
}
let started = false, canAsk = false, signedIn = false, choices = false;
const ready = { interstitial: false, rewarded: false }, loadedAt = {};
export const stale = (at, now = Date.now()) => now - at > 50 * 60000; // Google's ads expire after an hour

// iOS may empty a web view's storage when the phone is full. So everything is also kept in the app's own settings.
export function keep(key, value) {
  if (isNative) plugin('Preferences').set({ key, value: JSON.stringify(value) }).catch(() => {});
}
export async function restore() {
  if (!isNative) return;
  const bring = async () => {
    const { keys } = await plugin('Preferences').keys();
    for (const key of keys) if (localStorage.getItem(key) === null) { const { value } = await plugin('Preferences').get({ key }); if (value !== null) localStorage.setItem(key, value); }
  };
  try { await within(3000, bring(), 'storage'); } catch { /* first start, nothing to bring back, or no answer: the game starts anyway */ }
}

// What the game wants to know: somebody is signed in, something lies over the game, and whether this is a quiet moment.
let game = { signedIn() {}, cover() {}, quiet: () => true };
export async function init(hooks) {
  game = { ...game, ...hooks };
  if (!isNative || started) return;
  started = true;
  const center = plugin('GameCenter').signIn();
  under(center);
  center.then((r) => { signedIn = r.signedIn; say(`Game Center: ${signedIn}`); if (signedIn) game.signedIn(); }).catch(() => {});
  plugin('GameCenter').addListener('away', () => game.cover()).catch(() => {}); // notification centre, control centre, a call
  // An ad that turns up late lies over a round that has begun: the round waits.
  for (const event of ['interstitialAdShowed', 'onRewardedVideoAdShowed']) plugin('AdMob').addListener(event, () => game.cover()).catch(() => {});
  startAds();
}

// Apple's and Google's sheets come when they like. As long as one is being asked for, look whether it lies over the game.
async function under(sheet) {
  let open = true;
  sheet.catch(() => {}).finally(() => { open = false; });
  for (let i = 0; open && i < 300; i++) { // a minute and a half: after that nobody is coming any more
    if (await plugin('GameCenter').covered().then((r) => r.covered, () => false)) game.cover();
    await wait(300);
  }
}

// Google's services sometimes don't answer at all. Then waiting has to end too.
export const within = (ms, promise, what) => {
  let clock;
  return Promise.race([promise, new Promise((_, no) => { clock = setTimeout(() => no(new Error(`${what}: no answer`)), ms); })]).finally(() => clearTimeout(clock));
};

async function startAds() {
  const ad = plugin('AdMob');
  try {
    // Consent first (Google's form where the law wants one), ads after.
    let c;
    say('ads: asking for consent');
    try {
      c = await within(15000, ad.requestConsentInfo(globalThis.PA_EEA ? { debugGeography: 1 } : {}), 'consent');
      if (!c.canRequestAds && c.isConsentFormAvailable) {
        while (!game.quiet()) await wait(400); // never in the middle of a round
        const form = ad.showConsentForm();
        under(form);
        c = await form;
      }
    } catch (e) {
      say(`consent check failed: ${e?.message}`);
      if (!ADS.test) throw e; // real ads never without an answer
      c = { canRequestAds: true };
    }
    say(`ads: consent ${c.status}, allowed ${c.canRequestAds}`);
    choices = c.privacyOptionsRequirementStatus === 'REQUIRED';
    if (!c.canRequestAds) { say('no ads: no consent'); return; }
    await within(30000, ad.initialize({ initializeForTesting: ADS.test, maxAdContentRating: 'General' }), 'start');
    say('ads: started');
    canAsk = true;
    load('interstitial');
    load('rewarded');
  } catch (e) { say(`ads: not started, ${e?.message}`); setTimeout(startAds, 60000); } // probably offline: the games work without ads, and this tries again
}

async function load(kind) {
  if (!canAsk) return;
  ready[kind] = false;
  try {
    const options = { adId: ADS[kind], isTesting: ADS.test };
    await within(60000, kind === 'rewarded' ? plugin('AdMob').prepareRewardVideoAd(options) : plugin('AdMob').prepareInterstitial(options), 'load');
    ready[kind] = true; loadedAt[kind] = Date.now();
    say(`${kind} ad ready`);
  } catch (e) { say(`${kind} ad failed: ${e?.message}`); setTimeout(() => load(kind), 60000); }
}

// Coming back after a while: fetch fresh ads before anybody asks for one.
globalThis.document?.addEventListener?.('visibilitychange', () => { if (!document.hidden && canAsk) for (const kind of Object.keys(ready)) if (ready[kind] && stale(loadedAt[kind])) load(kind); });

// If Google's "closed" never arrives, the first touch that reaches the game says the same: there is no ad in the way any more.
// `seen.at` is when it came up. An impatient tap before that doesn't count for a while: the ad may only be slow.
const touched = (seen) => new Promise((done) => {
  const from = Date.now(), on = () => { if (Date.now() > (seen.at ? seen.at + 1000 : from + 4000)) { removeEventListener('pointerdown', on, true); done(); } };
  addEventListener('pointerdown', on, true);
});

export async function interstitial(toast) {
  if (!isNative) { toast('An ad would play here'); await wait(900); return true; }
  if (!ready.interstitial) return false;
  const ad = plugin('AdMob'), seen = { at: 0 };
  let subs = [];
  try {
    let closed;
    const done = new Promise((r) => { closed = r; });
    subs = [await ad.addListener('interstitialAdShowed', () => { seen.at = Date.now(); }), await ad.addListener('interstitialAdDismissed', closed), await ad.addListener('interstitialAdFailedToShow', closed)];
    await Promise.race([ad.showInterstitial().then(() => done), touched(seen)]);
    return true;
  } catch { return false; } finally { subs.forEach((s) => s.remove()); load('interstitial'); }
}

export const rewardedReady = () => !isNative || ready.rewarded;

// 'earned', 'closed' before the end, or 'failed' when there was none to see.
export async function rewarded(toast) {
  if (!isNative) { toast('An ad would play here'); await wait(900); return 'earned'; }
  if (!ready.rewarded) return 'failed';
  const ad = plugin('AdMob'), seen = { at: 0 };
  let earned = false, subs = [];
  try {
    let closed;
    const done = new Promise((r) => { closed = r; });
    subs = [
      await ad.addListener('onRewardedVideoAdShowed', () => { seen.at = Date.now(); }),
      await ad.addListener('onRewardedVideoAdReward', () => { earned = true; }),
      await ad.addListener('onRewardedVideoAdDismissed', closed),
      await ad.addListener('onRewardedVideoAdFailedToShow', closed),
    ];
    ad.showRewardVideoAd().catch(closed);
    await Promise.race([done, touched(seen)]);
    return earned ? 'earned' : seen.at ? 'closed' : 'failed';
  } catch { return 'failed'; } finally { subs.forEach((s) => s.remove()); load('rewarded'); }
}

export function haptic(kind = 'light') {
  const h = plugin('Haptics');
  if (isNative && h) {
    if (kind === 'success' || kind === 'error') h.notification({ type: kind.toUpperCase() }).catch(() => {});
    else h.impact({ style: kind.toUpperCase() }).catch(() => {});
  } else { try { navigator.vibrate?.({ light: 8, medium: 16, heavy: 30, success: 30, error: 50 }[kind]); } catch { /* fine */ } }
}

export async function share(message) {
  const text = globalThis.PA_STORE ? `${message}\nhttps://apps.apple.com/app/id${globalThis.PA_STORE}` : message; // whoever gets it can play right away
  try {
    if (isNative && plugin('Share')) { await plugin('Share').share({ text }); return 'shared'; }
    if (navigator.share) { await navigator.share({ text }); return 'shared'; }
  } catch (e) { if (isNative || e?.name === 'AbortError') return 'closed'; }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
}

// Opens in Safari, outside the game.
export const openLink = (url) => { globalThis.open(url, '_blank'); };

// Game Center. `best` and `daily` are the two leaderboards every game has.
export const hasBoards = () => signedIn;
export const showBoards = () => plugin('GameCenter').show().catch(() => {});
export function submitScore(board, score) {
  if (signedIn && score > 0) plugin('GameCenter').submit({ board, score }).catch(() => {});
}
// An iPad shows the game in a window, with the window's own buttons at the top left.
export const onPad = () => (isNative ? plugin('GameCenter').device().then((r) => !!r.pad, () => false) : Promise.resolve(false));
// While a round is running, a swipe that starts at the edge of the screen belongs to the game, not to the phone.
export function playing(on) {
  if (isNative) plugin('GameCenter').playing({ on }).catch(() => {});
}
export function askForReview() {
  if (isNative) plugin('GameCenter').askForReview().catch(() => {});
}

// In some countries people may change their answer about ads at any time.
export const privacyChoices = () => choices;
export const openPrivacyChoices = () => plugin('AdMob').showPrivacyOptionsForm().catch(() => {});

// One reminder a day for the next week, from tomorrow. Whoever stays away longer isn't bothered any more.
export async function remind(on, name, news) {
  if (!isNative) return false;
  const n = plugin('LocalNotifications'), ids = [1, 2, 3, 4, 5, 6, 7];
  try {
    await n.cancel({ notifications: ids.map((id) => ({ id })) });
    if (!on) return true;
    if ((await n.requestPermissions()).display !== 'granted') return false;
    const at = (days) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(18, 20, 0, 0); return d; };
    await n.schedule({ notifications: ids.map((id) => ({ id, title: name, body: `${news[0].toUpperCase()}${news.slice(1)}, the same for everyone.`, schedule: { at: at(id) } })) });
    return true;
  } catch { return false; }
}
