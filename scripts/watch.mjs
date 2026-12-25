// An autopilot plays the built games in real time with a real finger, on a real phone's size, and films itself:
//   node scripts/watch.mjs <game> <stage> [seconds] [height] [what]   ->  shots/watch-<game>-<stage>.png
// what: which kind of day BaaLoop should bring, one or two of them (ufo, or night+fire)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright');
const [id, stage, seconds = 8, height = 738, what] = process.argv.slice(2);
await mkdir('shots', { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 393, height: +height }, hasTouch: true });
const problems = []; page.on('pageerror', (e) => problems.push(e.message));
await page.goto(pathToFileURL(`dist/${id}/index.html`).href);
await page.evaluate((g) => localStorage.setItem(`${g}.games`, '9'), id); await page.reload(); await page.waitForTimeout(400);
await page.evaluate(([n, what]) => { const a = globalThis.app; a.play('main', null, true); if (n > 1) a.g.jump(n, what?.split('+')); }, [+stage, what]);
await page.evaluate((id) => { // the pilot: looks at the game, moves a finger
  const a = globalThis.app, c = document.querySelector('canvas'), S = 393 / 390, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const f = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 1, isPrimary: true, bubbles: true, clientX: Math.max(2, Math.min(391, x * S)), clientY: Math.max(2, Math.min(innerHeight - 2, y * S)) }));
  const pilots = {
    async loopsheep() { const s = a.g.info, want = s.herd.filter((o) => s.wanted(o) && !(o.air > 40)), bad = s.herd.filter((o) => !s.wanted(o)); let best = null, top = 0; for (const o of want) for (const r of [42, 58, 74]) { const n = want.filter((q) => Math.hypot(q.x - o.x, q.y - o.y) < r - 6).length; if (s.d.exact && n !== s.d.exact) continue; if (bad.some((q) => Math.hypot(q.x - o.x, q.y - o.y) < r + 22) || s.hedges.some((h) => Math.abs(Math.hypot(h.x - o.x, h.y - o.y) - r) < 28)) continue; if (n / r > top) { top = n / r; best = [o, r]; } } if (!best) return sleep(120); const [o, r] = best; f('pointerdown', o.x + r, o.y); for (let i = 1; i <= 24; i++) { const q = i * 0.275; f('pointermove', o.x + Math.cos(q) * r, o.y + Math.sin(q) * r); await sleep(16); } f('pointerup', o.x + r, o.y); await sleep(250); },
    async cuddlepile() { const b = a.g.balls, m = b.filter((o) => o.t === a.g.held && !o.ice).sort((p, q) => Math.hypot(q.x, q.y) - Math.hypot(p.x, p.y))[0], q = m ? Math.atan2(m.y, m.x) : Math.random() * 6.3, y = a.k.H * 0.53; f('pointerdown', 195, y - 100); f('pointermove', 195 + Math.cos(q) * 140, y + Math.sin(q) * 140); await sleep(180); f('pointerup', 195 + Math.cos(q) * 140, y + Math.sin(q) * 140); await sleep(420); },
    async gumpanic() { const s = a.g.info; let best = null, top = 14; for (let i = 0; i < 60; i++) { const x = s.box.x + 12 + Math.random() * (s.box.w - 24), y = s.box.y + 12 + Math.random() * (s.box.h - 24), room = Math.min(...s.bubbles.map((o) => Math.hypot(o.x - x, o.y - y) - o.r), ...s.spikes.map((o) => Math.hypot(o.x - x, o.y - y) - 16), ...s.bugs.map((o) => (Math.hypot(o.x - x, o.y - y) - 20) * 0.7), x - s.box.x, s.box.x + s.box.w - x, y - s.box.y, s.box.y + s.box.h - y); if (room > top) { top = room; best = [x, y]; } } if (!best || s.st !== 'play') return sleep(120); f('pointerdown', ...best); for (let i = 0; i < 90; i++) { await sleep(16); const g = a.g.info.grow; if (!g || a.g.info.bugs.some((o) => Math.hypot(o.x - g.x, o.y - g.y) < g.r + 34) || a.g.info.spikes.some((o) => Math.hypot(o.x - g.x, o.y - g.y) < g.r + 22)) break; } f('pointerup', ...best); await sleep(150); },
    async dangle() { const m = a.g.me; if (!m.rope && (m.waiting || m.vy > -40) && a.g.target()) { f('pointerdown', 195, 420); for (let i = 0; i < 200; i++) { await sleep(8); const q = a.g.me; if (!q.rope || (q.vx > 0 && q.angle > 0.68)) break; } f('pointerup', 195, 420); } await sleep(16); },
    async cleancut() { if (a.g.phase !== 'aim') return sleep(60); await sleep(350); if (a.g.phase !== 'aim') return; const p = a.g.polygon, xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), w = Math.random() * 3.1, nx = Math.cos(w), ny = Math.sin(w), pts = []; for (let x = Math.min(...xs); x < Math.max(...xs); x += 5) for (let y = Math.min(...ys); y < Math.max(...ys); y += 5) { let hit = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; if (hit) pts.push(x * nx + y * ny); } pts.sort((m, n) => m - n); const v = pts[Math.floor((pts.length * a.g.share) / 100)], mx = pts.length ? 195 : 0, my = a.k.H * 0.54, off = v - (mx * nx + my * ny), cx = mx + nx * off, cy = my + ny * off, A = [cx - ny * 150, cy + nx * 150], B = [cx + ny * 150, cy - nx * 150]; f('pointerdown', ...A); for (let i = 1; i <= 8; i++) { f('pointermove', A[0] + ((B[0] - A[0]) * i) / 8, A[1] + ((B[1] - A[1]) * i) / 8); await sleep(12); } f('pointerup', ...B); await sleep(200); },
  };
  (async () => { for (;;) { if (a.state === 'choose') { await sleep(900); document.querySelector('.picks button')?.click(); await sleep(100); } else if (a.state === 'play') await pilots[id](); else await sleep(100); } })();
}, id);
await page.waitForTimeout(1100);
const frames = [], n = Math.round(seconds * 1.25);
for (let i = 0; i < n; i++) { frames.push((await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')); await page.waitForTimeout(720); }
const state = await page.evaluate(() => ({ state: globalThis.app.state, score: globalThis.app.k.score }));
const sheet = await browser.newPage({ viewport: { width: 5 * 306, height: Math.ceil(n / 5) * Math.round((306 * height) / 393) } });
await sheet.setContent(`<style>*{margin:0}body{display:grid;grid-template-columns:repeat(5,306px)}img{width:300px;display:block;margin-bottom:6px}</style>${frames.map((x) => `<img src="data:image/jpeg;base64,${x}">`).join('')}`); await sheet.waitForTimeout(300);
await sheet.screenshot({ path: `shots/watch-${id}-${stage}${what ? `-${what}` : ''}.png` });
console.log(id, stage, JSON.stringify(state), problems.join(' | ') || 'no errors');
await browser.close();
