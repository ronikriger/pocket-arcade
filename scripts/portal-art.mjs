// The covers and the two silent films CrazyGames asks for, from the game itself: node scripts/portals.mjs && node scripts/portal-art.mjs [covers|films]  ->  dist/portals/crazygames/
// Their rules: no words but the title, no frames, no logos, no mouse pointer. 15 to 20 seconds of real play, and the cover as the first picture. Needs ffmpeg for the films.
import { build } from 'esbuild';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { pilots } from './pilots.mjs';
const { chromium } = createRequire('/')('playwright'), OUT = 'dist/portals/crazygames', what = process.argv[2] || 'all';
await mkdir(`${OUT}/art`, { recursive: true });

const PAGE = `
import font from '@fontsource/chewy/files/chewy-latin-400-normal.woff2';
import { animal, ufo } from './games/sheep-art.js';
// z: how large everything is, (x, y): the middle of the rope, lines: the title with its height
globalThis.paint = async (W, H, { z, x, y, lines, size, wolf, saucer }) => {
  document.fonts.add(await new FontFace('Chewy', 'url(' + font + ')').load());
  const c = Object.assign(document.body.appendChild(document.createElement('canvas')), { width: W, height: H }).getContext('2d'), TAU = Math.PI * 2; let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const g = c.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * 0.75); g.addColorStop(0, '#c6ec58'); g.addColorStop(1, '#79b92d'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 16; i += 1) { const a = i / 16 * TAU + 0.1; c.beginPath(); c.moveTo(x, y); c.arc(x, y, W + H, a, a + TAU / 32); c.fill(); }
  const free = (px, py) => Math.hypot((px - x) / 1.5, py - y) > 215 * z && py > size * 1.35 * lines.length;
  c.strokeStyle = '#6aa625'; c.lineWidth = 6 * z; c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < 90; i++) { const px = r() * W, py = r() * H; if (!free(px, py)) continue; if (i % 3) { c.beginPath(); c.moveTo(px - 10 * z, py - 13 * z); c.lineTo(px, py); c.lineTo(px + 10 * z, py - 15 * z); c.stroke(); } else { c.fillStyle = ['#fff', '#ffe45c', '#ff9ec4'][i % 9 / 3]; for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(px + Math.cos(j * 1.257) * 8 * z, py + Math.sin(j * 1.257) * 8 * z, 6 * z, 0, TAU); c.fill(); } c.fillStyle = '#ffb01f'; c.beginPath(); c.arc(px, py, 5 * z, 0, TAU); c.fill(); } }
  const one = (o, px, py, k) => { c.save(); c.translate(px, py); c.fillStyle = 'rgba(30,45,10,.2)'; c.beginPath(); c.ellipse(0, 14 * k, 18 * k, 5 * k, 0, 0, TAU); c.fill(); c.scale(k, k); animal(c, { hop: 0.6, bold: 0, look: o.face || 1, ...o }, { time: 0.45 }); c.restore(); };
  const rope = Array.from({ length: 90 }, (_, i) => { const a = -0.62 + i * 0.0655; return [x + Math.cos(a) * (268 + Math.sin(a * 3) * 9) * z, y + Math.sin(a) * (168 + Math.sin(a * 2) * 6) * z]; }), line = () => { c.beginPath(); rope.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); };
  c.strokeStyle = 'rgba(30,45,10,.2)'; c.lineWidth = 20 * z; c.save(); c.translate(0, 9 * z); line(); c.restore(); c.strokeStyle = '#8a3b12'; c.lineWidth = 19 * z; line(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 5 * z; c.setLineDash([12 * z, 19 * z]); line(); c.setLineDash([]);
  for (const [o, dx, dy] of [[{ kind: 'white' }, -78, -84], [{ kind: 'white', face: -1 }, 72, -88], [{ kind: 'white' }, -172, -8], [{ kind: 'gold' }, -6, -2], [{ kind: 'white', face: -1 }, 164, -10], [{ kind: 'white' }, -88, 82], [{ kind: 'white', face: -1 }, 78, 84]]) one(o, x + dx * z, y + dy * z, 3.5 * z);
  one({ kind: 'wolf', face: -1, look: -1 }, wolf[0], wolf[1], wolf[2] * z); if (saucer) { c.save(); c.translate(...saucer); c.scale(z, z); ufo(c, 0, 0, 157, 0.9, 0.3); c.restore(); one({ kind: 'white', hop: 1.4 }, saucer[0] + 3 * z, saucer[1] + 157 * z, 2.6 * z); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = size + 'px Chewy';
  lines.forEach(([t, tx, ty]) => { c.strokeStyle = 'rgba(33,52,12,.28)'; c.lineWidth = size * 0.2; c.strokeText(t, tx, ty + size * 0.06); c.strokeStyle = '#fff'; c.strokeText(t, tx, ty); c.fillStyle = '#21340c'; c.fillText(t, tx, ty); });
};`;
const COVERS = {
  landscape: [1920, 1080, { z: 1.95, x: 900, y: 690, size: 235, lines: [['Loop the Sheep', 960, 165]], wolf: [1712, 880, 4.1], saucer: [225, 440] }],
  portrait: [800, 1200, { z: 1.27, x: 400, y: 740, size: 190, lines: [['Loop the', 400, 130], ['Sheep', 400, 305]], wolf: [655, 1070, 4.6] }],
  square: [800, 800, { z: 1.2, x: 400, y: 530, size: 118, lines: [['Loop the Sheep', 400, 100]], wolf: [690, 262, 3.5] }],
  tall: [1080, 1920, { z: 1.74, x: 540, y: 1130, size: 262, lines: [['Loop the', 540, 210], ['Sheep', 540, 452]], wolf: [875, 1690, 4.6], saucer: null }], // Playgama
  film: [1080, 1620, { z: 1.72, x: 540, y: 1000, size: 256, lines: [['Loop the', 540, 175], ['Sheep', 540, 412]], wolf: [885, 1445, 4.6] }], // the first picture of the tall film
};
const js = (await build({ stdin: { contents: PAGE, resolveDir: 'src' }, bundle: true, format: 'iife', loader: { '.woff2': 'dataurl' }, write: false })).outputFiles[0].text, browser = await chromium.launch();
await Promise.all(Object.entries(COVERS).map(async ([name, [width, height, how]]) => {
  const p = await browser.newPage({ viewport: { width, height } }); await p.setContent('<style>body{margin:0}canvas{display:block}</style>'); await p.addScriptTag({ content: js }); await p.evaluate(([w, h, o]) => globalThis.paint(w, h, o), [width, height, how]);
  await p.screenshot({ path: `${OUT}/art/${name}.png` }); await p.close();
}));

await mkdir('dist/portals/playgama/art', { recursive: true }); for (const [from, to] of [['square', 'square-800x800'], ['tall', 'portrait-1080x1920'], ['landscape', 'landscape-1920x1080']]) await copyFile(`${OUT}/art/${from}.png`, `dist/portals/playgama/art/${to}.png`);

// The films: the finished game, played by the autopilot. The clock only moves from picture to picture, so that nothing stutters however slow this computer is.
const FPS = 30, PARTS = [[2, [], 64], [6, ['ufo'], 460], [7, ['night'], 1290]], SECONDS = 17.4; // the wide film shows the three side by side, the tall one after another
const SHAPES = { landscape: { viewport: { width: 636, height: 1080 } }, portrait: { viewport: { width: 1080, height: 1620 } } };
async function part(shape, [day, kind, score], seconds) {
  const p = await browser.newPage(SHAPES[shape]), frames = []; await p.route('https://**', (r) => r.abort());
  await p.addInitScript(() => { let s = 77; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; });
  await p.addInitScript(() => { localStorage.setItem('loopsheep.games', '9'); const D = Date; globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(2027, 0, 5, 12); } static now() { return +new D(2027, 0, 5, 12); } }; }); // a Tuesday: no special weekend, which would soon be over
  await p.goto(pathToFileURL(`${OUT}/full/index.html`).href); await p.waitForFunction(() => globalThis.app && document.fonts.size > 0); await p.waitForTimeout(300);
  await p.addStyleTag({ content: '.toast{display:none!important}' });
  // From here on a clock of our own: what the game and the autopilot wait for comes when the film is there.
  await p.evaluate(() => { let t = performance.now(), n = 0; const jobs = new Map(), later = globalThis.setTimeout; globalThis.pause = (ms) => new Promise((r) => later(r, ms)); performance.now = () => t; let next = []; globalThis.requestAnimationFrame = (f) => { next.push(f); return ++n; }; globalThis.setTimeout = (f, ms = 0) => { jobs.set(++n, [t + ms, f]); return n; }; globalThis.clearTimeout = (i) => jobs.delete(i);
    globalThis.forward = async (ms) => { const end = t + ms; while (t < end - 0.01) { t = Math.min(end, t + 1000 / 120); for (const [i, [at, f]] of [...jobs]) if (at <= t) { jobs.delete(i); f(); } await Promise.resolve(); await null; } const now = next; next = []; now.forEach((f) => f(t)); }; });
  await p.waitForTimeout(120);
  await p.evaluate(([day, kind, score]) => { const a = globalThis.app; a.play('main', null, true); a.k.over = a.k.stage = a.k.peak = () => {}; if (day > 1) a.g.jump(day, kind); a.k.setScore(score); /* no menus, no titles */ }, [day, kind, score]);
  await p.evaluate(`(${(make) => {
    const a = globalThis.app, c = document.querySelector('.stage canvas'), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const f = (t, x, y) => { const r = c.getBoundingClientRect(), z = r.width / 390; c.dispatchEvent(new PointerEvent(t, { pointerId: 1, isPrimary: true, bubbles: true, clientX: r.left + Math.max(4, Math.min(386, x)) * z, clientY: r.top + y * z })); };
    const play = make(a, f, sleep).loopsheep; (async () => { await sleep(500); for (;;) { if (a.state === 'choose') { document.querySelector('.picks button')?.click(); await sleep(50); } else if (a.state === 'play') await play(); else await sleep(50); } })();
  }})(${pilots})`);
  const cdp = await p.context().newCDPSession(p);
  for (let i = 0; i < Math.round(seconds * FPS); i++) { await p.evaluate((ms) => globalThis.forward(ms), 1000 / FPS); frames.push(Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).data, 'base64')); }
  await p.close(); return frames;
}
const film = async (name, inputs, filter, cover) => { // inputs: one list of pictures each, all running at the same time
  const dir = await mkdtemp(join(tmpdir(), 'pa-film-'));
  try {
    await Promise.all(inputs.flatMap((frames, i) => frames.map((f, n) => writeFile(join(dir, `${i}-${String(n).padStart(4, '0')}.jpg`), f))));
    await promisify(execFile)('ffmpeg', ['-y', '-loglevel', 'error', ...inputs.flatMap((_, i) => ['-framerate', String(FPS), '-i', join(dir, `${i}-%04d.jpg`)]), '-loop', '1', '-framerate', String(FPS), '-t', '0.4', '-i', `${OUT}/art/${cover}.png`, '-filter_complex', `${filter}[play];[${inputs.length}:v]setsar=1,format=yuv420p[cover];[cover][play]concat=n=2:v=1[all]`, '-map', '[all]', '-an', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${OUT}/art/${name}.mp4`]);
  } finally { await rm(dir, { recursive: true, force: true }); }
};
if (what !== 'covers') {
  const [wide, tall] = await Promise.all([['landscape', SECONDS], ['portrait', SECONDS / 3]].map(([shape, seconds]) => Promise.all(PARTS.map((x) => part(shape, x, seconds)))));
  await Promise.all([film('landscape', wide, '[0:v]pad=642:1080:0:0:white[a];[1:v]pad=642:1080:0:0:white[b];[a][b][2:v]hstack=inputs=3,setsar=1,format=yuv420p', 'landscape'), film('portrait', [tall.flat()], '[0:v]setsar=1,format=yuv420p', 'film')]);
}
await browser.close(); console.log(`${OUT}/art is ready`);
