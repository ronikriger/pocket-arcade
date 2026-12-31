// Pretends to be the iPhone around a built game: ads, the country it is in, Game Center, saving, reminders. node scripts/phone.mjs [game]
// A browser has none of these, and in the simulator nobody can make an ad late, broken or badly timed. Here we can.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright');
const ids = process.argv[2] ? [process.argv[2]] : ['loopsheep', 'cuddlepile', 'gumpanic', 'dangle', 'cleancut'];
const problems = [], wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page before the game does. The names and the order of events are those of the real plugins.
function iphone(set) {
  const P = globalThis.PHONE = { ...{ country: 'US', zone: 'America/New_York', regionAfter: 60, signIn: true, signInAfter: 60, adAfter: 40, ad: 'watched', adLasts: 500, storage: 'fine', notifications: 'granted' }, ...set, log: [], listeners: {}, ads: 0 };
  const later = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms)), never = () => new Promise(() => {}), tell = (name, data = {}) => (P.listeners[name] || []).forEach((l) => l.cb(data));
  const cover = (name) => { const d = document.createElement('div'); d.className = `fake-${name}`; d.style.cssText = 'position:fixed;inset:0;z-index:999;background:#000c;color:#fff;font:20px system-ui;padding:40vh 20px'; d.textContent = name; document.body.append(d); return d; };
  const show = async ({ kind }) => {
    if (P.ad === 'broken') throw new Error('failed');
    if (document.querySelector('.fake-stars')) P.log.push('an ad under the stars'); const d = cover('ad'); P.ads++; P.during = []; const watch = setInterval(() => P.during.push(globalThis.app.state), 50);
    tell('shown', { kind }); await later(P.adLasts); clearInterval(watch); d.remove();
    return P.ad === 'silent' ? never() : { earned: kind === 'rewarded' && P.ad === 'watched' };
  };
  const calls = {
    Ads: {
      region: () => (P.regionAfter > 90000 ? never() : later(P.regionAfter, { country: P.country, zone: P.zone })),
      start: ({ key, personal }) => { P.log.push(`start ${key} ${personal}`); return later(20); }, choose: async ({ personal }) => { P.log.push(`choose ${personal}`); },
      load: () => (P.ad === 'none' ? Promise.reject(new Error('no fill')) : later(P.adAfter, {})), show,
    },
    GameCenter: { signIn: () => { if (P.sheetAfter) setTimeout(() => { const d = cover('sheet'); setTimeout(() => d.remove(), P.signInAfter - P.sheetAfter); }, P.sheetAfter); return P.signIn === 'silent' ? never() : later(P.signInAfter, { signedIn: P.signIn }); }, covered: async () => ({ covered: !!document.querySelector('[class^=fake-]') || !!P.still }), playing: async ({ on }) => { P.edges = on; }, device: async () => ({ pad: !!P.pad }), submit: async (o) => { P.log.push(`score ${o.board} ${o.score}`); }, show: async () => { P.log.push('rankings'); }, askForReview: async () => { P.log.push(`review during ${globalThis.app.state}`); if (P.starsAfter) setTimeout(() => { if (document.querySelector('.fake-ad')) P.log.push('stars on top of an ad'); const d = cover('stars'); setTimeout(() => { d.remove(); P.still = P.starsStay; }, 900); }, P.starsAfter); } },
    Preferences: {
      keys: () => (P.storage === 'silent' ? never() : later(5, { keys: Object.keys(JSON.parse(sessionStorage.getItem('phone') || '{}')) })), get: async ({ key }) => ({ value: JSON.parse(sessionStorage.getItem('phone') || '{}')[key] ?? null }),
      set: async ({ key, value }) => { const s = JSON.parse(sessionStorage.getItem('phone') || '{}'); s[key] = value; sessionStorage.setItem('phone', JSON.stringify(s)); },
    },
    Haptics: { impact: async () => {}, notification: async () => {} },
    Share: { share: async ({ text }) => { P.log.push(`share ${text}`); if (P.share === 'closed') throw new Error('Share canceled'); return {}; } },
    // Like the real plugin: a full date in `on` comes by the clock on the wall, a moment in `at` after so many seconds. What is planned outlives the app. calendar: this phone counts its years in another way.
    LocalNotifications: {
      cancel: async ({ notifications }) => { const s = planned(); for (const { id } of notifications) delete s[id]; sessionStorage.setItem('planned', JSON.stringify(s)); }, checkPermissions: async () => ({ display: sessionStorage.getItem('allowed') || P.allowed || 'prompt' }),
      requestPermissions: async () => { P.log.push(`Apple asks during ${globalThis.app.state}`); if (!sessionStorage.getItem('allowed')) { if (P.answerAfter) { const d = cover('question'); await later(P.answerAfter); if (document.querySelector('.fake-ad, .fake-stars')) P.log.push('Apple’s question met another one'); d.remove(); } sessionStorage.setItem('allowed', P.notifications); } return { display: sessionStorage.getItem('allowed') }; },
      schedule: async ({ notifications }) => { await later(3); const s = planned(); for (const { id, title, body, foreground, schedule: { on, at } } of notifications) if (at || !P.calendar) s[id] = { title, body, foreground, wall: !!on, at: on ? [on.year, on.month, on.day, on.hour, on.minute] : ((d) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()])(new Date(at)) }; sessionStorage.setItem('planned', JSON.stringify(s)); return {}; },
      getPending: async () => ({ notifications: Object.keys(planned()).map((id) => ({ id: +id })) }),
    },
  };
  const planned = () => JSON.parse(sessionStorage.getItem('planned') || '{}');
  let n = 0;
  globalThis.webkit = { messageHandlers: { bridge: { postMessage() {} } } };
  globalThis.Capacitor = {
    PluginHeaders: Object.entries(calls).map(([name, all]) => ({ name, methods: [...Object.keys(all).map((m) => ({ name: m, rtype: 'promise' })), { name: 'addListener', rtype: 'callback' }, { name: 'removeListener', rtype: 'callback' }] })),
    nativePromise: (plugin, method, options) => Promise.resolve().then(() => calls[plugin][method](options)),
    nativeCallback: async (plugin, method, options, cb) => {
      if (method === 'addListener') { const id = `cb${++n}`; (P.listeners[options.eventName] ||= []).push({ id, cb }); return id; }
      if (method === 'removeListener') for (const e of Object.keys(P.listeners)) P.listeners[e] = P.listeners[e].filter((l) => l.id !== options.callbackId);
    },
  };
  globalThis.PA_ADS = { key: 'k', interstitial: 'i', rewarded: 'r', test: false }; globalThis.PA_STORE = '1';
}

const browser = await chromium.launch();
const NORMAL = '.home .btn:text-matches("^(Continue|Play|New game)")'; // a normal round: the first button is mostly today's run
async function open(id, set = {}, saved = {}, { time, ...more } = {}) { // time: what the clock on the wall says at the start
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, ...more }), page = await context.newPage(); if ((page.timed = !!time)) await page.clock.install({ time });
  page.setDefaultTimeout(4000);
  page.on('pageerror', (e) => problems.push(`${id}: ${e.message}`));
  await page.addInitScript(iphone, set);
  await page.addInitScript(([i, s]) => { if (!sessionStorage.getItem('begun')) { sessionStorage.setItem('begun', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k.startsWith('.') ? i + k : k, JSON.stringify(v)); } }, [id, saved]);
  await page.goto(pathToFileURL(`dist/${id}/index.html`).href);
  return page;
}
const VETERAN = { '.games': 20, '.best.main': 900, '.coins': 5, '.progress': { xp: 5, level: 2, tiers: {}, active: [0, 1, 2], next: 3, have: [0, 0, 0] } };
const phone = (p, name) => p.evaluate((n) => globalThis.PHONE[n], name), state = (p) => p.evaluate(() => globalThis.app?.state), score = (p) => p.evaluate(() => globalThis.app.k.score);
const asks = (p) => p.locator('.page h1:has-text("Ads keep this game free")').isVisible();
const lose = async (p, points = 50) => { await p.evaluate((n) => { const a = globalThis.app; if (a.state === 'choose' || a.state === 'home') { a.home(); a.play('main', null, true); } a.k.add(n); a.k.over({ cause: 'Test' }); }, points); await wait(2700); };

const reminders = (p) => p.evaluate(() => Object.values(JSON.parse(sessionStorage.getItem('planned') || '{}'))), wonders = (p) => p.locator('.over .letter').isVisible();
// Today's run from its beginning to its result. With a clock of our own time only goes on when we say so.
const today = async (p, points) => { await p.evaluate((n) => { const a = globalThis.app; if (a.state !== 'play') a.play('daily'); a.k.add(n); a.k.over({ cause: 'Test' }); }, points); await (p.timed ? p.clock.runFor(2700) : wait(2700)); };

const tests = {
  async 'in Europe people are asked about ads, but never during a round'(id) {
    const p = await open(id, { country: 'GB', regionAfter: 900 }); await wait(300); await p.click(NORMAL); await wait(1700);
    if (await asks(p)) return 'asked while somebody was playing';
    if ((await phone(p, 'log')).some((x) => x.startsWith('start'))) return 'the ads started before anybody had answered';
    await p.evaluate(() => { globalThis.app.k.add(5); globalThis.app.k.over({ cause: 'Test' }); }); await wait(3300);
    if (!(await asks(p))) return 'never asked, so there would never be ads';
    await p.click('.page .btn:has-text("No, the same")'); await wait(400);
    if (!(await p.locator('.over .big').isVisible())) return 'the result of the round is gone after the answer';
    if (!(await phone(p, 'log')).includes('start k false')) return `a no is not passed on: ${await phone(p, 'log')}`;
  },
  async 'the answer about ads is kept, passed on, and can be changed'(id) {
    const p = await open(id, { country: 'NO', zone: 'Europe/Oslo', regionAfter: 100 }); await wait(700); if (!(await asks(p))) return 'not asked on the first screen';
    if (!(await p.locator('.page .btn').evaluateAll((l) => l.length === 2 && l[0].className === l[1].className && l[0].offsetHeight === l[1].offsetHeight))) return 'the two answers don’t look the same';
    await p.click('.page .btn:has-text("Yes, pick")'); await wait(400); if ((await state(p)) !== 'home' || !(await p.locator('.home .btn').first().isVisible())) return 'not back on the first screen';
    if (!(await phone(p, 'log')).includes('start k true')) return `a yes is not passed on: ${await phone(p, 'log')}`;
    await p.reload(); await wait(900); if (await asks(p)) return 'asked again after the next start'; if (!(await phone(p, 'log')).includes('start k true')) return 'the answer is forgotten';
    await p.click('.small button:has-text("Privacy")'); await p.click('.page .btn:has-text("Ad choices")'); await p.click('.page .btn:has-text("No, the same")'); await wait(150);
    if (!(await phone(p, 'log')).includes('choose false')) return 'changing it does nothing'; if (!(await p.locator('.page .btn:has-text("Ad choices")').isVisible())) return 'not back on the privacy page';
    await p.reload(); await wait(900); if (!(await phone(p, 'log')).includes('start k false')) return 'the change is forgotten';
  },
  async 'elsewhere nobody is asked about ads'(id) {
    const p = await open(id, {}); await wait(700); if (await asks(p)) return 'asked in New York';
    if (!(await phone(p, 'log')).includes('start k undefined')) return `an answer nobody gave is passed on: ${await phone(p, 'log')}`;
    await p.click('.small button:has-text("Privacy")'); if (await p.locator('.page .btn:has-text("Ad choices")').count()) return 'offers a choice that has no meaning there';
  },
  async 'somebody who travels to Europe is asked there'(id) {
    const p = await open(id, { country: 'US', zone: 'Europe/London', regionAfter: 50 }, VETERAN); await wait(600); if (!(await asks(p))) return 'the clock of the phone is not looked at';
  },
  async 'the ranking button is there for somebody who comes back'(id) {
    const p = await open(id, { signInAfter: 700 }, VETERAN); await wait(1300); if (!(await p.locator('.tiles button:has-text("Ranking")').count())) return 'signed in, but there is no button';
    if (!(await phone(p, 'log')).includes('score best 900')) return 'the best score from before signing in never reaches the ranking';
  },
  async 'the game starts even if the phone’s storage never answers'(id) {
    const p = await open(id, { storage: 'silent' }); await wait(4600); if (!(await p.evaluate(() => !!globalThis.app))) return 'black screen for ever';
  },
  async 'scores survive when iOS empties the web storage'(id) {
    const p = await open(id, {}); await wait(300); await p.click(NORMAL); await lose(p, 321); await p.evaluate(() => localStorage.clear()); await p.reload(); await wait(500);
    const t = await p.locator('.home').textContent(); if (!t.includes('Best 321')) return `the first screen says ${t.slice(0, 80)}`;
  },
  async 'a watched ad gives the second chance'(id) {
    const p = await open(id, {}, VETERAN); await wait(400); await p.click(NORMAL); await lose(p); await p.click('.over .btn:has-text("Keep going")'); await wait(900);
    if ((await state(p)) !== 'play' || (await score(p)) < 50) return `state ${await state(p)}, score ${await score(p)}`;
  },
  async 'closing an ad early is not blamed on the ad'(id) {
    const p = await open(id, { ad: 'closed' }, VETERAN); await wait(400); await p.click(NORMAL); await lose(p); await p.click('.over .btn:has-text("Keep going")'); await wait(650);
    const t = await p.locator('.toast').textContent().catch(() => ''); if ((await state(p)) !== 'over') return 'went on without the ad'; if (/no ad/i.test(t) || !t) return `it says "${t}"`;
  },
  async 'nothing runs behind an ad'(id) {
    const p = await open(id, { adLasts: 900 }, VETERAN); await wait(400); await p.click(NORMAL); await lose(p, 900); const b = p.locator('.over button:has-text("Double")'); if (!(await b.count())) return 'no Double button to test with';
    await p.evaluate(() => { const q = (t) => [...document.querySelectorAll('.over button')].find((x) => x.textContent.startsWith(t)); q('Double').click(); q('Again').click(); }); await wait(1500);
    if ((await phone(p, 'during')).includes('play')) return 'Double, then Again: the round ran while the ad covered it';
  },
  async 'a broken ad doesn’t stop anybody from playing'(id) {
    const p = await open(id, { ad: 'broken' }, { ...VETERAN, ads: { games: 9, at: 1, played: 999 } }); await wait(400); await p.click(NORMAL); await lose(p); await p.click('.over .btn:has-text("Again")'); await wait(500); if (!['play', 'choose'].includes(await state(p))) return `state ${await state(p)}`;
  },
  async 'an ad that never reports back doesn’t lock the game'(id) {
    const p = await open(id, { ad: 'silent', adLasts: 300 }, { ...VETERAN, ads: { games: 9, at: 1, played: 999 } }); await wait(400); await p.click(NORMAL); await lose(p); await p.click('.over .btn:has-text("Again")'); await wait(1700);
    await p.mouse.click(195, 500); await wait(300); if (!['play', 'choose'].includes(await state(p))) return `after touching the screen: state ${await state(p)}`;
  },
  async 'no ad right after an ad'(id) {
    const p = await open(id, { adLasts: 200 }, { ...VETERAN, ads: { games: 9, at: 1, played: 999 } }); await wait(400); await p.click(NORMAL); await lose(p, 900); await p.click('.over button:has-text("Double")'); await wait(600); await p.click('.over .btn:has-text("Again")'); await wait(700);
    if ((await phone(p, 'ads')) > 1) return 'watched one by choice, and the next came at once';
  },
  async 'after a long ad the break is longer, and whoever quits out of one isn’t met by the next'(id) {
    const before = (took) => ({ ...VETERAN, ads: { games: 9, at: Date.now() - 200000, played: 200, took } }), round = async (p) => { await wait(400); await p.click(NORMAL); await lose(p); await p.click('.over .btn:has-text("Again")'); await wait(500); return phone(p, 'ads'); };
    const long = await open(id, {}, before(97)); if (await round(long)) return 'one came three minutes after an ad of 97 seconds';
    const p = await open(id, { adLasts: 1700 }, before(30)); if ((await round(p)) !== 1) return 'none came three minutes after an ad of 30 seconds';
    await wait(1700); const took = await p.evaluate(() => JSON.parse(localStorage.getItem('ads')).took); if (took !== 2) return `an ad of 1.7 seconds counts as ${took}`;
    const q = await open(id, { adLasts: 60000 }, before(0)); if ((await round(q)) !== 1) return 'no ad to quit from'; await q.reload(); if (await round(q)) return 'quit during an ad, and the next came after a single round';
  },
  async 'every round counts towards the next ad, whichever way people leave it'(id) {
    const p = await open(id, { adLasts: 150 }, { ...VETERAN, ads: { games: 0, at: 1, played: 999 } }); await wait(400); const ads = () => phone(p, 'ads');
    await p.click(NORMAL); await lose(p); await p.click('.back'); await wait(150); await p.click(NORMAL); await lose(p); if (await ads()) return 'one came after two rounds';
    await p.click('.over .two .btn'); await wait(150); await p.click('.page .btn'); await wait(500); if (await ads()) return 'one came after two rounds, by way of the upgrades'; await lose(p);
    await p.click('.over .two .btn'); await wait(150); await p.click('.page .btn'); await wait(700); if ((await ads()) !== 1) return `${await ads()} ads after three rounds`; if (!['play', 'choose'].includes(await state(p))) return `then the state is ${await state(p)}`;
  },
  async 'no ad in the first five rounds, second chances or not'(id) {
    const p = await open(id, { adLasts: 100 }, { ads: { games: 9, at: 1, played: 999 } }); await wait(400); await p.click(NORMAL);
    for (let i = 1; i <= 4; i++) { await lose(p, 20); if (i < 3) { await p.click('.over .btn:has-text("Keep going")'); await wait(450); await p.evaluate(() => { globalThis.app.k.over({ cause: 'Test' }); }); await wait(2000); } const n = await phone(p, 'ads'); await p.click('.over .btn:has-text("Again")'); await wait(350); if ((await phone(p, 'ads')) > n) return `one came after round ${i}`; }
  },
  async 'Apple’s question for stars never pops up in a round'(id) {
    const p = await open(id, {}, VETERAN); await wait(400); await p.click(NORMAL); await p.evaluate(() => { const a = globalThis.app; if (a.state === 'choose') { a.home(); a.play('main', null, true); } a.k.add(2000); a.k.over({ cause: 'Test' }); }); await wait(1950); await p.click('.over .btn:has-text("Again")'); await wait(1500);
    const l = (await phone(p, 'log')).filter((x) => x.startsWith('review')); if (l.some((x) => !x.endsWith('over'))) return l.join(', ');
  },
  async 'a question for stars that iOS still sees after it is gone holds nobody up'(id) {
    const found = await Promise.all(['Again', 'Keep going'].map(async (which) => {
      const p = await open(id, { starsAfter: 600, starsStay: true, adLasts: 700 }, { ...VETERAN, ads: { games: 0, at: Date.now(), played: 0 } }); await wait(400); await p.click(NORMAL);
      await p.evaluate(() => { const a = globalThis.app; if (a.state === 'choose') { a.home(); a.play('main', null, true); } a.k.add(2000); a.k.over({ cause: 'Test' }); });
      for (let i = 0; i < 40 && !(await phone(p, 'log')).some((x) => x.startsWith('review')); i++) await wait(100);
      await p.evaluate((w) => [...document.querySelectorAll('.over button')].find((x) => x.textContent.startsWith(w)).click(), which); await wait(2300);
      if (which === 'Keep going') { await p.mouse.click(195, 300); await wait(2200); return (await phone(p, 'ads')) === 1 ? '' : 'Keep going: no ad after a tap'; }
      if ((await state(p)) !== 'paused') return `Again: ${await state(p)} instead of paused under the question`;
      await p.click('.paused .btn'); await wait(1500); const now = await state(p); return ['play', 'choose'].includes(now) ? '' : `Again: ${now} again after Continue`;
    }));
    return found.filter(Boolean).join('; ');
  },
  async 'Apple’s question for stars and an ad never meet, and no round gets lost under it'(id) {
    // It comes a while after it was asked for. Whoever is faster than that must not get an ad under it.
    const found = await Promise.all([['Keep going', 1200], ['Double', 1200], ['Again', 1200], ['Keep going', 0]].map(async ([which, starsAfter]) => {
      const p = await open(id, { starsAfter, adLasts: 1600 }, { ...VETERAN, ads: { games: 9, at: 1, played: 999 } }); await wait(400); await p.click(NORMAL);
      await p.evaluate(() => { const a = globalThis.app; if (a.state === 'choose') { a.home(); a.play('main', null, true); } a.k.add(2000); a.k.over({ cause: 'Test' }); });
      for (let i = 0; i < 40 && !(await phone(p, 'log')).some((x) => x.startsWith('review')); i++) await wait(100);
      await p.evaluate((w) => [...document.querySelectorAll('.over button')].find((x) => x.textContent.startsWith(w)).click(), which);
      await wait(starsAfter ? 1800 : 200); const during = await state(p); await wait(starsAfter ? 3700 : 5700);
      const log = await phone(p, 'log'), ads = await phone(p, 'ads'), now = await state(p), say = (what) => `${which}${starsAfter ? '' : ' without the question'}: ${what}`;
      if (!log.some((x) => x.startsWith('review'))) return say('nobody was asked for stars'); if (log.some((x) => /on top|under/.test(x))) return say(log.find((x) => /on top|under/.test(x)));
      if (which === 'Again') return ads ? say('asked for stars, and an ad on top') : during !== 'paused' ? say(`the round went on under the question: ${during}`) : '';
      return ads !== 1 ? say(`${ads} ads instead of one`) : which === 'Keep going' && !['play', 'choose'].includes(now) ? say(`then the state is ${now}`) : '';
    }));
    return found.filter(Boolean).join('; ');
  },
  async 'a glance at the notifications pauses the round'(id) {
    const p = await open(id, {}, VETERAN); await wait(400); await p.click(NORMAL); await wait(100); await p.evaluate(() => { const a = globalThis.app; if (a.state === 'choose') { a.home(); a.play('main', null, true); } a.k.add(7); (globalThis.PHONE.listeners.away || []).forEach((l) => l.cb({})); }); await wait(50); if ((await state(p)) !== 'paused') return `state ${await state(p)}`;
    await p.click('.paused .btn'); await wait(700); if ((await state(p)) !== 'play' || (await score(p)) < 7) return 'does not go on';
  },
  async 'a swipe from the edge belongs to the game only while a round is running'(id) {
    const p = await open(id, {}, VETERAN), edges = () => phone(p, 'edges'); await wait(400); if (await edges()) return 'in the menu nobody could leave with one swipe';
    await p.click(NORMAL); await wait(120); if (await p.evaluate(() => { const a = globalThis.app; if (a.state === 'choose') { a.home(); a.play('main', null, true); } return a.state !== 'play'; })) return 'no round to test with'; await wait(120); if (!(await edges())) return 'a loop or cut from the bottom of the screen would throw people out of the round';
    await p.evaluate(() => (globalThis.PHONE.listeners.away || []).forEach((l) => l.cb({}))); await wait(120); if (await edges()) return 'still held while the game is paused'; await p.click('.paused .btn'); await wait(900); if (!(await edges())) return 'not held after the pause';
    await lose(p); if (await edges()) return 'still held on the result screen';
  },
  async 'on an iPad nothing lies under the window’s own buttons'(id) {
    const p = await open(id, { pad: true }, VETERAN); await p.setViewportSize({ width: 375, height: 667 }); await wait(600); // as iPadOS 27 draws them below the status bar, with some room around
    const under = () => p.evaluate(() => { const b = { l: 12, r: 64, t: 6, b: 42 }, out = []; for (const e of document.querySelectorAll('.pa button, .pa h1, .pa p, .pa .score, .pa .sub, .pa .card, .pa .big')) { const q = document.createRange(); q.selectNodeContents(e); const r = (e.tagName === 'BUTTON' ? e : q).getBoundingClientRect(); if (r.width && r.height && r.left < b.r && r.right > b.l && r.top + (e.tagName === 'BUTTON' ? 0 : r.height * 0.2) < b.b && r.bottom > b.t) out.push(e.className || e.textContent); if (e.tagName === 'BUTTON' && r.height && r.bottom > innerHeight - 20) out.push(`cut off at the bottom: ${e.textContent}`); } return out.join(', '); }); // 20 less than here is what the status bar takes
    let u = await under(); if (u) return `first screen: ${u}`; await p.click(NORMAL); await wait(300); u = await under(); if (u) return `in a round: ${u}`; const apart = (a, b) => p.evaluate((l) => { const [x, y] = l.map((q) => document.querySelector(q).getBoundingClientRect()); return x.width > 40 && y.width > 40 && (x.right <= y.left || y.right <= x.left); }, [a, b]);
    if ((await state(p)) === 'choose') { await wait(800); await p.click('.picks button'); await wait(100); } if (!(await apart('.back', '.halt'))) return 'the way out and the pause lie on each other'; await p.click('.halt'); await wait(400); u = await under(); if (u) return `in the pause: ${u}`; if (!(await apart('.back', '.mute'))) return 'the way out and the speaker lie on each other'; await p.click('.paused .btn');
    await lose(p, 12345); u = await under(); if (u) return `result: ${u}`; await p.click('.back'); await wait(200); if ((await state(p)) !== 'home') return 'no way back to the menu';
  },
  async 'a sheet of Apple’s pauses the round under it'(id) {
    const p = await open(id, { signInAfter: 60000, sheetAfter: 2500 }); await p.click(NORMAL); if ((await state(p)) !== 'play') return 'no round to test with'; // first the round, then the sheet, however slow this computer is
    await p.waitForSelector('.fake-sheet', { state: 'attached' }); await wait(700); if ((await state(p)) !== 'paused') return `Game Center asked for the password, and the round went on: ${await state(p)}`;
  },
  async 'without the internet everything but the ads is there'(id) {
    const p = await open(id, { ad: 'none', signIn: false, regionAfter: 100000 }, { ...VETERAN, ads: { games: 9, at: 1, played: 999 } }); await wait(400); await p.click(NORMAL); await lose(p, 900); const t = await p.locator('.over').textContent(); if (/\(ad\)/.test(t)) return `offers an ad: ${t.slice(0, 90)}`; await p.click('.over .btn:has-text("Again")'); await wait(200); if (!['play', 'choose'].includes(await state(p))) return `state ${await state(p)}`;
  },
  async 'the ranking opens'(id) {
    const p = await open(id, {}, VETERAN); await wait(400); await p.click('.tiles button:has-text("Ranking")'); await wait(80); if (!(await phone(p, 'log')).includes('rankings')) return 'the ranking does not open';
  },
  async 'reminders: seven days, one a day, and what each day really brings, also into the new year'(id) {
    const p = await open(id, {}, { ...VETERAN, '.times': [[7, 1090], [8, 1090], [10, 1300]], '.streak': { last: 10, count: 4 } }, { time: new Date('2026-12-30T12:00:00-05:00'), timezoneId: 'America/New_York' }); await p.clock.runFor(700);
    if ((await reminders(p)).length) return 'some come although nobody wants them'; await p.click('.small button:has-text("Remind")'); await p.clock.runFor(300); let l = await reminders(p);
    if (!(await p.locator('.small button:has-text("Reminder on")').count())) return 'the reminder does not switch on'; if (!/today at 6:10\sPM/.test(await p.locator('.toast').textContent())) return `it says "${await p.locator('.toast').textContent()}"`;
    const days = (from) => Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.UTC(2026, 11, from + i)); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), 18, 10].join(); });
    if (l.map((m) => m.at.join()).join(' ') !== days(30).join(' ')) return `they come at ${l.map((m) => m.at.join('.'))}`; if (!l.every((m) => m.wall && m.foreground === false && m.body.length < 150 && !/undefined|null|NaN|\.\./.test(m.body))) return `one is wrong: ${JSON.stringify(l)}`;
    if (!/5 days in a row/.test(l[0].body) || l.slice(1).some((m) => /in a row/.test(m.body))) return `the streak: ${l.map((m) => m.body)}`;
    // Today's run is played: nothing for today any more, and one more at the end.
    await today(p, 40); l = await reminders(p); if (l.map((m) => m.at.join()).join(' ') !== days(31).join(' ')) return `after today's run they come at ${l.map((m) => m.at.join('.'))}`; if (!/6 days in a row/.test(l[0].body)) return `tomorrow says ${l[0].body}`;
    await p.evaluate(() => globalThis.app.home()); await p.click('.small button:has-text("Reminder on")'); await p.clock.runFor(200); if ((await reminders(p)).length) return 'switched off, and some still come'; await p.reload(); await p.clock.runFor(700); if ((await reminders(p)).length) return 'switched off, and after the next start they are back';
  },
  async 'reminders: never two on one day, and none after a week away'(id) {
    const p = await open(id, { allowed: 'granted' }, { ...VETERAN, '.remind': true }, { time: new Date('2026-12-31T17:00:00-05:00'), timezoneId: 'America/New_York' }); await p.clock.runFor(700); let l = await reminders(p); // switched on in an earlier version
    if (l.length !== 7 || l[0].at.join() !== '2026,12,31,18,20') return `from the next start on: ${JSON.stringify(l[0])}`; if ((await phone(p, 'log')).some((x) => /Apple asks/.test(x))) return 'Apple’s question comes at the start';
    await p.clock.setSystemTime(new Date('2026-12-31T18:40:00-05:00')); await p.evaluate((i) => localStorage.setItem(`${i}.times`, '[[12,1200]]'), id); await p.reload(); await p.clock.runFor(700); l = await reminders(p); // the usual hour is later now
    if (l[0].at.join() !== '2027,1,1,20,0' || l.length !== 7 || l[6].at.join() !== '2027,1,7,20,0') return `a second one on the same day, or not seven: ${l.map((m) => m.at.join('.'))}`;
    await p.clock.setSystemTime(new Date('2027-01-20T09:00:00-05:00')); if ((await reminders(p)).some((m) => m.at[0] === 2027 && m.at[2] > 7)) return 'they go on after a week'; await p.reload(); await p.clock.runFor(700); if ((await reminders(p))[0].at.join() !== '2027,1,20,20,0') return 'opened again, and none are planned';
  },
  async 'reminders: a phone with another calendar, and one that says no'(id) {
    const p = await open(id, { calendar: true }, VETERAN); await wait(400); await p.click('.small button:has-text("Remind")'); await wait(300); let l = await reminders(p); if (l.length !== 7 || l.some((m) => m.wall)) return `with years of its own: ${JSON.stringify(l)}`;
    const q = await open(id, { notifications: 'denied' }, VETERAN); await wait(400); await q.click('.small button:has-text("Remind")'); await wait(300); if (!/Settings/.test(await q.locator('.toast').textContent()) || !(await q.locator('.small button:has-text("Remind me")').count()) || (await reminders(q)).length) return 'refused, and it looks as if they came';
    const s = await open(id, { allowed: 'denied' }, { ...VETERAN, '.remind': true }); await wait(600); if (!(await s.locator('.small button:has-text("Remind me")').count())) return 'switched off in Settings, and the game says they are on'; if ((await phone(s, 'log')).some((x) => /Apple asks/.test(x))) return 'and Apple’s question comes by itself';
  },
  async 'the question about the reminder: once, after the second finished run of a day, with two equal answers'(id) {
    const p = await open(id, { answerAfter: 500 }, { ...VETERAN, ads: { games: 9, at: 1, played: 999 } }); await wait(400);
    await today(p, 40); if (await wonders(p)) return 'asked after the first one'; if (id === 'cleancut') await p.evaluate(() => localStorage.setItem('cleancut.daily', 'null')); await p.evaluate(() => globalThis.app.home());
    await lose(p, 60); if (await wonders(p)) return 'asked after an ordinary round'; await today(p, 2000); if (!(await wonders(p))) return 'never asked';
    if (!(await p.locator('.over .btn').evaluateAll((l) => l.length === 2 && l[0].className === l[1].className && l[0].offsetHeight === l[1].offsetHeight && l[0].offsetWidth === l[1].offsetWidth && getComputedStyle(l[0]).fontSize === getComputedStyle(l[1]).fontSize))) return 'the two answers don’t look the same';
    const said = await p.locator('.letter span').textContent(); if ((await phone(p, 'log')).some((x) => /Apple asks|review/.test(x))) return 'Apple’s question is there before anybody has said yes'; if ((await reminders(p)).length) return 'reminders before the answer';
    await p.click('.over .btn:has-text("Yes")'); await wait(200); const again = () => p.evaluate(() => [...document.querySelectorAll('.over button')].find((x) => /^(Again|Done|Share)/.test(x.textContent)) && document.querySelector('.pa').classList.contains('busy')); if (!(await again())) return 'under Apple’s question the game can be touched, or the result isn’t there';
    await wait(2600); const log = await phone(p, 'log'), l = await reminders(p); if (log.filter((x) => /Apple asks/.test(x)).join() !== 'Apple asks during over') return `Apple’s question: ${log}`; if (log.some((x) => /met another|review/.test(x))) return `two questions at once: ${log}`;
    if (l.length !== 7 || l[0].body !== said) return `the picture said "${said}", the message says "${l[0]?.body}"`; if (await p.locator('.pa.busy').count()) return 'the result stays locked';
    if (id !== 'cleancut') { await p.click('.over .btn:has-text("Again")'); await wait(500); if (await phone(p, 'ads')) return 'an ad right after the question'; }
  },
  async 'the question about the reminder: a no is a no'(id) {
    const p = await open(id, {}, { ...VETERAN, '.runs': 1 }); await wait(400); await today(p, 40); if (!(await wonders(p))) return 'not asked'; await p.click('.over .btn:has-text("No thanks")'); await wait(300); if (await wonders(p) || !(await p.locator('.over .card').isVisible())) return 'the result doesn’t come back';
    if ((await phone(p, 'log')).some((x) => /Apple asks/.test(x))) return 'a no, and Apple asks all the same'; await p.reload(); await wait(500); if (id === 'cleancut') await p.evaluate(() => localStorage.setItem('cleancut.daily', 'null')); await today(p, 50); if (await wonders(p)) return 'asked a second time'; if ((await reminders(p)).length) return 'a no, and reminders';
    await p.evaluate(() => globalThis.app.home()); if (!(await p.locator('.small button:has-text("Remind me")').count())) return 'the small link is gone';
    const q = await open(id, {}, { ...VETERAN, '.runs': 5, '.remind': true }); await wait(400); await today(q, 40); if (await wonders(q)) return 'asked although it is on'; const s = await open(id, {}, { ...VETERAN, '.runs': 1 }); await wait(400); await s.evaluate(() => { globalThis.app.play('daily'); globalThis.app.k.add(5); }); await s.click('.back'); await wait(700); if (await wonders(s)) return 'asked somebody who was leaving';
  },
  async 'in Europe the question about ads waits for another break'(id) {
    const p = await open(id, { country: 'GB', regionAfter: 1200 }, { ...VETERAN, '.runs': 1 }); await wait(400); await p.evaluate(() => { globalThis.app.play('daily'); }); await today(p, 40); if (!(await wonders(p)) || (await asks(p))) return 'two questions at once'; await p.click('.over .btn:has-text("No thanks")'); await wait(900); if (await asks(p)) return 'one question right after the other'; await p.click('.back'); await wait(700); if (!(await asks(p))) return 'the question about ads never comes';
  },
  async 'the privacy page has a link that opens'(id) {
    const p = await open(id, { country: 'GB', regionAfter: 50 }); await wait(700); await p.click('.page .btn:has-text("No, the same")'); await wait(100); await p.evaluate(() => { globalThis.open = (u) => { globalThis.PHONE.log.push(`open ${u}`); return null; }; }); await p.click('.small button:has-text("Privacy")'); await wait(100);
    if (!(await p.locator('.page button:has-text("Ad choices")').count())) return 'no way to change the answer about ads';
    const b = p.locator('.page button:has-text("policy")'); if (!(await b.count())) return 'only text, nothing to tap'; await b.click(); if (!(await phone(p, 'log')).some((x) => x.startsWith('open https://'))) return 'the link opens nothing';
  },
};
const only = process.argv[3];
await Promise.all(ids.map(async (id) => {
  const jobs = Object.entries(tests).filter(([name]) => !only || name.includes(only));
  // A few at a time: they wait more than they work.
  await Promise.all([0, 1, 2, 3].map(async (w) => { for (let i = w; i < jobs.length; i += 4) { const [name, run] = jobs[i]; const bad = await run(id).catch((e) => e.message.split('\n')[0]); if (bad) problems.push(`${id}: ${name}: ${bad}`); } }));
}));
await browser.close();
const by = new Map(); for (const p of problems) { const [id, ...rest] = p.split(': '), key = rest.join(': '); by.set(key, [...(by.get(key) || []), id]); }
console.log(by.size ? [...by].map(([what, who]) => `${who.length === ids.length && ids.length > 1 ? 'all games' : who.join(', ')}: ${what}`).join('\n') : `${Object.keys(tests).length} things only a phone does: all fine`);
process.exit(problems.length ? 1 : 0);
