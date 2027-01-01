// The two pictures of the event card for the lantern festival, drawn with the game's own sheep: node scripts/event-art.mjs  ->  store/loopsheep/event/card.jpg and details.jpg
// Apple's rules: no words, no logo, no frame. The App Store writes the event's name over the lower left, so the flock stays above that.
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
const { chromium } = createRequire('/')('playwright'), OUT = 'store/loopsheep/event';

const PAGE = `
import { animal, lantern } from './games/sheep-art.js';
globalThis.paint = (W, H, { z, x, y, strings, flowers }) => {
  const c = Object.assign(document.body.appendChild(document.createElement('canvas')), { width: W, height: H }).getContext('2d'), TAU = Math.PI * 2; let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const g = c.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * 0.72); g.addColorStop(0, '#9fe0bd'); g.addColorStop(0.45, '#5fb592'); g.addColorStop(1, '#1f5f55'); c.fillStyle = g; c.fillRect(0, 0, W, H); // dusk over the Jade meadow
  const glow = (px, py, size, a) => { const l = c.createRadialGradient(px, py, 0, px, py, size); l.addColorStop(0, 'rgba(255,214,110,' + a + ')'); l.addColorStop(1, 'rgba(255,214,110,0)'); c.fillStyle = l; c.fillRect(px - size, py - size, size * 2, size * 2); };
  glow(x, y, 520 * z, 0.5);
  c.strokeStyle = 'rgba(25,88,72,.55)'; c.lineWidth = 6 * z; c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < flowers; i++) { const px = r() * W, py = H * 0.3 + r() * H * 0.7; if (Math.hypot((px - x) / 1.5, py - y) < 235 * z) continue; if (i % 3) { c.beginPath(); c.moveTo(px - 10 * z, py - 13 * z); c.lineTo(px, py); c.lineTo(px + 10 * z, py - 15 * z); c.stroke(); } else { c.fillStyle = ['#fff', '#ffd23f', '#ff8f80'][i % 9 / 3]; for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(px + Math.cos(j * 1.257) * 8 * z, py + Math.sin(j * 1.257) * 8 * z, 6 * z, 0, TAU); c.fill(); } c.fillStyle = '#ffb01f'; c.beginPath(); c.arc(px, py, 5 * z, 0, TAU); c.fill(); } }
  const one = (o, px, py, k) => { c.save(); c.translate(px, py); c.fillStyle = 'rgba(10,45,38,.28)'; c.beginPath(); c.ellipse(0, 14 * k, 18 * k, 5 * k, 0, 0, TAU); c.fill(); c.scale(k, k); animal(c, { hop: 0.6, bold: 0, look: o.face || 1, ...o }, { time: 0.45 }); c.restore(); };
  const rope = Array.from({ length: 90 }, (_, i) => { const a = -0.62 + i * 0.0655; return [x + Math.cos(a) * (290 + Math.sin(a * 3) * 9) * z, y + Math.sin(a) * (182 + Math.sin(a * 2) * 6) * z]; }), line = () => { c.beginPath(); rope.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); };
  c.strokeStyle = 'rgba(10,45,38,.28)'; c.lineWidth = 20 * z; c.save(); c.translate(0, 9 * z); line(); c.restore(); c.strokeStyle = '#b3122e'; c.lineWidth = 19 * z; line(); c.strokeStyle = 'rgba(255,214,110,.85)'; c.lineWidth = 5 * z; c.setLineDash([12 * z, 19 * z]); line(); c.setLineDash([]);
  for (const [o, dx, dy, k] of [[{ kind: 'white' }, -140, -84, 3.1], [{ kind: 'gold' }, -212, 10, 3.1], [{ kind: 'gold', face: -1 }, 206, 48, 3.1], [{ kind: 'rare', id: 'lucky' }, -14, -2, 6], [{ kind: 'white' }, -124, 102, 3.1], [{ kind: 'white', face: -1 }, 104, 112, 3.1]]) one(o, x + dx * z, y + dy * z, k * z);
  const hang = strings.map(({ y0, sag, n, size, from = 0.06, to = 0.94 }) => { const at = (t) => [t * W, y0 + sag * 4 * t * (1 - t)]; return { size, at, spots: Array.from({ length: n }, (_, i) => at(from + ((to - from) * i) / (n - 1))) }; });
  for (const { size, spots } of hang) for (const [px, py] of spots) glow(px, py + size * 0.7, size * 1.7, 0.5); // all the light first, or it lies over the lantern next to it
  for (const { size, at, spots } of hang) {
    c.strokeStyle = '#6e3a10'; c.lineWidth = size * 0.07; c.beginPath(); for (let i = 0; i <= 60; i++) { const p = at(-0.02 + (i / 60) * 1.04); i ? c.lineTo(...p) : c.moveTo(...p); } c.stroke();
    spots.forEach(([px, py], i) => lantern(c, px, py, size, 0.3 + i * 0.4, true));
  }
};`;
const PICTURES = { // eight lanterns, as in the game
  card: [1920, 1080, { z: 1.62, x: 960, y: 690, flowers: 80, strings: [{ y0: 4, sag: 62, n: 8, size: 140 }] }],
  details: [1080, 1920, { z: 1.62, x: 540, y: 1040, flowers: 110, strings: [{ y0: 10, sag: 80, n: 4, size: 170, from: 0.13, to: 0.87 }, { y0: 375, sag: 60, n: 4, size: 140, from: 0.1, to: 0.9 }] }],
};
await mkdir(OUT, { recursive: true });
const js = (await build({ stdin: { contents: PAGE, resolveDir: 'src' }, bundle: true, format: 'iife', write: false })).outputFiles[0].text, browser = await chromium.launch();
await Promise.all(Object.entries(PICTURES).map(async ([name, [width, height, how]]) => {
  const p = await browser.newPage({ viewport: { width, height } }); await p.setContent('<style>body{margin:0}canvas{display:block}</style>'); await p.addScriptTag({ content: js }); await p.evaluate(([w, h, o]) => globalThis.paint(w, h, o), [width, height, how]);
  await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 93 });
}));
await browser.close(); console.log(`${OUT}: card.jpg and details.jpg`);
