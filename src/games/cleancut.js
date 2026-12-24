// Clean Cut: one swipe, exactly the right size. Every six cuts bring a new twist; five shapes a day are the same for everyone.
import font from '@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2';
import { TAU, W, clamp, dayNumber } from '../kit.js';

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
// How far off still counts, in percent points. Stricter with every cut.
export const margin = (n) => (n < 4 ? 12 : Math.max(1.5, 10 * 0.981 ** n));
export const points = (off) => Math.round(clamp(100 - off * 6, 0, 100));
export const seconds = (n) => (n < 12 ? 0 : Math.max(2.2, 9 - (n - 12) * 0.11)); // 0: no hurry yet

const TWISTS = { spin: 'It turns', ratio: 'Not half anymore', drift: 'It won’t hold still', nails: 'Don’t hit the nails', ghost: 'Look, then remember', cover: 'Something is in the way', jelly: 'Wobbly as jelly' };
const ORDER = [[], ['ratio'], ['spin'], ['nails'], ['drift'], ['ghost'], ['cover'], ['jelly']];
export const SPAN = 6;

// The line at angle `a` that leaves `share` percent on one side.
export function solve(p, a, share) {
  const nx = Math.cos(a), ny = Math.sin(a), d = p.map((q) => q[0] * nx + q[1] * ny), whole = area(p);
  const line = (v) => [[nx * v - ny * 400, ny * v + nx * 400], [nx * v + ny * 400, ny * v - nx * 400]];
  let sign = 1;
  const below = (v) => area(side(p, ...line(v), sign));
  if (below(Math.min(...d) - 1) > whole / 2) sign = -1;
  let lo = Math.min(...d), hi = Math.max(...d);
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if ((below(m) / whole) * 100 < share) lo = m; else hi = m; }
  return line((lo + hi) / 2);
}
export const reach = (n, [a, b]) => Math.abs((b[0] - a[0]) * (a[1] - n[1]) - (a[0] - n[0]) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]);

export default {
  id: 'cleancut', name: 'Clean Cut', tag: 'One swipe. Two perfect halves.', hint: 'Swipe across the shape',
  font: { name: 'Bricolage', url: font },
  theme: { bg: '#14694f', ink: '#ffffff', accent: '#ffd23f', accentInk: '#123c2f', edge: '#c99a10', r: '8px', veil: 'rgba(8,58,43,.88)' },
  modes: [{ id: 'main', label: 'Play' }, { id: 'daily', label: "Today's five", daily: true }], news: 'five new shapes are ready',
  par: 45,
  unit: 'stage',
  goals: [
    { stat: 'cuts', total: true, text: 'Good cuts: {n}', steps: [15, 50, 120, 250, 500] },
    { stat: 'perfect', total: true, text: 'Perfect cuts: {n}', steps: [1, 4, 10, 25, 50] },
    { stat: 'score', text: 'Score {n} in one round', steps: [20, 50, 100, 180, 300, 500] },
    { stat: 'stage', text: 'Reach stage {n}', steps: [2, 3, 4, 5, 6, 8, 10] },
    { stat: 'streak', text: '{n} close cuts in a row', steps: [3, 5, 8, 12, 16] },
    { stat: 'nailed', total: true, text: 'Cut past {n} nails', steps: [5, 15, 40, 80] },
  ],
  boosts: [
    { id: "hand", icon: "✋", name: "Steady hand", text: "A bit more room for error", max: 3 },
    { id: "again", icon: "🔁", name: "Second try", text: "One bad cut is forgiven", max: 3 },
    { id: "clock", icon: "⏳", name: "No rush", text: "2 more seconds per cut", max: 2 },
    { id: "perfect", icon: "💯", name: "Perfectionist", text: "Perfect cuts pay 5 more", max: 3 },
    { id: "wide", icon: "👁️", name: "Sharp eye", text: "More cuts count as perfect", max: 2 },
    { id: "slow", icon: "🐌", name: "Slow motion", text: "Shapes move 35% slower", max: 2, at: 2 },
    { id: "nails", icon: "🔧", name: "Pliers", text: "One nail less", max: 1, at: 3 },
    { id: "ghost", icon: "🧠", name: "Good memory", text: "Shapes stay visible longer", max: 1, at: 5 },
    { id: "dot", icon: "🎯", name: "Center dot", text: "Shows the balance point", max: 1, at: 8 },
  ],
  upgrades: [
    { id: "hand", icon: "📐", name: "Practice", text: "More room for error" },
    { id: "clock", icon: "🧘", name: "Calm", text: "More time per cut" },
    { id: "wide", icon: "👓", name: "Better glasses", text: "More cuts count as perfect" },
  ],
  looks: [
    { name: 'Cutting mat', at: 1, dot: '#14694f', bg: '#14694f', paper: ['#ffd23f', '#ff7a5c', '#f7f3e8', '#8fd3ff', '#ffa7cf', '#c9f26b'], ink: '#123c2f' },
    { name: 'Denim', at: 3, dot: '#274b8f', bg: '#274b8f', paper: ['#ffb347', '#fff1d0', '#ff8fa3', '#9be8d8'], ink: '#14274d' },
    { name: 'Candy', at: 6, dot: '#e0447c', bg: '#e0447c', paper: ['#fff', '#ffe14a', '#8df0e0', '#ffc2dc'], ink: '#5c0f33' },
    { name: 'Chalkboard', at: 10, dot: '#30343b', bg: '#30343b', paper: ['#f5f5f0', '#ffd98a', '#a8d8ff', '#ffb3b3'], ink: '#23262b' },
    { name: 'Sunset', at: 15, dot: '#e8622c', bg: '#e8622c', paper: ['#ffe9c7', '#ffd23f', '#7fe3d4', '#4b2a78'], ink: '#4a1608' },
  ],
  create(k) {
    const allowed = (i) => margin(i) * (1 + k.has('hand') * 0.16 + k.up('hand') * 0.04), hurry = (i) => (seconds(i) ? seconds(i) + k.has('clock') * 2 + k.up('clock') * 0.25 : 0);
    let slash = null, tries, r, n, shape, color, st, t, line, halves, marks, spin, angle, dead, why, twist = [], share, nails, streak, left, dx = 0, clock = 0, card = null, kind = 0, ideal = null;
    const calm = () => 1 - k.has('slow') * 0.35;
    // Today's five can be left and taken up again: what has been cut is kept.
    const kept = () => { const was = k.store.get('five', null); return was?.day === dayNumber() && Array.isArray(was.marks) ? was.marks.filter(Number.isFinite).slice(0, DAILY - 1) : []; };
    const cy = () => (k.home ? k.slot.y : k.H * 0.54);
    const has = (x) => twist.includes(x);
    function twists() {
      if (k.mode === 'daily') return [[], ['spin'], ['ratio'], ['nails'], ['ghost']][n];
      const s = Math.floor(n / SPAN);
      if (s < ORDER.length) return ORDER[s];
      const all = Object.keys(TWISTS), a = all[Math.floor(r() * all.length)], b = all[Math.floor(r() * all.length)];
      const c = s >= 14 ? all[Math.floor(r() * all.length)] : a;
      return [...new Set([a, b, c])];
    }
    const spot = (offset = 0) => { const c = Math.cos(angle), s = Math.sin(angle); const j = has('jelly') ? Math.sin(clock * 3 * calm()) * 0.22 : 0, u = 1 + j, v = 1 - j * 0.8; return ([x, y]) => [(x * c - y * s) * u + W / 2 + dx + offset, (x * s + y * c) * v + cy()]; };
    const turned = () => shape.map(spot());
    function fresh(quiet) {
      const s = Math.floor(n / SPAN);
      if (k.mode === 'daily') r = k.dice(`shape ${n}`);
      twist = twists(); angle = dx = clock = 0; card = has('cover') ? { x: (r() - 0.5) * 90, y: (r() - 0.5) * 110, a: r() * 3 } : null; line = halves = ideal = null; nails = [];
      if (k.home || n === 0) twist = [];
      share = has('ratio') ? [30, 40, 25, 35][Math.floor(r() * 4)] : 50;
      spin = has('spin') ? (r() < 0.5 ? -1 : 1) * Math.min(0.12 + Math.max(0, n - 2 * SPAN) * 0.035, 1.1) * calm() : 0;
      kind = n === 0 && k.mode !== 'daily' ? 0 : (kind + 1 + Math.floor(r() * (SHAPES.length - 1))) % SHAPES.length; // never the same kind twice in a row
      if (n < 4 && k.mode !== 'daily' && (kind === 2 || kind === 8)) kind = 4; // corners and crosses later: they fool beginners
      shape = makeShape(r, kind);
      if (has('drift')) shape = shape.map(([x, y]) => [x * 0.94, y * 0.94]);
      if (has('nails')) for (let go = 0; go < 80 && nails.length < Math.min(1 + Math.floor(s / 4), 3) - k.has('nails'); go++) {
        const p = [(r() - 0.5) * 220, (r() - 0.5) * 240];
        const inShape = area(side(shape, p, [p[0] + 1, p[1]], 1)) > 1500 && within(shape, p), more = [...nails, p];
        if (inShape && Array.from({ length: 16 }, (_, i) => solve(shape, (i / 16) * TAU, share)).filter((l) => more.every((q) => reach(q, l) > 22)).length >= 3) nails = more; // leave a few fair ways through
      }
      const paper = k.look.paper; color = paper[Math.floor(r() * paper.length)];
      st = 'in'; t = 0; left = k.mode === 'daily' ? 0 : hurry(n);
      if (!k.playing) return;
      if (k.mode === 'daily') { k.sub(`${n + 1} of ${DAILY}${twist[0] ? `: ${TWISTS[twist[0]]}` : ''}`); if (twist[0] && !quiet) k.pop(W / 2, cy() + 200, TWISTS[twist[0]], '#ffd23f', 26); }
      else {
        k.sub(`${n ? `Safe: ${Math.ceil(share - allowed(n))} to ${Math.floor(share + allowed(n))}` : 'Swipe across the shape'}${tries > 0 ? `, ${tries} free miss${tries > 1 ? 'es' : ''}` : ''}`);
        if (n === 12 && !quiet) k.pop(W / 2, cy() + 205, 'Now against the clock', '#ffd23f', 24);
        k.peak('stage', s + 1);
        if (n && n % SPAN === 0 && !quiet) tries = Math.max(tries, 1); // every stage forgives one bad cut
        if (n && n % SPAN === 0 && !quiet) k.stage(`Stage ${s + 1}`, s < ORDER.length ? TWISTS[ORDER[s][0]] : twist.map((x) => TWISTS[x]).join(' + '), true);
      }
    }
    function lose(text) {
      if (tries > 0 && k.mode !== 'daily') { tries--; streak = 0; st = 'cut'; t = 0; k.sfx.thud(); k.buzz('medium'); k.pop(W / 2, cy() - 170, 'Free miss used', '#ffd23f', 22); k.pop(W / 2, cy() - 204, text, '#fff', 28); return; }
      dead = true; why = text; streak = 0; st = 'cut'; t = 0; k.sfx.fail(); k.buzz('error'); k.shake(8); k.pop(W / 2, cy() - 190, text, '#fff', 32); }
    const mark = (v) => { marks.push(v); k.store.set('five', { day: dayNumber(), marks }); };
    function cut(a, b) {
      const p = turned(), one = side(p, a, b, 1), two = side(p, a, b, -1), A = area(one), B = area(two), pc = (A / (A + B)) * 100;
      if (pc < 2 || pc > 98) return;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, off = Math.min(Math.abs(pc - share), Math.abs(100 - pc - share));
      halves = [{ p: one, nx, ny, pc }, { p: two, nx: -nx, ny: -ny, pc: 100 - pc }];
      k.sfx.whoosh(); slash = { a, b, t: 0 };
      if (nails.map(spot()).some((q) => reach(q, [a, b]) < 7)) { n++; if (k.mode === 'daily') { mark(0); st = 'cut'; t = 0; k.sfx.fail(); k.pop(W / 2, cy() - 190, 'Nail!', '#fff', 34); } else lose('Nail!'); return; }
      const great = off < 0.6 + k.has('wide') * 0.3 + k.up('wide') * 0.05, close = off < 2, ok = k.mode === 'daily' || off <= allowed(n);
      if (!ok) { // show where the blade should have gone
        const at = Math.atan2(ny, nx), l1 = solve(p, at, share), l2 = solve(p, at, 100 - share), gap = (l) => reach(a, l) + reach(b, l);
        ideal = gap(l1) < gap(l2) ? l1 : l2; n++; lose('Too far off'); return;
      }
      st = 'cut'; t = 0;
      if (great) { k.freeze(0.09); k.shake(9); k.burst(W / 2, cy() - 190, [color, '#fff', '#ffd23f'], 26, 460, 6); k.buzz('success'); } else k.buzz('medium');
      const gain = (great ? 5 + k.has('perfect') * 5 : close ? 3 : 1) + Math.min(Math.max(0, (close ? streak + 1 : 0) - 1), 6);
      k.pop(W / 2, cy() + 205, `Wanted ${share}, got ${(Math.abs(pc - share) < Math.abs(100 - pc - share) ? pc : 100 - pc).toFixed(1)}${k.mode === 'daily' ? `: ${points(off)} points` : `: +${gain}`}`, '#fff', 21);
      const top = Math.max(cy() - 212, k.top + 60); // on a small phone below the numbers
      k.pop(W / 2, top, great ? 'Perfect!' : close ? 'So close' : off < 4 ? 'Nice' : 'Phew', '#fff', great ? 44 : 32);
      streak = close ? streak + 1 : 0;
      if (k.mode === 'daily') { const v = points(off); mark(v); k.add(v); setTimeout(() => k.sfx.note(Math.floor(v / 12)), 120); } else {
        k.add((great ? 5 + k.has('perfect') * 5 : close ? 3 : 1) + Math.min(Math.max(0, streak - 1), 6));
        if (streak > 1) k.pop(W / 2, top + 36, `${streak} in a row`, '#ffd23f', 22);
        setTimeout(() => k.sfx.note(Math.min(streak * 2 + (great ? 3 : 0), 14)), 120);
      }
      k.count('cuts'); k.peak('streak', streak); if (great) k.count('perfect'); if (nails.length) k.count('nailed', nails.length);
      n++;
    }
    return {
      get linger() { return !!ideal; }, // time to look at the miss
      reset() {
        r = k.rand; n = streak = kind = 0; tries = 1; marks = []; dead = false; // every round forgives one bad cut
        if (k.mode === 'daily') { marks = kept(); for (; n < marks.length; n++) fresh(true); k.setScore(marks.reduce((s, v) => s + v, 0)); }
        fresh();
      },
      halfway: () => (kept().length ? `${kept().length + 1} of ${DAILY}` : ''),
      revive() { dead = false; n = Math.max(0, n - 1); fresh(); },
      boosted(id) { if (id === 'again') tries++; fresh(true); },
      update(dt) {
        t += dt; clock += dt; if (slash && (slash.t += dt) > 0.26) slash = null;
        if (st === 'in' && t > 0.25) st = 'aim';
        if (st !== 'cut') { angle += spin * dt; if (has('drift')) dx = Math.sin(clock * (0.9 + n * 0.012) * calm()) * 50; }
        if (left && st === 'aim' && k.playing) { left -= dt; if (left <= 0) { left = 0; line = null; n++; lose('Too slow'); return; } }
        if (st === 'cut' && t > (dead ? 0.6 : ideal ? 1.3 : 0.74)) {
          if (!k.playing) return;
          if (dead) { k.over({ cause: why, note: halves ? `Wanted ${share} / ${100 - share}, got ${Math.min(halves[0].pc, halves[1].pc).toFixed(1)} / ${Math.max(halves[0].pc, halves[1].pc).toFixed(1)}` : '' }); return; }
          if (k.mode === 'daily' && n >= DAILY) {
            const squares = marks.map((v) => (v >= 97 ? '🟩' : v >= 85 ? '🟨' : v >= 60 ? '🟧' : '🟥')).join('');
            k.over({ note: `out of 500\n${squares}\nNew shapes tomorrow`, share: `Clean Cut ${dayNumber()}: ${k.score}/500 ${squares}` });
          } else fresh();
        }
      },
      down(x, y) { if (st === 'aim' || st === 'in') line = [[x, y], [x, y]]; },
      move(x, y) { if (line && st !== 'cut') line[1] = [x, y]; },
      up(x, y, cancelled) {
        if (!line || st === 'cut') return;
        const [a, b] = line; line = null;
        if (!cancelled && Math.hypot(b[0] - a[0], b[1] - a[1]) >= 40) cut(a, b);
      },
      jump(s) { n = (s - 1) * SPAN; fresh(); }, cutAt: cut,
      get polygon() { return turned(); }, get phase() { return st; }, get number() { return n; }, get share() { return share; }, get nails() { return nails.map(spot()); },
      draw(c) {
        const L = k.look; c.fillStyle = L.bg; c.fillRect(-20, -20, W + 40, k.H + 40);
        c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.13)'; c.beginPath();
        for (let x = 15; x < W; x += 30) { c.moveTo(x, 0); c.lineTo(x, k.H); }
        for (let y = cy() % 30; y < k.H; y += 30) { c.moveTo(0, y); c.lineTo(W, y); }
        c.stroke();
        const path = (p, ox = 0, oy = 0) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x + ox, y + oy) : c.moveTo(x + ox, y + oy))); c.closePath(); };
        const shine = () => { const y = cy(), g = c.createLinearGradient(W / 2 - 90, y - 150, W / 2 + 90, y + 150); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,20,30,.13)'); c.fillStyle = g; c.fill(); };
        c.textAlign = 'center'; c.textBaseline = 'middle';
        if (halves && !(dead && !k.playing && t > 2.3)) {
          const ease = 1 - (1 - clamp(t / 0.35, 0, 1)) ** 3, leave = Math.max(0, t - (ideal ? 1.1 : 0.54)) * 2600 * (dead ? 0 : 1);
          for (const h of halves) {
            const ox = h.nx * (ease * 17 + leave), oy = h.ny * (ease * 17 + leave);
            path(h.p, ox + 3, oy + 7); c.fillStyle = 'rgba(0,10,10,.3)'; c.fill();
            path(h.p, ox, oy); c.fillStyle = color; c.fill(); shine();
            let sx = 0, sy = 0, s = 0; // centre of mass, for the number
            for (let i = 0, j = h.p.length - 1; i < h.p.length; j = i++) { const q = h.p[j][0] * h.p[i][1] - h.p[i][0] * h.p[j][1]; s += q; sx += (h.p[j][0] + h.p[i][0]) * q; sy += (h.p[j][1] + h.p[i][1]) * q; }
            const tx = clamp(sx / (3 * s) + ox, 44, W - 44), ty = sy / (3 * s) + oy; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(tx - 39, ty - 21, 78, 40, 10); c.fill(); c.fillStyle = L.ink; c.font = '28px Bricolage, system-ui'; c.fillText(h.pc.toFixed(1), tx, ty);
          }
          if (ideal) { const u = clamp((t - 0.25) / 0.3, 0, 1); c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.lineCap = 'round'; c.setLineDash([10, 9]); c.globalAlpha = u; c.beginPath(); { const [a, b] = ideal, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = ((W / 2 - mx) * (b[0] - a[0]) + (cy() - my) * (b[1] - a[1])) / l, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; c.moveTo(mx + ux * (at - 165), my + uy * (at - 165)); c.lineTo(mx + ux * (at + 165), my + uy * (at + 165)); } c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
        } else if (!halves) {
          const p = turned(), z = st === 'in' ? 1 - (1 - clamp(t / 0.25, 0, 1)) ** 3 : 1, fit = k.home ? Math.min(1, k.slot.h / 330) : 1;
          c.save(); c.translate(W / 2, cy()); c.scale(z * fit, z * fit); c.translate(-W / 2, -cy());
          c.globalAlpha = has('ghost') ? clamp(2.4 - clock * (k.has('ghost') ? 0.7 : 1.4), 0, 1) : 1;
          path(p, 3, 7); c.fillStyle = 'rgba(0,10,10,.3)'; c.fill();
          path(p); c.fillStyle = color; c.fill(); shine();
          if (k.home) { // only here: in the game a face would give the middle away
            const x = W / 2, y = cy() - 14, shut = clock % 3.4 < 0.13, look = Math.sin(clock * 0.9) * 5; c.lineCap = 'round';
            for (const e of [-1, 1]) { if (shut) { c.strokeStyle = L.ink; c.lineWidth = 5; c.beginPath(); c.moveTo(x + e * 34 - 12, y); c.lineTo(x + e * 34 + 12, y); c.stroke(); } else { c.fillStyle = '#fff'; c.beginPath(); c.arc(x + e * 34, y, 19, 0, TAU); c.fill(); c.fillStyle = L.ink; c.beginPath(); c.arc(x + e * 34 + look, y + 2, 10, 0, TAU); c.fill(); } }
            c.strokeStyle = L.ink; c.lineWidth = 6; c.beginPath(); c.arc(x, y + 22, 24, 0.4, Math.PI - 0.4); c.stroke();
          }
          c.restore(); c.globalAlpha = 1;
        }
        if (slash) { // the blade: a white streak that thins out
          const { a, b } = slash, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, u = slash.t / 0.26, w = 9 * (1 - u), x0 = a[0] - ux * 90 + ux * u * 160, y0 = a[1] - uy * 90 + uy * u * 160, x1 = b[0] + ux * 120, y1 = b[1] + uy * 120, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
          c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(mx - uy * w, my + ux * w); c.lineTo(x1, y1); c.lineTo(mx + uy * w, my - ux * w); c.fill();
        }
        if (card && !halves) { c.save(); c.translate(W / 2 + card.x, cy() + card.y); c.rotate(card.a); c.fillStyle = 'rgba(0,10,10,.3)'; c.fillRect(-72, -44, 150, 98); c.fillStyle = L.ink; c.fillRect(-75, -50, 150, 98); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.strokeRect(-68, -43, 136, 84); c.restore(); }
        if (!halves) for (const [x, y] of nails.map(spot())) { c.fillStyle = 'rgba(0,10,10,.35)'; c.beginPath(); c.arc(x + 2, y + 4, 9, 0, TAU); c.fill(); c.fillStyle = '#d3d8de'; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); c.strokeStyle = '#7d858f'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 4, y - 4); c.lineTo(x + 4, y + 4); c.moveTo(x + 4, y - 4); c.lineTo(x - 4, y + 4); c.stroke(); }
        if (k.playing && !halves) { c.fillStyle = share === 50 ? 'rgba(255,255,255,.75)' : '#ffd23f'; c.font = `${share === 50 ? 24 : 36}px Bricolage, system-ui`; c.fillText(`${share} / ${100 - share}`, W / 2, k.top + 40); }
        if (k.playing && seconds(n) && k.mode !== 'daily' && !halves) { const q = clamp(left / hurry(n), 0, 1); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(95, k.top + 66, 200, 7); c.fillStyle = q < 0.3 ? '#ff7a5c' : '#fff'; c.fillRect(95, k.top + 66, 200 * q, 7); }
        if (k.playing && k.has('dot') && !halves && !has('ghost')) { const p = turned(); let sx = 0, sy = 0, s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const q = p[j][0] * p[i][1] - p[i][0] * p[j][1]; s += q; sx += (p[j][0] + p[i][0]) * q; sy += (p[j][1] + p[i][1]) * q; } c.fillStyle = L.ink; c.beginPath(); c.arc(sx / (3 * s), sy / (3 * s), 4, 0, TAU); c.fill(); }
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

function within(p, [x, y]) {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
}
