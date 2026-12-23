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
  try {
    const { keys } = await plugin('Preferences').keys();
    for (const key of keys) if (localStorage.getItem(key) === null) { const { value } = await plugin('Preferences').get({ key }); if (value !== null) localStorage.setItem(key, value); }
  } catch { /* first start, or nothing to bring back */ }
}

export async function init() {
  if (!isNative || started) return;
  started = true;
  plugin('GameCenter').signIn().then((r) => { signedIn = r.signedIn; say(`Game Center: ${signedIn}`); }).catch(() => {});
  startAds();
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
      c = await within(15000, ad.requestConsentInfo(), 'consent');
      if (!c.canRequestAds && c.isConsentFormAvailable) c = await ad.showConsentForm();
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

export async function interstitial(toast) {
  if (!isNative) { toast('An ad would play here'); await wait(900); return true; }
  if (!ready.interstitial) return false;
  const ad = plugin('AdMob');
  let subs = [];
  try {
    let closed;
    const done = new Promise((r) => { closed = r; });
    subs = [await ad.addListener('interstitialAdDismissed', closed), await ad.addListener('interstitialAdFailedToShow', closed)];
    await ad.showInterstitial();
    await done;
    return true;
  } catch { return false; } finally { subs.forEach((s) => s.remove()); load('interstitial'); }
}

export const rewardedReady = () => !isNative || ready.rewarded;

export async function rewarded(toast) {
  if (!isNative) { toast('An ad would play here'); await wait(900); return true; }
  if (!ready.rewarded) return false;
  const ad = plugin('AdMob');
  let earned = false, subs = [];
  try {
    let closed;
    const done = new Promise((r) => { closed = r; });
    subs = [
      await ad.addListener('onRewardedVideoAdReward', () => { earned = true; }),
      await ad.addListener('onRewardedVideoAdDismissed', closed),
      await ad.addListener('onRewardedVideoAdFailedToShow', closed),
    ];
    ad.showRewardVideoAd().catch(closed);
    await done;
    return earned;
  } catch { return false; } finally { subs.forEach((s) => s.remove()); load('rewarded'); }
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

// Game Center. `best` and `daily` are the two leaderboards every game has.
export const hasBoards = () => signedIn;
export const showBoards = () => plugin('GameCenter').show().catch(() => {});
export function submitScore(board, score) {
  if (signedIn && score > 0) plugin('GameCenter').submit({ board, score }).catch(() => {});
}
export function askForReview() {
  if (isNative) plugin('GameCenter').askForReview().catch(() => {});
}

// In some countries people may change their answer about ads at any time.
export const privacyChoices = () => choices;
export const openPrivacyChoices = () => plugin('AdMob').showPrivacyOptionsForm().catch(() => {});

// One reminder a day for the next week, from tomorrow. Whoever stays away longer isn't bothered any more.
export async function remind(on, name) {
  if (!isNative) return false;
  const n = plugin('LocalNotifications'), ids = [1, 2, 3, 4, 5, 6, 7];
  try {
    await n.cancel({ notifications: ids.map((id) => ({ id })) });
    if (!on) return true;
    if ((await n.requestPermissions()).display !== 'granted') return false;
    const at = (days) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(18, 20, 0, 0); return d; };
    await n.schedule({ notifications: ids.map((id) => ({ id, title: name, body: "Today's run is new. Everyone gets the same one.", schedule: { at: at(id) } })) });
    return true;
  } catch { return false; }
}
