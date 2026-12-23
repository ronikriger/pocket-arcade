// Draws the app icons and launch screens: node scripts/icons.mjs [game]  ->  icons/<game>.png and icons/splash/<game>.png
// One big character each, readable at the size of a thumbnail. `icons/preview.png` shows them small, side by side.
import { build } from 'esbuild';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/')('playwright');
await mkdir('icons/splash', { recursive: true });

const PAGE = `
import { face } from './games/cuddlepile.js';
import { gumBall, gumFace } from './games/gumpanic.js';
const TAU = Math.PI * 2;
const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const oval = (c, x, y, w, h, t, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, w, h, t, 0, TAU); c.fill(); };
const glow = (c, x, y, r, a, b, f = 0) => { const g = c.createRadialGradient(x, y, f, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, 1024, 1024); };
const rays = (c, x, y, n, f) => { c.fillStyle = f; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.12, w = Math.PI / n / 1.0; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 1500, a, a + w); c.fill(); } };
const eye = (c, x, y, r, lx, ly, ink = '#1c1730') => { disc(c, x, y, r, '#fff'); disc(c, x + lx * r, y + ly * r, r * 0.58, ink); disc(c, x + lx * r + r * 0.2, y + ly * r - r * 0.24, r * 0.2, '#fff'); };
const DRAW = {
  loopsheep(c) {
    glow(c, 512, 430, 800, '#d3f266', '#6fb52a'); rays(c, 512, 500, 14, 'rgba(255,255,255,.13)');
    const rope = (from, to) => { const line = (w, f, dash = []) => { c.strokeStyle = f; c.lineWidth = w; c.setLineDash(dash); c.lineCap = dash.length ? 'butt' : 'round'; c.beginPath(); c.ellipse(512, 690, 432, 208, -0.07, from, to); c.stroke(); c.setLineDash([]); }; line(86, 'rgba(40,60,5,.22)'); line(74, '#7a2f0c'); line(56, '#c8621f'); line(56, '#e98a3c', [26, 30]); };
    rope(Math.PI, TAU); // behind the sheep
    c.save(); c.translate(512, 500);
    oval(c, 0, 330, 300, 60, 0, 'rgba(40,70,10,.25)');
    const puffs = [[-250, 20, 130], [250, 20, 130], [-190, -150, 140], [190, -150, 140], [0, -225, 160], [-215, 170, 130], [215, 170, 130], [0, 210, 170]];
    for (const [x, y, r] of puffs) disc(c, x, y + 12, r, '#cfdcf0'); for (const [x, y, r] of puffs) disc(c, x, y, r - 4, '#fff'); disc(c, 0, 0, 260, '#fff');
    for (const s of [-1, 1]) { c.save(); c.translate(s * 218, -52); c.rotate(s * 0.42); oval(c, 0, 0, 104, 50, 0, '#3a3548'); oval(c, 0, 8, 64, 25, 0, '#f39ab4'); c.restore(); }
    oval(c, 0, 48, 196, 214, 0, '#3a3548'); oval(c, -50, -60, 90, 70, -0.5, 'rgba(255,255,255,.07)');
    for (const [x, y, r] of [[-105, -150, 78], [0, -178, 92], [105, -150, 78]]) disc(c, x, y, r, '#fff');
    eye(c, -82, 10, 74, 0.1, 0.12); eye(c, 82, 10, 74, -0.1, 0.12);
    oval(c, -24, 128, 11, 15, 0.3, '#17131f'); oval(c, 24, 128, 11, 15, -0.3, '#17131f'); for (const s of [-1, 1]) oval(c, s * 134, 106, 32, 22, 0, 'rgba(255,120,150,.55)');
    c.fillStyle = '#ff6f8f'; c.beginPath(); c.arc(0, 168, 48, 0, Math.PI); c.fill();
    c.restore();
    rope(0, Math.PI); // in front of it
    c.save(); c.translate(900, 800); c.rotate(0.5); oval(c, 0, 0, 74, 60, 0, '#7a2f0c'); oval(c, 0, 0, 56, 43, 0, '#e98a3c'); c.restore();
  },
  cuddlepile(c) {
    glow(c, 512, 560, 800, '#8fdcff', '#2f8fe0'); rays(c, 512, 640, 14, 'rgba(255,255,255,.12)'); glow(c, 512, 700, 560, 'rgba(255,246,214,.95)', 'rgba(255,246,214,0)');
    for (const [x, y, r] of [[90, 120, 17], [250, 60, 11], [930, 150, 18], [800, 70, 12], [60, 420, 13], [965, 430, 12], [500, 50, 14]]) disc(c, x, y, r, 'rgba(255,255,255,.95)');
    const pet = (t, x, y, r, a) => { oval(c, x, y + r * 0.95, r * 0.8, r * 0.16, 0, 'rgba(90,40,10,.18)'); face(c, t, x, y, r, a); };
    pet(3, 742, 470, 232, 0.16); pet(5, 282, 512, 240, -0.14); pet(4, 512, 716, 262, 0); pet(0, 822, 830, 118, 0.12);
  },
  gumpanic(c) {
    glow(c, 440, 560, 860, '#fff07a', '#ff9d1e'); rays(c, 440, 580, 16, 'rgba(255,255,255,.2)');
    oval(c, 452, 972, 330, 44, 0, 'rgba(120,50,0,.2)'); gumBall(c, 446, 566, 412, '#ff3d8b'); gumFace(c, 446, 580, 412, { lookX: 0.82, lookY: -0.6, fear: 0.85 });
    c.save(); c.translate(828, 212); c.rotate(-0.3); c.scale(-9.2, 9.2); // the wasp, sting first
    oval(c, -2, -11, 6, 12, -0.6, 'rgba(255,255,255,.95)'); oval(c, 5, -11, 5.4, 11, 0.4, 'rgba(255,255,255,.95)');
    c.fillStyle = '#4a1942'; c.beginPath(); c.moveTo(12, -4); c.lineTo(24, 2); c.lineTo(12, 5); c.fill();
    oval(c, 0, 0, 15, 10.5, 0, '#ffb400'); c.save(); c.beginPath(); c.ellipse(0, 0, 15, 10.5, 0, 0, TAU); c.clip(); c.fillStyle = '#4a1942'; c.fillRect(-4, -12, 4.4, 24); c.fillRect(4, -12, 4.4, 24); c.restore();
    disc(c, -11, -1, 7.6, '#4a1942'); disc(c, -13, -2, 3.2, '#fff'); disc(c, -13.6, -1.4, 1.5, '#4a1942'); c.strokeStyle = '#4a1942'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-17.4, -7); c.lineTo(-10, -5); c.stroke();
    c.restore();
  },
  dangle(c) {
    glow(c, 512, 380, 860, '#7b3fd0', '#1b1048'); glow(c, 512, 60, 640, 'rgba(255,196,77,.95)', 'rgba(255,170,60,0)');
    for (const [x, y, r] of [[120, 250, 8], [900, 300, 9], [860, 120, 6], [170, 90, 6], [80, 560, 7], [950, 640, 7]]) disc(c, x, y, r, 'rgba(255,244,220,.9)');
    oval(c, 512, -20, 190, 150, 0, '#ffb13d'); oval(c, 512, -30, 120, 105, 0, '#ffe08a'); c.fillStyle = '#5b2333'; c.beginPath(); c.roundRect(412, 112, 200, 40, 14); c.fill();
    c.strokeStyle = '#fff4dc'; c.lineWidth = 17; c.beginPath(); c.moveTo(512, 150); c.lineTo(512, 380); c.stroke();
    c.lineCap = c.lineJoin = 'round';
    for (const [w, f] of [[62, 'rgba(15,6,45,.35)'], [48, '#ffd3c2']]) { c.strokeStyle = f; c.lineWidth = w; for (const s of [-1, 1]) for (const [kx, ky, ex, ey] of [[330, -250, 420, -80], [410, -90, 455, 110], [400, 70, 425, 270], [310, 200, 300, 400]]) { c.beginPath(); c.moveTo(512 + s * 170, 620 + ky * 0.15); c.quadraticCurveTo(512 + s * kx, 620 + ky, 512 + s * ex, 620 + ey); c.stroke(); } }
    disc(c, 512, 632, 296, 'rgba(15,6,45,.35)'); disc(c, 512, 620, 290, '#ff6f61');
    { const g = c.createRadialGradient(420, 500, 20, 512, 620, 300); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(120,10,60,.3)'); c.fillStyle = g; c.beginPath(); c.arc(512, 620, 290, 0, TAU); c.fill(); }
    eye(c, 406, 566, 118, 0.12, -0.22, '#120a2a'); eye(c, 634, 566, 110, -0.02, -0.24, '#120a2a');
    for (const s of [-1, 1]) oval(c, 520 + s * 196, 706, 40, 26, 0, 'rgba(255,255,255,.28)');
    c.fillStyle = '#5a1230'; c.beginPath(); c.arc(520, 730, 78, 0.05, Math.PI - 0.05); c.fill(); c.save(); c.clip(); disc(c, 520, 812, 50, '#ff9aa8'); c.restore();
  },
  cleancut(c) {
    glow(c, 512, 480, 820, '#24b585', '#0a4a38');
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 5; for (let i = 64; i < 1024; i += 128) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 1024); c.moveTo(0, i); c.lineTo(1024, i); c.stroke(); }
    const a = -0.95, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, R = 372;
    for (const s of [-1, 1]) {
      const ox = 512 + nx * s * 46 + ux * s * 26, oy = 512 + ny * s * 46 + uy * s * 26;
      const half = (dx, dy) => { c.beginPath(); for (let i = 0; i <= 60; i++) { const t = a + (s > 0 ? 0 : Math.PI) + (i / 60) * Math.PI; c.lineTo(ox + dx + Math.cos(t) * R, oy + dy + Math.sin(t) * R); } c.closePath(); };
      half(12, 30); c.fillStyle = 'rgba(0,25,20,.35)'; c.fill(); half(0, 0); c.fillStyle = '#ffd23f'; c.fill();
      c.save(); half(0, 0); c.clip(); const g = c.createLinearGradient(260, 200, 780, 860); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(200,90,0,.35)'); c.fillStyle = g; c.fillRect(0, 0, 1024, 1024); c.restore();
      const ex = ox + nx * s * 158, ey = oy + ny * s * 158 - (s > 0 ? 96 : 20); eye(c, ex, ey, 92, s * -0.28, s * 0.1, '#123c2f'); // each half keeps one eye, and looks at the other
      c.save(); half(0, 0); c.clip(); c.strokeStyle = '#123c2f'; c.lineWidth = 34; c.lineCap = 'round'; c.beginPath(); c.arc(512 + nx * s * 46 + ux * s * 26, 512 + ny * s * 46 + uy * s * 26 + 96, 158, 0.5, Math.PI - 0.35); c.stroke(); c.restore();
    }
    c.save(); c.translate(512, 512); c.rotate(a); c.fillStyle = '#fff'; c.shadowColor = 'rgba(255,255,255,.9)'; c.shadowBlur = 40; c.beginPath(); c.moveTo(-640, 0); c.lineTo(0, -19); c.lineTo(640, 0); c.lineTo(0, 19); c.fill(); c.restore();
  },
};
globalThis.icon = (id, size) => { const v = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }); DRAW[id](v.getContext('2d')); return v; };
globalThis.ids = Object.keys(DRAW);
`;
const js = (await build({ stdin: { contents: PAGE, resolveDir: 'src' }, bundle: true, write: false, format: 'iife', loader: { '.woff2': 'dataurl' } })).outputFiles[0].text;
const games = JSON.parse(await readFile('apps.json', 'utf8')).games, only = process.argv[2];
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1366, height: 1366 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => { throw e; });
await page.setContent('<style>*{margin:0}</style><body></body>');
await page.addScriptTag({ content: js });
for (const id of only ? [only] : await page.evaluate(() => globalThis.ids)) {
  await page.evaluate((g) => { document.body.replaceChildren(globalThis.icon(g)); document.body.style.background = '#fff'; }, id);
  await page.screenshot({ path: `icons/${id}.png`, clip: { x: 0, y: 0, width: 1024, height: 1024 }, scale: 'css' });
  await page.evaluate(({ g, bg }) => { const v = globalThis.icon(g); v.style.cssText = 'position:absolute;left:563px;top:563px;width:240px;height:240px;border-radius:54px'; document.body.style.background = bg; document.body.replaceChildren(v); }, { g: id, bg: games[id].bg });
  await page.screenshot({ path: `icons/splash/${id}.png` }); // the phone shows the middle of it while the game loads
}
await page.setViewportSize({ width: 1000, height: 330 });
await page.evaluate(() => { document.body.style.background = '#e9e9ee'; document.body.replaceChildren(...globalThis.ids.flatMap((id, i) => [[180, 14, 10], [60, 210, 10], [40, 210, 100], [29, 210, 160]].map(([s, y, x]) => { const v = globalThis.icon(id); v.style.cssText = `position:absolute;left:${i * 198 + x}px;top:${y}px;width:${s}px;height:${s}px;border-radius:${s * 0.225}px`; return v; }))); });
await page.screenshot({ path: 'icons/preview.png' });
await browser.close();
