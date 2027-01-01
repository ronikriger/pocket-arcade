// The packages of scripts/portals.mjs in a pretend CrazyGames page: a frame from another address, a pretend kit of theirs, every window size they test, a real mouse. node scripts/portals.mjs && node scripts/portal-look.mjs [playgama]  ->  shots/portal-*.png
import { createRequire } from 'node:module';
import http from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
const { chromium, devices } = createRequire('/')('playwright');
await mkdir('shots', { recursive: true });
const PLAYGAMA = process.argv[2] === 'playgama', FILE = PLAYGAMA ? 'playgama-bridge.js' : 'crazygames-sdk-v3.js';
const CRAZY = `(() => { const log = globalThis.LOG = [], plan = new URLSearchParams(location.search).get('ads') || 'seen'; let ready = false; const must = () => { if (!ready) log.push('WRONG: used before init'); };
  const say = (w) => () => { must(); log.push(w); };
  globalThis.CrazyGames = { SDK: { async init() { await new Promise((r) => setTimeout(r, 120)); ready = true; },
    game: { settings: { muteAudio: false }, addSettingsChangeListener() {}, loadingStart: say('loading'), loadingStop: say('loaded'), gameplayStart: say('play'), gameplayStop: say('stop') },
    data: { setItem(k, v) { must(); if (typeof v !== 'string') log.push('WRONG: no string'); localStorage.setItem('SDK_' + k, v); }, getItem: (k) => localStorage.getItem('SDK_' + k), removeItem() {}, clear() {} },
    ad: { requestAd(kind, c) { must(); log.push(kind); if (plan !== 'seen') return setTimeout(() => c.adError({ code: plan }), 30); setTimeout(() => { c.adStarted(); setTimeout(() => c.adFinished(), 400); }, 60); } } } }; })();`;
// Playgama's kit: it answers with states instead of calls, and keeps things only if it is asked to.
const GAMA = `(() => { const log = globalThis.LOG = [], plan = new URLSearchParams(location.search).get('ads') || 'seen', on = {}, listen = (e, f) => { (on[e] ||= []).push(f); }, say = (e, s) => (on[e] || []).forEach((f) => f(s)); let ready = false; const must = () => { if (!ready) log.push('WRONG: used before initialize'); };
  const words = { game_ready: 'loaded', level_started: 'play', level_paused: 'stop' }, ad = (e, name, states) => async () => { must(); log.push(name); setTimeout(() => say(e, 'loading'), 5); if (plan !== 'seen') return setTimeout(() => say(e, 'failed'), 30); setTimeout(() => { say(e, 'opened'); setTimeout(() => states.forEach((x) => say(e, x)), 400); }, 60); };
  globalThis.bridge = { EVENT_NAME: { INTERSTITIAL_STATE_CHANGED: 'i', REWARDED_STATE_CHANGED: 'r', AUDIO_STATE_CHANGED: 'a', PAUSE_STATE_CHANGED: 'p' }, async initialize() { await new Promise((r) => setTimeout(r, 120)); ready = true; log.push('loading'); },
    platform: { isAudioEnabled: true, on: listen, async sendMessage(m) { must(); log.push(words[m] || 'WRONG: says ' + m); } },
    storage: { async get(keys) { must(); return keys.map((k) => JSON.parse(localStorage.getItem('GAMA_' + k))); }, async set(keys, values) { must(); keys.forEach((k, i) => localStorage.setItem('GAMA_' + k, JSON.stringify(values[i]))); } },
    advertisement: { isInterstitialSupported: plan !== 'adsDisabled', isRewardedSupported: plan !== 'adsDisabled', on: listen, showInterstitial: ad('i', 'midgame', ['closed']), showRewarded: ad('r', 'rewarded', ['rewarded', 'closed']) } }; })();`;
const KIT = PLAYGAMA ? GAMA : CRAZY;
const server = http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'); r.setHeader('content-type', 'text/html; charset=utf-8');
  if (u.pathname === '/site') return r.end(`<body style="margin:0;background:#222"><iframe allow="autoplay; fullscreen" style="border:0;width:100vw;height:100vh;display:block" src="http://localhost:${server.address().port}/${u.searchParams.get('v')}/?ads=${u.searchParams.get('ads') || 'seen'}"></iframe>`);
  try { const page = await readFile(PLAYGAMA ? 'dist/portals/playgama/game/index.html' : `dist/portals/crazygames/${u.pathname.split('/')[1]}/index.html`, 'utf8'); r.end(process.env.SERVE ? page.replace(/<script src="https:[^>]*><\/script>/, () => `<script>${KIT}</script>`) : page); } catch { r.statusCode = 404; r.end(); }
});
await new Promise((done) => server.listen(+process.env.SERVE || 0, done));
if (process.env.SERVE) { console.log(`http://127.0.0.1:${process.env.SERVE}/site?v=test`); await new Promise(() => {}); } // SERVE=4177 in front: only the page, to look at in the simulator's Safari
const browser = await chromium.launch({ args: ['--disable-features=LocalNetworkAccessChecks'] }); let wrong = 0;
const check = (name, good, more = '') => { if (!good) wrong++; console.log(`${good ? 'ok   ' : 'WRONG'} ${name}${good ? '' : `  ${more}`}`); };
const SIZES = [[907, 510], [1216, 684], [1077, 606], [821, 462], [1366, 768], [1920, 1080], [1536, 864], [1280, 720], [800, 450], [1080, 607], [390, 700], [496, 279], [667, 331]];
async function visit(version, [width, height], ads = 'seen', kit = true) {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage(), seen = [];
  await page.route(`**/${FILE}`, (r) => (kit ? r.fulfill({ contentType: 'text/javascript', body: KIT }) : r.abort()));
  page.on('pageerror', (e) => seen.push(e.message)); page.on('request', (r) => { if (!/^(data:|http:\/\/(127\.0\.0\.1|localhost)|https:\/\/sdk\.crazygames\.com\/crazygames-sdk-v3\.js|https:\/\/bridge\.playgama\.com\/v2\/stable\/playgama-bridge\.js)/.test(r.url())) seen.push(`asks ${r.url()}`); });
  await page.goto(`http://127.0.0.1:${server.address().port}/site?v=${version}&ads=${ads}`);
  const frame = page.frames().find((f) => f.url().includes('localhost')) || await page.waitForEvent('framenavigated').then(() => page.frames()[1]);
  await frame.waitForFunction(() => globalThis.app, null, { timeout: 15000 });
  return { page, frame, seen, lose: async (n = 60) => { await frame.evaluate((x) => { const k = globalThis.app.k; k.add(x); k.over({ cause: 'The wolf got you' }); }, n); await page.waitForTimeout(1250); }, words: () => frame.locator('.panel:not([hidden])').allInnerTexts().then((t) => t.join(' ')) };
}
const small = (frame) => frame.evaluate(() => [...document.querySelectorAll('.panel:not([hidden]) *, .hud *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.getBoundingClientRect().height).map((e) => { const z = (document.querySelector('.pa').getBoundingClientRect().width / document.querySelector('.pa').offsetWidth) || 1; return [parseFloat(getComputedStyle(e).fontSize) * z, e.textContent.trim().slice(0, 20)]; }).filter(([s]) => s < (innerHeight < 400 ? 8 : 11)));
const cut = (frame) => frame.evaluate(() => [...document.querySelectorAll('.panel:not([hidden]) :is(h1,p,button,.card,.big)')].filter((e) => { const r = e.getBoundingClientRect(); return e.textContent.trim() && r.height && !e.closest('.looks,.flock,.list') && (r.bottom > innerHeight + 1 || r.top < -1); }).map((e) => e.textContent.trim().slice(0, 24)));
await Promise.all([
  ...SIZES.map(async (size) => {
    const name = size.join('x'), v = await visit('full', size), { page, frame, seen } = v, bad = [];
    const look = async (what) => { await page.waitForTimeout(350); for (const [s, t] of await small(frame)) bad.push(`${what}: "${t}" only ${s.toFixed(1)} px`); for (const t of await cut(frame)) bad.push(`${what}: cut off "${t}"`); await page.screenshot({ path: `shots/portal-${name}-${what}.png` }); };
    await look('first');
    await frame.locator('.home .btn').first().click(); await page.waitForTimeout(700); if (await frame.evaluate(() => globalThis.app.state) !== 'play') bad.push('no round after the click');
    // A real loop with the mouse around the sheep with the most room: does the rope go where the mouse goes?
    const hit = await (async () => { for (let i = 0; i < 30; i++) {
      const spot = await frame.evaluate(() => { const a = globalThis.app, r = document.querySelector('.stage canvas').getBoundingClientRect(), z = r.width / 390; if (a.g.info.st !== 'play') return null; const o = a.g.info.herd.filter((x) => a.g.info.wanted(x) && x.x > 70 && x.x < 320 && x.y > 190 && x.y < a.k.H - 80)[0]; return o && { x: r.left + o.x * z, y: r.top + o.y * z, r: 52 * z, was: a.k.score }; });
      if (spot) { await page.mouse.move(spot.x + spot.r, spot.y); await page.mouse.down(); for (let j = 1; j <= 15; j++) await page.mouse.move(spot.x + spot.r * Math.cos(j / 15 * 6.5), spot.y + spot.r * Math.sin(j / 15 * 6.5)); await page.mouse.up(); await page.waitForTimeout(250); if (await frame.evaluate(() => globalThis.app.k.score) > spot.was) return true; }
      await page.waitForTimeout(150);
    } return false; })(); if (!hit) bad.push('the mouse catches nothing');
    await look('round'); if (await frame.evaluate(() => globalThis.app.state) === 'play') await v.lose(); await look('result');
    check(`${name}: readable, nothing cut off, the mouse catches sheep`, !bad.length && !seen.length, [...new Set([...bad, ...seen])].slice(0, 6).join('; '));
  }),
  ...[true, false].map(async (takes) => { // twelve rounds with their ads: whoever takes every offer, and whoever takes none
    {
      const v = await visit('full', [907, 510]), { page, frame, seen } = v, bad = []; let offers = 0, before = '';
      await frame.evaluate(() => globalThis.app.play('main', null, true));
      for (let i = 1; i <= 12; i++) {
        await frame.evaluate(() => { const L = globalThis.PA_SHELF || localStorage, b = JSON.parse(L.getItem('ads') || '{}'); L.setItem('ads', JSON.stringify({ ...b, at: Math.max(0, (b.at || 0) - 130000), played: (b.played || 0) + 100 })); });
        await v.lose(); const t = await v.words(), n = (t.match(/\(ad\)/g) || []).length, kind = /Keep going/.test(t) ? 'again' : n ? 'double' : ''; if (n > 1) bad.push(`round ${i}: ${n} offers`); if (kind === 'again' && before === 'again') bad.push('a second chance twice in a row'); before = kind; if (n) offers++;
        if (/Share|iPhone|App Store/.test(t)) bad.push(`round ${i}: leads away: ${t.slice(0, 90)}`);
        if (takes && kind === 'again') { await frame.click('.over .btn:has-text("Keep going")'); await page.waitForTimeout(900); if (await frame.evaluate(() => globalThis.app.state) !== 'play') bad.push(`round ${i}: the ad was seen, and no second chance`); await v.lose(5); if (/\(ad\)/.test(await v.words())) { /* doubling is allowed only in its own round */ bad.push('another offer right after an ad'); } }
        const was = (await frame.evaluate(() => globalThis.LOG)).filter((x) => x === 'midgame').length; await frame.click('.over .btn:has-text("Again")'); await page.waitForTimeout(900);
        if (n && (await frame.evaluate(() => globalThis.LOG)).filter((x) => x === 'midgame').length > was && !takes) bad.push(`round ${i}: an offer and a break ad at the same result`);
        if (await frame.evaluate(() => globalThis.app.state) !== 'play') bad.push(`round ${i}: no new round`);
      }
      const log = await frame.evaluate(() => globalThis.LOG), ads = log.filter((x) => /midgame|rewarded/.test(x)); bad.push(...log.filter((x) => /WRONG/.test(x)));
      if (log.slice(0, 2).join() !== 'loading,loaded') bad.push(`begins with ${log.slice(0, 3)}`); if (log.find((x) => x === 'play' || x === 'stop') === 'stop') bad.push('a stop before the first start'); if (log.some((x, i) => x === 'play' && log.slice(0, i).reverse().find((y) => y === 'play' || y === 'stop') === 'play')) bad.push('two starts without a stop');
      check(`twelve rounds, ${takes ? 'every second chance taken' : 'no offer taken'}: ${offers} offers, ${ads.length} ads`, !bad.length && !seen.length && offers && ads.length && (takes || ads.filter((x) => x === 'midgame').length === 3), [...new Set([...bad, ...seen])].join('; '));
    }
  }),
  ...['adsDisabled', 'adblock', 'unfilled'].map(async (plan) => { { const v = await visit('full', [907, 510], plan), { page, frame } = v, bad = []; await frame.evaluate(() => { (globalThis.PA_SHELF || localStorage).setItem('loopsheep.games', '5'); globalThis.app.play('main', null, true); }); await v.lose(); const b = frame.locator('.over button:has-text("(ad)")'); if (!(await b.count())) { if (!PLAYGAMA || plan !== 'adsDisabled') bad.push('no offer to try'); /* Playgama says beforehand that there are none */ } else { const coins = () => frame.evaluate(() => (globalThis.PA_SHELF || localStorage).getItem('loopsheep.coins')), was = await coins(); await b.first().click(); await page.waitForTimeout(400); if (await frame.evaluate(() => globalThis.app.state) !== 'over' || await coins() !== was) bad.push('rewarded without an ad'); } await frame.click('.over .btn:has-text("Again")'); await page.waitForTimeout(500); await v.lose(); if (/\(ad\)/.test(await v.words())) bad.push('still offers ads'); check(`ads fail (${plan}): nothing given, no dead buttons, the game goes on`, !bad.length, bad.join('; ')); } }),
  !PLAYGAMA && (async () => { const v = await visit('test', [907, 510]), { page, frame } = v, bad = []; let free = 0; await frame.evaluate(() => globalThis.app.play('main', null, true)); for (let i = 1; i <= 8; i++) { await v.lose(); const t = await v.words(); if (/\(ad\)/.test(t)) bad.push('offers an ad'); if (/Keep going/.test(t)) { free++; await frame.click('.over .btn:has-text("Keep going")'); await page.waitForTimeout(500); if (await frame.evaluate(() => globalThis.app.state) !== 'play') bad.push('the free chance does nothing'); await v.lose(5); } await frame.click('.over .btn:has-text("Again")'); await page.waitForTimeout(300); } if ((await frame.evaluate(() => globalThis.LOG)).some((x) => /midgame|rewarded|WRONG/.test(x))) bad.push('asked for an ad'); if (free < 3) bad.push(`only ${free} free chances`);
    await page.reload(); await page.waitForTimeout(900); const f = page.frames()[1]; await f.waitForFunction(() => globalThis.app); if (!(await f.evaluate(() => +(globalThis.PA_SHELF || localStorage).getItem('loopsheep.games'))) ) bad.push('forgets everything'); await f.locator('button:has-text("Privacy")').click(); const t = await f.locator('.page').innerText(); if (!/CrazyGames/.test(t) || /Unity|full policy/.test(t)) bad.push(`privacy says ${t.slice(0, 80)}`); check(`the test weeks: no ad, ${free} free chances in 8 rounds, remembers, right privacy text`, !bad.length, bad.join('; ')); })(),
  PLAYGAMA && (async () => { const v = await visit('full', [700, 700]), { page, frame, seen } = v, bad = []; await frame.evaluate(() => globalThis.app.play('main', null, true)); await v.lose(); const own = await frame.evaluate(() => Object.keys(localStorage).filter((k) => !k.startsWith('GAMA_'))); if (own.length) bad.push(`kept in the browser itself: ${own}`);
    await frame.click('.over .btn:has-text("Again")'); await page.waitForTimeout(600); await frame.evaluate(() => globalThis.bridge.platform && globalThis.app.pause()); if (await frame.evaluate(() => globalThis.app.state) !== 'paused') bad.push('does not pause');
    await page.reload(); await page.waitForTimeout(900); const f = page.frames()[1]; await f.waitForFunction(() => globalThis.app); if (!(await f.evaluate(() => +globalThis.PA_SHELF.getItem('loopsheep.games')))) bad.push('forgets everything'); await f.locator('button:has-text("Privacy")').click(); const t = await f.locator('.page').innerText(); if (!/Playgama/.test(t) || /Unity|CrazyGames|full policy/.test(t)) bad.push(`privacy says ${t.slice(0, 80)}`); check('a square window: nothing in the browser itself, remembers, pauses, right privacy text', !bad.length && !seen.length, [...bad, ...seen].join('; ')); })(),
  ...['Pixel 7', 'Pixel 7 landscape', 'iPhone 13', 'iPhone SE'].map(async (device) => { // a phone: fingers instead of a mouse
    const context = await browser.newContext({ ...devices[device] }), page = await context.newPage(), bad = []; page.on('pageerror', (e) => bad.push(e.message));
    await page.route(`**/${FILE}`, (q) => q.fulfill({ contentType: 'text/javascript', body: KIT })); await page.goto(`http://127.0.0.1:${server.address().port}/site?v=test`); await page.waitForTimeout(600);
    const frame = page.frames()[1]; await frame.waitForFunction(() => globalThis.app); for (const t of await cut(frame)) bad.push(`cut off "${t}"`);
    await frame.locator('.home .btn').first().tap(); await page.waitForTimeout(700); if (await frame.evaluate(() => globalThis.app.state) !== 'play') bad.push('no round after the tap');
    const cdp = await context.newCDPSession(page), finger = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); let hit = false;
    for (let i = 0; i < 30 && !hit; i++) {
      const spot = await frame.evaluate(() => { const a = globalThis.app, r = document.querySelector('.stage canvas').getBoundingClientRect(), z = r.width / 390; if (a.g.info.st !== 'play') return null; const o = a.g.info.herd.filter((x) => a.g.info.wanted(x) && x.x > 70 && x.x < 320 && x.y > 190 && x.y < a.k.H - 80)[0]; return o && { x: r.left + o.x * z, y: r.top + o.y * z, r: 52 * z, was: a.k.score }; });
      if (spot) { await finger('touchStart', spot.x + spot.r, spot.y); for (let j = 1; j <= 15; j++) await finger('touchMove', spot.x + spot.r * Math.cos(j / 15 * 6.5), spot.y + spot.r * Math.sin(j / 15 * 6.5)); await finger('touchEnd'); await page.waitForTimeout(250); hit = await frame.evaluate(() => globalThis.app.k.score) > spot.was; } else await page.waitForTimeout(150);
    }
    if (!hit) bad.push('the finger catches nothing'); if (await page.evaluate(() => scrollY)) bad.push('the page scrolls along');
    await page.screenshot({ path: `shots/portal-${device.replaceAll(' ', '-')}.png` }); if (await frame.evaluate(() => globalThis.app.state) === 'play') { await frame.evaluate(() => { globalThis.app.k.add(40); globalThis.app.k.over({ cause: 'The wolf got you' }); }); await page.waitForTimeout(1500); for (const t of await cut(frame)) bad.push(`result: cut off "${t}"`); await frame.locator('.over .btn:has-text("Again")').tap(); await page.waitForTimeout(400); if (await frame.evaluate(() => globalThis.app.state) !== 'play') bad.push('Again does nothing'); }
    check(`${device}: taps and loops with a finger`, !bad.length, bad.join('; '));
  }),
  (async () => { const v = await visit('full', [907, 510], 'seen', false); await v.frame.evaluate(() => globalThis.app.play('main', null, true)); await v.lose(); const t = await v.words(); check('their kit is blocked: the game runs, without offers', !/\(ad\)/.test(t) && /Again/.test(t) && !v.seen.length, v.seen.join('; ') || t.slice(0, 80)); })(),
]);
await browser.close(); server.close(); console.log(wrong ? `${wrong} wrong` : 'all fine'); process.exit(wrong ? 1 : 0);
