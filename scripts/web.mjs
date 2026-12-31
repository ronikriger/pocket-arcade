// The finished website on two iPhones, an Android phone and a computer, with real touches: node scripts/site.mjs && node scripts/web.mjs  ->  shots/web-*.png
import { createRequire } from 'node:module';
import http from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
const { chromium, devices } = createRequire('/')('playwright');
await mkdir('shots', { recursive: true });
const KIND = { html: 'text/html; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', txt: 'text/plain', xml: 'application/xml' };
const server = http.createServer(async (q, r) => {
  const path = new URL(q.url, 'http://x').pathname, file = `dist/site${path}${path.endsWith('/') ? 'index.html' : ''}`;
  try { const body = await readFile(file); r.setHeader('content-type', KIND[file.split('.').pop()]); r.end(body); } catch { r.statusCode = 404; r.end(); }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const HOME = `http://127.0.0.1:${server.address().port}`, LIVE = 'https://pocket-arcade-games.web.app';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.3 Mobile/15E148 Safari/604.1';
const DEVICES = { // the size without the browser's own bars
  'iphone-small': { viewport: { width: 375, height: 553 }, userAgent: IPHONE, timezoneId: 'America/New_York' }, 'iphone-large': { viewport: { width: 402, height: 714 }, userAgent: IPHONE, timezoneId: 'America/Los_Angeles' },
  android: { viewport: { width: 412, height: 780 }, userAgent: devices['Pixel 7'].userAgent, timezoneId: 'America/Sao_Paulo' }, computer: { viewport: { width: 1280, height: 760 }, timezoneId: 'Europe/London' },
};
const browser = await chromium.launch();
let wrong = 0;
const check = (name, good, more = '') => { if (!good) wrong++; console.log(`${good ? 'ok   ' : 'WRONG'} ${name}${good ? '' : `  ${more}`}`); };

async function visit(name, address = '/sheep/', { at } = {}) {
  const phone = name !== 'computer', context = await browser.newContext({ ...DEVICES[name], hasTouch: phone, isMobile: phone, permissions: phone ? [] : ['clipboard-read', 'clipboard-write'] }), page = await context.newPage();
  const seen = { away: [], problems: [] };
  page.on('request', (r) => { if (!r.url().startsWith(HOME) && !r.url().startsWith('data:')) seen.away.push(r.url()); });
  page.on('pageerror', (e) => seen.problems.push(e.message)); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/touchstart event with cancelable=false/.test(m.text()) && seen.problems.push(m.text())); // Chrome only says that a panel was still being scrolled
  if (at) await page.clock.install({ time: new Date(at) });
  if (phone) await page.addInitScript(() => { globalThis.sent = []; navigator.share = async ({ text }) => { globalThis.sent.push(text); }; }); else await page.addInitScript(() => { delete Navigator.prototype.share; });
  await page.goto(HOME + address); await page.waitForFunction(() => globalThis.app);
  // A finger on a phone, the mouse on a computer. Both real: they go through everything that lies on top.
  const cdp = await context.newCDPSession(page), finger = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const press = (selector) => (phone ? page.tap(selector) : page.click(selector));
  const draw = async (points) => {
    if (phone) { await finger('touchStart', ...points[0]); for (const p of points.slice(1)) await finger('touchMove', ...p); await finger('touchEnd'); } else { await page.mouse.move(...points[0]); await page.mouse.down(); for (const p of points.slice(1)) await page.mouse.move(...p); await page.mouse.up(); }
  };
  return { page, context, seen, press, draw, today: await page.evaluate(() => Math.round((Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) - Date.UTC(2026, 11, 20)) / 864e5) + 1) };
}
// Plays like a person who has just come from a link, until the round is over.
// A machine draws too well to lose, so after a while it only watches, and the clock ends the round.
async function play({ page, press, draw }, most = 40) {
  const from = Date.now(); let loops = 0;
  while (Date.now() - from < (most + 45) * 1000) {
    const now = await page.evaluate(() => {
      const a = globalThis.app; if (a.state !== 'play') return { state: a.state };
      const s = a.g.info, r0 = document.querySelector('.stage').getBoundingClientRect(), z = r0.width / 390, good = s.herd.filter((o) => s.wanted(o) && !(o.air > 30)), bad = s.herd.filter((o) => !s.wanted(o)); let best = null, top = 0;
      if (s.st === 'play') for (const o of good) for (const r of [44, 62]) { const n = good.filter((q) => Math.hypot(q.x - o.x, q.y - o.y) < r - 8).length; if (bad.some((q) => Math.hypot(q.x - o.x, q.y - o.y) < r + 20)) continue; if (n / r > top) { top = n / r; best = [o.x, o.y, r]; } }
      return { state: 'play', best: best && [r0.left + best[0] * z, r0.top + best[1] * z, best[2] * z] };
    });
    if (now.state === 'over') { await page.waitForSelector('.over:not([hidden])'); await page.waitForTimeout(1100); return loops; }
    if (now.state === 'choose') { await page.waitForTimeout(800); await press('.picks button').catch(() => {}); continue; }
    if (!now.best || Date.now() - from > most * 1000) { await page.waitForTimeout(80); continue; }
    const [x, y, r] = now.best; await draw(Array.from({ length: 16 }, (_, i) => [x + Math.cos(i * 0.44) * r, y + Math.sin(i * 0.44) * r])); loops++;
  }
  return loops;
}
const inside = (page, selector) => page.evaluate((q) => [...document.querySelectorAll(q)].filter((e) => e.getClientRects().length).every((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight + 1 && b.left >= 0 && b.right <= innerWidth + 1 && e.scrollWidth <= e.clientWidth + 1; }), selector);
const sent = (v, name) => (name === 'computer' ? v.page.evaluate(() => navigator.clipboard.readText()) : v.page.evaluate(() => globalThis.sent.at(-1)));

await Promise.all(Object.keys(DEVICES).map(async (name) => {
  const v = await visit(name), { page, press, seen, today } = v;
  await page.goto(`${HOME}/sheep/?d=${today}&s=7`); await page.waitForFunction(() => globalThis.app); await page.waitForTimeout(500);
  check(`${name}: the friend's score greets`, (await page.textContent('#hello')) === 'A friend got 7 in this run. Can you beat it?', await page.textContent('#hello'));
  check(`${name}: everything of the first screen can be seen`, await inside(page, '.first h1, #hello, #go, #small, .down'));
  await page.screenshot({ path: `shots/web-${name}-1.png` });
  const from = Date.now(); await press('#go'); await page.waitForFunction(() => globalThis.app.state === 'play'); check(`${name}: one tap, and the round is running`, Date.now() - from < 4000, `${Date.now() - from} ms`);
  await page.waitForTimeout(500); await page.screenshot({ path: `shots/web-${name}-2.png` });
  const loops = await play(v), over = await page.evaluate(() => ({ state: globalThis.app.state, score: globalThis.app.k.score, words: document.querySelector('.over').innerText, still: scrollY === 0 && visualViewport.scale === 1 }));
  check(`${name}: a whole run by hand (${loops} loops, ${over.score} points)`, over.state === 'over' && over.score > 7, JSON.stringify(over));
  check(`${name}: the page stood still while drawing`, over.still);
  check(`${name}: says who won, and speaks of no ads`, over.words.includes('You beat your friend’s 7!') && !/\bad\b|ads/i.test(over.words), over.words);
  check(`${name}: all buttons can be seen`, await inside(page, '.over .btn, .over .web, .over .big'));
  await page.screenshot({ path: `shots/web-${name}-3.png` });
  await press('.over .btn:text("Send it back")'); await page.waitForTimeout(200);
  const text = await sent(v, name), link = text?.split('\n').at(-1) || '';
  check(`${name}: the line to send`, text?.startsWith('Loop the Sheep, ') && text.includes(` ${over.score.toLocaleString('en-US')} points`) && text.includes('Same run here:') && link === `${LIVE}/sheep/?d=${today}&s=${over.score}` && text.match(/https:/g).length === 1, text);
  const app = await page.evaluate(() => document.querySelector('.over a.btn')?.href || ''), says = over.words.includes('free app for iPhone');
  check(`${name}: the way to the app`, name.startsWith('iphone') ? app === 'https://apps.apple.com/app/id6851389749' && !says : !app && says, app || over.words);
  if (name === 'iphone-small') { // a link must also answer to a finger
    await page.route('https://apps.apple.com/**', (r) => r.fulfill({ body: 'App Store' })); const old = seen.away.length;
    await press('.over a.btn'); await page.waitForTimeout(500); check(`${name}: a tap opens the App Store`, page.url().startsWith('https://apps.apple.com/app/id6851389749'), page.url()); seen.away.length = old;
  }
  const other = await visit(name, link.replace(LIVE, '')); check(`${name}: the link greets the next friend`, (await other.page.textContent('#hello')).includes(over.score.toLocaleString('en-US'))); await other.context.close();
  check(`${name}: nothing left the page`, !seen.away.length, seen.away.join()); check(`${name}: no errors`, !seen.problems.length, seen.problems.join(' | '));
  await v.context.close();
}));

// What people do that nobody plans for. The rounds end by order here, that is quicker.
const end = (page, score) => page.evaluate(async (score) => { const a = globalThis.app; a.k.setScore(score); a.k.over({ cause: 'Time’s up' }); await new Promise((done) => setTimeout(done, 1900)); }, score);
await Promise.all([
  async () => { // nonsense in the address
    for (const bad of ['?d=1&s=<script>alert(1)</script>', '?d="><img src=x onerror=alert(1)>&s=9', '?d=99999&s=5', '?d=-1&s=1e9', '?%']) {
      const v = await visit('android', `/sheep/${bad}`), hello = await v.page.textContent('#hello');
      check(`strange address ${bad}`, !/friend|<|alert/.test(hello) && !v.seen.problems.length && !(await v.page.$('img[src=x]')), `${hello} ${v.seen.problems}`); await v.context.close();
    }
  },
  async () => { // three tries, and what a friend's older run does to them
    const v = await visit('android', '/sheep/?d=3&s=50'), { page, press, today } = v;
    check('an older run says which day it is', (await page.textContent('#hello')) === 'A friend got 50 in the run of December 22. Can you beat it?', await page.textContent('#hello'));
    await press('#go'); await end(page, 40); await press('.over .btn:text("Again")'); await page.waitForFunction(() => globalThis.app.state === 'play'); await end(page, 60);
    await press('.over .btn:text("Send it back")'); check('the older run is sent as what it is', (await sent(v)).includes('December 22') && (await sent(v)).endsWith('?d=3&s=60'), await sent(v));
    check('it takes nothing from today’s tries', await page.evaluate(() => { const t = globalThis.app.today(); return t.score === 0 && t.left === 3; }));
    await page.goto(`${HOME}/sheep/`); await page.waitForFunction(() => globalThis.app); await press('#go');
    await end(page, 30); await press('.over .btn:text("Again (2 left today)")'); await end(page, 80); await press('.over .btn:text("Again (1 left today)")'); await end(page, 20);
    const words = await page.innerText('.over'); check('after three tries: a round of one’s own', words.includes('Play a new round') && words.includes('Challenge with your 80'), words);
    await press('.over .btn:text("Challenge with your 80")'); check('of today’s run the best try is sent', (await sent(v)).endsWith(`?d=${today}&s=80`), await sent(v));
    await press('.over .btn:text("Play a new round")'); check('and that is a normal one', (await page.evaluate(() => globalThis.app.k.mode)) === 'main'); await end(page, 33);
    await press('.over .btn:text("Challenge a friend")'); check('its line has a link without a day', (await sent(v)).endsWith('/sheep/') && (await sent(v)).includes('33'), await sent(v));
    await page.reload(); await page.waitForFunction(() => globalThis.app); check('the next visit knows today’s best', (await page.textContent('#hello')) === 'Your best today: 80. The next run comes tomorrow.', await page.textContent('#hello'));
    check('no errors', !v.seen.problems.length, v.seen.problems.join()); await v.context.close(); return today;
  },
  async () => { // the way back of an Android phone
    const v = await visit('android'), { page, press } = v, state = () => page.evaluate(() => (document.getElementById('front').hidden ? globalThis.app.state : 'front'));
    await press('#go'); await page.waitForTimeout(200); await page.evaluate(() => globalThis.app.k.setScore(12)); await page.evaluate(() => history.back()); await page.waitForTimeout(300);
    check('back stops the time first', (await state()) === 'paused', await state()); await page.evaluate(() => history.back()); await page.waitForTimeout(700);
    check('then it ends the round', (await state()) === 'over', await state()); await page.evaluate(() => history.back()); await page.waitForTimeout(300);
    check('then it leads to the first screen', (await state()) === 'front', await state());
    await press('#go'); await page.waitForTimeout(200); check('from there it goes on', (await state()) === 'play', await state()); await press('.back'); await page.waitForTimeout(300); check('left at once: the game’s own menu', (await state()) === 'home', await state());
    check('no ads in the menu, and an honest text about privacy', !/\(ad\)|remind/i.test(await page.innerText('.home'))); await page.screenshot({ path: 'shots/web-menu.png' }); await page.waitForTimeout(1000); /* right after leaving a round the engine ignores taps for 0.9 s, so that a double tap presses nothing */ await page.click('.small button:text("Privacy")');
    check('privacy', (await page.innerText('.page')).includes('no ads') && !(await page.innerText('.page')).includes('Unity')); await page.screenshot({ path: 'shots/web-privacy.png' });
    await page.click('.page .btn:text("Done")'); await press('.back'); await page.waitForTimeout(300); check('and out of the menu to the first screen', (await state()) === 'front', await state()); await v.context.close();
  },
  async () => { // the same way back out of a round that waits. The sheep game can't keep one yet, so here it learns to
    const v = await visit('android'), { page, press } = v, state = () => page.evaluate(() => (document.getElementById('front').hidden ? globalThis.app.state : 'front')), back = async () => { await page.evaluate(() => history.back()); await page.waitForTimeout(400); return state(); };
    await press('#go'); await page.evaluate(() => { const a = globalThis.app; a.g.save = () => ({ n: 1 }); a.g.load = () => {}; a.play('main'); a.k.setScore(25); }); await page.waitForTimeout(200);
    const way = [await back(), await back(), await back()]; check('a round that waits: paused, the menu, the first screen', way.join() === 'paused,home,front', way.join());
    await press('#go'); await page.waitForTimeout(200); check('today’s run leaves it alone', await page.evaluate(() => globalThis.app.k.mode === 'daily' && globalThis.app.today().waits));
    await end(page, 6); await press('.over .btn:text("Again (1 left today)")'); await end(page, 7); await press('.over .btn:text("Go on with your round")');
    check('after three tries it goes on', (await page.evaluate(() => `${globalThis.app.k.mode} ${globalThis.app.k.score}`)) === 'main 25'); check('no errors there', !v.seen.problems.length, v.seen.problems.join()); await v.context.close();
  },
  async () => { // midnight in the middle of a run
    const w = await visit('iphone-small', '/sheep/', { at: '2026-12-31T04:59:30Z' }), p = w.page; /* 23:59:30 in New York */ await w.press('#go'); await p.clock.runFor(60000 * 0.7);
    await p.evaluate(() => { const a = globalThis.app; a.play('daily', false, false, 11); a.k.setScore(45); a.k.over({ cause: 'Time’s up' }); }); await p.clock.runFor(3000);
    await p.evaluate(() => [...document.querySelectorAll('.over .btn')].find((b) => /Challenge/.test(b.textContent)).click()); await p.waitForTimeout(100);
    check('a run from before midnight is sent with its own day', (await sent(w)).endsWith('?d=11&s=45'), await sent(w)); await w.context.close();
  },
  async () => { // the other pages
    for (const name of ['iphone-small', 'computer']) for (const [path, short] of [['/', 'start'], ['/press/', 'press']]) {
      const c = await browser.newContext({ ...DEVICES[name] }), page = await c.newPage(), lost = []; page.on('response', (r) => r.status() > 399 && lost.push(r.url()));
      await page.goto(HOME + path); await page.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; await i.decode().catch(() => {}); } });
      check(`${short} on ${name}: all pictures there, nothing too wide`, !lost.length && await page.evaluate(() => [...document.images].every((i) => i.naturalWidth) && document.documentElement.scrollWidth <= innerWidth), lost.join());
      for (const href of await page.$$eval('a[href^="/"], a[download]', (all) => all.map((a) => a.href))) if ((await c.request.get(href)).status() !== 200) check(`${short}: ${href}`, false);
      await page.screenshot({ path: `shots/web-${short}-${name}.png`, fullPage: true }); await c.close();
    }
  },
].map((f) => f()));
await browser.close(); server.close();
console.log(wrong ? `${wrong} WRONG` : 'all good'); process.exit(wrong ? 1 : 0);
