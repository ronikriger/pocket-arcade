// Gum Panic: hold to blow a gum bubble, let go before a wasp reaches it. Fill enough of the box to move on.
// Tacks, hornets, tight boxes, jackpot levels and nine flavours of gum keep changing how greedy you can be.
import font from '@fontsource/chango/files/chango-latin-400-normal.woff2';
import { TAU, W, clamp, lookScale, turnRound, fine, must } from '../kit.js';
import { deck, listed } from '../deck.js';

export const queen = (lv) => lv % 10 === 0;
export const jackpot = (lv) => lv % 10 === 5;
export const drift = (lv) => (lv < 9 || lv % 2 === 0 || queen(lv) ? 0 : Math.min(8 + lv, 32)); // how fast tacks move, on every other level
export const tight = (lv) => lv > 7 && lv % 4 === 0 && !queen(lv); // never together with something new
export const tacks = (lv) => (lv < 4 || jackpot(lv) || queen(lv) ? 0 : Math.min(1 + Math.floor((lv - 4) / 4), 4));
export const hornets = (lv) => (lv < 7 || jackpot(lv) || queen(lv) ? 0 : Math.min(1 + Math.floor((lv - 7) / 8), 2));
export const goal = (lv) => (queen(lv) ? 30 : Math.min(26 + lv * 0.9, 39) - (tight(lv) ? 6 : 0));
export const breaths = (lv) => (jackpot(lv) ? 3 : queen(lv) ? 16 : Math.max(14 - Math.floor(lv / 6), 12) - Math.min(Math.floor(Math.max(0, lv - 16) / 5), 4) + (tight(lv) ? 2 : 0));
export const wasps = (lv) => (jackpot(lv) ? 4 : queen(lv) ? 1 : Math.min(1 + Math.floor((lv + 1) / 4), 5) - (hornets(lv)));
export const speed = (lv) => Math.min(140 + lv * 5, 250) + Math.max(0, lv - 16) * 9; // from level 16 on it really gets fast

// Every flavour does something of its own. box: the colour of its box, gum: its own colours, where the taste asks for them, less: so much less to fill, because it's harder.
export const FLAVORS = {
  twin: { name: 'Twin gum', icon: '👯', line: 'You blow two at once', box: '#ffd3e6', less: 9 },
  helium: { name: 'Balloon gum', icon: '🎈', line: 'Bubbles float up', box: '#cfeaff' },
  popping: { name: 'Popping candy', icon: '💥', line: 'Let go near a wasp: boom!', box: '#ecd2ff' },
  jar: { name: 'Round jar', icon: '⭕', line: 'No corners here', box: '#ccefd9', less: 9 },
  sticky: { name: 'Sticky gum', icon: '🍯', line: 'Wasps get stuck on it', box: '#ffd59a' },
  chili: { name: 'Chili gum', icon: '🌶️', line: 'It grows twice as fast', box: '#ffc7ab', gum: ['#ff3b2f', '#ff6a2b', '#e0245e', '#ff8f1f'] },
  ghost: { name: 'Ghost wasps', icon: '👻', line: 'Now you see them, now you don’t', box: '#d3cdf0', less: 5 },
  sour: { name: 'Sour gum', icon: '🍋', line: 'It shrinks again. Hurry!', box: '#eef6a4', less: 9, gum: ['#b7d92b', '#ffd91f', '#8fcf3a', '#ffe96b'] },
  magnet: { name: 'Magnet gum', icon: '🧲', line: 'Tacks come rolling', box: '#d7deee', less: 8 },
};
export const ORDER = Object.keys(FLAVORS); // as somebody new meets them
const NOT = [['popping', 'sticky'], ['sour', 'helium'], ['twin', 'magnet'], ['chili', 'twin'], ['ghost', 'magnet']];
export const fits = (a, b) => a !== b && !NOT.some((x) => x.includes(a) && x.includes(b));
// Which level tastes of what, anew for every round. Jackpot and queen are special enough. Somebody new first meets wasps, tacks and hornets without any flavour.
export function menu(r, met = ORDER, fresh = false) {
  const next = deck(r, ORDER, met, fits), out = [];
  for (let n = 1; n < 150; n++) /* after that only plain levels, the hardest: so even the best round ends */ out[n] = n < 2 || jackpot(n) || queen(n) || (fresh && (n === 2 || n === 4 || n === 7)) ? [] : next();
  return out;
}

// Gum has a face. It smiles, keeps an eye on the nearest wasp, and panics when one gets close. fear: 0 to 1, puff: still being blown.
export function gumFace(c, x, y, r, { lookX = 0, lookY = 0, fear = 0, puff = 0, blink = false } = {}) {
  const ink = '#4a1942', e = r * 0.3, up = -r * 0.1, eye = r * (0.17 + fear * 0.05);
  c.save(); c.translate(x, y); c.lineCap = 'round';
  for (const s of [-1, 1]) {
    if (blink && fear < 0.3) { c.strokeStyle = ink; c.lineWidth = Math.max(1.6, r * 0.055); c.beginPath(); c.arc(s * e, up - eye * 0.3, eye * 0.8, 0.35, Math.PI - 0.35); c.stroke(); } else {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(s * e, up, eye, 0, TAU); c.fill();
      c.fillStyle = ink; c.beginPath(); c.arc(s * e + lookX * eye * 0.42, up + lookY * eye * 0.42, eye * (0.58 - fear * 0.18), 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(s * e + lookX * eye * 0.42 + eye * 0.18, up + lookY * eye * 0.42 - eye * 0.2, eye * 0.17, 0, TAU); c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(s * r * 0.56, r * 0.2, r * 0.12, r * 0.075, 0, 0, TAU); c.fill();
  }
  c.strokeStyle = c.fillStyle = ink; c.lineWidth = Math.max(1.6, r * 0.06);
  if (fear > 0.45) { c.beginPath(); c.ellipse(0, r * 0.33, r * 0.13, r * (0.1 + fear * 0.1), 0, 0, TAU); c.fill(); }
  else if (puff) { c.beginPath(); c.arc(0, r * 0.28, r * 0.075, 0, TAU); c.fill(); }
  else { c.beginPath(); c.arc(0, r * 0.13, r * 0.19, 0.35, Math.PI - 0.35); c.stroke(); }
  c.restore();
}
export function gumBall(c, x, y, r, col) {
  c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.08, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(0.45, 'rgba(255,255,255,.06)'); g.addColorStop(0.75, 'rgba(74,25,66,0)'); g.addColorStop(1, 'rgba(74,25,66,.24)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineCap = 'round'; c.lineWidth = Math.max(2, r * 0.09); c.beginPath(); c.arc(x, y, r * 0.76, -2.7, -1.95); c.stroke();
}

export default {
  id: 'gumpanic', name: 'Gum Panic', tag: 'Blow it big. Let go before the wasps get there.', hint: 'Hold to blow. Let go to keep it.',
  font: { name: 'Chango', url: font },
  theme: { bg: '#fff0c9', ink: '#4a1942', accent: '#ff3d8b', accentInk: '#ffffff', edge: '#b81d5f', soft: 'rgba(74,25,66,.12)', r: '31px', card: 'rgba(255,255,255,.72)', good: '#1b7a2f', veil: 'rgba(255,240,201,.9)' },
  par: 1500,
  unit: 'level',
  icon: '🍬', surprises: FLAVORS,
  preview: (dice) => listed(menu(dice('flavors')), FLAVORS),
  goals: [
    { stat: 'big', total: true, text: 'Blow {n} big bubbles', steps: [10, 40, 100, 250, 500] },
    { stat: 'level', text: 'Reach level {n}', steps: [3, 5, 7, 10, 13, 16, 20] },
    { stat: 'stars', total: true, text: 'Swallow {n} stars', steps: [3, 12, 30, 80, 200] },
    { stat: 'size', text: 'Fill {n}% of the box with one bubble', steps: [12, 16, 20, 24, 28] },
    { stat: 'score', text: 'Score {n} in one round', steps: [500, 1200, 2000, 3000, 4500, 7000] },
    { stat: 'close', total: true, text: 'Have {n} close calls', steps: [3, 10, 25, 60] },
    { stat: 'streak', text: '{n} big bubbles in a row', steps: [3, 5, 7, 9, 12] },
  ],
  boosts: [
    { id: "air", icon: "💨", name: "Deep breath", text: "2 more breaths every level", max: 3 },
    { id: "life", icon: "❤️", name: "Extra life", text: "One more mistake", max: 3 },
    { id: "slow", icon: "😴", name: "Sleepy wasps", text: "They fly 12% slower", max: 3 },
    { id: "fast", icon: "💪", name: "Strong lungs", text: "Bubbles grow 20% faster", max: 2 },
    { id: "greed", icon: "💰", name: "Greedy gum", text: "Big bubbles pay a quarter more", max: 3 },
    { id: "star", icon: "🌟", name: "Star shower", text: "One more star every level", max: 2, at: 2 },
    { id: "tough", icon: "🛡️", name: "Thick gum", text: "The first sting each level doesn’t pop", max: 1, at: 3 },
    { id: "tacks", icon: "🧲", name: "Tidy room", text: "Half the tacks", max: 1, at: 5 },
    { id: "goal", icon: "📦", name: "Small box", text: "Fill 4% less", max: 2, at: 8 },
  ],
  upgrades: [
    { id: "air", icon: "🫁", name: "Big lungs", text: "More breaths" },
    { id: "fast", icon: "💨", name: "Quick breath", text: "Bubbles grow faster" },
    { id: "slow", icon: "🍯", name: "Honey pots", text: "Slower wasps" },
  ],
  looks: [
    { name: 'Bubblegum', at: 1, dot: '#ff5fa2', gum: ['#ff5fa2', '#ff8fbf', '#b967ff', '#4cc9f0', '#ffb347', '#59d98e'], box: '#ffdf94' },
    { name: 'Mint', at: 3, dot: '#3fcf9f', gum: ['#3fcf9f', '#7be8c4', '#2ba6a0', '#b8f0a0'], box: '#ffe3ee' },
    { name: 'Cola', at: 6, dot: '#a04a2c', gum: ['#a04a2c', '#c96f3f', '#e8a05a', '#d6343c'], box: '#d3ecf7' },
    { name: 'Blueberry', at: 10, dot: '#4a5be0', gum: ['#4a5be0', '#7a88ff', '#8a4fd8', '#38b6ff'], box: '#ffe08a' },
    { name: 'Lava', at: 15, dot: '#ff4a1f', gum: ['#ff4a1f', '#ff8a1f', '#ffc21f', '#e0245e'], box: '#e9d6ff' },
  ],
  create(k) {
    const pace = () => speed(lv) * (1 - k.has('slow') * 0.12 - k.up('slow') * 0.025), target = () => goal(lv) - k.has('goal') * 4 - 0.4 - (tastes[lv] || []).reduce((s, x) => s + (FLAVORS[x].less || 0), 0); // a bar that looks full is full
    let small = 0, tough, spikes, stars, big, lv, lives, air, bubbles, bugs, grow, twin = null, fill, st, t, time, clean, shown, tastes = menu(() => 0.5, [], true);
    const has = (x) => (tastes[lv] || []).includes(x), flavor = () => FLAVORS[(tastes[lv] || [])[0]], colors = () => flavor()?.gum || k.look.gum;
    const box = { x: 12, y: 0, w: W - 24, h: 0 };
    const measure = () => { const slim = lv && tight(lv); box.w = slim ? W - 120 : W - 24; box.x = (W - box.w) / 2; box.y = k.top + 38; box.h = Math.min(k.H - box.y - 24, 620); if (lv && has('jar') && !k.home) { const mid = box.y + box.h / 2, d = Math.min(W - 24, box.h); Object.assign(box, { w: d, h: d, x: (W - d) / 2, y: mid - d / 2 }); } if (k.home) { box.h = Math.min(k.slot.h, 330); box.y = k.slot.y - box.h / 2; } };
    // A box, or a round jar: how far it is to the wall, how much fits in, and what happens to somebody who flies into it.
    const middle = () => [box.x + box.w / 2, box.y + box.h / 2, box.w / 2], round = () => has('jar') && !k.home;
    const wall = (x, y) => { if (!round()) return Math.min(x - box.x, box.x + box.w - x, y - box.y, box.y + box.h - y); const [cx, cy, R] = middle(); return R - Math.hypot(x - cx, y - cy); };
    const space = () => (round() ? Math.PI * (box.w / 2) ** 2 : box.w * box.h);
    function bounce(o, e0) {
      if (round()) { const [cx, cy, R] = middle(), dx = o.x - cx, dy = o.y - cy, d = Math.hypot(dx, dy) || 1; if (d > R - e0) { const nx = dx / d, ny = dy / d, v = o.vx * nx + o.vy * ny; o.x = cx + nx * (R - e0); o.y = cy + ny * (R - e0); if (v > 0) { o.vx -= 2 * v * nx; o.vy -= 2 * v * ny; } } return; }
      if (o.x < box.x + e0) { o.x = box.x + e0; o.vx = Math.abs(o.vx); } if (o.x > box.x + box.w - e0) { o.x = box.x + box.w - e0; o.vx = -Math.abs(o.vx); }
      if (o.y < box.y + e0) { o.y = box.y + e0; o.vy = Math.abs(o.vy); } if (o.y > box.y + box.h - e0) { o.y = box.y + box.h - e0; o.vy = -Math.abs(o.vy); }
    }
    function hold(b) { // nobody sticks out of the box
      if (round()) { const [cx, cy, R] = middle(), dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy) || 1; if (d > R - b.r) { b.x = cx + (dx / d) * (R - b.r); b.y = cy + (dy / d) * (R - b.r); } } else { b.x = clamp(b.x, box.x + b.r, box.x + box.w - b.r); b.y = clamp(b.y, box.y + b.r, box.y + box.h - b.r); }
    }
    function float(dt) { // balloon gum rises until it touches the lid or another bubble
      const was = bubbles.map((b) => [b.x, b.y]);
      for (const b of bubbles) b.y -= 95 * dt;
      for (let go = 0; go < 4; go++) for (const b of bubbles) {
        for (const o of bubbles) { if (o === b) continue; const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1, m = b.r + o.r; if (d < m) { const q = (m - d) / 2; b.x += (dx / d) * q; b.y += (dy / d) * q; o.x -= (dx / d) * q; o.y -= (dy / d) * q; } }
        hold(b);
      }
      bubbles.forEach(hold);
      bubbles.forEach((b, i) => { if (Math.hypot(b.x - was[i][0], b.y - was[i][1]) < 0.45) [b.x, b.y] = was[i]; }); // at rest: no trembling
    }
    function level(n) {
      lv = n; measure(); air = breaths(n) + (jackpot(n) ? 0 : k.has('air') * 2 + Math.ceil(k.up('air') / 2)); tough = k.has('tough'); big = big || 0; bubbles = []; grow = twin = null; fill = 0; shown = 0; st = 'play'; clean = true;
      const pins = k.dice(`tacks ${n}`), sky = k.dice(`stars ${n}`), nest = k.dice(`wasps ${n}`); // today's run gives everyone the same boxes, whatever they picked
      const free = (gap, r) => { for (let i = 0; i < 60; i++) { const q = { x: box.x + 45 + r() * (box.w - 90), y: box.y + 45 + r() * (box.h - 90) }; if (wall(q.x, q.y) > 34 && [...spikes, ...stars].every((o) => Math.hypot(o.x - q.x, o.y - q.y) > gap)) return q; } return null; };
      spikes = []; stars = [];
      if (!k.home) { for (let i = 0; i < Math.ceil(Math.max(tacks(n), has('magnet') ? 2 : 0) / (1 + k.has('tacks'))); i++) { const q = free(95, pins); if (q) { const a = pins() * TAU; spikes.push({ ...q, vx: Math.cos(a) * drift(n), vy: Math.sin(a) * drift(n) }); } } for (let i = 0; i < (n < 2 ? 0 : jackpot(n) ? 5 : 2 + k.has('star')); i++) { const q = free(60, sky); if (q) stars.push(q); } }
      const count = Math.max(1, wasps(n) + hornets(n) - (has('jar') && n < 12)); // a jar is smaller
      bugs = Array.from({ length: count }, (_, i) => { const a = nest() * TAU; return { x: box.x + 30 + nest() * (box.w - 60), y: box.y + 30 + nest() * (box.h * 0.5), vx: Math.cos(a) * pace(), vy: Math.sin(a) * pace(), angry: i >= count - hornets(n), seen: i * 2.1 }; }); for (const w of bugs) bounce(w, 17);
      if (queen(n) && !k.home) bugs.push({ x: box.x + box.w / 2, y: box.y + 50, vx: pace() * 0.5, vy: pace() * 0.35, r: 24, lay: 5 });
      if (k.playing) { label(); k.peak('level', n); const [a, b] = (tastes[n] || []).map((x) => FLAVORS[x]); if (a) k.meet(...tastes[n]); if (n > 1) k.stage(jackpot(n) ? 'Jackpot!' : queen(n) ? 'The queen' : a && !b ? a.name : `Level ${n}`, b ? `${a.name} + ${b.name}` : a ? `Level ${n}. ${a.line}` : queen(n) ? 'Fill the box before she fills it' : n === 3 ? 'Wasps come in pairs' : n === 9 ? 'The tacks are moving' : jackpot(n) ? '3 breaths, triple points' : n === 4 ? 'Don’t touch the tacks' : n === 7 ? 'Hornets chase your bubble' : tight(n) ? 'A tight box' : '', n % 2 === 1); }
      if (k.playing) label();
    }
    const label = () => k.sub(lv === 1 && k.newbie && bubbles.length < 3 ? 'Hold to blow. Bigger fills faster.' : `${jackpot(lv) ? 'Jackpot' : queen(lv) ? 'Queen' : `Level ${lv}`}: ${air === 1 ? '1 breath' : `${air} breaths`} left`);
    function keep() {
      const blown = [grow, twin].filter(Boolean); grow = twin = null; if (!blown.length) return;
      for (const b of blown) b.r = Math.max(5, Math.min(b.r, wall(b.x, b.y))); // not a hair over the edge
      const share = (b) => ((Math.PI * b.r * b.r) / space()) * 100, pc = blown.reduce((sum, b) => sum + share(b), 0), isBig = pc > 5, b = blown[0]; big = isBig ? big + 1 : 0;
      let pts = Math.max(1, Math.round((pc * 3 + pc ** 1.6 * 0.8) * (jackpot(lv) ? 3 : 1) * (1 + Math.min(Math.max(0, big - 1), 8) * 0.15) * (isBig ? 1 + k.has('greed') * 0.25 : 1)));
      if (isBig) k.count('big'); k.peak('streak', big); k.peak('size', Math.floor(Math.max(...blown.map(share))));
      for (const b of blown) {
        bubbles.push({ ...b, squash: 0.3, full: b.r, age: 0, counts: jackpot(lv) ? share(b) : Math.min(share(b), (target() * 0.42) / blown.length) }); // even a giant fills less than half the bar
        const inBubble = stars.filter((s) => Math.hypot(s.x - b.x, s.y - b.y) < b.r); pts += inBubble.length * 10 * lv;
        if (inBubble.length) { k.count('stars', inBubble.length); stars = stars.filter((s) => !inBubble.includes(s)); if (!jackpot(lv)) { air += inBubble.length; label(); } k.pop(b.x, b.y - 30, jackpot(lv) ? 'Star!' : 'Star! +1 breath', '#b81d5f', 22); k.sfx.win(); for (const s of inBubble) k.burst(s.x, s.y, ['#ffd23f', '#fff'], 14, 240); }
        // Brave and clever bubbles pay more than safe ones.
        const near = bugs.filter((w) => { if (w.stuck > 0) return false; const e = Math.hypot(w.x - b.x, w.y - b.y) - b.r; return e < 26 && e > 0; }).length;
        const snug = bubbles.filter((o) => !blown.includes(o) && (o.x !== b.x || o.y !== b.y) && Math.hypot(o.x - b.x, o.y - b.y) < o.r + b.r + 7).length + (round() ? +(wall(b.x, b.y) < b.r + 7) : [b.x - box.x, box.x + box.w - b.x, b.y - box.y, box.y + box.h - b.y].filter((e) => e < b.r + 7).length);
        if (near && pc > 2) { const extra = near * (6 + lv * 2); k.add(extra); k.count('close', near); k.pop(b.x, b.y - 34, `Close call! +${extra}`, '#b81d5f', 20); k.sfx.note(11); }
        if (snug > 1 && pc > 2) { const extra = (snug - 1) * (8 + lv * 3); k.add(extra); k.pop(b.x, b.y + 32, `Snug fit! +${extra}`, '#4a1942', 18); }
        if (has('popping')) { // the bang throws them back, and for a moment they see stars
          const hit = bugs.filter((w) => Math.hypot(w.x - b.x, w.y - b.y) < b.r + 95); k.burst(b.x, b.y, ['#ffd23f', '#ff5fa2', '#4cc9f0', '#59d98e'], 26, 420, 6); k.sfx.thud();
          for (const w of hit) { const e = Math.hypot(w.x - b.x, w.y - b.y) || 1; w.vx = ((w.x - b.x) / e) * pace() * 1.5; w.vy = ((w.y - b.y) / e) * pace() * 1.5; w.dizzy = 1.7; }
          if (hit.length) { const extra = hit.length * (5 + lv * 2); k.add(extra); k.pop(b.x, b.y - 52, `Boom! +${extra}`, '#7a3cc9', 26); k.shake(8); }
        }
      }
      small = pc < 3 ? small + 1 : 0; if (small > 1 && lv < 3) { small = 0; k.pop(W / 2, box.y + box.h * 0.3, 'Go bigger!', '#ff3d8b', 34); }
      if (big > 2) k.pop(b.x, b.y + 28, `${big} big in a row`, '#b81d5f', 17);
      full(); k.add(pts); k.sfx.note(Math.min(12, Math.round(pc))); k.buzz(pc > 6 ? 'heavy' : 'light');
      if (pc > 5) { k.pop(b.x, b.y, pc > 13 ? `Huge! +${pts}` : `+${pts}`, '#4a1942', 20 + Math.min(pc, 20)); k.shake(pc * 0.5); }
      if (jackpot(lv) ? air <= 0 : fill >= target()) {
        st = 'clear'; t = 0; k.sfx.win(); k.buzz('success');
        if ((jackpot(lv) || lv % 3 === 0) && lives < 3 && !clean) { lives++; k.pop(W / 2, box.y + box.h / 2 + 50, '+1 life', '#ff3d8b', 24); }
        if (clean && lives < 3 && !jackpot(lv)) { lives++; k.pop(W / 2, box.y + box.h / 2 + 50, 'No pops: +1 life', '#ff3d8b', 22); }
        k.pop(W / 2, box.y + box.h / 2, jackpot(lv) ? 'Sweet!' : 'Cleared!', '#4a1942', 46);
      } else gasp();
    }
    const full = () => { fill = bubbles.reduce((s, b) => s + b.counts * (b.r / b.full) ** 2, 0); }; // sour gum shrinks, and the bar with it
    function gasp() { // out of breath before the box is full: costs a life, gives a second wind
      if (air > 0 || lives <= 0) return;
      lives--; clean = false; k.sfx.fail(); k.buzz('error'); k.shake(8);
      if (lives <= 0) { k.over({ cause: 'You ran out of breath', note: `Level ${lv}` }); return; }
      air = 4; label(); k.pop(W / 2, box.y + box.h / 2, 'Out of breath!', '#ff3d8b', 30);
    }
    return {
      reset() { lives = 3; time = t = 0; big = 0; const met = k.met(ORDER), daily = k.mode === 'daily'; tastes = k.home ? [] : menu(k.dice('flavors'), daily ? ORDER : met, !daily && met.length < 3); level(1); if (!k.playing) { [[-105, -70, 54, 0], [62, -30, 82, 3], [-70, 78, 62, 2], [118, 98, 42, 4]].forEach(([x, y, r, i]) => bubbles.push({ x: W / 2 + x, y: k.slot.y + y * (box.h / 330), r: r * (box.h / 330), c: k.look.gum[i % k.look.gum.length], squash: 0 })); } },
      // Only with nothing in the making: whoever lets go has finished the bubble. null: no life left.
      save: () => (lives > 0 && !grow ? {
        lv, lives, air, st, t: fine(t), time: fine(time), big, small, tough: +tough, clean, fill: fine(fill), box: [box.x, box.y, box.w, box.h].map(fine),
        gum: bubbles.map((b) => [fine(b.x), fine(b.y), fine(b.r), b.c, fine(b.full), fine(b.age), fine(b.counts)]), tacks: spikes.map((s) => [s.x, s.y, s.vx, s.vy].map(fine)), stars: stars.map((s) => [fine(s.x), fine(s.y)]),
        wasps: bugs.map((w) => [...[w.x, w.y, w.vx, w.vy, w.seen || 0, w.r || 0, w.lay || 0, w.dizzy || 0, w.free || 0, ...(w.stuck > 0 ? [w.stuck, w.at] : [0, 0])].map(fine), w.stuck > 0 ? bubbles.indexOf(w.on) : -1, !!w.angry]), tastes: tastes.slice(lv, lv + 40),
      } : null),
      load(d) {
        const all = (list) => list.map((v) => must(v)), color = (c) => { if (!/^#[0-9a-f]{3,6}$/i.test(c)) throw new Error('no such gum'); return c; };
        lv = Math.max(1, Math.floor(must(d.lv))); d.tastes.forEach((x, i) => { tastes[lv + i] = x.filter((q) => FLAVORS[q]); });
        lives = must(d.lives); air = must(d.air); st = d.st === 'clear' ? 'clear' : 'play'; t = must(d.t); time = must(d.time); big = must(d.big); small = must(d.small); tough = must(d.tough); clean = !!d.clean; shown = fill = must(d.fill); grow = twin = null; if (lives <= 0) throw new Error('lost already');
        bubbles = d.gum.map(([x, y, r, c, full, age, counts]) => ({ x: must(x), y: must(y), r: Math.max(1, must(r)), c: color(c), full: Math.max(1, must(full)), age: must(age), counts: must(counts), squash: 0 }));
        spikes = d.tacks.map((s) => { const [x, y, vx, vy] = all(s); return { x: must(x), y: must(y), vx: must(vx), vy: must(vy) }; }); stars = d.stars.map(([x, y]) => ({ x: must(x), y: must(y) }));
        bugs = d.wasps.map((w) => {
          const [x, y, vx, vy, seen, r, lay, dizzy, free, stuck, at, on] = all(w.slice(0, 12)); if (stuck > 0 && !bubbles[on]) throw new Error('stuck on nothing');
          return { x, y, vx, vy, seen, dizzy, free, angry: !!w[12], ...(must(r) ? { r, lay } : {}), ...(must(stuck) > 0 ? { stuck, at, on: bubbles[on] } : {}) };
        });
        [box.x, box.y, box.w, box.h] = all(d.box); this.resize(); label(); // the screen may have another shape by now
      },
      resize() { // the browser's bars come and go: everything moves along with the box
        const was = { ...box }; measure(); if (!bubbles || !was.h || (was.h === box.h && was.y === box.y)) return;
        const fx = box.w / was.w, fy = box.h / was.h; for (const o of [...bubbles, ...bugs, ...spikes, ...stars, ...(grow ? [grow] : []), ...(twin ? [twin] : [])]) { o.x = box.x + (o.x - was.x) * fx; o.y = box.y + (o.y - was.y) * fy; } bubbles.forEach(hold);
      },
      revive() { lives = Math.max(lives, 2); air = Math.max(air, 6); st = 'play'; // a second chance has to be one: one more mistake is allowed
        grow = twin = null; label(); },
      boosted(id) {
        label(); if (id === 'life') lives++; if (id === 'air') { air += 2; label(); } if (id === 'tough') tough = 1;
        if (id === 'slow') for (const w of bugs) { w.vx *= 0.88; w.vy *= 0.88; }
        if (id === 'tacks') spikes = spikes.slice(0, Math.ceil(spikes.length / 2));
      },
      down(x, y) {
        if (st !== 'play' || grow) return;
        x = clamp(x, box.x + 7, box.x + box.w - 7); y = clamp(y, box.y + 7, box.y + box.h - 7); if (wall(x, y) < 7) { const [cx, cy, R] = middle(), d = Math.hypot(x - cx, y - cy) || 1; x = cx + ((x - cx) / d) * (R - 7); y = cy + ((y - cy) / d) * (R - 7); }
        if (bubbles.some((b) => Math.hypot(b.x - x, b.y - y) < b.r + 6)) { k.sfx.tick(); return; }
        air--; label();
        const color = () => colors()[Math.floor(k.rand() * colors().length)]; grow = { x, y, r: 5, c: color() };
        if (has('twin')) { const x2 = 2 * (box.x + box.w / 2) - x; if (Math.abs(x2 - x) > 40 && !bubbles.some((b) => Math.hypot(b.x - x2, b.y - y) < b.r + 6)) twin = { x: x2, y, r: 5, c: color() }; } // the other one grows on the other side
      },
      up() { keep(); },
      jump: (n, how) => { if (Array.isArray(how)) { tastes = [...tastes]; tastes[n] = how; } level(n); },
      get info() { return { spikes, stars, lv, lives, air, bubbles, bugs, grow, twin, fill, st, box, wall, space: space(), target: target() }; },
      update(dt, state) {
        time += dt; t += dt; shown = (shown || 0) + (fill - (shown || 0)) * Math.min(1, dt * 10);
        for (const b of bubbles) b.squash = Math.max(0, b.squash - dt);
        if (state === 'over') return;
        if (st === 'play' && !k.home) { if (has('helium') && bubbles.length) float(dt); if (has('sour')) { for (const b of bubbles) { b.age += dt; b.r = b.full * Math.max(0.78, 1 - b.age * 0.017); } full(); } }
        if (has('magnet')) for (const s of spikes) { const e = grow ? Math.hypot(grow.x - s.x, grow.y - s.y) || 1 : 1, v = Math.min(24 + lv * 2.5, 74), to = grow ? [((grow.x - s.x) / e) * v, ((grow.y - s.y) / e) * v] : [0, 0], q = Math.min(1, dt * 3); s.vx += (to[0] - s.vx) * q; s.vy += (to[1] - s.vy) * q; }
        for (const s of spikes) if (s.vx || s.vy) { s.x += s.vx * dt; s.y += s.vy * dt; bounce(s, 16); for (const b of bubbles) { const e = Math.hypot(s.x - b.x, s.y - b.y) || 1, m = b.r + 13; if (e < m) { const nx = (s.x - b.x) / e, ny = (s.y - b.y) / e, v = s.vx * nx + s.vy * ny; s.x = b.x + nx * m; s.y = b.y + ny * m; if (v < 0) { s.vx -= 2 * v * nx; s.vy -= 2 * v * ny; } } } if (wall(s.x, s.y) < 4) bounce(s, 16); }
        const boss = bugs.find((w) => w.lay); if (boss && state === 'play' && st === 'play' && (boss.lay -= dt) <= 0) { boss.lay = 6; if (bugs.length < 6) { const a = k.rand() * TAU; bugs.push({ x: boss.x, y: boss.y, vx: Math.cos(a) * pace(), vy: Math.sin(a) * pace() }); k.burst(boss.x, boss.y, '#ffb400', 10); k.sfx.tick(); } }
        for (const w of bugs) {
          if (w.dizzy > 0) { w.dizzy -= dt; for (const g of [grow, twin]) if (g) { const dx = w.x - g.x, dy = w.y - g.y, e = Math.hypot(dx, dy) || 1, m = g.r + 9; if (e < m) { w.x = g.x + (dx / e) * m; w.y = g.y + (dy / e) * m; } } } // it can't sting now, but it's in the way: the bubble pushes it along
          if (w.stuck > 0) { // glued to the gum, buzzing
            w.stuck -= dt; const b = w.on; if (!bubbles.includes(b)) w.stuck = 0; w.x = b.x + Math.cos(w.at) * (b.r + 7); w.y = b.y + Math.sin(w.at) * (b.r + 7); if (wall(w.x, w.y) < 4) bounce(w, 12);
            if (w.stuck > 0) continue; w.vx = Math.cos(w.at) * pace(); w.vy = Math.sin(w.at) * pace(); w.free = 1.2;
          }
          if (w.free > 0) w.free -= dt;
          if (w.angry && grow && !(w.dizzy > 0)) { const a = Math.atan2(grow.y - w.y, grow.x - w.x), v = pace() * Math.min(0.85, 0.42 + (lv - 7) * 0.04), e = Math.min(1, dt * 2.6); w.vx += (Math.cos(a) * v - w.vx) * e; w.vy += (Math.sin(a) * v - w.vy) * e; }
          w.x += w.vx * dt; w.y += w.vy * dt; turnRound(w, w.vx, dt, 20);
          if (!w.angry && !w.r && grow && lv > 1) { const v = Math.hypot(w.vx, w.vy) || 1, a = Math.atan2(grow.y - w.y, grow.x - w.x), pull = Math.min(0.35 + lv * 0.09, 1.3) * dt; w.vx += Math.cos(a) * v * pull; w.vy += Math.sin(a) * v * pull; const q = v / (Math.hypot(w.vx, w.vy) || 1); w.vx *= q; w.vy *= q; } // curious: no corner stays safe
          bounce(w, w.r || 17); if (has('popping') && !w.angry && !(w.dizzy > 0)) { const v = Math.hypot(w.vx, w.vy) || 1, q = 1 + (pace() / v - 1) * Math.min(1, dt * 2); w.vx *= q; w.vy *= q; } // after a bang they calm down again
          for (const b of bubbles) {
            const dx = w.x - b.x, dy = w.y - b.y, d = Math.hypot(dx, dy) || 1, m = b.r + (w.r || 9);
            if (d < m) { const nx = dx / d, ny = dy / d, v = w.vx * nx + w.vy * ny; w.x = b.x + nx * m; w.y = b.y + ny * m; if (v < 0) { w.vx -= 2 * v * nx; w.vy -= 2 * v * ny; b.squash = 0.2; } if (has('sticky') && !w.r && !(w.free > 0)) { w.stuck = 2.8; w.on = b; w.at = Math.atan2(ny, nx); b.squash = 0.3; k.sfx.tick(); break; } }
          }
          if (wall(w.x, w.y) < 4) bounce(w, w.r || 17); // a bubble under the lid must not push a wasp through it
        }
        if (st === 'clear') {
          if (bubbles.length && t > 0.55) { const b = bubbles.shift(); k.burst(b.x, b.y, [b.c, '#fff'], 12, 260); k.sfx.note(8 - Math.min(8, bubbles.length)); t = 0.47; }
          if (!bubbles.length && t > 0.8) level(lv + 1);
          return;
        }
        if (!grow || state !== 'play') return;
        grow.r += (62 + grow.r * 0.55) * (has('chili') ? 1.9 : 1) * (1 + k.has('fast') * 0.2 + k.up('fast') * 0.04) * dt; if (twin) twin.r = grow.r;
        const both = twin ? [grow, twin] : [grow], hit = bugs.find((w) => !(w.stuck > 0) && !(w.dizzy > 0) && both.some((g) => Math.hypot(w.x - g.x, w.y - g.y) < g.r + (w.r ? w.r - 3 : 7))) || spikes.find((s) => both.some((g) => Math.hypot(s.x - g.x, s.y - g.y) < g.r + 9));
        if (hit && tough) { tough = 0; k.pop(grow.x, grow.y, 'Bounced!', '#b81d5f', 26); if (hit.vx !== undefined) { hit.vx *= -1; hit.vy *= -1; } keep(); return; }
        if (hit) {
          big = 0; clean = false; if (!jackpot(lv)) lives--; for (const g of both) k.burst(g.x, g.y, [g.c, '#fff'], 30, 340, 8); k.shake(13); k.freeze(0.07); k.sfx.fail(); k.buzz('error'); k.pop(grow.x, grow.y, spikes.includes(hit) ? 'Tack!' : hit.r ? 'The queen!' : 'Stung!', '#ff3d8b', 36); k.blame(hit.x, hit.y); grow = twin = null; label();
          if (lives <= 0) k.over({ cause: spikes.includes(hit) ? 'You touched a tack' : hit.r ? 'The queen got it' : hit.angry ? 'A hornet got it' : 'A wasp got it', note: `Level ${lv}` }); else if (jackpot(lv)) { if (air <= 0) { st = 'clear'; t = 0; if (lives < 3) lives++; } } else gasp();
          return;
        }
        if (both.some((g) => g.r >= wall(g.x, g.y) || bubbles.some((b) => Math.hypot(b.x - g.x, b.y - g.y) < b.r + g.r)) || (twin && Math.abs(twin.x - grow.x) < grow.r * 2)) keep();
      },
      draw(c) {
        c.fillStyle = '#fff0c9'; c.fillRect(-20, -20, W + 40, k.H + 40);
        if (!k.home) { c.fillStyle = flavor()?.box || k.look.box; c.beginPath(); if (round()) c.arc(...middle(), 0, TAU); else c.roundRect(box.x, box.y, box.w, box.h, 14); c.fill(); if (round()) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 7; c.beginPath(); c.arc(box.x + box.w / 2, box.y + box.h / 2, box.w / 2 - 12, -2.6, -1.9); c.stroke(); } }
        const gum = (b, live) => {
          const q = 1 + Math.sin(b.squash * 30 || 0) * (b.squash || 0) * 0.25, r = b.r * q + (live ? Math.sin(time * 46) * (0.4 + b.r * 0.028) : 0);
          gumBall(c, b.x, b.y, r, b.c);
          if (r < 13) return;
          let near = null, e = 1e9; for (const w of bugs) { const q2 = Math.hypot(w.x - b.x, w.y - b.y) - b.r; if (q2 < e) { e = q2; near = w; } }
          const l = near ? Math.hypot(near.x - b.x, near.y - b.y) || 1 : 1;
          gumFace(c, b.x, b.y, r, { lookX: near ? (near.x - b.x) / l : 0, lookY: near ? (near.y - b.y) / l : 0.3, fear: live ? clamp(1 - e / 110, 0, 1) : clamp(0.5 - e / 60, 0, 0.4), puff: live, blink: !live && (time + b.x * 0.07) % 3.7 < 0.13 });
        };
        for (const s of stars) { const q = 11 + Math.sin(time * 5 + s.x) * 1.5; c.fillStyle = '#ffb400'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * 0.6283, e = i % 2 ? q * 0.48 : q; c.lineTo(s.x + Math.cos(a) * e, s.y + Math.sin(a) * e); } c.closePath(); c.stroke(); c.fill(); }
        for (const s of spikes) { c.fillStyle = '#4a1942'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * 0.3927, e = i % 2 ? 6 : 13; c.lineTo(s.x + Math.cos(a) * e, s.y + Math.sin(a) * e); } c.closePath(); c.fill(); c.fillStyle = '#ff3d8b'; c.beginPath(); c.arc(s.x, s.y, 3.6, 0, TAU); c.fill(); }
        bubbles.forEach((b) => gum(b)); if (grow) gum(grow, true); if (twin) gum(twin, true);
        if (grow && has('magnet')) { c.strokeStyle = 'rgba(224,18,60,.35)'; c.lineWidth = 2; c.setLineDash([4, 7]); c.lineDashOffset = time * 40; for (const s of spikes) { c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(grow.x, grow.y); c.stroke(); } c.setLineDash([]); c.lineDashOffset = 0; }
        if (grow) {
          const close = Math.min(...bugs.map((w) => (Math.hypot(w.x - grow.x, w.y - grow.y) - grow.r - (w.r || 9)) / (Math.hypot(w.vx, w.vy) + 80))), bigR = Math.sqrt((0.05 * space()) / Math.PI / (twin ? 2 : 1));
          if (close < 0.32) { c.strokeStyle = '#e0123c'; c.lineWidth = 5 + Math.sin(time * 50) * 2; c.beginPath(); c.arc(grow.x, grow.y, grow.r + 5, 0, TAU); c.stroke(); } // a wasp is almost there
          if (lv < 4 && grow.r < bigR) { c.strokeStyle = 'rgba(74,25,66,.55)'; c.lineWidth = 2.5; c.setLineDash([5, 7]); c.beginPath(); c.arc(grow.x, grow.y, bigR, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = '#4a1942'; c.font = '14px Chango, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BIG', grow.x, grow.y - bigR - 11); }
        }
        for (const w of bugs) {
          c.save(); if (has('ghost') && !w.r) c.globalAlpha = clamp(Math.sin(time * 1.5 + w.seen) * 1.6 + 0.75, 0.1, 1); // they fade, but never quite: a shimmer stays
          if (w.dizzy > 0) for (let i = 0; i < 3; i++) { const a = time * 7 + i * 2.1; c.fillStyle = '#ffb400'; c.beginPath(); c.arc(w.x + Math.cos(a) * 15, w.y - 18 + Math.sin(a) * 5, 3, 0, TAU); c.fill(); }
          c.translate(w.x + (w.stuck > 0 ? Math.sin(time * 60) * 1.5 : 0), w.y); c.scale(lookScale(w), 1); c.rotate(Math.sin(time * 9 + w.x * 0.02) * 0.15);
          c.fillStyle = 'rgba(255,255,255,.85)'; const f = Math.sin(time * 60) * 0.5; c.beginPath(); c.ellipse(-2, -10, 5, 10, -0.5 + f, 0, TAU); c.ellipse(4, -10, 4.5, 9, 0.4 + f, 0, TAU); c.fill();
          c.fillStyle = '#4a1942'; c.beginPath(); c.moveTo(-12, -3); c.lineTo(-21, 1); c.lineTo(-12, 4); c.fill();
          if (w.r) c.scale(2.3, 2.3); if (w.angry) c.scale(1.18, 1.18); c.fillStyle = w.angry ? '#ff3b2f' : '#ffb400'; c.beginPath(); c.ellipse(0, 0, 14, 9.5, 0, 0, TAU); c.fill();
          c.fillStyle = '#4a1942'; c.fillRect(-7, -8.4, 4, 16.8); c.fillRect(0, -9.3, 4, 18.6); c.beginPath(); c.arc(11, -1, 6, 0, TAU); c.fill();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(13, -2.5, 2.2, 0, TAU); c.fill();
          if (w.r) { c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(6, -6); c.lineTo(5, -13); c.lineTo(9, -10); c.lineTo(11, -15); c.lineTo(13, -10); c.lineTo(17, -13); c.lineTo(16, -6); c.fill(); }
          c.restore();
        }
        if (k.playing) {
          const g = jackpot(lv) ? 60 : target(), y = box.y - 22; c.fillStyle = 'rgba(74,25,66,.14)'; c.beginPath(); c.roundRect(12, y, 290, 12, 6); c.fill();
          c.fillStyle = '#ff3d8b'; c.beginPath(); c.roundRect(12, y, Math.max(12, 290 * clamp(shown / g, 0, 1)), 12, 6); c.fill();
          if (lives > 3) { c.fillStyle = '#4a1942'; c.font = '14px Chango, system-ui'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(`x${lives}`, 341, y + 7); c.textAlign = 'center'; }
          for (let i = 0; i < (lives > 3 ? 1 : 3); i++) { c.fillStyle = i < lives ? '#ff3d8b' : 'rgba(74,25,66,.18)'; c.beginPath(); c.arc(326 + i * 22, y + 6, 8, 0, TAU); c.fill(); }
        }
      },
    };
  },
};
