// What the phone does better than a web page: ads, haptics, the share sheet.
// In a browser every call has a harmless stand-in, so the games play the same.
import { Capacitor, registerPlugin } from '@capacitor/core';

export const isNative = Capacitor.isNativePlatform();
const plugins = isNative ? Object.fromEntries(['Ads', 'Haptics', 'Share', 'LocalNotifications', 'GameCenter', 'Preferences'].map((name) => [name, registerPlugin(name)])) : {};
const plugin = (name) => plugins[name];

// Unity's public demo app. Its test ads ended with the year 2026, test builds bring their own (scripts/ad-bot/StandIn.swift). The real keys replace it per game (`ads` in apps.json).
const ADS = globalThis.PA_ADS || { key: '8545d445', interstitial: 'wmgt0712uuux8ju4', rewarded: 'qwouvdrkuwivay5q', test: true };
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
export const stale = (at, now = Date.now()) => now - at > 50 * 60000; // most networks' ads expire after an hour

// On a website for games (src/portal.js) the site's own ads and storage take the place of the iPhone's.
let site = null;
export const join = (s) => { site = s; };
// Which ads this result offers: on the iPhone whatever is loaded, a site has rules of its own. `due`: an ad comes before the next round anyway.
export const offers = (what, round, due) => (site ? site.offers(what, round, due) : rewardedReady());
export const free = () => !!site?.free; // the second chance costs no ad there

// iOS may empty a web view's storage when the phone is full. So everything is also kept in the app's own settings.
export function keep(key, value) {
  site?.keep(key, value);
  if (isNative) plugin('Preferences').set({ key, value: JSON.stringify(value) }).catch(() => {});
}
export async function restore() {
  if (site) return site.restore();
  if (!isNative) return;
  const bring = async () => {
    const { keys } = await plugin('Preferences').keys();
    for (const key of keys) if (localStorage.getItem(key) === null) { const { value } = await plugin('Preferences').get({ key }); if (value !== null) localStorage.setItem(key, value); }
  };
  try { await within(3000, bring(), 'storage'); } catch { /* first start, nothing to bring back, or no answer: the game starts anyway */ }
}

// What the game wants to know: somebody is signed in, something lies over the game. What it is asked: is this a quiet moment, and may ads be picked for this player?
let game = { signedIn() {}, cover() {}, quiet: () => true, ask: async () => false };
export async function init(hooks) {
  game = { ...game, ...hooks };
  if (!isNative || started) return;
  started = true;
  const center = plugin('GameCenter').signIn();
  under(center);
  center.then((r) => { signedIn = r.signedIn; say(`Game Center: ${signedIn}`); if (signedIn) game.signedIn(); }).catch(() => {});
  plugin('GameCenter').addListener('away', () => game.cover()).catch(() => {}); // notification centre, control centre, a call
  // An ad that turns up late lies over a round that has begun: the round waits.
  plugin('Ads').addListener('shown', () => game.cover()).catch(() => {});
  startAds();
}

// Apple's sheets come when they like. As long as one is being asked for, look whether it lies over the game.
async function under(sheet) {
  let open = true;
  sheet.catch(() => {}).finally(() => { open = false; });
  for (let i = 0; open && i < 300; i++) { // a minute and a half: after that nobody is coming any more
    if (await covered()) game.cover();
    await wait(300);
  }
}
const covered = () => within(1000, plugin('GameCenter').covered(), 'covered').then((r) => r.covered, () => false);

// Services on the internet sometimes don't answer at all. Then waiting has to end too.
export const within = (ms, promise, what) => {
  let clock;
  return Promise.race([promise, new Promise((_, no) => { clock = setTimeout(() => no(new Error(`${what}: no answer`)), ms); })]).finally(() => clearTimeout(clock));
};

// Where the law wants people to be asked before an ad may be picked for them: the EU, its neighbours in the EEA, the United Kingdom and Switzerland.
const ASK = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' '));
const NOT_THERE = /^Europe\/(Moscow|Kaliningrad|Samara|Saratov|Volgograd|Astrakhan|Ulyanovsk|Kirov|Minsk|Istanbul|Kiev|Kyiv|Uzhgorod|Zaporozhye|Simferopol|Chisinau|Tiraspol|Belgrade|Sarajevo|Skopje|Podgorica|Tirane)$/;
// By the phone's own country or by its clock: whoever travels there is asked, too.
export const mustAsk = ({ country = '', zone = '' } = {}) => ASK.has(country) || (/^Europe\//.test(zone) && !NOT_THERE.test(zone)) || /^(Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)|Arctic\/Longyearbyen|Asia\/(Nicosia|Famagusta)|Africa\/Ceuta)$/.test(zone);

const answer = () => { try { return JSON.parse(localStorage.getItem('adchoice')); } catch { return null; } };
const decide = (yes) => { try { localStorage.setItem('adchoice', JSON.stringify(yes)); } catch { /* this visit only */ } keep('adchoice', yes); };

async function startAds() {
  const ad = plugin('Ads');
  try {
    const here = await within(3000, ad.region(), 'region').catch(() => ({ zone: Intl.DateTimeFormat().resolvedOptions().timeZone }));
    choices = !!globalThis.PA_EEA || mustAsk(here);
    let personal = answer();
    if (choices && typeof personal !== 'boolean') {
      while (!game.quiet()) await wait(400); // never in the middle of a round
      say('ads: asking first');
      personal = await game.ask();
      decide(personal);
    }
    say(`ads: ${choices ? (personal ? 'picked for this player' : 'the same for everybody') : 'nobody has to be asked here'}`);
    await within(30000, ad.start({ key: ADS.key, ...(choices ? { personal } : {}) }), 'start');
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
    await within(60000, plugin('Ads').load({ kind, unit: ADS[kind] }), 'load');
    ready[kind] = true; loadedAt[kind] = Date.now();
    say(`${kind} ad ready`);
  } catch (e) { say(`${kind} ad failed: ${e?.message}`); setTimeout(() => load(kind), 60000); }
}

// Coming back after a while: fetch fresh ads before anybody asks for one.
globalThis.document?.addEventListener?.('visibilitychange', () => { if (!document.hidden && canAsk) for (const kind of Object.keys(ready)) if (ready[kind] && stale(loadedAt[kind])) load(kind); });

// If "closed" never arrives, the first touch that reaches the game says the same: there is no ad in the way any more.
// `seen.at` is when it came up. An impatient tap before that doesn't count for a while: the ad may only be slow.
const touched = (seen) => new Promise((done) => {
  const from = Date.now(), on = () => { if (Date.now() > (seen.at ? seen.at + 1000 : from + 4000)) { removeEventListener('pointerdown', on, true); done(); } };
  addEventListener('pointerdown', on, true);
});

// How many seconds the last ad was in the way. Whoever left the game from it for longer gets no endless peace.
let took = 0;
export const adTook = () => (site ? site.took : took);

// Shows the ad that is waiting. Says whether one was seen, and whether it was watched to the end. `up` is called as soon as it is on the screen.
async function present(kind, up) {
  if (!ready[kind]) return { seen: false, earned: false };
  const seen = { at: 0 }, from = Date.now();
  let sub;
  try {
    sub = await plugin('Ads').addListener('shown', (e) => { if (e.kind === kind) { seen.at = Date.now(); up?.(); } });
    const how = await Promise.race([plugin('Ads').show({ kind }), touched(seen)]);
    took = Math.min(120, Math.round((Date.now() - from) / 1000));
    return { seen: !!seen.at || !!how, earned: !!how?.earned };
  } catch { return { seen: false, earned: false }; } finally { sub?.remove(); load(kind); }
}

export async function interstitial(toast, up) {
  if (site) return site.midgame(up);
  if (!isNative) { toast('An ad would play here'); await wait(900); return true; }
  return (await present('interstitial', up)).seen;
}

export const rewardedReady = () => !isNative || ready.rewarded;

// 'earned', 'closed' before the end, or 'failed' when there was none to see.
export async function rewarded(toast, up) {
  if (site) return site.rewarded(up);
  if (!isNative) { toast('An ad would play here'); await wait(900); return 'earned'; }
  const { seen, earned } = await present('rewarded', up);
  return earned ? 'earned' : seen ? 'closed' : 'failed';
}

export function haptic(kind = 'light') {
  const h = plugin('Haptics');
  if (isNative && h) {
    if (kind === 'success' || kind === 'error') h.notification({ type: kind.toUpperCase() }).catch(() => {});
    else h.impact({ style: kind.toUpperCase() }).catch(() => {});
  } else { try { navigator.vibrate?.({ light: 8, medium: 16, heavy: 30, success: 30, error: 50 }[kind]); } catch { /* fine */ } }
}

export async function share(message) {
  const text = globalThis.PA_STORE && !message.includes('https://') ? `${message}\nhttps://apps.apple.com/app/id${globalThis.PA_STORE}` : message; // whoever gets it can play right away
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
  site?.playing(on);
  if (isNative) plugin('GameCenter').playing({ on }).catch(() => {});
}
// Asks for stars. Apple decides whether its question comes, and when: a moment later it lies over whatever is there by then.
// Done once it is gone again, or isn't coming. Until then no ad may start: a bot once found the question on top of one.
// A finger that gets through to the game proves that nothing lies over it any more, whatever iOS says.
export async function askForReview() {
  if (!isNative) return;
  let came = false, through = false;
  const finger = (e) => { through ||= came && e.isTrusted; };
  addEventListener('pointerdown', finger, true);
  await within(1000, plugin('GameCenter').askForReview(), 'stars').catch(() => {});
  for (let i = 0; i < 400; i++) {
    const on = await covered();
    if (through) break;
    if (on) { came = true; game.cover(); } else if (came || i >= 10) break;
    await wait(300);
  }
  removeEventListener('pointerdown', finger, true);
}

// In some countries people may change their answer about ads at any time.
export const privacyChoices = () => choices;
export function changeChoice(yes) {
  decide(yes);
  if (isNative) plugin('Ads').choose({ personal: yes }).catch(() => {});
}

// The reminders: a list of { at, title, body }, or null for none. Whatever was planned before is gone. Says whether they will come.
// Apple's own question only comes with `ask`, so only after somebody has said yes in the game. One job after the other, or switching off could be overtaken.
let job = Promise.resolve();
export async function remind(list, ask = false) {
  if (!isNative) return false;
  const n = plugin('LocalNotifications');
  // A finger that reaches the game later on proves that no question of Apple's lies over it.
  if (list && ask) await Promise.race([n.requestPermissions(), touched({ at: 0 })]).catch(() => {});
  return (job = job.then(() => within(8000, plan(n, list), 'reminders').catch(() => false)));
}
async function plan(n, list) {
  await n.cancel({ notifications: [1, 2, 3, 4, 5, 6, 7].map((id) => ({ id })) });
  if (!list) return true;
  if ((await n.checkPermissions()).display !== 'granted') return false;
  const book = (some, when) => n.schedule({ notifications: some.map(({ id, at, title, body }) => ({ id, title, body, foreground: false, schedule: when(at) })) }); // foreground: nothing over a running game
  const all = list.map((m, i) => ({ ...m, id: i + 1 })), moment = (at) => ({ at });
  // By the calendar on the wall and not as a number of seconds from now: in another time zone today's message still comes today, at the same hour.
  const date = (at) => ({ on: { year: at.getFullYear(), month: at.getMonth() + 1, day: at.getDate(), hour: at.getHours(), minute: at.getMinutes() } });
  if (new Intl.DateTimeFormat().resolvedOptions().calendar !== 'gregory') { await book(all, moment); return true; }
  await book(all, date);
  // A phone may count its years in another way (Japan, Thailand), and then such a date never comes. iOS doesn't keep it, so whatever is missing gets a plain moment.
  const kept = (await n.getPending()).notifications.map((x) => x.id), lost = all.filter((m) => !kept.includes(m.id));
  if (lost.length) await book(lost, moment);
  return true;
}
