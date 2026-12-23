// Opens every built game as a phone, plays it by touch, and takes pictures: node scripts/look.mjs
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright');
const ids = process.argv[2] ? [process.argv[2]] : ['loopsheep', 'cuddlepile', 'gumpanic', 'dangle', 'cleancut'];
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
  async cleancut(p) { await drag(p, [60, 300], [330, 640]); await p.screenshot({ path: 'shots/cleancut-aim.png' }); await p.mouse.up(); await wait(420); },
  async dangle(p) { for (let i = 0; i < 3; i++) { await p.mouse.move(200, 500); await p.mouse.down(); await wait(620); if (i === 2) return; await p.mouse.up(); await wait(260); } },
  async cuddlepile(p) { for (let i = 0; i < 22; i++) { const a = i * 2.1; await drag(p, [195, 300], [195 + Math.cos(a) * 170, 440 + Math.sin(a) * 170]); await p.mouse.up(); await wait(400); } },
  async gumpanic(p) { for (const [x, y] of [[100, 260], [280, 300], [180, 480], [300, 560]]) { await p.mouse.move(x, y); await p.mouse.down(); await wait(560); if (y < 560) await p.mouse.up(); await wait(100); } },
  async loopsheep(p) {
    for (let i = 0; i < 3; i++) {
      const s = await p.evaluate(() => { const h = globalThis.app.g.info.herd.filter((o) => o.kind === 'white'); const near = (a) => h.filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < 58).length; const o = h.sort((a, b) => near(b) - near(a))[0]; return [o.x, o.y]; });
      const at = (a) => [s[0] + Math.cos(a) * 66, s[1] + Math.sin(a) * 66];
      await p.mouse.move(...at(0)); await p.mouse.down();
      for (let j = 1; j <= 15; j++) { await p.mouse.move(...at((j / 15) * 6.6)); if (i === 2 && j === 12) return; }
      await p.mouse.up(); await wait(200);
    }
  },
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
  if (id === 'cuddlepile' && !(await p.evaluate(() => globalThis.app.g.balls.every((b) => Number.isFinite(b.x))))) problems.push('cuddlepile: animals got lost');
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
  // The other pages, and how it looks for somebody who has played for a while.
  await s.evaluate(() => { globalThis.app.k.over({ note: 'Test' }); }); await wait(1100);
  await s.screenshot({ path: `shots/${id}-smallover.png` });
  await s.evaluate((g) => { localStorage.setItem(`${g}.progress`, JSON.stringify({ xp: 100, level: 7, tiers: {}, active: [1, 2, 3], next: 4, have: [0, 0, 0] })); localStorage.setItem(`${g}.best.main`, '1234'); localStorage.setItem(`${g}.games`, '20'); }, id);
  await s.reload(); await wait(500);
  await s.click('.small button:has-text("Looks")'); await wait(350);
  await s.screenshot({ path: `shots/${id}-looks.png` });
  await s.click('.looks button:nth-child(3)'); await s.click('.page .btn:has-text("Done")'); await wait(400);
  await s.screenshot({ path: `shots/${id}-played.png` });
  await s.click('.small button:has-text("Privacy")'); await s.click('.page .btn:has-text("Done")');
  await s.click('.home .btn:has-text("Today")'); await wait(300);
  if ((await s.evaluate(() => globalThis.app.k.mode)) !== 'daily') problems.push(`${id}: today's run does not start`);
  await s.close();
}));
await browser.close();
console.log(problems.length ? problems.join('\n') : 'every game opens, plays by touch, ends and starts again');
process.exit(problems.length ? 1 : 0);
