// Plays the games without a screen: same rules, no drawing, thousands of times faster.
import { build } from 'esbuild';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = await build({
  stdin: { contents: `export * as kit from './kit.js'; export {default as games} from './games/index.js'; export * as halve from './games/halve.js'; export * as rock from './games/rockfall.js'; export * as puff from './games/puff.js';`, resolveDir: 'src' },
  bundle: true, format: 'esm', platform: 'node', loader: { '.woff2': 'empty' }, write: false,
});
const dir = mkdtempSync(join(tmpdir(), 'pa-')), file = join(dir, 'games.mjs');
writeFileSync(file, out.outputFiles[0].text);
export const { kit, games, halve, rock, puff } = await import(file);
rmSync(dir, { recursive: true });

const none = () => {};
export function start(id, seed, { mode = 'main', H = 800 } = {}) {
  const k = {
    W: 390, H, top: 100, rand: kit.rng(seed), playing: true, home: false, newbie: false, score: 0, ended: null, mode, time: 0,
    store: { get: (_, f) => f, set: none }, sfx: new Proxy({}, { get: () => none }),
    setScore(n) { k.score = n; }, add(n) { k.score += n; }, sub: none, shake: none, freeze: none, buzz: none, burst: none, pop: none,
    over(r = {}) { k.ended = r; k.playing = false; },
  };
  const g = games.find((x) => x.id === id).create(k);
  g.reset(mode);
  const step = (dt = 1 / 60) => { k.time += dt; g.update(dt, 'play'); };
  return { k, g, step };
}
export const median = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];

// Bots with a human's flaws: reaction time and shaky aim, given by `skill` from 0 (first try) to 1 (expert).
export const bots = {
  silk({ k, g, step }, skill, limit) {
    let wait = 0, held = false;
    while (!k.ended && k.time < limit) {
      const m = g.me;
      const want = m.rope ? !(m.vx > 0 && m.angle > 0.62) : m.waiting || (m.vy > -40 && !!g.target());
      if (want !== held) { wait += 1 / 60; if (wait > 0.02 + (1 - skill) * (0.05 + k.rand() * 0.28)) { held = want; wait = 0; held ? g.down(0, 0) : g.up(0, 0); } } else wait = 0;
      step();
    }
  },
  huddle({ k, g, step }, skill, limit) {
    while (!k.ended && k.time < limit) {
      if (g.ready) {
        const same = g.balls.filter((b) => b.t === g.held).sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y))[0];
        const a = same && k.rand() < 0.35 + skill * 0.6 ? Math.atan2(same.y, same.x) + (k.rand() - 0.5) * (1 - skill) : k.rand() * 6.28;
        g.shoot(a);
        for (let i = 0; i < 25 + (1 - skill) * 30; i++) step();
      } else step();
    }
  },
  puff({ k, g, step }, skill, limit) {
    let think = 0;
    while (!k.ended && k.time < limit) {
      const s = g.info; think -= 1 / 60;
      const eta = (x, y, r) => Math.min(...s.bugs.map((w) => (Math.hypot(w.x - x, w.y - y) - r - 7) / (Math.hypot(w.vx, w.vy) + 90)));
      if (s.grow) { if (eta(s.grow.x, s.grow.y, s.grow.r) < 0.05 + skill * 0.14 + k.rand() * 0.06) { g.up(); think = 0.2 + (1 - skill) * 0.4; } } else if (s.st === 'play' && think <= 0) {
        let best = null, bv = 0.25;
        for (let i = 0; i < 6 + skill * 30; i++) {
          const x = s.box.x + 10 + k.rand() * (s.box.w - 20), y = s.box.y + 10 + k.rand() * (s.box.h - 20);
          const room = Math.min(x - s.box.x, s.box.x + s.box.w - x, y - s.box.y, s.box.y + s.box.h - y, ...s.bubbles.map((b) => Math.hypot(b.x - x, b.y - y) - b.r));
          const v = room > 8 ? Math.min(room / 60, eta(x, y, 5)) : 0; if (v > bv) { bv = v; best = [x, y]; }
        }
        if (best) { g.down(...best); think = 0; } else think = 0.12;
      }
      step();
    }
  },
  rockfall({ k, g, step }, skill, limit) {
    while (!k.ended && k.time < limit) {
      const v = g.view;
      if (v.st === 'idle') {
        let best = null, bs = -1e9;
        v.tray.forEach((p, i) => { if (p) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (rock.fits(v.g, p.cells, x, y)) {
          const t = v.g.slice(); for (const [a, b] of p.cells) t[(y + b) * 8 + x + a] = { id: -1 };
          let s = rock.fullLines(t).lines * 60 + y * 2 + k.rand() * (1 - skill) * 40;
          for (const [a, b] of p.cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a + dx, Y = y + b + dy; if (X < 0 || X > 7 || Y < 0 || Y > 7 || t[Y * 8 + X]) s += 2; }
          if (s > bs) { bs = s; best = [i, x, y]; }
        } });
        if (!best) break;
        g.place(...best); k.moves = (k.moves || 0) + 1; k.time += 1.6;
      }
      step();
    }
  },
  halve({ k, g, step }, skill, limit) {
    while (!k.ended && k.time < limit) {
      step();
      if (g.phase !== 'aim') continue;
      for (let i = 0; i < 40; i++) step();
      const p = g.polygon, a = k.rand() * 6.28, n = [Math.cos(a), Math.sin(a)], d = p.map((q) => q[0] * n[0] + q[1] * n[1]);
      let lo = Math.min(...d), hi = Math.max(...d); const line = (v) => [[n[0] * v - n[1] * 300, n[1] * v + n[0] * 300], [n[0] * v + n[1] * 300, n[1] * v - n[0] * 300]], w = hi - lo;
      for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, [q, r] = line(m), one = halve.area(halve.side(p, q, r, 1)); (one > halve.area(p) / 2) === (halve.area(halve.side(p, ...line(m + 1), 1)) < one) ? (lo = m) : (hi = m); }
      const off = ((k.rand() + k.rand() + k.rand()) / 1.5 - 1) * w * (0.012 + (1 - skill) * 0.055);
      g.cutAt(...line((lo + hi) / 2 + off));
    }
  },
};
