// Cuddle Pile: cold animals run to the fire in the middle. Two of a kind cuddle up into a bigger one.
// Every night asks for certain animals. They go home, the ring shrinks, and every night has a surprise of its own.
import font from '@fontsource/grandstander/files/grandstander-latin-800-normal.woff2';
import { TAU, W, clamp, rng } from '../kit.js';
import { deck, listed } from '../deck.js';

export const R = [14, 19, 25, 32, 40, 49, 59, 70, 83], RING = 144, PULL = 950, SNOW = -1, GUEST = -2;
export const rad = (b) => (b.t === SNOW ? 17 : b.t === GUEST ? 25 : R[b.t]);
// What each night asks for and how it makes life hard.
export function night(n) {
  const steps = [[2, 3], [3, 3], [4, 2], [4, 3], [5, 2], [5, 3], [6, 1], [4, 4], [5, 3], [3, 6]];
  const later = [[5, 3], [4, 5], [6, 1], [5, 4], [3, 7], [6, 1]], [want, need] = n <= steps.length ? steps[n - 1] : later[(n - steps.length - 1) % later.length];
  // How many animals may come before the storm: as many as the wish takes when every one finds its partner, and some to spare.
  const calm = Math.ceil(((need * 2 ** want) / 2.7) * Math.max(0.8, SPARE[0] - n * SPARE[1] + (want > 5 ? 0.35 : 0)) + SPARE[2]);
  return { want, need, calm, ring: Math.max(126, RING - (n - 1) * 2), snow: n < 2 ? 0 : Math.max(8, 13 - n), ice: n < 3 ? 0 : Math.min(0.1 + n * 0.012, 0.24), patience: Math.max(1.3, 1.7 - n * 0.03) };
}
export const SPARE = [1.1, 0.02, 2];
// What a night may bring. calm: how many animals it takes, compared with a quiet night, more: how many more it asks for.
export const NIGHTS = {
  aurora: { name: 'Northern lights', icon: '🌌', line: 'Every cuddle skips a size', calm: 0.6, more: 1 },
  spin: { name: 'Whirlwind', icon: '🌀', line: 'It turns everything' },
  camp: { name: 'Second fire', icon: '🏕️', line: 'They run to the nearer one', calm: 1.5 },
  meteor: { name: 'Shooting stars', icon: '🌠', line: 'Whoever is hit grows up', calm: 0.95, more: 1 },
  roam: { name: 'Stubborn fire', icon: '🔥', line: 'It won’t stay put' },
  penguin: { name: 'A visitor', icon: '🐧', line: 'Mind the penguin. It pushes', calm: 1.1 },
  slide: { name: 'Slippery', icon: '⛸️', line: 'They slide right across' },
  embers: { name: 'Dying fire', icon: '🕯️', line: 'Every cuddle feeds it', calm: 1.05 },
  fog: { name: 'Fog', icon: '🌫️', line: 'Only the fire shows who is there', calm: 1.15 },
  gust: { name: 'Gusts', icon: '🌬️', line: 'Hold tight!' },
};
export const ORDER = Object.keys(NIGHTS); // as somebody new meets them
const NOT = [['camp', 'roam'], ['embers', 'camp'], ['fog', 'penguin'], ['slide', 'gust'], ['aurora', 'meteor'], ['fog', 'camp']];
export const fits = (a, b) => a !== b && !NOT.some((x) => x.includes(a) && x.includes(b));
// Which night brings what, anew for every round. Somebody new first meets the snow, then the ice.
export function forecast(r, met = ORDER, fresh = false) {
  const next = deck(r, ORDER, met, fits), out = [];
  for (let n = 1; n < 120; n++) out[n] = n < 2 || (fresh && n < 4) ? [] : next();
  return out;
}
const NEWS = { 2: 'Snowballs are coming. Merge next to them', 3: 'Some arrive frozen. Merge next to them' };
const KIND = [
  { c: '#ffd84a', e: 'beak', n: 'chick' }, { c: '#b9bccb', e: 'round', n: 'mouse' }, { c: '#f3a6b8', e: 'pig', n: 'piglet' },
  { c: '#ffffff', e: 'long', n: 'bunny' }, { c: '#ff9b45', e: 'point', n: 'cat' }, { c: '#c98a5a', e: 'flop', n: 'dog' },
  { c: '#6fb7a8', e: 'frog', n: 'frog' }, { c: '#f5f5f0', e: 'panda', n: 'panda' }, { c: '#8b5a3c', e: 'round', n: 'bear' },
];

export function face(c, tier, x, y, r, a = 0, blink = false) {
  const { c: col, e } = KIND[tier], ink = '#2b2440';
  c.save(); c.translate(x, y); c.rotate(a); c.scale(r / 30, r / 30);
  const dot = (px, py, q, f) => { c.fillStyle = f; c.beginPath(); c.arc(px, py, q, 0, TAU); c.fill(); };
  const oval = (px, py, w, h, t, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(px, py, w, h, t, 0, TAU); c.fill(); };
  for (const s of [-1, 1]) {
    if (e === 'round') { dot(s * 20, -20, 10, col); dot(s * 20, -20, 5.5, '#f3a6b8'); }
    if (e === 'panda') dot(s * 20, -21, 10, ink);
    if (e === 'long') { oval(s * 10, -30, 6, 15, s * 0.2, col); oval(s * 10, -30, 3, 10, s * 0.2, '#f3a6b8'); }
    if (e === 'point' || e === 'pig') { c.fillStyle = col; c.beginPath(); c.moveTo(s * 5, -26); c.lineTo(s * 23, -37); c.lineTo(s * 28, -10); c.fill(); }
    if (e === 'frog') dot(s * 14, -24, 9, col);
  }
  if (e === 'beak') { c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -28); c.quadraticCurveTo(2, -38, 8, -37); c.stroke(); }
  dot(0, 0, 30, col);
  c.globalAlpha = 0.1; c.fillStyle = ink; c.beginPath(); c.arc(0, 0, 30, 0.15, Math.PI - 0.15); c.fill(); c.globalAlpha = 1;
  { const g = c.createRadialGradient(-10, -14, 2, -10, -14, 26); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.fill(); }
  if (e === 'flop') for (const s of [-1, 1]) oval(s * 25, -8, 7, 14, s * -0.25, '#8a5733');
  for (const s of [-1, 1]) {
    if (e === 'panda') oval(s * 11, -3, 7.5, 9, s * 0.5, ink);
    const ey = e === 'frog' ? -22 : -3, ex = s * (e === 'frog' ? 14 : 11);
    if (e === 'frog') dot(ex, ey, 6, '#fff');
    if (blink) { c.strokeStyle = e === 'panda' ? '#fff' : ink; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.arc(ex, ey - 2, 4, 0.3, Math.PI - 0.3); c.stroke(); } else { dot(ex, ey, 3.6, e === 'panda' ? '#fff' : ink); dot(ex + 1.2, ey - 1.3, 1.2, e === 'panda' ? ink : '#fff'); }
    c.globalAlpha = 0.45; dot(s * 19, 7, 4.4, '#ff6f7d'); c.globalAlpha = 1;
  }
  if (e === 'beak') { c.fillStyle = '#ff8a2b'; c.beginPath(); c.moveTo(-6, 4); c.lineTo(6, 4); c.lineTo(0, 12); c.fill(); }
  else if (e === 'pig') { oval(0, 7, 8, 5.5, 0, '#e07f97'); dot(-3, 7, 1.5, ink); dot(3, 7, 1.5, ink); }
  else { c.strokeStyle = ink; c.lineWidth = 2.3; c.lineCap = 'round'; c.beginPath(); c.arc(-3.4, 6, 3.4, 0.1, Math.PI - 0.1); c.stroke(); c.beginPath(); c.arc(3.4, 6, 3.4, 0.1, Math.PI - 0.1); c.stroke(); }
  c.restore();
}

export default {
  id: 'cuddlepile', name: 'Cuddle Pile', tag: 'It’s freezing out. Bring everyone to the fire.', hint: 'Drag to aim, let go to send', sayAt: 86, // below "Storm after"
  font: { name: 'Grandstander', url: font },
  theme: { bg: '#bfe3f2', ink: '#23395b', accent: '#e8432e', accentInk: '#ffffff', edge: '#a32414', soft: 'rgba(255,255,255,.7)', r: '24px', card: 'rgba(255,255,255,.68)', good: '#1b7a2f', veil: 'rgba(191,227,242,.88)' },
  par: 3000,
  unit: 'night',
  icon: '🐻', surprises: NIGHTS,
  preview: (dice) => listed(forecast(dice('nights')), NIGHTS),
  goals: [
    { stat: 'merges', total: true, text: 'Merge {n} times', steps: [25, 100, 300, 700, 1500] },
    { stat: 'night', text: 'Reach night {n}', steps: [2, 3, 4, 5, 6, 8, 10] },
    { stat: 'aimed', total: true, text: 'Send {n} straight to a friend', steps: [10, 40, 120, 300] },
    { stat: 'chain', text: 'Get a x{n} chain', steps: [3, 4, 5, 6, 8] },
    { stat: 'home', total: true, text: 'Bring {n} friends home', steps: [2, 8, 20, 50, 100] },
    { stat: 'score', text: 'Score {n} in one round', steps: [1000, 2500, 5000, 8000, 12000] },
    { stat: 'melted', total: true, text: 'Melt {n} snowballs', steps: [3, 12, 30, 80] },
  ],
  boosts: [
    { id: "wide", icon: "🏕️", name: "More room", text: "A wider ring", max: 3 },
    { id: "wait", icon: "🧘", name: "Patience", text: "Half a second more at the edge", max: 2 },
    { id: "warm", icon: "🔥", name: "Roaring fire", text: "Warmth reaches further", max: 2 },
    { id: "tidy", icon: "🧹", name: "Tidy up", text: "Sends all chicks, mice and snowballs away now", max: 9 },
    { id: "chain", icon: "⚡", name: "Chain reaction", text: "Chains pay double", max: 2 },
    { id: "grown", icon: "🐻", name: "Bigger friends", text: "More big animals to send", max: 2, at: 2 },
    { id: "shovel", icon: "⛏️", name: "Snow shovel", text: "Half the snowballs", max: 1, at: 3 },
    { id: "still", icon: "🍃", name: "Still air", text: "Half the wind, half the gusts", max: 1, at: 5 },
    { id: "easy", icon: "🎈", name: "Small wish", text: "One animal less every night", max: 1, at: 8 },
  ],
  upgrades: [
    { id: "wide", icon: "🏕️", name: "Bigger clearing", text: "A wider ring" },
    { id: "wait", icon: "🧥", name: "Thick fur", text: "More patience at the edge" },
    { id: "warm", icon: "🪵", name: "Dry wood", text: "Warmth reaches further" },
  ],
  looks: [
    { name: 'Snowy day', at: 1, dot: '#bfe3f2', bg: '#bfe3f2', sky: ['#a9d6ec', '#e6f5fa'], floor: '#f7fcfe', ring: '#7db8d3' },
    { name: 'Cherry', at: 3, dot: '#ffc2d4', bg: '#ffd3de', sky: ['#ffb3c9', '#fff0f4'], floor: '#fffafb', ring: '#e8829f' },
    { name: 'Lagoon', at: 6, dot: '#7fe0cf', bg: '#a4e6da', sky: ['#6fd8c6', '#e0fbf5'], floor: '#f6fffd', ring: '#2fa893' },
    { name: 'Honey', at: 10, dot: '#ffd98a', bg: '#ffe3a8', sky: ['#ffd077', '#fff6e0'], floor: '#fffdf6', ring: '#d99a2b' },
    { name: 'Lilac', at: 15, dot: '#cdbbf5', bg: '#d9cbf7', sky: ['#c0abf2', '#f3eeff'], floor: '#fdfcff', ring: '#8f74d8' },
  ],
  create(k) {
    let hasty = null; // a tap that came too soon after the last one: that animal goes a moment later
    let deal, frost, sky; // today's run deals everyone the same animals, ice and weather
    const mood = Object.fromEntries(ORDER.map((x) => [x, 0])), dark = () => has('aurora') || has('meteor'), STARS = (() => { const r = rng(9); return Array.from({ length: 34 }, () => [r() * W, r() * 0.42, 0.8 + r() * 1.4]); })();
    let plan = forecast(() => 0.5, [], true), heat = 1, star = null, starT = 3, aimed = 0, tracks = [], calm = 0, close = 0, fx = 0, fy = 0, gustT = 0, blow = null, nightNo, now, got, ring, shots, nextIce = false, heldIce, homes, balls, aim, held, next, cool, time, chain, chainT, danger, flakes;
    const cx = W / 2, cy = () => (k.home ? k.slot.y : k.H * 0.53), roll = () => { const v = deal(); if (deal() < k.has('grown') * 0.2) return v < 0.6 ? 2 : 3; return v < 0.38 ? 0 : v < 0.68 ? 1 : v < 0.89 ? 2 : 3; };
    const has = (x) => (plan[nightNo] || []).includes(x), fires = () => (has('camp') && !k.home ? [[fx - 62, fy], [fx + 62, fy]] : [[fx, fy]]);
    const ball = (t, x, y, vx = 0, vy = 0) => ({ t, x, y, vx, vy, a: 0, w: 0, age: 0, squash: 0.35, out: 0, ice: false });
    const label = () => k.sub(nightNo === 1 && k.newbie ? 'Drag to aim, let go to send' : `Night ${nightNo}`);
    function tune() {
      now = night(nightNo); const n = nightNo, some = (plan[n] || []).map((x) => NIGHTS[x]); now.calm = Math.ceil(some.reduce((c, x) => c * (x.calm || 1), now.calm)); if (now.want < 6) now.need += some.reduce((m, x) => m + (x.more || 0), 0);
      now.spin = has('spin') ? Math.min(0.1 + n * 0.03, 0.55) * (n % 2 ? 1 : -1) : 0; now.roam = has('roam') ? Math.min(12 + n * 1.5, 32) : 0; now.gust = has('gust') ? Math.max(3.2, 7.5 - n * 0.2) : 0; if (has('camp')) now.ring += 24; if (has('roam')) now.ring += 6; if (has('slide')) now.patience += 0.7;
      gustT = now.gust; now.ring += k.has('wide') * 7 + k.up('wide') * 1.5; now.patience += k.has('wait') * 0.5 + k.up('wait') * 0.08;
      if (k.has('shovel')) now.snow *= 2; if (k.has('still')) now.spin /= 2; if (k.has('easy')) now.need = Math.max(1, now.need - 1);
    }
    function storm() { // too many animals for the wish: snow comes down on everyone
      const n = Math.min(4 + Math.floor(nightNo / 2), 9); calm = Math.ceil(now.calm * 0.45);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + sky(); balls.push(ball(SNOW, Math.cos(a) * (ring - 4), Math.sin(a) * (ring - 4), -Math.cos(a) * 200, -Math.sin(a) * 200)); }
      k.pop(cx, cy() - 40, 'Snowstorm!', '#23395b', 40); k.shake(12); k.sfx.fail(); k.buzz('error'); k.count('storms');
    }
    function begin(n) {
      nightNo = n; hasty = null; tune(); visit(); heat = 1; star = null; starT = 3; got = 0; calm = now.calm; k.peak('night', n); label();
      const [a, b] = (plan[n] || []).map((x) => NIGHTS[x]); if (a) k.meet(...plan[n]); k.tone(dark() ? '#ffffff' : '');
      if (n > 1) k.stage(b || !a ? `Night ${n}` : a.name, b ? `${a.name} + ${b.name}` : a ? `Night ${n}. ${a.line}` : NEWS[n] || 'Colder and smaller', n % 2 === 0);
    }
    function visit() { // the penguin comes for one night
      for (const b of balls) if (b.t === GUEST) b.gone = true; if (has('penguin') && k.playing) balls.push({ ...ball(GUEST, 0, ring + 30), age: 9, to: null });
    }
    function walk(b, h) { // it goes where it likes, and everybody else makes way
      if (!b.to || Math.hypot(b.to[0] - b.x, b.to[1] - b.y) < 8) { const a = sky() * TAU, r = 30 + sky() * (ring - 78); b.to = [Math.cos(a) * r, Math.sin(a) * r]; }
      const d = Math.hypot(b.to[0] - b.x, b.to[1] - b.y) || 1, v = 52; b.vx = ((b.to[0] - b.x) / d) * v; b.vy = ((b.to[1] - b.y) / d) * v; b.x += b.vx * h; b.y += b.vy * h; b.a = Math.sin(time * 7) * 0.14;
    }
    function wish(dt) { // a shooting star picks somebody small, and that one grows up at once
      if (star) { if ((star.t += dt) < 0.55) return; const b = star.to; if (balls.includes(b)) { balls = balls.filter((x) => x !== b); k.burst(cx + b.x, cy() + b.y, ['#ffd84a', '#fff', '#8fd8ff'], 22, 260, 6); k.sfx.note(9); k.buzz('medium'); if (b.t + 1 === now.want) goHome(b); else balls.push({ ...b, t: b.t + 1, squash: 0.4, ice: false }); } star = null; return; }
      if ((starT -= dt) > 0) return; starT = 4.2; const some = balls.filter((b) => b.t >= 0 && b.t < now.want && b.age > 1); if (!some.length) return;
      star = { to: some[Math.floor(sky() * some.length)], t: 0 }; k.sfx.whoosh();
    }
    const fine = (v) => Math.round(v * 1000) / 1000;
    const point = (x, y) => { aim = Math.atan2(y - cy(), x - cx); };
    return {
      reset() {
        deal = k.dice('animals'); frost = k.dice('ice'); sky = k.dice('weather');
        balls = []; aim = -Math.PI / 2; held = 0; next = roll(); cool = 0; time = 0; shots = 0; hasty = null; heldIce = nextIce = false; homes = []; ring = RING; tracks = []; aimed = 0; fx = fy = 0; blow = null; { const met = k.met(ORDER), daily = k.mode === 'daily'; plan = k.home ? [] : forecast(k.dice('nights'), daily ? ORDER : met, !daily && met.length < 3); } nightNo = 1; k.tone(); for (const x of ORDER) mood[x] = 0; tune(); got = 0; calm = now.calm; chain = 0; chainT = 0; danger = 0;
        flakes = Array.from({ length: 46 }, () => ({ x: Math.random() * W, y: Math.random() * 900, r: 1 + Math.random() * 2.6 }));
        if (!k.playing) [[4, 0, 6], [2, -62, 18], [3, 58, -34], [1, -30, -52], [0, 42, 42], [5, -52, 88]].forEach(([t, x, y]) => balls.push(ball(t, x, y)));
        else begin(1);
      },
      // Exactly this moment: also how long somebody has been out in the cold, how fast everyone is, and how much fire is left. Otherwise leaving would be a way out.
      save: () => ({ b: balls.filter((b) => !b.gone).map((b) => [b.t, fine(b.x), fine(b.y), b.ice, fine(b.vx), fine(b.vy), fine(b.a), fine(b.age), fine(b.out), !!b.sent]), held, next, heldIce, nextIce, nightNo, got, shots, calm,
        aim: fine(aim), heat: fine(heat), ring: fine(ring), gustT: fine(gustT), starT: star ? 0 : fine(starT), time: fine(time), fire: [fine(fx), fine(fy)], cool: Math.max(0, fine(cool)), chain, chainT: Math.max(0, fine(chainT)), aimed, tracks: tracks.map(fine), plan: plan.slice(nightNo, nightNo + 40) }),
      load(d) { // versions before 2.1 kept less: what is missing starts afresh
        const n = (v, otherwise) => { if (v === undefined && otherwise !== undefined) return otherwise; if (!Number.isFinite(v)) throw new Error('not a number'); return v; }, animal = (t) => { if (!KIND[t]) throw new Error('no such animal'); return t; };
        balls = d.b.map(([t, x, y, ice, vx, vy, turn, age, out, sent]) => ({ ...ball(t === SNOW || t === GUEST ? t : animal(t), n(x), n(y), n(vx, 0), n(vy, 0)), ice: !!ice, a: n(turn, 0), age: n(age, 0), out: n(out, 0), ...(sent ? { sent } : {}) }));
        held = animal(d.held); next = animal(d.next); heldIce = !!d.heldIce; nextIce = !!d.nextIce; nightNo = Math.max(1, Math.floor(n(d.nightNo))); got = n(d.got); shots = n(d.shots); star = null;
        if (Array.isArray(d.plan)) d.plan.forEach((x, i) => { plan[nightNo + i] = [].concat(x).filter((q) => NIGHTS[q]); });
        tune(); calm = d.calm > 0 ? n(d.calm) : now.calm; heat = clamp(n(d.heat, 1), 0, 1); ring = n(d.ring, now.ring); gustT = n(d.gustT, now.gust); starT = n(d.starT, 3); time = n(d.time, 0); [fx, fy] = (d.fire || [0, 0]).map((v) => n(v)); cool = n(d.cool, 0); chain = n(d.chain, 0); chainT = n(d.chainT, 0); aimed = n(d.aimed, 0); tracks = (d.tracks || []).map((v) => n(v)); aim = n(d.aim, aim);
        label(); k.tone(dark() ? '#ffffff' : '');
      },
      boosted(id) {
        tune();
        if (id === 'tidy') balls = balls.filter((b) => { if (b.t > 1 || b.t === GUEST) return true; k.burst(cx + b.x, cy() + b.y, '#fff', 6); return false; });
      },
      revive() { balls.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)); for (const b of balls.splice(Math.ceil(balls.length * 0.45))) k.burst(cx + b.x, cy() + b.y, b.t < 0 ? '#fff' : KIND[b.t].c, 8); danger = 0; hasty = null; },
      down: point, move: point,
      up(x, y, cancelled) {
        if (cancelled) { hasty = null; return; }
        if (cool > 0) { hasty = aim; return; }
        const d = ring + 14, vx = -Math.cos(aim) * 420, vy = -Math.sin(aim) * 420;
        balls.push({ ...ball(held, Math.cos(aim) * d, Math.sin(aim) * d, vx, vy), ice: heldIce, sent: true });
        held = next; next = roll(); cool = 0.38; shots++; calm--;
        const worn = tracks.filter((a) => Math.abs(Math.atan2(Math.sin(a - aim), Math.cos(a - aim))) < 0.42).length; // the same way in, over and over, brings the snow down
        if (worn >= 2) { balls.push(ball(SNOW, Math.cos(aim + 0.24) * d, Math.sin(aim + 0.24) * d, vx * 0.8, vy * 0.8)); if (worn === 2) k.say('Loose snow! Try another side', dark() ? '#ffb3a6' : '#c22f1c', 18); k.count('drifts'); }
        tracks.push(aim); if (tracks.length > 5) tracks.shift(); if (calm <= 0) storm(); else if (calm === 3) k.pop(cx, Math.max(cy() - ring - 34, k.top + 86), 'A storm is coming', dark() ? '#ffb3a6' : '#e8432e', 20); heldIce = nextIce; nextIce = frost() < now.ice;
        if (now.snow && shots % now.snow === 0) { const a = sky() * TAU; balls.push(ball(SNOW, Math.cos(a) * d, Math.sin(a) * d, -Math.cos(a) * 300, -Math.sin(a) * 300)); } k.sfx.whoosh(); k.buzz('light'); if (shots === 6) k.sub(`Night ${nightNo}`);
      },
      shoot(angle) { aim = angle; this.up(0, 0); },
      jump: (n, how) => { if (Array.isArray(how)) { plan = [...plan]; plan[n] = how; } begin(n); ring = now.ring; },
      get balls() { return balls; }, get ready() { return cool <= 0; }, get held() { return held; }, get info() { return { nightNo, now, got, calm, heat, star, fires: fires() }; },
      update(dt, state) {
        for (const x of ORDER) mood[x] += ((has(x) && !k.home ? 1 : 0) - mood[x]) * Math.min(1, dt * 5);
        time += dt; cool -= dt; chainT -= dt; if (chainT <= 0) chain = 0;
        for (const f of flakes) { f.y += (20 + f.r * 14) * dt; f.x += Math.sin(time + f.r * 9) * 8 * dt; if (f.y > k.H) f.y = -5; }
        for (const h of homes) h.t += dt; homes = homes.filter((h) => h.t < 1);
        if (state === 'over') return;
        if (hasty !== null && cool <= 0 && state === 'play') { const was = aim; aim = hasty; hasty = null; this.up(0, 0); aim = was; }
        if (has('embers') && state === 'play') heat = Math.max(0, heat - dt / 14); else heat += (1 - heat) * Math.min(1, dt * 2);
        ring += (now.ring * (0.86 + 0.14 * heat) - ring) * Math.min(1, dt * 1.5); if (has('meteor') && state === 'play') wish(dt);
        if (now.spin) { const cs = Math.cos(now.spin * dt), sn = Math.sin(now.spin * dt); for (const b of balls) { [b.x, b.y] = [b.x * cs - b.y * sn, b.x * sn + b.y * cs]; [b.vx, b.vy] = [b.vx * cs - b.vy * sn, b.vx * sn + b.vy * cs]; } }
        const wx = now.roam * Math.cos(time * 0.55), wy = now.roam * Math.sin(time * 0.8); fx += (wx - fx) * Math.min(1, dt); fy += (wy - fy) * Math.min(1, dt);
        if (now.gust && state === 'play') {
          gustT -= dt; if (gustT < 0.9 && !blow) { const a = sky() * TAU; blow = { x: Math.cos(a), y: Math.sin(a), t: 0 }; k.sfx.whoosh(); }
          if (gustT <= 0) { gustT = now.gust; const f = k.has('still') ? 105 : 210; for (const b of balls) { b.vx += blow.x * f; b.vy += blow.y * f; } k.shake(7); k.buzz('medium'); }
        }
        if (blow && (blow.t += dt) > 1.3) blow = null;
        const steps = Math.max(1, Math.round(dt * 240)), warm = fires(), drag = has('slide') ? 0.55 : 1.6, force = PULL * (0.45 + 0.55 * heat); // equally fine steps on a slow phone and a fast one, or the ranking wouldn't be fair
        for (let s = 0; s < steps; s++) {
          const h = dt / steps;
          for (const b of balls) {
            if (b.t === GUEST) { walk(b, h); continue; }
            const [ox, oy] = warm.length > 1 && Math.hypot(b.x - warm[1][0], b.y - warm[1][1]) < Math.hypot(b.x - warm[0][0], b.y - warm[0][1]) ? warm[1] : warm[0], gx = b.x - ox, gy = b.y - oy, d = Math.hypot(gx, gy) || 1, pull = force * Math.min(1, d / 40);
            b.vx -= (gx / d) * pull * h; b.vy -= (gy / d) * pull * h; b.vx *= 1 - drag * h; b.vy *= 1 - drag * h;
            b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; b.w *= 1 - 2 * h;
          }
          for (let it = 0; it < 3; it++) for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
            const a = balls[i], b = balls[j]; if (a.gone || b.gone) continue;
            const dx = b.x - a.x, dy = b.y - a.y, m = rad(a) + rad(b), q = dx * dx + dy * dy; if (q >= m * m) continue;
            if (a.t === b.t && a.t !== SNOW && !a.ice && !b.ice) { a.gone = b.gone = true; merge(a, b); continue; }
            const d = Math.sqrt(q) || 0.01, nx = dx / d, ny = dy / d, ma = rad(a) ** 2 * (a.t === GUEST ? 30 : 1), mb = rad(b) ** 2 * (b.t === GUEST ? 30 : 1), over = (m - d) * 0.5, fa = mb / (ma + mb), fb = 1 - fa;
            a.x -= nx * over * fa; a.y -= ny * over * fa; b.x += nx * over * fb; b.y += ny * over * fb;
            const hit = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; // closing speed: take it out, with a little bounce
            if (hit < 0) { const j = hit * (hit < -120 ? 1.15 : 1); a.vx += nx * j * fa; a.vy += ny * j * fa; b.vx -= nx * j * fb; b.vy -= ny * j * fb; }
            const slip = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx; a.w += (slip / rad(a)) * 0.02; b.w += (slip / rad(b)) * 0.02;
          }
          balls = balls.filter((b) => !b.gone);
          for (const b of balls) { const v = Math.hypot(b.vx, b.vy); if (v > 700) { b.vx *= 700 / v; b.vy *= 700 / v; } }
        }
        close -= dt; danger = 0;
        for (const b of balls) {
          b.age += dt; if (b.sent && b.age > 1) { b.sent = false; aimed = 0; } b.squash = Math.max(0, b.squash - dt * 1.6);
          b.out = b.age > 1 && b.t !== GUEST && Math.hypot(b.x, b.y) + rad(b) > ring + 3 ? b.out + dt : 0; danger = Math.max(danger, b.out);
        }
        if (danger > 0.35 && close <= 0 && state === 'play') { close = 3; const b = balls.find((q) => q.out === danger); if (b) { k.pop(cx + b.x, Math.max(cy() + b.y - rad(b) - 20, k.top + 86), 'Too cold out here!', '#e8432e', 20); k.buzz('medium'); k.sfx.tick(); } }
        if (danger > now.patience && state === 'play') { const b = balls.find((q) => q.out === danger); if (b) k.blame(cx + b.x, cy() + b.y); }
        if (danger > now.patience && state === 'play') { k.sfx.fail(); k.shake(12); k.buzz('error'); k.over({ cause: 'Somebody froze outside the ring', note: `Night ${nightNo}` }); }
      },
      draw(c) {
        const y0 = cy(), bg = c.createLinearGradient(0, 0, 0, k.H); bg.addColorStop(0, k.look.sky[0]); bg.addColorStop(1, k.look.sky[1]);
        c.fillStyle = bg; c.fillRect(-20, -20, W + 40, k.H + 40);
        if (mood.aurora > 0.02 || mood.meteor > 0.02) { const deep = c.createLinearGradient(0, 0, 0, k.H), m = Math.max(mood.aurora, mood.meteor); deep.addColorStop(0, 'rgba(24,30,88,.86)'); deep.addColorStop(0.55, 'rgba(64,84,160,.5)'); deep.addColorStop(1, 'rgba(120,150,210,.2)'); c.globalAlpha = m; c.fillStyle = deep; c.fillRect(-20, -20, W + 40, k.H + 40); c.fillStyle = '#fff'; for (const [x, y, r] of STARS) { c.globalAlpha = m * (0.45 + 0.5 * Math.sin(time * 2 + x)); c.beginPath(); c.arc(x, y * k.H, r, 0, TAU); c.fill(); } c.globalAlpha = 1; }
        if (mood.aurora > 0.02) for (const [j, col] of [[0, '80,255,170'], [1, '120,190,255'], [2, '220,130,255']]) { const g = c.createLinearGradient(0, k.top + 40 + j * 34, 0, k.top + 270 + j * 40); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.45, `rgba(${col},${0.5 * mood.aurora})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); const top = (x) => k.top + 40 + j * 34 + Math.sin(x * 0.016 + time * 0.7 + j * 2) * 24; c.moveTo(-20, top(-20)); for (let x = -20; x <= W + 24; x += 22) c.lineTo(x, top(x)); for (let x = W + 24; x >= -24; x -= 22) c.lineTo(x, top(x) + 190); c.fill(); }
        c.save(); if (k.home) { const z = Math.min(1, k.slot.h / 340); c.translate(cx, y0); c.scale(z, z); c.translate(-cx, -y0); }
        c.fillStyle = k.look.floor; c.beginPath(); c.arc(cx, y0, ring, 0, TAU); c.fill();
        for (const a of tracks) { const n = tracks.filter((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.42).length; c.fillStyle = n > 1 ? '#fff' : 'rgba(255,255,255,.7)'; c.strokeStyle = n > 1 ? '#e8432e' : '#b8d8e8'; c.lineWidth = 2; c.beginPath(); c.arc(cx + Math.cos(a) * ring, y0 + Math.sin(a) * ring, 5 + n * 3, 0, TAU); c.fill(); c.stroke(); }
        if (mood.slide > 0.02) { c.fillStyle = `rgba(170,215,245,${0.6 * mood.slide})`; c.beginPath(); c.arc(cx, y0, ring, 0, TAU); c.fill(); c.strokeStyle = `rgba(255,255,255,${0.9 * mood.slide})`; c.lineWidth = 2.5; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 30 + ((i * 47) % 90), x = cx + Math.cos(a) * r, y = y0 + Math.sin(a) * r; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 9, x + 34, y - 5); c.stroke(); } }
        for (const [ox, oy] of fires()) {
          const z = 0.45 + 0.55 * heat, wide = (fires().length > 1 ? 108 : 150) * (0.55 + 0.45 * heat), flick = Math.sin(time * 9 + ox) * 5 + Math.sin(time * 23) * 3, glow = c.createRadialGradient(cx + ox, y0 + oy, 8, cx + ox, y0 + oy, wide + flick);
          glow.addColorStop(0, `rgba(255,150,50,${0.25 + 0.5 * heat})`); glow.addColorStop(0.5, `rgba(255,190,90,${0.28 * heat})`); glow.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = glow; c.beginPath(); c.arc(cx, y0, ring, 0, TAU); c.fill();
          c.save(); c.translate(cx + ox, y0 + oy + 8); c.scale(z, z); c.translate(0, -8); c.fillStyle = '#ff7a2f'; c.beginPath(); c.moveTo(-13, 10); c.quadraticCurveTo(-13, -8, flick / 3, -24); c.quadraticCurveTo(15, -6, 13, 10); c.fill(); c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(0, 6, 7, 0, TAU); c.fill(); c.restore();
        }
        c.lineWidth = 5; c.strokeStyle = danger > 0.25 ? `rgba(232,67,46,${0.5 + Math.sin(time * 16) * 0.5})` : k.look.ring; c.setLineDash([3, 11]); c.lineCap = 'round'; c.beginPath(); c.arc(cx, y0, ring, 0, TAU); c.stroke(); c.setLineDash([]);
        if (blow) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.lineCap = 'round'; for (let i = -3; i < 4; i++) { const q = blow.t * 260 - 190 + (i % 2) * 40, x = cx + blow.x * q - blow.y * i * 44, y = y0 + blow.y * q + blow.x * i * 44; c.beginPath(); c.moveTo(x, y); c.lineTo(x + blow.x * 60, y + blow.y * 60); c.stroke(); } }
        for (const b of balls) {
          const x = cx + b.x, y = y0 + b.y, r = rad(b) * (1 + Math.sin(b.squash * 18) * b.squash * 0.5);
          if (b.t === GUEST) { penguin(c, x, y, b.a); continue; }
          if (b.t === SNOW) { c.fillStyle = '#c3dcec'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 2, y - 2.5, r * 0.82, 0, TAU); c.fill(); continue; }
          face(c, b.t, x, y, r, k.home ? Math.sin(b.a) * 0.25 : b.a, (time + b.x) % 4 < 0.14 || b.out > 0.2 || b.ice);
          if (b.ice) ice(c, x, y, r);
        }
        if (mood.fog > 0.02) { const far = ring + 78, at = (r) => (r - 34) / (far - 34), g = c.createRadialGradient(cx + fx, y0 + fy, 34, cx + fx, y0 + fy, far), white = `rgba(238,246,250,${0.95 * mood.fog})`; g.addColorStop(0, 'rgba(238,246,250,0)'); g.addColorStop(at(112), white); g.addColorStop(at(ring + 14), white); g.addColorStop(1, 'rgba(238,246,250,0)'); c.fillStyle = g; c.fillRect(-20, y0 - far - 40, W + 40, far * 2 + 80); }
        if (star) { const b = star.to, u = clamp(star.t / 0.55, 0, 1), tx = cx + b.x, ty = y0 + b.y, x = tx + (1 - u) * 230, y = ty - (1 - u) * 340; c.strokeStyle = 'rgba(255,240,170,.85)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 46, y - 68); c.lineTo(x, y); c.stroke(); c.fillStyle = '#ffd84a'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * 0.6283 + time * 6, e = i % 2 ? 6 : 13; c.lineTo(x + Math.cos(a) * e, y + Math.sin(a) * e); } c.closePath(); c.fill(); c.stroke(); }
        for (const h of homes) { c.globalAlpha = 1 - h.t; face(c, h.k, h.x + (W / 2 - h.x) * h.t, h.y + (k.top + 24 - h.y) * h.t * h.t, R[h.k] * (1 - h.t * 0.6), 0, true); c.globalAlpha = 1; }
        c.restore();
        c.fillStyle = '#fff'; for (const f of flakes) { c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.fill(); } // behind the words, or they can't be read
        if (k.playing) {
          const d = ring + 14, x = cx + Math.cos(aim) * d, y = y0 + Math.sin(aim) * d;
          c.strokeStyle = 'rgba(35,57,91,.28)'; c.lineWidth = 3; c.setLineDash([2, 10]); c.beginPath(); c.moveTo(x, y); c.lineTo(cx, y0); c.stroke(); c.setLineDash([]);
          { // where it will touch down, and whether that is a friend
            const ux = -Math.cos(aim), uy = -Math.sin(aim), px = Math.cos(aim) * d, py = Math.sin(aim) * d; let at = d, hit = null;
            for (const b of balls) { const bx = b.x - px, by = b.y - py, along = bx * ux + by * uy, off = Math.abs(bx * uy - by * ux), m = rad(b) + R[held]; if (along > 0 && off < m) { const q = along - Math.sqrt(m * m - off * off); if (q < at) { at = q; hit = b; } } }
            const friend = hit && hit.t === held && !hit.ice && !heldIce; c.globalAlpha = 0.35; face(c, held, cx + px + ux * at, y0 + py + uy * at, R[held]); c.globalAlpha = 1;
            if (friend) { c.strokeStyle = '#1b7a2f'; c.lineWidth = 4; c.beginPath(); c.arc(cx + hit.x, y0 + hit.y, rad(hit) + 4 + Math.sin(time * 9) * 1.5, 0, TAU); c.stroke(); }
          }
          face(c, held, clamp(x, R[held] + 3, W - R[held] - 3), y, R[held] * clamp(1 - cool * 1.5, 0.3, 1), Math.sin(time * 20) * 0.05); if (heldIce) ice(c, clamp(x, R[held] + 3, W - R[held] - 3), y, R[held] * clamp(1 - cool * 1.5, 0.3, 1));
          // The wish, in words and pictures, and how much calm is left.
          const ink = dark() ? '#ffffff' : '#23395b'; c.textAlign = 'left'; c.fillStyle = ink; c.font = '17px Grandstander, system-ui'; c.fillText(`Make ${now.need - got}`, 14, k.top + 18);
          face(c, now.want, 92, k.top + 17, 15);
          c.fillStyle = calm < 4 && Math.sin(time * 10) > 0 ? '#e8432e' : ink; c.fillText(`Storm after ${calm}`, 14, k.top + 50);
          const top = Math.min(R.length - 1, Math.max(now.want, 4)); // who becomes whom, up to the wish
          for (let i = 0; i <= top; i++) { const q = W / 2 + (i - top / 2) * 36; c.globalAlpha = i === now.want ? 1 : 0.6; face(c, i, q, Math.min(k.H - 30, cy() + ring + 98), 11); c.globalAlpha = 1; if (i < top) { c.fillStyle = 'rgba(35,57,91,.55)'; c.beginPath(); c.arc(q + 18, Math.min(k.H - 30, cy() + ring + 98), 2, 0, TAU); c.fill(); } }
          c.fillStyle = ink; c.font = '16px Grandstander, system-ui'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText('next', W - 52, k.top + 22); face(c, next, W - 28, k.top + 22, 14); if (nextIce) ice(c, W - 28, k.top + 22, 14);
        }
      },
    };
    function penguin(c, x, y, a) {
      c.save(); c.translate(x, y); c.rotate(a); const oval = (px, py, w, h, col, t = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(px, py, w, h, t, 0, TAU); c.fill(); };
      oval(-9, 24, 8, 4, '#ff9b2f'); oval(9, 24, 8, 4, '#ff9b2f'); for (const s of [-1, 1]) oval(s * 21, 3, 5.5, 13, '#1e2a44', s * -0.35); oval(0, 0, 21, 25, '#1e2a44'); oval(0, 6, 14.5, 17, '#fff'); for (const s of [-1, 1]) { oval(s * 6.5, -9, 7, 7.5, '#fff'); oval(s * 6 + 1, -9, 2.7, 3.2, '#1e2a44'); oval(s * 11, -1.5, 3, 2, 'rgba(255,111,125,.55)'); }
      c.fillStyle = '#ff9b2f'; c.beginPath(); c.moveTo(-5.5, -4.5); c.lineTo(5.5, -4.5); c.lineTo(0, 2.5); c.fill(); c.fillStyle = '#e8432e'; c.beginPath(); c.roundRect(-15, 6.5, 30, 6, 3); c.fill(); c.beginPath(); c.roundRect(4, 9, 6.5, 13, 3); c.fill(); c.restore();
    }
    function ice(c, x, y, r) { c.fillStyle = 'rgba(150,215,255,.5)'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + Math.cos(i * 1.047 + 0.3) * r * 1.16, y + Math.sin(i * 1.047 + 0.3) * r * 1.16); c.closePath(); c.fill(); c.stroke(); }
    function goHome({ x, y }) {
      const t = now.want; got++; homes.push({ k: t, x: cx + x, y: cy() + y, t: 0 }); k.count('home'); k.add(t * 10); k.pop(cx + x, cy() + y, 'Going home!', '#1b7a2f', 24); k.sfx.note(10);
      if (got < now.need) return;
      const early = calm * nightNo * 6; if (early > 0) k.pop(cx, cy() + 70, `${calm} to spare! +${early}`, '#1b7a2f', 22);
      k.add(nightNo * 40 + Math.max(0, early)); k.burst(cx, cy(), ['#ffd84a', '#e8432e', '#fff'], 40, 380, 8);
      for (const o of balls) if (!o.gone && (o.t === 0 || o.t === SNOW)) { o.gone = true; k.burst(cx + o.x, cy() + o.y, o.t ? '#fff' : KIND[0].c, 5); } // the smallest ones leave with them
      begin(nightNo + 1);
    }
    function merge(a, b) {
      const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, t = has('aurora') ? Math.min(a.t + 2, Math.max(now.want, a.t + 1), R.length) : a.t + 1; heat = Math.min(1, heat + 0.3); chain++; chainT = 0.9; k.count('merges'); k.peak('chain', chain);
      if ((a.sent && a.age < 1) || (b.sent && b.age < 1)) { aimed++; const extra = a.t * 4 + Math.min(aimed, 8) * 6; k.add(extra); k.count('aimed'); if (aimed > 1) k.pop(cx + x, cy() + y + 26, `Good aim x${aimed} +${extra}`, '#1b7a2f', 18); }
      const pts = ((t * (t + 1)) / 2) * (1 + (chain - 1) * (1 + k.has('chain'))); k.add(pts);
      for (const o of balls) { // warmth spreads: ice cracks, snowballs melt
        if (o.gone || Math.hypot(o.x - x, o.y - y) > rad(o) + R[a.t] * 1.6 + 26 + k.has('warm') * 30 + k.up('warm') * 5) continue;
        if (o.ice) { o.ice = false; o.squash = 0.35; k.burst(cx + o.x, cy() + o.y, ['#d4f1ff', '#fff'], 10, 160); }
        if (o.t === SNOW) { o.gone = true; k.add(5); k.count('melted'); k.burst(cx + o.x, cy() + o.y, ['#fff', '#c3dcec'], 14, 190); }
      }
      if (t === now.want && got < now.need && k.playing) goHome({ t, x, y });
      else if (t < R.length) balls.push({ ...ball(t, x, y, (a.vx + b.vx) / 2, (a.vy + b.vy) / 2), age: Math.min(a.age, b.age) });
      else { k.pop(cx, cy() - 60, 'Group hug!', '#e8432e', 46); k.add(200); k.sfx.win(); }
      for (const o of balls) { const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1; if (d < 90) { o.vx += (dx / d) * 50; o.vy += (dy / d) * 50; } }
      k.sfx.note(t + chain - 1); k.buzz(t > 4 ? 'heavy' : 'medium'); if (t > 4) k.shake(t * 1.6);
      k.burst(cx + x, cy() + y, [KIND[a.t].c, '#fff'], 8 + t * 3, 160 + t * 20, 4 + t * 0.5);
      if (chain > 1) k.pop(cx + x, cy() + y - 20, `x${chain}`, '#e8432e', 24 + chain * 5);
    }
  },
};
