// Plays the games without a screen: same rules, no drawing, thousands of times faster.
import { build } from 'esbuild';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = await build({
  stdin: { contents: `export * as kit from './kit.js'; export * as native from './native.js'; export {default as games} from './games/index.js'; export * as progress from './progress.js'; export * as cut from './games/cleancut.js'; export * as gum from './games/gumpanic.js'; export * as sheep from './games/loopsheep.js'; export * as pile from './games/cuddlepile.js'; export * as dangle from './games/dangle.js'; export * as art from './games/sheep-art.js'; export * as deck from './deck.js'; export * as weekend from './weekend.js'; export * as web from './web.js';`, resolveDir: 'src' },
  bundle: true, format: 'esm', platform: 'node', loader: { '.woff2': 'empty' }, write: false,
});
const dir = mkdtempSync(join(tmpdir(), 'pa-')), file = join(dir, 'games.mjs');
writeFileSync(file, out.outputFiles[0].text);
export const { kit, native, games, progress, cut, gum, sheep, pile, dangle, art, deck, weekend: calendar, web } = await import(file);
rmSync(dir, { recursive: true });

const none = () => {};
export function start(id, seed, { mode = 'main', H = 800, level = 1, upgrades = 0, saved = {}, weekend } = {}) { // saved: what the phone remembers of earlier rounds, weekend: the number of one, or no weekend at all
  const k = {
    W: 390, H, top: 100, rand: kit.rng(seed), playing: true, home: false, newbie: false, score: 0, ended: null, mode, time: 0, day: kit.dayNumber(),
    store: { get: (n, f) => saved[n] ?? f, set: none }, sfx: new Proxy({}, { get: () => none }),
    setScore(n) { k.score = n; }, add(n) { k.score += n; }, sub: none, shake: none, freeze: none, buzz: none, burst: none, pop: none, say: none, blame: none, collect: none, calm: false, met: (all) => [].concat(saved.met ?? []).filter((x) => all.includes(x)), meet: none, title: none, tone: none,
    over(r = {}) { k.ended = r; k.playing = false; },
  };
  const game = games.find((x) => x.id === id);
  Object.assign(k, { weekend: weekend === undefined || mode === 'daily' ? null : game.weekend(13 + 7 * weekend), run: {}, stages: [], look: game.looks[0], dice: (what) => kit.rng(kit.seedOf(`${id} ${mode === 'daily' ? 'today' : seed} ${what}`)), boosts: {}, has: (b) => k.boosts[b] || 0, up: () => upgrades,
    stage(name, line, pick) {
      k.stages.push([Math.round(k.time), name]);
      const b = pick && k.playing && progress.offer(game.boosts, k.boosts, level, k.rand)[0];
      if (b) { g.up?.(0, 0, true); k.boosts[b.id] = k.has(b.id) + 1; k.later = b.id; }
    },
    count: (s, n = 1) => { k.run[s] = (k.run[s] || 0) + n; }, peak: (s, n) => { k.run[s] = Math.max(k.run[s] || 0, n); } });
  const g = game.create(k);
  g.reset(mode);
  const step = (dt = 1 / 60) => { k.time += dt; g.update(dt, 'play'); if (k.later) { const b = k.later; k.later = null; g.boosted?.(b); } };
  return { k, g, step };
}
export const median = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];

// Bots with a human's flaws: reaction time and shaky aim, given by `skill` from 0 (first try) to 1 (expert).
export const bots = {
  dangle({ k, g, step }, skill, limit) {
    let wait = 0, held = false;
    while (!k.ended && k.time < limit) {
      const m = g.me;
      if (m.waiting) held = false; // let go while choosing a boost
      const want = m.rope ? !(m.vx > 0 && m.angle > 0.62) : m.waiting || (m.vy > -40 && !!g.target());
      if (want !== held) { wait += 1 / 60; if (wait > 0.02 + (1 - skill) * (0.05 + k.rand() * 0.28)) { held = want; wait = 0; held ? g.down(0, 0) : g.up(0, 0); } } else wait = 0;
      step();
    }
  },
  cuddlepile({ k, g, step }, skill, limit) {
    while (!k.ended && k.time < limit) {
      if (g.ready) {
        const same = g.balls.filter((b) => b.t === g.held && !b.ice).sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y))[0];
        const a = same && k.rand() < 0.35 + skill * 0.6 ? Math.atan2(same.y, same.x) + (k.rand() - 0.5) * (1 - skill) : k.rand() * 6.28;
        g.shoot(a);
        for (let i = 0; i < (25 + (1 - skill) * 30) * (k.slow || 1); i++) step();
      } else step();
    }
  },
  gumpanic({ k, g, step }, skill, limit) {
    let think = 0;
    while (!k.ended && k.time < limit) {
      const s = g.info; think -= 1 / 60;
      const eta = (x, y, r) => Math.min(9, ...s.bugs.filter((w) => !(w.stuck > 0.5) && !(w.dizzy > 0.4)).map((w) => (Math.hypot(w.x - x, w.y - y) - r - 7) / (Math.hypot(w.vx, w.vy) + 90)));
      if (s.grow) { const both = [s.grow, s.twin].filter(Boolean); if (both.some((o) => s.spikes.some((q) => Math.hypot(q.x - o.x, q.y - o.y) < o.r + 13 + skill * 6)) || Math.min(...both.map((o) => eta(o.x, o.y, o.r))) < 0.1 + (k.rand() - 0.5) * (0.06 + (1 - skill) * 0.22)) { g.up(); think = (0.2 + (1 - skill) * 0.4) * (k.slow || 1); } } else if (s.st === 'play' && think <= 0) {
        let best = null, bv = 0.25;
        for (let i = 0; i < Math.max(3, 6 + skill * 30); i++) {
          const x = s.box.x + 10 + k.rand() * (s.box.w - 20), y = s.box.y + 10 + k.rand() * (s.box.h - 20);
          const room = Math.min(s.wall(x, y), ...s.bubbles.map((b) => Math.hypot(b.x - x, b.y - y) - b.r), ...s.spikes.map((b) => (Math.hypot(b.x - x, b.y - y) - 14) * 1.0));
          const v = room > 8 ? Math.min(room / 60, eta(x, y, 5)) : 0; if (v > bv) { bv = v; best = [x, y]; }
        }
        if (best) { g.down(...best); think = 0; } else think = 0.12;
      }
      step();
    }
  },
  cleancut({ k, g, step }, skill, limit) {
    while (!k.ended && k.time < limit) {
      step();
      if (g.phase !== 'aim') continue;
      for (let i = 0; i < (70 - skill * 25) * (k.slow || 1); i++) step();
      if (g.phase !== 'aim') continue;
      const tries = Array.from({ length: Math.max(1, 1 + Math.round(skill * 8)) }, () => g.aim(k.rand() * 6.28));
      const [a, b] = tries.sort((x, y) => Math.min(99, ...g.nails.map((n) => cut.reach(n, y))) - Math.min(99, ...g.nails.map((n) => cut.reach(n, x))))[0];
      const slip = () => ((k.rand() + k.rand() + k.rand()) / 1.5 - 1) * (4 + (1 - skill) * 19), sx = slip(), sy = slip();
      g.cutAt([a[0] + sx, a[1] + sy], [b[0] + sx + slip() * 0.4, b[1] + sy + slip() * 0.4]);
    }
  },
  loopsheep({ k, g, step }, skill, limit) {
    let view = null; const known = new Set();
    while (!k.ended && k.time < limit) {
      const s = g.info; step();
      if (s.st !== 'play') continue;
      for (let i = 0; i < (26 - skill * 16) * (k.slow || 1); i++) step(); // looking for the next bunch
      if (!view || s.light > 0.3) view = s.herd.map((o) => ({ o, x: o.x, y: o.y, vx: o.vx, vy: o.vy })); // in a thunderstorm there's only what the last flash has shown
      const all = view.filter((q) => s.herd.includes(q.o) && !(q.o.air > 60));
      for (const { o } of all) if (o.kind === 'fake' && k.rand() < 0.3 + skill * 0.4) known.add(o); // takes a look or two to find the wolf in disguise
      const isGood = (q) => s.wanted(q.o) || (q.o.kind === 'fake' && !known.has(q.o) && !s.d.rules.includes('pay')), good = all.filter(isGood), bad = all.filter((q) => !isGood(q)); let best = null, bv = 0;
      const pay = s.d.rules.includes('pay'), quick = Math.max(4, 8 + skill * 9);
      for (const c of good) for (const r of pay ? [60, 78, 95] : [38, 55, 75, 95]) {
        if (s.d.burn && !k.boosts.iron && (r * 6.5) / quick / 60 > s.d.burn * 0.85) continue; // the rope would be gone
        const n = good.filter((o) => Math.hypot(o.x - c.x, o.y - c.y) < r - 6).reduce((a, q) => a + s.heft(q.o), 0), risk = bad.filter((o) => Math.hypot(o.x - c.x, o.y - c.y) < r + 14 + skill * 22).length;
        if (s.hedges.some((h) => Math.abs(Math.hypot(h.x - c.x, h.y - c.y) - r) < 26)) continue;
        if (s.d.exact && (n !== s.d.exact || good.some((o) => Math.abs(Math.hypot(o.x - c.x, o.y - c.y) - r) < 4 + skill * 8))) continue;
        const v = risk && k.rand() < 0.75 + skill * 0.24 ? 0 : (n + (good.some((q) => q.o.lift > 0 && Math.hypot(q.x - c.x, q.y - c.y) < r - 6) ? 2 : 0)) / (0.5 + r / 90) * (s.fest === 'love' && !s.healed && s.hearts < 3 && n === 2 ? 3 : 1); if (v > bv) { bv = v; best = [c.x + c.vx * 0.2, c.y + c.vy * 0.2, r]; }
      }
      if (!best) continue;
      // A finger can't leave the screen.
      const down = g.down, move = g.move, edge = (px, py) => [Math.max(4, Math.min(386, px)), Math.max(4, Math.min(k.H - 4, py))];
      const [x, y, r] = best, steps = Math.round((r * 6.5) / quick), a0 = k.rand() * 6;
      down.call(g, ...edge(x + Math.cos(a0) * r, y + Math.sin(a0) * r));
      for (let i = 1; i <= steps + 2; i++) { const a = a0 + (i / steps) * 6.28; move.call(g, ...edge(x + Math.cos(a) * r, y + Math.sin(a) * r)); step(); if (k.ended) return; }
      g.up(...edge(x + Math.cos(a0) * r, y + Math.sin(a0) * r));
    }
  },
};

// The same in hands like ours: nobody lets go at the same angle every time, and whoever has missed the moment lets go at the top.
export const hands = {
  dangle({ k, g, step }, skill, limit) {
    let wait = 0, held = false, aim = 0.62;
    while (!k.ended && k.time < limit) {
      const m = g.me; if (m.waiting) held = false;
      const want = m.rope ? !((m.vx > 0 && m.angle > aim) || (m.angle > 0.4 && m.vx < 70)) : m.waiting || (m.vy > -40 && !!g.target());
      if (want !== held) { wait += 1 / 60; if (wait > 0.02 + (1 - skill) * (0.05 + k.rand() * 0.28)) { held = want; wait = 0; if (held) { aim = 0.62 + (k.rand() + k.rand() - 1) * (0.06 + 0.34 * Math.max(0, 1 - skill)); g.down(0, 0); } else g.up(0, 0); } } else wait = 0;
      step();
    }
  },
};

// A loop as a hand draws it: never quite round, sometimes with a tick at the start, a curl on the way, a turn too many or a bit too short.
export function byHand(R, { x = 195, y = 450, r = 70, turns = 1.03, wobble = 0.06, tick = false, curl = false, speed = 10 } = {}) {
  const pts = [], a0 = R() * 6.28, way = R() < 0.5 ? -1 : 1, len = 6.28 * turns, n = Math.max(12, Math.round((r * len) / speed)), p1 = R() * 6, p2 = R() * 6, flat = 0.8 + R() * 0.4;
  const at = (a) => { const q = r * (1 + wobble * Math.sin(2 * a + p1) + wobble * 0.7 * Math.sin(3 * a + p2)); return [x + Math.cos(a0 + way * a) * q * flat, y + (Math.sin(a0 + way * a) * q) / flat]; };
  if (tick) { const [u, v] = at(0), t = R() * 6.28; for (let i = 3; i > 0; i--) pts.push([u + Math.cos(t) * i * 6, v + Math.sin(t) * i * 6]); }
  const where = curl ? Math.floor(n * (0.2 + R() * 0.6)) : -1;
  for (let i = 0; i <= n; i++) {
    const p = at((i / n) * len); pts.push(p);
    if (i === where) { const t = R() * 6.28, q = 6 + R() * 7, s = R() < 0.5 ? -1 : 1; for (let j = 0; j <= 7; j++) pts.push([p[0] + (Math.cos(t + s * j * 0.9) - Math.cos(t)) * q, p[1] + (Math.sin(t + s * j * 0.9) - Math.sin(t)) * q]); }
  }
  return pts.map(([u, v]) => [u + (R() + R() - 1) * 1.2, v + (R() + R() - 1) * 1.2]);
}
