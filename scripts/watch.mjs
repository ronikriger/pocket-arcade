// An autopilot plays the built games in real time with a real finger, on a real phone's size, and films itself:
//   node scripts/watch.mjs <game> <stage> [seconds] [height] [what]   ->  shots/watch-<game>-<stage>.png
// what: which kind of day Loop the Sheep should bring, one or two of them (ufo, or night+fire). WEEKEND=1 in front: the date is that of the twin weekend (src/weekend.js)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { pilots } from './pilots.mjs';
const { chromium } = createRequire('/')('playwright');
const [id, stage, seconds = 8, height = 738, what] = process.argv.slice(2);
await mkdir('shots', { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 393, height: +height }, hasTouch: true });
const problems = []; page.on('pageerror', (e) => problems.push(e.message));
if (process.env.WEEKEND) await page.clock.setFixedTime(new Date(2027, 0, 2 + 7 * process.env.WEEKEND, 12));
await page.goto(pathToFileURL(`dist/${id}/index.html`).href);
await page.evaluate((g) => localStorage.setItem(`${g}.games`, '9'), id); await page.reload(); await page.waitForTimeout(400);
await page.evaluate(([n, what]) => { const a = globalThis.app; a.play('main', null, true); if (n > 1) a.g.jump(n, what?.split('+')); }, [+stage, what]);
const pilot = (pilots, id) => { // looks at the game, moves a finger
  const a = globalThis.app, c = document.querySelector('canvas'), S = 393 / 390, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const f = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 1, isPrimary: true, bubbles: true, clientX: Math.max(2, Math.min(391, x * S)), clientY: Math.max(2, Math.min(innerHeight - 2, y * S)) }));
  const play = pilots(a, f, sleep)[id];
  (async () => { for (;;) { if (a.state === 'choose') { await sleep(900); document.querySelector('.picks button')?.click(); await sleep(100); } else if (a.state === 'play') await play(); else await sleep(100); } })();
};
await page.evaluate(`(${pilot})(${pilots}, '${id}')`);
await page.waitForTimeout(1100);
const frames = [], n = Math.round(seconds * 1.25);
for (let i = 0; i < n; i++) { frames.push((await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')); await page.waitForTimeout(720); }
const state = await page.evaluate(() => ({ state: globalThis.app.state, score: globalThis.app.k.score }));
const sheet = await browser.newPage({ viewport: { width: 5 * 306, height: Math.ceil(n / 5) * Math.round((306 * height) / 393) } });
await sheet.setContent(`<style>*{margin:0}body{display:grid;grid-template-columns:repeat(5,306px)}img{width:300px;display:block;margin-bottom:6px}</style>${frames.map((x) => `<img src="data:image/jpeg;base64,${x}">`).join('')}`); await sheet.waitForTimeout(300);
await sheet.screenshot({ path: `shots/watch-${id}-${stage}${what ? `-${what}` : ''}${process.env.WEEKEND ? `-weekend${process.env.WEEKEND}` : ''}.png` });
console.log(id, stage, JSON.stringify(state), problems.join(' | ') || 'no errors');
await browser.close();
