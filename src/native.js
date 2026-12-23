// What the phone does better than a web page: ads, haptics, the share sheet.
// In a browser every call has a harmless stand-in, so the games play the same.
import { Capacitor, registerPlugin } from '@capacitor/core';

export const isNative = Capacitor.isNativePlatform();
const plugins = isNative ? Object.fromEntries(['AdMob', 'Haptics', 'Share'].map((name) => [name, registerPlugin(name)])) : {};
const plugin = (name) => plugins[name];

// Google's public test ads. The real ids replace them per game, when Roni has an AdMob account.
const ADS = globalThis.PA_ADS || { interstitial: 'ca-app-pub-3940256099942544/4411468910', rewarded: 'ca-app-pub-3940256099942544/1712485313', test: true };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
let started = false, canAsk = false;
const ready = { interstitial: false, rewarded: false };

export async function init() {
  if (!isNative || started) return;
  started = true;
  const ad = plugin('AdMob');
  if (!ad) return;
  try {
    // Consent first (Google's form where the law wants one), ads after.
    let c = await ad.requestConsentInfo();
    if (!c.canRequestAds && c.isConsentFormAvailable) c = await ad.showConsentForm();
    if (!c.canRequestAds) return;
    await ad.initialize({ initializeForTesting: ADS.test, maxAdContentRating: 'General' });
    canAsk = true;
    load('interstitial');
    load('rewarded');
  } catch { /* offline: the games work without ads */ }
}

async function load(kind) {
  if (!canAsk) return;
  ready[kind] = false;
  try {
    const options = { adId: ADS[kind], isTesting: ADS.test };
    await (kind === 'rewarded' ? plugin('AdMob').prepareRewardVideoAd(options) : plugin('AdMob').prepareInterstitial(options));
    ready[kind] = true;
    console.log(`${kind} ad ready`);
  } catch { setTimeout(() => load(kind), 60000); }
}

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

export async function share(text) {
  try {
    if (isNative && plugin('Share')) { await plugin('Share').share({ text }); return 'shared'; }
    if (navigator.share) { await navigator.share({ text }); return 'shared'; }
  } catch (e) { if (isNative || e?.name === 'AbortError') return 'closed'; }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
}
