// Opens every built game as a phone, plays it by touch, and takes pictures: node scripts/look.mjs
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright');
const ids = process.argv[2] ? [process.argv[2]] : ['halve', 'silk', 'huddle', 'puff', 'rockfall'];
await mkdir('shots', { recursive: true });
const browser = await chromium.launch();
const problems = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function phone(id, w = 390, h = 844) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true });
  page.on('pageerror', (e) => problems.push(`${id}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`${id}: ${m.text()}`));
  await page.goto(pathToFileURL(`dist/${id}/index.html`).href);
  await wait(500);
  return page;
}
const drag = async (p, a, b) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 3 }); await p.mouse.move(...b, { steps: 3 }); };
const playing = {
  async halve(p) { await drag(p, [60, 300], [330, 640]); await p.screenshot({ path: 'shots/halve-aim.png' }); await p.mouse.up(); await wait(420); },
  async silk(p) { for (let i = 0; i < 3; i++) { await p.mouse.move(200, 500); await p.mouse.down(); await wait(620); if (i === 2) return; await p.mouse.up(); await wait(260); } },
  async huddle(p) { for (let i = 0; i < 22; i++) { const a = i * 2.1; await drag(p, [195, 300], [195 + Math.cos(a) * 170, 440 + Math.sin(a) * 170]); await p.mouse.up(); await wait(400); } },
  async puff(p) { for (const [x, y] of [[100, 260], [280, 300], [180, 480], [300, 560]]) { await p.mouse.move(x, y); await p.mouse.down(); await wait(560); if (y < 560) await p.mouse.up(); await wait(100); } },
  async rockfall(p) { for (let i = 0; i < 7; i++) { const go = await p.evaluate((n) => { const g = globalThis.app.g, v = g.view, L = g.layout(); const t = v.tray.findIndex(Boolean); if (t < 0) return null; const c = v.tray[t].cells, w = Math.max(...c.map((q) => q[0])) + 1, h = Math.max(...c.map((q) => q[1])) + 1; for (let y = 7; y >= 0; y--) for (let x = 0; x < 8; x++) if (c.every(([a, b]) => x + a < 8 && y + b < 8 && !v.g[(y + b) * 8 + x + a])) return { from: [65 + t * 130, L.trayY], to: [L.X + (x + w / 2) * L.S, L.Y + (y + h / 2) * L.S + 74] }; }, i); if (!go) { await wait(500); continue; } await drag(p, go.from, go.to); if (i === 6) return; await p.mouse.up(); await wait(550); } },
};
await Promise.all(ids.map(async (id) => {
  const p = await phone(id);
  await p.screenshot({ path: `shots/${id}-home.png` });
  await p.click('.home .btn');
  await wait(450);
  await playing[id](p);
  await p.screenshot({ path: `shots/${id}-play.png` });
  await p.mouse.up();
  // Leave the app and come back: nothing may break or be lost.
  const before = await p.evaluate(() => { const k = globalThis.app.k; Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; return k.score; });
  await wait(100);
  if ((await p.evaluate(() => globalThis.app.state)) === 'paused') await p.click('.paused'); else problems.push(`${id}: does not pause`);
  await wait(150);
  if ((await p.evaluate(() => globalThis.app.k.score)) < before) problems.push(`${id}: lost the score in the pause`);
  if (id === 'huddle' && !(await p.evaluate(() => globalThis.app.g.balls.every((b) => Number.isFinite(b.x))))) problems.push('huddle: animals got lost');
  const score = await p.evaluate(() => globalThis.app.k.score);
  if (!score) problems.push(`${id}: played by touch, but the score is still 0`);
  await p.evaluate(() => globalThis.app.k.over({ note: 'Test' }));
  await wait(1100);
  await p.screenshot({ path: `shots/${id}-over.png` });
  await p.click('.over .btn:has-text("Again")');
  await wait(300);
  if ((await p.evaluate(() => globalThis.app.state)) !== 'play') problems.push(`${id}: Again does not start a new round`);
  await p.close();
  const s = await phone(id, 375, 667); // the smallest iPhone still sold and used
  await s.click('.home .btn'); await wait(500);
  await s.screenshot({ path: `shots/${id}-small.png` });
  await s.close();
}));
await browser.close();
console.log(problems.length ? problems.join('\n') : 'every game opens, plays by touch, ends and starts again');
process.exit(problems.length ? 1 : 0);
