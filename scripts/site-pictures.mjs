// The website's own pictures, from the game's art: node scripts/site-pictures.mjs  ->  site/public/sheep and site/public/press
// share.jpg is what messengers show next to a link. Some cut out a square, so everything important is in the middle.
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright');
await mkdir('site/public/sheep', { recursive: true }); await mkdir('site/public/press', { recursive: true });

const PAGE = `
import font from '@fontsource/chewy/files/chewy-latin-400-normal.woff2';
import { animal, ufo } from './games/sheep-art.js';
globalThis.paint = async () => {
  document.fonts.add(await new FontFace('Chewy', 'url(' + font + ')').load());
  const W = 1200, H = 630, c = Object.assign(document.body.appendChild(document.createElement('canvas')), { width: W, height: H }).getContext('2d'), TAU = Math.PI * 2;
  c.fillStyle = '#a5d64c'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.09)'; for (let i = -4; i < 16; i += 2) { c.beginPath(); c.moveTo(i * 110, 0); c.lineTo(i * 110 + 110, 0); c.lineTo(i * 110 - 90, H); c.lineTo(i * 110 - 200, H); c.fill(); }
  c.strokeStyle = '#8abf33'; c.lineWidth = 6; c.lineCap = 'round'; for (const [x, y] of [[90, 330], [215, 560], [70, 590], [1010, 330], [1130, 200], [985, 590], [330, 80], [880, 70], [1150, 420]]) { c.beginPath(); c.moveTo(x - 10, y - 13); c.lineTo(x, y); c.lineTo(x + 10, y - 15); c.stroke(); }
  for (const [i, [x, y]] of [[60, 220], [160, 470], [1140, 540], [1060, 90], [930, 250], [275, 600]].entries()) { c.fillStyle = ['#fff', '#ffe45c', '#ff9ec4'][i % 3]; for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(x + Math.cos(j * 1.257) * 8, y + Math.sin(j * 1.257) * 8, 6, 0, TAU); c.fill(); } c.fillStyle = i % 3 === 1 ? '#e08a00' : '#ffc72e'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); }
  const one = (o, x, y, s, mood) => { c.save(); c.translate(x, y); c.fillStyle = 'rgba(30,45,10,.2)'; c.beginPath(); c.ellipse(0, 14 * s, 18 * s, 5 * s, 0, 0, TAU); c.fill(); c.scale(s, s); animal(c, { hop: 0.6, bold: 0, look: o.face || 1, ...o }, { time: 0.45, ...mood }); c.restore(); };
  const rope = Array.from({ length: 90 }, (_, i) => { const a = -0.62 + i * 0.0655; return [600 + Math.cos(a) * (268 + Math.sin(a * 3) * 9), 424 + Math.sin(a) * (154 + Math.sin(a * 2) * 6)]; });
  const line = () => { c.beginPath(); rope.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); };
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#8a3b12'; c.lineWidth = 17; line(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 4.5; c.setLineDash([12, 18]); line(); c.setLineDash([]);
  for (const [o, x, y] of [[{ kind: 'white' }, 520, 345], [{ kind: 'white', face: -1 }, 665, 340], [{ kind: 'white' }, 432, 415], [{ kind: 'gold' }, 590, 420], [{ kind: 'white', face: -1 }, 752, 412], [{ kind: 'white' }, 508, 498], [{ kind: 'white', face: -1 }, 670, 500]]) one(o, x, y, 3.3);
  one({ kind: 'wolf', face: -1, look: -1 }, 1032, 455, 4.6);
  ufo(c, 175, 215, 215, 0.9, 0.3); one({ kind: 'white', hop: 1.4 }, 178, 372, 2.5);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = '118px Chewy'; c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 22; c.strokeText('Loop the Sheep', 600, 100); c.fillStyle = '#21340c'; c.fillText('Loop the Sheep', 600, 100);
  c.font = '46px Chewy'; const words = 'Can you beat this run?', w = c.measureText(words).width; c.fillStyle = '#ff6b1a'; c.beginPath(); c.roundRect(600 - w / 2 - 30, 172, w + 60, 66, 33); c.fill(); c.fillStyle = '#fff'; c.fillText(words, 600, 207);
};`;
const js = (await build({ stdin: { contents: PAGE, resolveDir: 'src' }, bundle: true, format: 'iife', loader: { '.woff2': 'dataurl' }, write: false })).outputFiles[0].text;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent('<style>body{margin:0}canvas{display:block}</style>'); await page.addScriptTag({ content: js }); await page.evaluate(() => globalThis.paint());
await page.screenshot({ path: 'site/public/sheep/share.jpg', type: 'jpeg', quality: 86 });
const icon = `data:image/png;base64,${(await readFile('icons/loopsheep.png')).toString('base64')}`;
for (const [name, size, round] of [['sheep/touch.png', 180, 0], ['sheep/icon.png', 96, 22]]) {
  const p = await browser.newPage({ viewport: { width: size, height: size } });
  await p.setContent(`<style>*{margin:0;background:transparent}img{display:block;width:${size}px;border-radius:${round}px}</style><img src="${icon}">`); await p.waitForTimeout(100);
  await p.screenshot({ path: `site/public/${name}`, omitBackground: true });
}

// Six scenes from the running game, without words around them. Each: the day, how large the loop, how many sheep, what the day brings, the score.
const SCENES = { loop: [1, 118, 7, [], 84], ufo: [6, 0, 0, ['ufo'], 460], lightning: [4, 125, 9, ['flash'], 342], rope: [8, 100, 5, ['fire'], 612], night: [7, 104, 6, ['night'], 538], payback: [10, 100, 3, ['pay'], 2055] };
const p = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 3 });
await p.addInitScript(() => { let s = 77; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }); // the same picture every time
for (const [name, [day, r, count, how, score]] of Object.entries(SCENES)) {
  await p.goto(pathToFileURL('dist/loopsheep/index.html').href); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('loopsheep.games', '9'); }); await p.reload(); await p.waitForTimeout(350);
  await p.addStyleTag({ content: '.toast{display:none!important}' });
  await p.evaluate(([day, how, score]) => { const a = globalThis.app; a.play('main', null, true); a.k.stage = a.k.peak = () => {}; a.g.jump(day, how); a.k.setScore(score); }, [day, how, score]);
  await p.waitForTimeout(name === 'ufo' ? 2400 : 1500); // the light of the day comes slowly
  await p.evaluate(([r, count]) => {
    const g = globalThis.app.g, s = g.info, loop = (r, x, y, turn) => { const at = (i) => [x + Math.cos(-1.2 + (i / 44) * turn) * r, y + Math.sin(-1.2 + (i / 44) * turn) * r * 0.86]; g.down(...at(0)); for (let i = 1; i < 44; i++) g.move(...at(i)); };
    if (!r) { // the saucer has just taken hold of a sheep, and the rope is almost around it
      const o = s.herd.find(s.wanted); let i = 0; for (const x of s.herd) if (x !== o) { const q = i++ * 1.37 + 0.4, e = i % 2 ? 165 : 128; x.lift = 0; x.x = 195 + Math.cos(q) * e; x.y = 505 + Math.sin(q) * e * 1.35; }
      Object.assign(o, { x: 195, y: 520, lift: 0.42 }); Object.assign(s.saucer, { to: o, x: 195, y: 392, down: 128, beam: 1 }); return loop(84, 195, 508, 5.3);
    }
    let i = 0, n = 0; for (const o of s.herd) if (s.wanted(o) && n < count) { const q = n * 2.4, e = 22 + n * 9; o.x = 195 + Math.cos(q) * Math.min(e, r - 32); o.y = 480 + Math.sin(q) * Math.min(e, r - 34) * 0.8; n++; } else { const q = i++ * 1.9; o.x = 195 + Math.cos(q) * 160; o.y = 480 + Math.sin(q) * 270; }
    loop(r, 195, 480, 5.6);
  }, [r, count]);
  await p.waitForTimeout(50);
  await p.screenshot({ path: `site/public/press/${name}.jpg`, type: 'jpeg', quality: 88 });
}
await writeFile('site/public/press/icon.png', await readFile('icons/loopsheep.png'));
console.log('share.jpg', Math.round((await stat('site/public/sheep/share.jpg')).size / 1024), 'KB');
await browser.close();
