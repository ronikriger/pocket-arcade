// Lets somebody who can't touch a screen play the real games, one move at a time. Time stands still between moves.
//   node scripts/play-server.mjs   then: curl -s localhost:8787/<your name>/<game> --data-binary 'commands, one per line'
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright');
const DIR = process.env.SHOTS || 'shots/play';
mkdirSync(DIR, { recursive: true });
const browser = await chromium.launch(), open = {};
async function session(name, game) {
  const key = `${name}-${game}`;
  if (open[key]) return open[key];
  const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true })).newPage();
  const s = open[key] = { page, key, n: 0, clock: 0, errors: [] };
  page.on('pageerror', (e) => s.errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.clock.install({ time: new Date('2026-12-28T10:00:00') });
  await page.goto(pathToFileURL(`dist/${game}/index.html`).href);
  await page.clock.pauseAt(new Date('2026-12-28T10:00:05')); // install alone lets the clock run on between moves
  await page.clock.runFor(600);
  return s;
}
const run = async (s, ms) => { s.clock += ms; await s.page.clock.runFor(ms); };
async function act(s, line) {
  const [what, ...rest] = line.trim().split(/\s+/), v = rest.map(Number), m = s.page.mouse;
  const path = async (points, ms) => { await m.move(...points[0]); await m.down(); for (const p of points.slice(1)) { await m.move(...p); await run(s, Math.max(8, ms / points.length)); } await m.up(); await run(s, 60); };
  if (what === 'press') { const b = s.page.locator('button:visible, .paused:visible').filter({ hasText: rest.join(' ') }).first(); await run(s, 750); await b.click(); return run(s, 300); }
  if (what === 'back') { await s.page.locator('.back').click(); return run(s, 300); }
  if (what === 'wait') return run(s, Math.min(v[0] || 300, 10000));
  if (what === 'tap') return path([[v[0], v[1]], [v[0] + 0.1, v[1]]], 60);
  if (what === 'hold') { await m.move(v[0], v[1]); await m.down(); await run(s, Math.min(v[2] || 500, 6000)); await m.up(); return run(s, 30); }
  if (what === 'down') { await m.move(v[0], v[1]); await m.down(); return run(s, 16); }
  if (what === 'up') { await m.up(); return run(s, 16); }
  if (what === 'swipe') { const [a, b, c, d, ms = 250] = v; return path(Array.from({ length: 10 }, (_, i) => [a + ((c - a) * i) / 9, b + ((d - b) * i) / 9]), ms); }
  if (what === 'loop') { const [x, y, rx, ry = rx, ms = 700] = v; return path(Array.from({ length: 28 }, (_, i) => [x + Math.cos((i / 26) * 6.283) * rx, y + Math.sin((i / 26) * 6.283) * ry]), ms); }
  if (what === 'path') { const ms = Number(rest.at(-1)) && !rest.at(-1).includes(',') ? Number(rest.pop()) : 600; return path(rest.map((p) => p.split(',').map(Number)), ms); }
  throw new Error(`unknown command: ${what}`);
}
createServer((q, a) => {
  let body = '';
  q.on('data', (d) => { body += d; });
  q.on('end', async () => {
    const [, name, game] = q.url.split('/');
    let problem = null, s;
    try {
      if (!/^[a-z0-9-]{1,30}$/.test(name) || !['loopsheep', 'cuddlepile', 'gumpanic', 'dangle', 'cleancut'].includes(game)) throw new Error('use /<name>/<game>');
      s = await session(name, game);
      for (const line of body.split('\n').filter((l) => l.trim()).slice(0, 40)) { await act(s, line); if ((await s.page.evaluate(() => globalThis.app.state)) === 'choose' && !line.startsWith('press')) break; }
    } catch (e) { problem = e.message.split('\n')[0]; }
    if (!s) { a.end(JSON.stringify({ problem })); return; }
    const file = `${DIR}/${s.key}-${String(s.n++ % 3)}.png`; // the last three pictures of each player
    await s.page.screenshot({ path: file });
    const t = await s.page.evaluate(() => ({ state: globalThis.app.state, score: globalThis.app.k.score, text: document.querySelector('.pa .stage').innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 500), buttons: [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.innerText).map((b) => b.innerText.replace(/\n/g, ': ')) }));
    a.end(JSON.stringify({ ...t, gameSeconds: +(s.clock / 1000).toFixed(1), picture: file, ...(problem && { problem }), ...(s.errors.length && { errors: s.errors }) }, null, 1));
  });
}).listen(+(process.env.PORT || 8787), '127.0.0.1', () => console.log('ready'));
