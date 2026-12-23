// Halve: one swipe, two equal halves. Five shapes a day, or endless with a shrinking margin.
import font from '@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2';
import { TAU, W, clamp, rng, dayNumber } from '../kit.js';

const PAPER = ['#ffd23f', '#ff7a5c', '#f7f3e8', '#8fd3ff', '#ffa7cf', '#c9f26b'];
const DAILY = 5;

export const area = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(s / 2); };

// The part of the polygon on one side of the line a-b. Works for hollowed shapes too: bridges along the line have no area.
export function side(poly, a, b, sign) {
  const nx = -(b[1] - a[1]) * sign, ny = (b[0] - a[0]) * sign, d = (p) => (p[0] - a[0]) * nx + (p[1] - a[1]) * ny, out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], dp = d(p), dq = d(q);
    if (dp >= 0) out.push(p);
    if (dp * dq < 0) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}

const polar = (f, n = 140) => Array.from({ length: n }, (_, i) => { const t = (i / n) * TAU; return [Math.cos(t) * f(t), Math.sin(t) * f(t)]; });
const SHAPES = [
  (r) => { const a = 0.12 + r() * 0.2, b = 0.08 + r() * 0.14, p = r() * 6, q = r() * 6; return polar((t) => 1 + a * Math.sin(2 * t + p) + b * Math.sin(3 * t + q)); }, // pebble
  (r) => { const n = 3 + Math.floor(r() * 4), g = Array.from({ length: n }, () => 0.6 + r() * 0.6); return g.map((v, i) => [Math.cos((i / n) * TAU) * v, Math.sin((i / n) * TAU) * v]); }, // shard
  (r) => { const w = 0.4 + r() * 0.35, h = 0.4 + r() * 0.35; return [[-1, -1], [-1 + w, -1], [-1 + w, 1 - h], [0.8, 1 - h], [0.8, 1], [-1, 1]]; }, // L
  () => polar((t) => 1).map(([x, y]) => { const t = Math.atan2(y, x); return [Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; }), // heart
  (r) => { const cut = 0.45 + r() * 0.25, out = []; for (let i = 0; i <= 70; i++) { const t = 0.75 + (i / 70) * (TAU - 1.5); out.push([Math.cos(t), Math.sin(t)]); } const [ex, ey] = out[70]; const rad = Math.hypot(ex - cut, ey); const s = Math.atan2(ey, ex - cut), e = Math.atan2(-ey, ex - cut) - (Math.atan2(-ey, ex - cut) > s ? TAU : 0); for (let i = 1; i < 50; i++) { const t = s + ((e + 0 - s) * i) / 50; out.push([cut + Math.cos(t) * rad, Math.sin(t) * rad]); } return out; }, // moon
  (r) => { const h = 0.3 + r() * 0.25; return [[-1, -h * 0.6], [0.1, -h * 0.6], [0.1, -0.85], [1, 0], [0.1, 0.85], [0.1, h * 0.6], [-1, h * 0.6]]; }, // arrow
  (r) => { const s = r() * 6; return polar((t) => 0.72 + 0.28 * Math.cos(5 * t + s) + 0.16 * Math.sin(t)); }, // splash
  () => [...Array.from({ length: 50 }, (_, i) => { const t = Math.PI + (i / 49) * Math.PI; return [Math.cos(t) * 0.75, Math.sin(t) * 0.75 - 0.2]; }), [0, 1.25]], // ice cream
  (r) => { const a = 0.5 + r() * 0.35; return [[-0.35, -1], [0.35, -1], [0.35, -0.3], [1, -0.3], [1, a - 0.2], [0.35, a - 0.2], [0.35, 1], [-0.35, 1], [-0.35, 0.3], [-0.9, 0.3], [-0.9, -0.2], [-0.35, -0.2]]; }, // crooked cross
];

export function makeShape(r, which = Math.floor(r() * SHAPES.length)) {
  const raw = SHAPES[which](r), turn = r() * TAU, c = Math.cos(turn), s = Math.sin(turn);
  let p = raw.map(([x, y]) => [x * c - y * s, x * s + y * c]);
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const f = Math.min(265 / (x1 - x0), 300 / (y1 - y0));
  p = p.map(([x, y]) => [(x - (x0 + x1) / 2) * f, (y - (y0 + y1) / 2) * f]);
  return p;
}
// How far from half still counts, in percent points. Endless gets stricter with every cut.
export const margin = (n) => Math.max(1.6, 9 * 0.93 ** n);
export const points = (off) => Math.round(clamp(100 - off * 6, 0, 100));

export default {
  id: 'halve', name: 'Halve', tag: 'One swipe. Two equal halves.', hint: 'Swipe across the shape',
  font: { name: 'Bricolage', url: font },
  theme: { bg: '#14694f', ink: '#ffffff', accent: '#ffd23f', accentInk: '#123c2f', edge: '#c99a10', r: '8px', veil: 'rgba(8,58,43,.86)' },
  modes: [{ id: 'endless', label: 'Play' }, { id: 'daily', label: "Today's five", daily: true }],
  create(k) {
    let r, n, shape, color, st, t, line, halves, marks, spin, angle, lastOff;
    const cy = () => k.H * 0.54;
    const fresh = () => {
      shape = makeShape(r, n === 0 && k.mode === 'endless' ? 0 : undefined);
      color = PAPER[Math.floor(r() * PAPER.length)];
      spin = k.mode === 'endless' && n >= 8 ? (r() < 0.5 ? -1 : 1) * Math.min(0.25 + (n - 8) * 0.04, 1.1) : 0;
      angle = 0; st = 'in'; t = 0; line = halves = null;
      if (k.playing) k.sub(k.mode === 'daily' ? `${n + 1} of ${DAILY}` : n ? `within ${margin(n).toFixed(1)}%` : 'Swipe across the shape');
    };
    const turned = () => { const c = Math.cos(angle), s = Math.sin(angle); return shape.map(([x, y]) => [x * c - y * s + W / 2, x * s + y * c + cy()]); };
    function cut(a, b) {
      const p = turned(), one = side(p, a, b, 1), two = side(p, a, b, -1), A = area(one), B = area(two), pc = (A / (A + B)) * 100;
      if (pc < 2 || pc > 98) return false;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, off = Math.abs(pc - 50);
      lastOff = off;
      halves = [{ p: one, nx, ny, pc }, { p: two, nx: -nx, ny: -ny, pc: 100 - pc }];
      st = 'cut'; t = 0;
      k.sfx.whoosh();
      const great = off < 0.5, ok = k.mode === 'daily' || off <= margin(n);
      if (great) { k.freeze(0.09); k.shake(9); k.burst(W / 2, cy(), [color, '#fff', '#ffd23f'], 46, 420, 7); k.buzz('success'); } else k.buzz(ok ? 'medium' : 'error');
      const word = great ? 'Perfect!' : off < 1.5 ? 'So close' : off < 4 ? 'Nice' : ok ? 'Phew' : 'Too uneven';
      k.pop(W / 2, cy() - 190, word, '#fff', great ? 44 : 32);
      if (k.mode === 'daily') { const v = points(off); marks.push(v); k.add(v); setTimeout(() => k.sfx.note(Math.floor(v / 12)), 120); } else if (ok) { k.add(great ? 2 : 1); setTimeout(() => k.sfx.note(Math.min(n, 12) + (great ? 3 : 0)), 120); } else k.sfx.fail();
      n++;
      return ok;
    }
    let dead = false;
    return {
      reset() {
        r = k.mode === 'daily' ? rng(dayNumber() * 7919 + 13) : rng((k.rand() * 1e9) | 0);
        n = 0; marks = []; dead = false; fresh();
      },
      revive() { dead = false; n--; fresh(); },
      update(dt) {
        t += dt;
        if (st === 'in' && t > 0.25) st = 'aim';
        if (st === 'aim' || st === 'in') angle += spin * dt;
        if (st === 'cut' && t > (dead ? 0.5 : 0.95)) {
          if (dead) { if (k.playing) k.over({ note: `${(50 - lastOff).toFixed(1)} / ${(50 + lastOff).toFixed(1)}` }); return; }
          if (k.mode === 'daily' && n >= DAILY) {
            const squares = marks.map((v) => (v >= 97 ? '🟩' : v >= 85 ? '🟨' : v >= 60 ? '🟧' : '🟥')).join('');
            if (k.playing) k.over({ note: `out of 500\n${squares}\nNew shapes tomorrow`, share: `Halve ${dayNumber()}: ${k.score}/500 ${squares}` });
          } else fresh();
        }
      },
      down(x, y) { if (st === 'aim' || st === 'in') line = [[x, y], [x, y]]; },
      move(x, y) { if (line && st !== 'cut') line[1] = [x, y]; },
      up(x, y, cancelled) {
        if (!line || st === 'cut') return;
        const [a, b] = line;
        if (cancelled || Math.hypot(b[0] - a[0], b[1] - a[1]) < 40) { line = null; return; }
        const before = n;
        if (cut(a, b) === false && n !== before) dead = true;
        if (n === before) line = null;
      },
      cutAt: (a, b) => { const before = n; if (cut(a, b) === false && n !== before) dead = true; },
      get polygon() { return turned(); }, get phase() { return st; }, get number() { return n; },
      draw(c) {
        c.fillStyle = '#14694f'; c.fillRect(-20, -20, W + 40, k.H + 40);
        c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.13)'; c.beginPath();
        for (let x = 15; x < W; x += 30) { c.moveTo(x, 0); c.lineTo(x, k.H); }
        for (let y = cy() % 30; y < k.H; y += 30) { c.moveTo(0, y); c.lineTo(W, y); }
        c.stroke();
        const path = (p, dx = 0, dy = 0) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy))); c.closePath(); };
        if (!k.playing && !halves) c.globalAlpha = 0.95;
        if (halves) {
          const ease = 1 - (1 - clamp(t / 0.35, 0, 1)) ** 3, leave = Math.max(0, t - 0.72) * 2600 * (dead ? 0 : 1);
          for (const h of halves) {
            const dx = h.nx * (ease * 17 + leave), dy = h.ny * (ease * 17 + leave);
            path(h.p, dx + 3, dy + 7); c.fillStyle = 'rgba(0,30,20,.32)'; c.fill();
            path(h.p, dx, dy); c.fillStyle = color; c.fill();
            let sx = 0, sy = 0, s = 0; // centre of mass, for the number
            for (let i = 0, j = h.p.length - 1; i < h.p.length; j = i++) { const q = h.p[j][0] * h.p[i][1] - h.p[i][0] * h.p[j][1]; s += q; sx += (h.p[j][0] + h.p[i][0]) * q; sy += (h.p[j][1] + h.p[i][1]) * q; }
            c.fillStyle = '#123c2f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '30px Bricolage, system-ui';
            c.fillText(h.pc.toFixed(1), sx / (3 * s) + dx, sy / (3 * s) + dy);
          }
        } else {
          const p = turned(), z = st === 'in' ? 1 - (1 - clamp(t / 0.25, 0, 1)) ** 3 : 1;
          c.save(); c.translate(W / 2, cy()); c.scale(z, z); c.translate(-W / 2, -cy());
          path(p, 3, 7); c.fillStyle = 'rgba(0,30,20,.32)'; c.fill();
          path(p); c.fillStyle = color; c.fill(); c.restore();
        }
        c.globalAlpha = 1;
        if (line && !halves) {
          const [a, b] = line, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (l > 6) {
            const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
            c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 2; c.setLineDash([2, 9]);
            c.beginPath(); c.moveTo(a[0] - ux * 700, a[1] - uy * 700); c.lineTo(b[0] + ux * 700, b[1] + uy * 700); c.stroke(); c.setLineDash([]);
            c.lineWidth = 4; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
          }
        }
      },
    };
  },
};
