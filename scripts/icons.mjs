// Draws the app icons from the games themselves: node scripts/icons.mjs  ->  icons/<game>.png
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright');
await mkdir('icons', { recursive: true });
const browser = await chromium.launch();
// What to photograph, in game units: centre x, centre y (0 to 1 of the height, plus an offset) and width.
const shots = {
  halve: { x: 195, h: 0.54, dy: 0, w: 370, set: (a) => { a.g.cutAt([90, 200], [300, 660]); } },
  silk: { x: 172, h: 0.4, dy: 72, w: 250 },
  huddle: { x: 195, h: 0.53, dy: 0, w: 235, wait: 1500 },
  puff: { x: 262, h: 0, dy: 412, w: 215, set: (a) => { const b = a.g.info.bugs; b.length = 1; Object.assign(b[0], { x: 205, y: 348, vx: 0.01, vy: 0 }); } },
  rockfall: { x: 195, h: 0, dy: 0, w: 178, board: true },
};
await Promise.all(Object.entries(shots).map(async ([id, s]) => {
  const page = await browser.newPage({ viewport: { width: 2340, height: 4680 } });
  await page.goto(pathToFileURL(`dist/${id}/index.html`).href);
  await page.addStyleTag({ content: '.panel,.hud,.corner{display:none!important}' });
  await page.evaluate(`(${s.set || (() => {})})(globalThis.app)`);
  await page.waitForTimeout(s.wait || 480);
  const H = await page.evaluate(() => globalThis.app.k.H);
  const cy = s.board ? await page.evaluate(() => { const l = globalThis.app.g.layout(); return l.Y + l.S * 6; }) : H * s.h + s.dy;
  const url = await page.evaluate(({ x, cy, w }) => {
    const from = document.querySelector('canvas'), q = from.width / 390, to = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 });
    const c = to.getContext('2d', { alpha: false }); c.imageSmoothingQuality = 'high';
    c.drawImage(from, (x - w / 2) * q, (cy - w / 2) * q, w * q, w * q, 0, 0, 1024, 1024);
    return to.toDataURL('image/jpeg', 1);
  }, { x: s.x, cy, w: s.w });
  const out = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
  await out.setContent(`<style>*{margin:0}</style><img src="${url}">`);
  await out.waitForTimeout(150);
  await out.screenshot({ path: `icons/${id}.png` });
}));
await browser.close();
