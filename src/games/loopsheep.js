// Loop the Sheep: draw a loop around as many sheep as you dare. Never around a wolf.
import font from '@fontsource/chewy/files/chewy-latin-400-normal.woff2';
import { TAU, W, backdrop, clamp, lookScale, rng, turnRound } from '../kit.js';

export const DAY = 30; // seconds
// What each day brings. `rule` changes what counts; the days after the last one repeat, faster.
export function day(n) {
  const later = [['black', 'hedge'], ['night', 'run'], ['hedge', 'run'], ['black', 'night'], ['night', 'hedge'], ['black', 'run']];
  const rules = n % 2 === 0 || n < 3 ? [] : n < 11 ? [['black'], ['night'], ['hedge'], ['run']][(n - 3) / 2] : later[((n - 11) / 2) % later.length];
  return {
    rules,
    need: Math.min(4 + Math.floor(n * 1.7), 15 + Math.floor(Math.max(0, n - 7) / 3), 21) - rules.length * 3, // no wall around day 9
    hedges: rules.includes('hedge') ? 4 : 0,
    sheep: Math.min(8 + n, 17),
    wolves: n < 2 ? 0 : Math.min(1 + Math.floor((n - 2) / 2), 4),
    bulls: n < 4 ? 0 : Math.min(1 + Math.floor((n - 4) / 4), 2),
    pace: Math.min(26 + n * 5, 88),
    shy: n >= 3 ? Math.min(20 + n * 5, 80) : 0, // how hard sheep run from the finger
    rope: Math.max(780 - n * 18, 540),
  };
}
const NEWS = { 1: 'Draw a loop around them', 2: 'Never loop a wolf', 3: 'Black sheep only', 4: 'The bull snaps your rope', 5: 'It’s getting dark', 7: 'Hedges tear the rope', 9: 'Stampede!' };
const WORDS = { black: 'Black sheep only', night: 'Lights out', hedge: 'Mind the hedges', run: 'Stampede' };
export const worth = (n) => (n < 3 ? (n * (n + 1)) / 2 : n * n); // waiting for one more has to pay

export function inside(p, x, y) {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
}
const twice = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(s); }; // twice the area
const TINY = 1800; // smaller than this it's no loop, only a hand that isn't quite steady
export function crossing(a, b, c, d) { // where a-b meets c-d
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], q = rx * sy - ry * sx;
  if (Math.abs(q) < 1e-9) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / q, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / q;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + rx * t, a[1] + ry * t] : null;
}

export default {
  id: 'loopsheep', name: 'Loop the Sheep', tag: 'Round up the flock with one finger. Mind the wolf.', hint: 'Draw a loop around the sheep',
  font: { name: 'Chewy', url: font },
  theme: { bg: '#a5d64c', ink: '#21340c', accent: '#ff6b1a', accentInk: '#ffffff', edge: '#b84100', soft: 'rgba(33,52,12,.16)', card: 'rgba(255,255,255,.62)', good: '#1b7a2f', r: '22px', veil: 'rgba(165,214,76,.88)' },
  par: 300,
  unit: 'day',
  goals: [
    { stat: 'sheep', total: true, text: 'Loop {n} sheep', steps: [20, 60, 150, 300, 600] },
    { stat: 'one', text: 'Loop {n} in a single loop', steps: [3, 4, 5, 6, 7, 8] },
    { stat: 'day', text: 'Reach day {n}', steps: [2, 4, 6, 8, 10, 13, 16] },
    { stat: 'score', text: 'Score {n} in one round', steps: [80, 200, 400, 800, 1300, 2000] },
    { stat: 'gold', total: true, text: 'Catch {n} golden sheep', steps: [1, 3, 8, 15, 30] },
    { stat: 'chain', text: 'Get {n} loops in a row', steps: [3, 5, 7, 10, 14] },
  ],
  boosts: [
    { id: "rope", icon: "🪢", name: "Long rope", text: "18% more rope", max: 3 },
    { id: "clock", icon: "⏰", name: "Extra time", text: "5 more seconds every day", max: 3 },
    { id: "heart", icon: "❤️", name: "Extra heart", text: "One more mistake", max: 3 },
    { id: "gold", icon: "⭐", name: "Golden flock", text: "More golden sheep", max: 2 },
    { id: "calm", icon: "😴", name: "Calm sheep", text: "They walk slower and don’t run away", max: 2 },
    { id: "big", icon: "⭕", name: "Big loops pay", text: "Half as much again for 5 or more", max: 2, at: 2 },
    { id: "iron", icon: "⛓️", name: "Iron rope", text: "Bulls and hedges can’t break it", max: 1, at: 3 },
    { id: "call", icon: "🔔", name: "Dinner bell", text: "Sheep follow while you draw. So do wolves", max: 1, at: 5 },
    { id: "pass", icon: "🐺", name: "Wolf whisperer", text: "One wolf a day is forgiven", max: 1, at: 8 },
  ],
  upgrades: [
    { id: "rope", icon: "🪢", name: "Rope maker", text: "A longer rope" },
    { id: "clock", icon: "🌅", name: "Early riser", text: "More time every day" },
    { id: "gold", icon: "✨", name: "Gold nose", text: "More golden sheep" },
  ],
  looks: [
    { name: 'Meadow', at: 1, dot: '#a5d64c', bg: '#a5d64c', tuft: '#8abf33', rope: '#8a3b12', bloom: ['#ffffff', '#ffe45c', '#ff9ec4'] },
    { name: 'Heather', at: 3, dot: '#b79be8', bg: '#b79be8', tuft: '#9b7bd6', rope: '#4a1f6b', bloom: ['#f3e8ff', '#ff9ee0', '#d8c2ff'] },
    { name: 'Harvest', at: 6, dot: '#f5b83d', bg: '#f5b83d', tuft: '#dc9a1f', rope: '#7a1f2b', bloom: ['#ff6b4a', '#fff1c2', '#e0452f'] },
    { name: 'Snowfield', at: 10, dot: '#c5e4f2', bg: '#c5e4f2', tuft: '#a3cde2', rope: '#c22f2f', bloom: ['#ffffff', '#e9f6fd', '#8fc3de'] },
    { name: 'Mars', at: 15, dot: '#e8785a', bg: '#e8785a', tuft: '#cf5c3f', rope: '#35183f', rocks: true },
  ],
  create(k) {
    const meadow = backdrop((c, h) => { // no flowers among the numbers: one looked like a heart that had come off
      const L = k.look, r = rng(11); c.fillStyle = L.bg; c.fillRect(0, 0, W, h);
      c.fillStyle = 'rgba(255,255,255,.075)'; for (let i = -6; i < 16; i += 2) { c.beginPath(); c.moveTo(i * 62, 0); c.lineTo(i * 62 + 62, 0); c.lineTo(i * 62 + 62 - h * 0.32, h); c.lineTo(i * 62 - h * 0.32, h); c.fill(); } // mown in stripes
      c.strokeStyle = L.tuft; c.lineWidth = 3; c.lineCap = 'round';
      for (let i = 0; i < 40; i++) { const x = ((i % 5) + 0.15 + r() * 0.7) * (W / 5), y = (Math.floor(i / 5) + 0.15 + r() * 0.7) * (h / 8); c.beginPath(); c.moveTo(x - 5, y - 6); c.lineTo(x, y); c.lineTo(x + 5, y - 7); c.stroke(); }
      for (let i = 0; i < (L.rocks ? 13 : 26); i++) {
        const x = 12 + r() * (W - 24), y = k.top + 48 + r() * (h - k.top - 68);
        if (k.home && Math.abs(y - k.slot.y) > k.slot.h / 2) { r(); continue; } // nor behind the words of the first screen
        if (L.rocks) { const q = 7 + r() * 17; c.fillStyle = 'rgba(80,20,20,.16)'; c.beginPath(); c.ellipse(x, y, q, q * 0.62, 0, 0, TAU); c.fill(); c.fillStyle = L.bg; c.beginPath(); c.ellipse(x + 1.5, y + 2.5, q * 0.82, q * 0.46, 0, 0, TAU); c.fill(); continue; }
        const q = 1.7 + r() * 1.1; c.fillStyle = L.bloom[i % 3]; for (let j = 0; j < 5; j++) { const a = j * 1.2566 + i; c.beginPath(); c.arc(x + Math.cos(a) * q * 1.35, y + Math.sin(a) * q * 1.35, q, 0, TAU); c.fill(); } c.fillStyle = i % 3 === 1 ? '#e08a00' : '#ffc72e'; c.beginPath(); c.arc(x, y, q * 0.8, 0, TAU); c.fill();
      }
      const v = c.createRadialGradient(W / 2, h * 0.5, h * 0.28, W / 2, h * 0.5, h * 0.72); v.addColorStop(0, 'rgba(20,50,10,0)'); v.addColorStop(1, 'rgba(20,50,10,.2)'); c.fillStyle = v; c.fillRect(0, 0, W, h);
    });
    let n, d, herd, path, left, hearts, got, st, t, time, chain, chainT, gone, night, warned, full, forgiven, hedges = [], wayX = 1, cutOff = false, started = false, moved = -9, fed = false;
    const field = () => (k.home ? { x0: 50, x1: W - 50, y0: k.slot.y - k.slot.h * 0.36, y1: k.slot.y + k.slot.h * 0.36 } : { x0: 18, x1: W - 18, y0: k.top + 56, y1: Math.min(k.H - 34, k.top + 756) }); // not taller in the tall window of an iPad: it would be another game there
    let die = null, wave = null; // today's run deals everyone the same days
    const luck = () => (die ? die() : k.rand());
    const animal = (kind, edge) => {
      const f = field(), a = luck() * TAU, side = [0, 1, k.H - f.y1 > 60 ? 0 : 3][Math.floor(luck() * 3)]; // never from above: that is where the numbers are. From below only where the screen ends there
      const x = edge ? [f.x0 - 40, f.x1 + 40, f.x0 + luck() * (f.x1 - f.x0), f.x0 + luck() * (f.x1 - f.x0)][side] : f.x0 + 20 + luck() * (f.x1 - f.x0 - 40);
      const y = edge ? [f.y0 + luck() * (f.y1 - f.y0), f.y0 + luck() * (f.y1 - f.y0), f.y0 - 40, f.y1 + 40][side] : f.y0 + 20 + luck() * (f.y1 - f.y0 - 40);
      return { kind, x, y, vx: Math.cos(a) * 20, vy: Math.sin(a) * 20, a, turn: luck() * 2, hop: luck() * 6, scare: 0, bold: luck() * 7, life: kind === 'gold' ? 9 : 1e9 };
    };
    // Somewhere a finger can draw a loop around: well inside the screen and not in a hedge.
    const ROOM = 58;
    function spot() {
      const f = field();
      for (let i = 0; i < 12; i++) { const q = { x: f.x0 + ROOM + k.rand() * (f.x1 - f.x0 - 2 * ROOM), y: f.y0 + ROOM + k.rand() * (f.y1 - f.y0 - 2 * ROOM) }; if (i > 9 || hedges.every((h) => Math.hypot(h.x - q.x, h.y - q.y) > 70)) return q; }
    }
    // Sheep graze in small groups of one colour, each group in its own corner of the meadow.
    let flocks = [];
    function flockOf(o) {
      if (o.flock && o.flock.kind === o.kind) return o.flock;
      const size = (q) => herd.reduce((s, x) => s + (x.flock === q), 0);
      let q = flocks.find((x) => x.kind === o.kind && size(x) < 3);
      if (!q) flocks.push(q = { kind: o.kind, turn: 0, to: null });
      return (o.flock = q);
    }
    function graze(dt) {
      flocks = flocks.filter((q) => herd.some((o) => o.flock === q));
      for (const q of flocks) if ((q.turn -= dt) <= 0 || !q.to) { // the emptiest of a few places
        let best = null, room = -1;
        for (let i = 0; i < 7; i++) { const p = spot(), e = Math.min(400, ...flocks.filter((x) => x !== q && x.to).map((x) => Math.hypot(x.to.x - p.x, x.to.y - p.y))); if (e > room) { room = e; best = p; } }
        q.to = best; q.turn = 4 + k.rand() * 5;
      }
    }
    const wool = (r) => (d.rules.includes('black') ? (r() < 0.55 ? 'black' : 'white') : r() < 0.045 + k.has('gold') * 0.06 + k.up('gold') * 0.012 ? 'gold' : 'white');
    // On a black-sheep day there are always a few to catch: chance alone left the meadow without any, and the day couldn't be won.
    const newcomer = () => { const kind = wool(wave); return animal(d.rules.includes('black') && herd.filter(wanted).length < 4 ? 'black' : kind, true); };
    const wanted = (o) => o.kind === 'gold' || (d.rules.includes('black') ? o.kind === 'black' : o.kind === 'white');
    const ink = () => (night > 0.5 ? '#fff3c9' : '#21340c');
    const label = () => k.sub(d.rules.includes('black') ? 'Black sheep only' : n === 1 && k.newbie ? 'Draw a loop around the sheep' : `Day ${n}`);
    function tune() { // the day, with the player's boosts
      d = day(n); d.rope *= 1 + k.has('rope') * 0.18 + k.up('rope') * 0.04; d.pace *= 1 - k.has('calm') * 0.15; if (k.has('calm')) d.shy = 0;
      full = DAY + k.has('clock') * 5 + k.up('clock');
    }
    function start(m) {
      n = m; tune(); left = full; forgiven = false; got = 0; st = 'play'; path = []; die = k.dice(`day ${m}`); wave = k.dice(`newcomers ${m}`); wayX = luck() < 0.5 ? -1 : 1; hedges = [];
      const f0 = field(); for (let go = 0; go < 200 && hedges.length < d.hedges; go++) { const h = { x: f0.x0 + 45 + luck() * (f0.x1 - f0.x0 - 90), y: f0.y0 + 60 + luck() * (f0.y1 - f0.y0 - 120) }; if (hedges.every((q) => Math.hypot(q.x - h.x, q.y - h.y) > 135)) hedges.push(h); } gone = []; warned = 9; night = 0;
      const kinds = Array.from({ length: d.sheep }, () => wool(die)), old = herd.filter((o) => o.kind === 'white' || o.kind === 'black');
      if (d.rules.includes('black')) for (let i = 0; i < kinds.length && kinds.filter((x) => x === 'black').length < 5; i++) kinds[i] = 'black';
      herd = kinds.map((kind) => { const stays = kind !== 'gold' && old.shift(); return stays ? Object.assign(stays, { kind }) : animal(kind, n > 1); }); // whoever is here stays, the rest walk in
      herd.push(...Array.from({ length: d.wolves }, () => animal('wolf', true)), ...Array.from({ length: d.bulls }, () => animal('bull', true)));
      die = null;
      if (!k.home) { label(); k.peak('day', n); if (n > 1) k.stage(`Day ${n}`, NEWS[n] || (d.rules.map((r) => WORDS[r]).join(' + ') || 'Faster now'), true); }
    }
    function hurt(text, x, y) {
      hearts--; chain = 0; k.sfx.fail(); k.shake(13); k.freeze(0.08); k.buzz('error'); k.pop(x, y, text, '#c9184a', 34);
      if (hearts <= 0) k.over({ cause: 'The wolf got you', note: `Day ${n}: ${got} of ${d.need}` });
    }
    function close(loop) {
      const mx = loop.reduce((s, q) => s + q[0], 0) / loop.length, my = loop.reduce((s, q) => s + q[1], 0) / loop.length;
      // A sheep on the line counts as in. A wolf on the line doesn't.
      const all = herd.filter((o) => { if (inside(loop, o.x, o.y)) return true; const e = Math.hypot(mx - o.x, my - o.y) || 1; return o.kind !== 'wolf' && o.kind !== 'bull' && wanted(o) && inside(loop, o.x + ((mx - o.x) / e) * 13, o.y + ((my - o.y) / e) * 13); });
      if (!all.length) { if (twice(loop) > TINY) { if (fed) { fed = false; return; } path = []; const cost = n < 2 && k.newbie ? 0.5 : 2; left -= cost; chain = 0; k.pop(mx, my, cost > 1 ? `Empty! -${cost} s` : 'Nobody in there', '#c9184a', 24); k.sfx.thud(); } return; } // or else blind scribbling wins. Whoever circles on after a catch gets one round for free: the sheep have only just left
      const cx = all.reduce((s, o) => s + o.x, 0) / all.length, cy = all.reduce((s, o) => s + o.y, 0) / all.length;
      for (const o of all) o.scare = 0.9;
      if (all.some((o) => o.kind === 'wolf' || o.kind === 'bull' || !wanted(o))) path = []; // one mistake costs once: the rope is gone until the next touch
      if (all.some((o) => o.kind === 'wolf') && k.has('pass') && !forgiven) { forgiven = true; k.pop(cx, cy, 'Good wolf', ink(), 28); return; }
      if (all.some((o) => o.kind === 'wolf')) { const w = all.find((o) => o.kind === 'wolf'); k.blame(w.x, w.y); left -= 2; hurt('Wolf!', cx, cy); return; }
      if (all.some((o) => o.kind === 'bull')) { chain = 0; k.pop(cx, cy, 'Too strong!', ink(), 28); k.sfx.thud(); return; }
      if (all.some((o) => !wanted(o))) { chain = 0; left -= 1; k.pop(cx, cy, 'Wrong wool! -1 s', ink(), 28); k.sfx.tick(); k.buzz('medium'); return; }
      chain++; chainT = 4; fed = true;
      const gold = all.filter((o) => o.kind === 'gold').length, m = all.length, pts = worth(m) * (1 + Math.min(chain - 1, 9) * 0.25) * (1 + gold) * (m >= 5 ? 1 + k.has('big') * 0.5 : 1) | 0;
      k.add(pts); k.count('sheep', m); k.peak('one', m); k.peak('chain', chain); if (gold) k.count('gold', gold);
      got += m; left = Math.min(full, left + gold * 3);
      k.pop(cx, cy - 10, m >= 5 ? `${m} sheep! +${pts}` : `+${pts}`, ink(), 24 + m * 3);
      if (chain > 2) k.pop(cx, cy + 24, `${chain} in a row`, (night > 0.5 ? '#ffb86b' : '#b84100'), 20);
      for (let i = 0; i < Math.min(m, 6); i++) setTimeout(() => k.sfx.note(i + Math.min(chain, 6)), i * 55);
      k.buzz(m > 3 ? 'heavy' : 'medium'); if (m > 3) { k.shake(m * 1.4); k.freeze(0.04); }
      for (const o of all) { gone.push({ ...o, t: 0 }); k.burst(o.x, o.y, o.kind === 'gold' ? ['#ffd23f', '#fff'] : ['#fff', '#ffe9d6'], 8, 190, 6); }
      herd = herd.filter((o) => !all.includes(o));
      if (got >= d.need) {
        st = 'clear'; t = 0; path = []; const bonus = Math.ceil(left * (1 + n * 0.2)); k.add(bonus);
        k.pop(W / 2, k.H * 0.5, `Day done! +${bonus}`, ink(), 38); k.sfx.win(); k.buzz('success');
      } else for (let i = 0; i < m; i++) herd.push(newcomer());
    }
    function trim() { let len = 0; for (let i = path.length - 1; i > 0; i--) { len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (len > d.rope) { path = path.slice(i); cutOff = true; break; } } }
    function add(p) {
      const last = path[path.length - 1];
      if (!last) { path.push(p); return; }
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 5) return;
      for (let i = path.length - 3; i > 0; i--) {
        const x = crossing(path[path.length - 1], p, path[i - 1], path[i]); if (!x) continue;
        const loop = [x, ...path.slice(i)];
        if (twice(loop) <= TINY && !herd.some((o) => inside(loop, o.x, o.y))) { path = [...path.slice(0, i), x]; continue; } // a curl in the line: it's cut out, the rope stays whole
        path = [x, p]; close(loop); return;
      }
      path.push(p); trim();
    }
    return {
      reset() { started = false; herd = []; flocks = []; hearts = 3; time = 0; chain = chainT = 0; t = 0; start(1); if (k.home) herd = [[120, -0.1], [180, 0.15], [245, -0.05], [205, -0.25], [325, 0.2], [65, 0.3]].map(([x, h], i) => ({ ...animal('white'), x, y: k.slot.y + k.slot.h * h, hop: i })); },
      revive() { hearts = Math.max(hearts, 1); left = Math.max(left, 15); warned = 9; path = []; label(); },
      boosted(id) { const was = full; tune(); left += full - was; if (id === 'heart') hearts++; },
      down(x, y) { if (st === 'play') { path = [[x, y]]; cutOff = fed = false; started = true; } },
      move(x, y) { if (st === 'play' && path.length) { const e = path[path.length - 1]; if (Math.hypot(e[0] - x, e[1] - y) >= 5) moved = time; add([x, y]); } },
      up(x, y, cancelled) {
        // A big loop may stay open a little wider.
        const long = path.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0), 0);
        if (!cancelled && path.length > 7 && Math.hypot(path[0][0] - x, path[0][1] - y) < Math.max(64, long * 0.18)) { const loop = path; path = []; close(loop); }
        else if (!cancelled && path.length > 14 && n < 4) k.pop(x, y - 30, cutOff ? 'Rope too short' : 'Close the loop', ink(), 22);
        path = [];
      },
      jump: (n) => { herd = []; start(n); for (const o of herd) if (o.kind !== 'bull') { o.x = 60 + k.rand() * 270; o.y = k.top + 110 + k.rand() * (k.H - k.top - 230); } },
      get info() { return { hedges, herd, d, n, left, hearts, st, field: field(), wanted }; },
      update(dt, state) {
        time += dt; t += dt; night += ((d.rules.includes('night') ? 1 : 0) - night) * Math.min(1, dt * 2);
        for (const g of gone) g.t += dt; gone = gone.filter((g) => g.t < 0.5);
        if (state === 'over') return;
        const f = field(), tip = path[path.length - 1];
        if (state === 'play' && st === 'play') {
          if (started) left -= dt; chainT -= dt; if (chainT <= 0) chain = 0;
          if (left < warned - 1 && left < 6) { warned = Math.ceil(left); k.sfx.tick(); k.buzz('light'); }
          if (left <= 0) { left = 0; k.sfx.fail(); k.buzz('error'); k.over({ cause: 'Time’s up', note: `Day ${n}: ${got} of ${d.need}` }); return; }
        }
        if (st === 'clear' && t > 1.3) start(n + 1);
        if (!k.home) graze(dt);
        for (const o of herd) {
          o.turn -= dt; o.life -= dt; o.scare = Math.max(0, o.scare - dt);
          if (k.home) { if (o.turn <= 0) { o.turn = 0.7 + k.rand() * 2; o.a += (k.rand() - 0.5) * 2.4; } }
          else if (o.kind === 'white' || o.kind === 'black') { // stays with its group
            const q = flockOf(o); if (!q.to) q.to = spot(); if (o.near === undefined) o.near = k.rand() * TAU;
            const tx = q.to.x + Math.cos(o.near) * 24, ty = q.to.y + Math.sin(o.near) * 24, e = Math.hypot(tx - o.x, ty - o.y);
            o.a = Math.atan2(ty - o.y, tx - o.x) + Math.sin(time * 1.3 + o.near) * 0.5; o.calm = Math.min(1, 0.25 + e / 45);
          } else { // goes from place to place
            if (!o.to || o.turn <= 0 || Math.hypot(o.to.x - o.x, o.to.y - o.y) < 16) { o.to = spot(); o.turn = 3 + k.rand() * 4; o.sway = k.rand() * 6; }
            o.a = Math.atan2(o.to.y - o.y, o.to.x - o.x) + Math.sin(time * 1.3 + (o.sway || 0)) * 0.6;
          }
          let v = o.kind === 'wolf' ? d.pace * 1.15 : o.kind === 'bull' ? d.pace * 0.8 : o.kind === 'gold' ? d.pace * 1.9 : d.pace, ax = Math.cos(o.a), ay = Math.sin(o.a);
          if (o.kind === 'wolf') { // slinks towards the flock, so it ends up among the sheep
            let near = null, q = 1e9; for (const s of herd) if (s.kind !== 'wolf' && s.kind !== 'bull') { const e = Math.hypot(s.x - o.x, s.y - o.y); if (e < q) { q = e; near = s; } }
            if (k.has('call') && tip && time - moved < 0.3) { const e = Math.hypot(o.x - tip[0], o.y - tip[1]) || 1; if (e < 150) { ax -= ((o.x - tip[0]) / e) * 1.2; ay -= ((o.y - tip[1]) / e) * 1.2; } }
            o.bold += dt; const hunts = o.bold % 7 < 3.5; // prowls, then backs off, so that there are moments to strike
            if (near && q < 58) { ax -= ((near.x - o.x) / q) * 1.3; ay -= ((near.y - o.y) / q) * 1.3; }
            if (near && hunts && q > 70) { ax += ((near.x - o.x) / q) * 0.9; ay += ((near.y - o.y) / q) * 0.9; }
          } else if (o.kind !== 'bull' && tip && (d.shy || k.has('call'))) { const e = Math.hypot(o.x - tip[0], o.y - tip[1]) || 1; if (k.has('call') && time - moved < 0.3 && e < 125 && e > 24) { ax -= ((o.x - tip[0]) / e) * 1.5; ay -= ((o.y - tip[1]) / e) * 1.5; } else if (e < 62) { ax += ((o.x - tip[0]) / e) * 1.6; ay += ((o.y - tip[1]) / e) * 1.6; v += d.shy; } }
          if (o.calm && !d.rules.includes('run')) v *= o.calm;
          if (o.scare) v += 130;
          const run = d.rules.includes('run') && o.kind !== 'bull' && !k.home;
          if (run) { ax = wayX + Math.cos(o.a) * 0.25; ay = Math.sin(o.a) * 0.45; v *= 1.35; if (wayX > 0 ? o.x > f.x1 + 34 : o.x < f.x0 - 34) { o.x = wayX > 0 ? f.x0 - 34 : f.x1 + 34; o.y = f.y0 + 20 + k.rand() * (f.y1 - f.y0 - 40); } }
          for (const h of hedges) { const e = Math.hypot(o.x - h.x, o.y - h.y) || 1; if (e < 38) { const p = Math.min(38 - e, 200 * dt); o.x += ((o.x - h.x) / e) * p; o.y += ((o.y - h.y) / e) * p; } }
          { // the closer to the edge, the stronger the way back
            const wall = (gap) => Math.max(0, 1 - gap / ROOM) * 3.2;
            if (!run) ax += wall(o.x - f.x0) - wall(f.x1 - o.x);
            ay += wall(o.y - f.y0) - wall(f.y1 - o.y);
          }
          if (k.home) { const rx = 84, ry = Math.min(95, k.slot.h * 0.42) * 0.62, ex = (o.x - 185) / rx, ey = (o.y - k.slot.y) / ry, q = Math.hypot(ex, ey); if (q > 0.8) { ax -= (ex / q) * (q - 0.8) * 5; ay -= (ey / q) * (q - 0.8) * 5; } } // on the first screen they stay inside the rope
          const m = Math.hypot(ax, ay) || 1, e = Math.min(1, dt * 5); o.vx += ((ax / m) * v - o.vx) * e; o.vy += ((ay / m) * v - o.vy) * e;
          o.x += o.vx * dt; o.y += o.vy * dt; o.hop += dt * (4 + v / 9);
          turnRound(o, o.vx, dt);
        }
        for (let i = 0; i < herd.length; i++) for (let j = i + 1; j < herd.length; j++) { const a = herd[i], b = herd[j], dx = b.x - a.x, dy = b.y - a.y, q = Math.hypot(dx, dy) || 1; const m = a.kind === 'wolf' && b.kind === 'wolf' ? 70 : 36; if (q < m) { const p = Math.min((m - q) * Math.min(0.5, dt * 9), 70 * dt); a.x -= (dx / q) * p; a.y -= (dy / q) * p; b.x += (dx / q) * p; b.y += (dy / q) * p; } }
        if (path.length > 2 && !k.has('iron')) for (const o of herd) if (o.kind === 'bull' && path.some((p, i) => i > 0 && i < path.length - 2 && Math.hypot(p[0] - o.x, p[1] - o.y) < 19)) { k.pop(o.x, o.y - 24, 'Snap!', '#c9184a', 30); k.sfx.thud(); k.buzz('heavy'); k.burst(o.x, o.y, k.look.rope, 12); path = []; chain = 0; break; }
        if (path.length > 1 && hedges.length && !k.has('iron')) { const h = hedges.find((q) => path.some((p) => Math.hypot(p[0] - q.x, p[1] - q.y) < 21)); if (h) { k.pop(h.x, h.y - 26, 'Torn!', ink(), 28); k.sfx.thud(); k.buzz('medium'); k.burst(h.x, h.y, ['#2f6b1e', '#4d8f2c'], 10); path = []; chain = 0; } }
        const lost = herd.filter((o) => o.life <= 0); if (lost.length) { herd = herd.filter((o) => o.life > 0); for (const _ of lost) herd.push(newcomer()); }
      },
      draw(c) {
        const L = k.look, f = field(); c.fillStyle = L.bg; c.fillRect(-20, -20, W + 40, k.H + 40); meadow(c, `${L.name} ${Math.round(k.top)} ${k.home ? `${Math.round(k.slot.y)} ${Math.round(k.slot.h)}` : ''}`, k.H);
        for (const h of hedges) { c.fillStyle = 'rgba(30,45,10,.22)'; c.beginPath(); c.ellipse(h.x, h.y + 19, 27, 8, 0, 0, TAU); c.fill(); for (const [x, y, r, col] of [[-13, 5, 13, '#2f6b1e'], [13, 5, 13, '#2f6b1e'], [0, -7, 16, '#37791f'], [-5, -11, 6, '#4d8f2c'], [10, -1, 5, '#4d8f2c']]) { c.fillStyle = col; c.beginPath(); c.arc(h.x + x, h.y + y, r, 0, TAU); c.fill(); } }
        const one = (o, grow = 1, fade = 1) => {
          const y = o.y - Math.abs(Math.sin(o.hop)) * 4; c.save(); c.globalAlpha = fade;
          c.fillStyle = 'rgba(30,45,10,.2)'; c.beginPath(); c.ellipse(o.x, o.y + 13, 17 * grow, 5, 0, 0, TAU); c.fill();
          c.translate(o.x, y); c.scale(grow, grow);
          const look = o.look ?? 1, side = o.face || 1, dot = (x, yy, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, yy, r, 0, TAU); c.fill(); };
          // The body stays round. The head (and the tail) wander over to the other side.
          const part = (x, draw) => { c.save(); c.translate(x * look, 0); c.scale(side * Math.max(0.6, Math.abs(look)), 1); c.translate(-x, 0); draw(); c.restore(); };
          if (o.kind === 'wolf' || o.kind === 'bull') {
            const wolf = o.kind === 'wolf', col = wolf ? '#4b5068' : '#7b3f2a', w = Math.sin(o.hop) * 4;
            c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(-9, 6); c.lineTo(-10 + w, 15); c.moveTo(8, 6); c.lineTo(9 - w, 15); c.stroke();
            if (wolf) part(-15, () => { c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(-24, 0, -25, -9); c.stroke(); });
            c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, wolf ? 17 : 20, wolf ? 9 : 13, 0, 0, TAU); c.fill();
            part(15, () => {
              dot(15, -6, wolf ? 9 : 10, col);
              if (wolf) { c.fillStyle = col; c.beginPath(); c.moveTo(8, -10); c.lineTo(10, -22); c.lineTo(15, -13); c.lineTo(19, -21); c.lineTo(22, -8); c.fill(); c.beginPath(); c.moveTo(19, -9); c.lineTo(30, -3); c.lineTo(18, 1); c.fill(); dot(18, -8, 2.4, '#ffe14a'); dot(30, -3, 2, '#21212e'); }
              else { c.strokeStyle = '#fff3d6'; c.lineWidth = 4; c.beginPath(); c.arc(14, -17, 8, 0.4, Math.PI - 0.4); c.stroke(); dot(22, -3, 5, '#e8b08c'); dot(17, -8, 2, '#1a0d08'); }
            });
          } else {
            const wool2 = o.kind === 'black' ? '#3a3548' : o.kind === 'gold' ? '#ffd23f' : '#ffffff', skin = o.kind === 'black' ? '#d9cfe0' : '#3a3548', w = Math.sin(o.hop) * 3;
            c.strokeStyle = skin; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-6, 7); c.lineTo(-7 + w, 14); c.moveTo(6, 7); c.lineTo(7 - w, 14); c.stroke();
            for (const [x, yy, r] of [[-10, 1, 8], [-5, -7, 8], [5, -7, 8], [10, 1, 8], [1, 5, 9], [-6, 5, 8], [0, -1, 11]]) dot(x, yy, r, wool2);
            c.fillStyle = o.kind === 'black' ? 'rgba(0,0,0,.2)' : o.kind === 'gold' ? 'rgba(190,100,0,.22)' : 'rgba(70,90,150,.15)'; c.beginPath(); c.ellipse(0, 8.5, 13, 4.6, 0, 0, TAU); c.fill();
            part(14, () => {
              c.fillStyle = skin; c.beginPath(); c.ellipse(14, -5, 6.5, 8, 0.3, 0, TAU); c.fill(); c.beginPath(); c.ellipse(9, -9, 5, 2.6, 0.5, 0, TAU); c.fill(); dot(11, -12, 4.5, wool2);
              dot(16, -6, 2.1, '#fff'); dot(16.6, -5.8, 1.1, '#111');
            });
            if (o.kind === 'gold') { c.globalAlpha = 0.5 + Math.sin(time * 10) * 0.4; dot(-8, -10, 2.4, '#fff'); dot(4, 2, 1.8, '#fff'); }
          }
          c.restore();
        };
        [...herd].sort((a, b) => a.y - b.y).forEach((o) => one(o)); for (const g of gone) one({ ...g, y: g.y - g.t * 60 }, 1 + g.t, 1 - g.t * 2);
        if (night > 0.02) {
          const at = path[path.length - 1] || [W / 2, (f.y0 + f.y1) / 2], dark = c.createRadialGradient(at[0], at[1], 40, at[0], at[1], 175);
          dark.addColorStop(0, 'rgba(12,16,44,0)'); dark.addColorStop(1, `rgba(12,16,44,${0.93 * night})`); c.fillStyle = dark; c.fillRect(-20, k.top + 26, W + 40, k.H);
          for (const o of herd) { c.fillStyle = o.kind === 'wolf' ? '#ffe14a' : 'rgba(255,255,255,.55)'; c.globalAlpha = night; c.beginPath(); c.arc(o.x + lookScale(o) * 15, o.y - 7, o.kind === 'wolf' ? 2.8 : 1.6, 0, TAU); c.fill(); } c.globalAlpha = 1;
        }
        if (night > 0.02) { const top = c.createLinearGradient(0, k.top + 26, 0, k.top + 90); top.addColorStop(0, L.bg); top.addColorStop(1, `${L.bg}00`); c.fillStyle = top; c.fillRect(-20, k.top + 24, W + 40, 68); } // dusk instead of a hard edge
        const rope = k.home ? Array.from({ length: 40 }, (_, i) => { const a = i * 0.152 + time * 0.4; return [185 + Math.cos(a) * (118 + Math.sin(a * 3) * 8), k.slot.y + Math.sin(a) * Math.min(95, k.slot.h * 0.42)]; }) : path;
        if (rope.length > 1) {
          const line = () => { c.beginPath(); rope.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); };
          c.lineJoin = c.lineCap = 'round'; c.strokeStyle = night > 0.5 ? '#ffb86b' : L.rope; c.lineWidth = 7; line(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.setLineDash([5, 8]); line(); c.setLineDash([]);
        }
        if (!k.home && path.length > 2) { // how much rope is left, as a ring around the finger
          let len = 0; for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
          const share = clamp(1 - len / d.rope, 0, 1), e = path[path.length - 1]; c.lineWidth = 6; c.strokeStyle = 'rgba(33,52,12,.25)'; c.beginPath(); c.arc(e[0], e[1], 40, 0, TAU); c.stroke();
          c.strokeStyle = share < 0.25 ? '#c9184a' : '#ff6b1a'; c.beginPath(); c.arc(e[0], e[1], 40, -Math.PI / 2, -Math.PI / 2 + TAU * share); c.stroke();
        }
        if (k.home) return;
        const y = k.top + 6, low = left < 6; c.fillStyle = 'rgba(33,52,12,.2)'; c.beginPath(); c.roundRect(16, y, 222, 14, 7); c.fill();
        c.fillStyle = low && Math.sin(time * 14) > 0 ? '#c9184a' : '#ff6b1a'; c.beginPath(); c.roundRect(16, y, Math.max(14, 222 * Math.min(1, left / full)), 14, 7); c.fill();
        c.fillStyle = '#21340c'; c.font = '20px Chewy, system-ui'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(`${Math.min(got, d.need)}/${d.need}`, 248, y + 8);
        if (hearts > 3) { c.fillStyle = '#c9184a'; c.fillText(`x${hearts}`, 342, y + 8); }
        for (let i = 0; i < (hearts > 3 ? 1 : 3); i++) { c.fillStyle = i < hearts ? '#c9184a' : 'rgba(33,52,12,.22)'; const x = 326 + i * 21; c.beginPath(); c.moveTo(x, y + 15); c.bezierCurveTo(x - 14, y + 4, x - 7, y - 4, x, y + 3); c.bezierCurveTo(x + 7, y - 4, x + 14, y + 4, x, y + 15); c.fill(); }
      },
    };
  },
};
