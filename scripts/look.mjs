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
// A new stage asks for a boost first: take one.
const pick = async (p) => { if (await p.evaluate(() => globalThis.app.state === 'choose')) { await wait(780); await p.click('.picks button:first-child'); await wait(80); } };
async function phone(id, w = 390, h = 844) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true });
  page.setDefaultTimeout(5000);
  page.on('pageerror', (e) => problems.push(`${id}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`${id}: ${m.text()}`));
  await page.goto(pathToFileURL(`dist/${id}/index.html`).href);
  await wait(500);
  return page;
}
const drag = async (p, a, b) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 3 }); await p.mouse.move(...b, { steps: 3 }); };
const playing = {
  async cleancut(p) { const l = await p.evaluate(() => { const g = globalThis.app.g, q = g.polygon, a = 0.6, d = q.map(([x, y]) => x * Math.cos(a) + y * Math.sin(a)).sort((m, n) => m - n); let lo = d[0], hi = d.at(-1); const line = (v) => [[Math.cos(a) * v - Math.sin(a) * 60, Math.sin(a) * v + Math.cos(a) * 60], [Math.cos(a) * v - Math.sin(a) * 420, Math.sin(a) * v + Math.cos(a) * 420]]; const xs = q.map((e) => e[0]), ys = q.map((e) => e[1]); let left = 0, all = 0; const count = (v) => { left = all = 0; for (let x = Math.min(...xs); x < Math.max(...xs); x += 4) for (let y = Math.min(...ys); y < Math.max(...ys); y += 4) { let hit = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) hit = !hit; if (hit) { all++; if (x * Math.cos(a) + y * Math.sin(a) < v) left++; } } return left / all; }; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (count(m) < 0.5) lo = m; else hi = m; } return line(lo).map(([x, y]) => [Math.max(5, Math.min(385, x)), y]); }); await drag(p, ...l); await p.screenshot({ path: 'shots/cleancut-aim.png' }); await p.mouse.up(); await wait(420); },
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
  await pick(p);
  // Leave the app and come back: nothing may break or be lost.
  const before = await p.evaluate(() => { const k = globalThis.app.k; Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; return k.score; });
  await wait(100);
  if ((await p.evaluate(() => globalThis.app.state)) === 'paused') await p.click('.paused .btn'); else problems.push(`${id}: does not pause`);
  await wait(150);
  if ((await p.evaluate(() => globalThis.app.k.score)) < before) problems.push(`${id}: lost the score in the pause`);
  if (id === 'cuddlepile' && !(await p.evaluate(() => globalThis.app.g.balls.every((b) => Number.isFinite(b.x))))) problems.push('cuddlepile: animals got lost');
  const score = await p.evaluate(() => globalThis.app.k.score);
  if (!score) problems.push(`${id}: played by touch, but the score is still 0`);
  await pick(p);
  await p.evaluate(() => globalThis.app.k.over({ note: 'Test' }));
  await wait(1900);
  await p.screenshot({ path: `shots/${id}-over.png` });
  await p.click('.over .btn:has-text("Again")');
  await wait(300);
  if ((await p.evaluate(() => globalThis.app.state)) !== 'play') problems.push(`${id}: Again does not start a new round`);
  await p.close();
  const s = await phone(id, 375, 667); // the smallest iPhone still sold and used
  await s.click('.home .btn'); await wait(500);
  await s.screenshot({ path: `shots/${id}-small.png` });
  // Late stages, to look at.
  for (const n of { loopsheep: [7, 9, 13], cuddlepile: [6, 7, 12], gumpanic: [8, 10, 16], dangle: [6, 7, 9], cleancut: [7, 8, 15] }[id]) {
    await s.evaluate((q) => { globalThis.app.home(); globalThis.app.play('main'); globalThis.app.g.jump(q); }, n); await wait(80); await pick(s);
    if (id === 'cuddlepile') for (let i = 0; i < 9; i++) { await s.evaluate((q) => globalThis.app.g.shoot(q * 2.1), i); await wait(390); }
    if (id === 'dangle') { await s.mouse.move(180, 400); await s.mouse.down(); }
    await wait(700); await s.screenshot({ path: `shots/${id}-late${[7, 6, 8].includes(n) && n === { loopsheep: 7, cuddlepile: 6, gumpanic: 8, dangle: 6, cleancut: 7 }[id] ? 1 : n === { loopsheep: 9, cuddlepile: 7, gumpanic: 10, dangle: 7, cleancut: 8 }[id] ? 2 : 3}.png` });
    await s.mouse.up();
  }
  await s.evaluate(() => { globalThis.app.home(); globalThis.app.play('main'); }); await wait(200);
  // The other pages, and how it looks for somebody who has played for a while.
  await s.evaluate(() => { globalThis.app.k.over({ note: 'Test' }); }); await wait(1900);
  await s.screenshot({ path: `shots/${id}-smallover.png` });
  await s.evaluate((g) => { localStorage.setItem(`${g}.progress`, JSON.stringify({ xp: 100, level: 7, tiers: {}, active: [1, 2, 3], next: 4, have: [0, 0, 0] })); localStorage.setItem(`${g}.best.main`, '1234'); localStorage.setItem(`${g}.games`, '20'); }, id);
  await s.reload(); await wait(500);
  await s.click('.tiles button:has-text("Looks")'); await wait(350);
  await s.screenshot({ path: `shots/${id}-looks.png` });
  await s.click('.looks button:nth-child(3)'); await s.click('.page .btn:has-text("Done")'); await wait(400);
  await s.screenshot({ path: `shots/${id}-played.png` });
  // The camera cutout is reported late: the game has to move below the score by itself.
  const top = () => s.evaluate(() => globalThis.app.k.top), flat = await top();
  await s.addStyleTag({ content: '.pa .notch{height:59px!important}' }); await wait(200);
  if ((await top()) < flat + 50) problems.push(`${id}: does not notice the camera cutout`);
  await s.addStyleTag({ content: '.pa .notch{height:0!important}' }); await wait(200);
  await s.click('.small button:has-text("Privacy")'); await s.click('.page .btn:has-text("Done")');
  await s.click('.home .btn:has-text("Today")'); await wait(300);
  if ((await s.evaluate(() => globalThis.app.k.mode)) !== 'daily') problems.push(`${id}: today's run does not start`);
  // Second chance: watch the ad, go on with the same score, and don't get the offer twice.
  const die = async () => { await pick(s); await s.evaluate(() => { globalThis.app.k.add(5); globalThis.app.k.over({ note: 'Test' }); }); await wait(1900); };
  await s.evaluate(() => { globalThis.app.home(); globalThis.app.play('main'); }); await die();
  const level = () => s.evaluate((g) => { const p = JSON.parse(localStorage.getItem(`${g}.progress`)); return p.level * 10000 + p.xp; }, id);
  const was = await level();
  await s.click('.over .btn:has-text("Keep going")'); await wait(1300);
  if (await s.evaluate(() => document.querySelector('.hud').hidden)) problems.push(`${id}: no score on the screen after the second chance`);
  if ((await s.evaluate(() => `${globalThis.app.state} ${globalThis.app.k.score >= 5}`)) !== 'play true') problems.push(`${id}: no second chance after the ad`);
  await die();
  if (await s.locator('.over .btn:has-text("Keep going")').count()) problems.push(`${id}: a second chance is offered twice`);
  if ((await level()) < was) problems.push(`${id}: lost experience`);
  // The phone swallows the end of a touch (a call, a banner): the next touch has to work anyway.
  await s.evaluate(() => { globalThis.app.home(); globalThis.app.play('main', null, true); });
  const heard = await s.evaluate(() => { const c = document.querySelector('canvas'), g = globalThis.app.g, was = g.down; let n = 0; g.down = (...a) => { n++; was.apply(g, a); }; for (const id of [71, 72, 73]) c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: id, isPrimary: true, bubbles: true, clientX: 190, clientY: 400 })); dispatchEvent(new PointerEvent('pointerup', { pointerId: 73, isPrimary: true, clientX: 190, clientY: 400 })); g.down = was; return n; });
  if (heard !== 3) problems.push(`${id}: only ${heard} of 3 touches count after a lost one`);
  // Choosing a boost, buying an upgrade.
  await s.evaluate((g) => { localStorage.setItem(`${g}.coins`, '500'); }, id); await s.reload(); await wait(500);
  await s.click('.tiles button:has-text("Upgrades")'); await wait(350);
  await s.screenshot({ path: `shots/${id}-shop.png` });
  await s.click('.looks button:first-child');
  if ((await s.evaluate((g) => JSON.parse(localStorage.getItem(`${g}.coins`)), id)) !== 475) problems.push(`${id}: buying doesn't take the coins`);
  await s.locator('.page .btn').first().click(); /* Play, or Continue where a round waits */ await wait(200);
  await s.evaluate(() => globalThis.app.k.stage('Stage 2', 'Something new', true)); await wait(780);
  await s.screenshot({ path: `shots/${id}-choose.png` });
  await s.click('.picks button:first-child'); await wait(200);
  if ((await s.evaluate(() => globalThis.app.state)) !== 'play') problems.push(`${id}: stuck after choosing a boost`);
  await die();
  await s.screenshot({ path: `shots/${id}-result.png` });
  // Closed in the middle of a round: games that can save offer to continue.
  if (await s.evaluate(() => !!globalThis.app.g.save)) {
    await s.click('.over .btn:has-text("Again")'); await wait(1200);
    await s.evaluate(() => { globalThis.app.g.up(195, 100); globalThis.app.k.add(77); }); await wait(500);
    await s.reload(); await wait(500);
    await s.click('.home .btn:has-text("Continue")'); await wait(200);
    if ((await s.evaluate(() => globalThis.app.k.score)) < 77) problems.push(`${id}: the round was lost when the app closed`);
  }
  await s.close();
}));
await browser.close();
console.log(problems.length ? problems.join('\n') : 'every game opens, plays by touch, ends and starts again');
process.exit(problems.length ? 1 : 0);
