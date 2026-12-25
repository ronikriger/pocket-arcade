// Cuddle Pile: cold animals run to the fire in the middle. Two of a kind cuddle up into a bigger one.
// Every night asks for certain animals. They go home, the ring shrinks, and the weather gets worse.
import font from '@fontsource/grandstander/files/grandstander-latin-800-normal.woff2';
import { TAU, W, clamp } from '../kit.js';

export const R = [14, 19, 25, 32, 40, 49, 59, 70, 83], RING = 144, PULL = 950, SNOW = -1;
export const rad = (b) => (b.t === SNOW ? 17 : R[b.t]);
// What each night asks for and how it makes life hard.
export function night(n) {
  const steps = [[2, 3], [3, 3], [4, 2], [4, 3], [5, 2], [5, 3], [6, 1], [4, 4], [5, 3], [3, 6]];
  const later = [[5, 3], [4, 5], [6, 1], [5, 4], [3, 7], [6, 1]], [want, need] = n <= steps.length ? steps[n - 1] : later[(n - steps.length - 1) % later.length];
  // How many animals may come before the storm: as many as the wish takes when every one finds its partner, and some to spare.
  const calm = Math.ceil(((need * 2 ** want) / 2.7) * Math.max(0.8, SPARE[0] - n * SPARE[1] + (want > 5 ? 0.35 : 0)) + SPARE[2]);
  return { want, need, calm, ring: Math.max(126, RING - (n - 1) * 2), snow: n < 2 ? 0 : Math.max(8, 13 - n), ice: n < 3 ? 0 : Math.min(0.1 + n * 0.012, 0.24), spin: n < 4 ? 0 : Math.min(0.1 + n * 0.03, 0.55) * (n % 2 ? 1 : -1), roam: n >= 6 && n % 2 === 0 ? Math.min(16 + n * 2, 44) : 0, gust: n >= 7 && n % 2 === 1 ? Math.max(3.2, 7.5 - n * 0.2) : 0, patience: Math.max(1.3, 1.7 - n * 0.03) };
}
export const SPARE = [1.1, 0.02, 2];
const NEWS = { 2: 'Snowballs are coming. Merge next to them', 3: 'Some arrive frozen. Merge next to them', 4: 'The wind turns everything', 6: 'The fire won’t stay put', 7: 'Hold tight: gusts!' };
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
    { name: 'Snowy day', at: 1, dot: '#bfe3f2', sky: ['#a9d6ec', '#e6f5fa'], floor: '#f7fcfe', ring: '#7db8d3' },
    { name: 'Cherry', at: 3, dot: '#ffc2d4', sky: ['#ffb3c9', '#fff0f4'], floor: '#fffafb', ring: '#e8829f' },
    { name: 'Lagoon', at: 6, dot: '#7fe0cf', sky: ['#6fd8c6', '#e0fbf5'], floor: '#f6fffd', ring: '#2fa893' },
    { name: 'Honey', at: 10, dot: '#ffd98a', sky: ['#ffd077', '#fff6e0'], floor: '#fffdf6', ring: '#d99a2b' },
    { name: 'Lilac', at: 15, dot: '#cdbbf5', sky: ['#c0abf2', '#f3eeff'], floor: '#fdfcff', ring: '#8f74d8' },
  ],
  create(k) {
    let hasty = null; // a tap that came too soon after the last one: that animal goes a moment later
    let deal, frost, sky; // today's run deals everyone the same animals, ice and weather
    let aimed = 0, tracks = [], calm = 0, close = 0, fx = 0, fy = 0, gustT = 0, blow = null, nightNo, now, got, ring, shots, nextIce = false, heldIce, homes, balls, aim, held, next, cool, time, chain, chainT, danger, flakes;
    const cx = W / 2, cy = () => (k.home ? k.slot.y : k.H * 0.53), roll = () => { const v = deal(); if (deal() < k.has('grown') * 0.2) return v < 0.6 ? 2 : 3; return v < 0.38 ? 0 : v < 0.68 ? 1 : v < 0.89 ? 2 : 3; };
    const ball = (t, x, y, vx = 0, vy = 0) => ({ t, x, y, vx, vy, a: 0, w: 0, age: 0, squash: 0.35, out: 0, ice: false });
    const label = () => k.sub(nightNo === 1 && k.newbie ? 'Drag to aim, let go to send' : `Night ${nightNo}`);
    function tune() {
      now = night(nightNo); gustT = now.gust; now.ring += k.has('wide') * 7 + k.up('wide') * 1.5; now.patience += k.has('wait') * 0.5 + k.up('wait') * 0.08;
      if (k.has('shovel')) now.snow *= 2; if (k.has('still')) now.spin /= 2; if (k.has('easy')) now.need = Math.max(1, now.need - 1);
    }
    function storm() { // too many animals for the wish: snow comes down on everyone
      const n = Math.min(4 + Math.floor(nightNo / 2), 9); calm = Math.ceil(now.calm * 0.45);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + sky(); balls.push(ball(SNOW, Math.cos(a) * (ring - 4), Math.sin(a) * (ring - 4), -Math.cos(a) * 200, -Math.sin(a) * 200)); }
      k.pop(cx, cy() - 40, 'Snowstorm!', '#23395b', 40); k.shake(12); k.sfx.fail(); k.buzz('error'); k.count('storms');
    }
    function begin(n) {
      nightNo = n; hasty = null; tune(); got = 0; calm = now.calm; k.peak('night', n); label();
      if (n > 1) k.stage(`Night ${n}`, NEWS[n] || (now.roam ? 'The fire wanders' : now.gust ? 'Gusty: hold on' : 'Colder and smaller'), n % 2 === 0);
    }
    const point = (x, y) => { aim = Math.atan2(y - cy(), x - cx); };
    return {
      reset() {
        deal = k.dice('animals'); frost = k.dice('ice'); sky = k.dice('weather');
        balls = []; aim = -Math.PI / 2; held = 0; next = roll(); cool = 0; time = 0; shots = 0; hasty = null; heldIce = nextIce = false; homes = []; ring = RING; tracks = []; aimed = 0; fx = fy = 0; blow = null; nightNo = 1; tune(); got = 0; calm = now.calm; chain = 0; chainT = 0; danger = 0;
        flakes = Array.from({ length: 46 }, () => ({ x: Math.random() * W, y: Math.random() * 900, r: 1 + Math.random() * 2.6 }));
        if (!k.playing) [[4, 0, 6], [2, -62, 18], [3, 58, -34], [1, -30, -52], [0, 42, 42], [5, -52, 88]].forEach(([t, x, y]) => balls.push(ball(t, x, y)));
        else begin(1);
      },
      save: () => ({ b: balls.map((b) => [b.t, Math.round(b.x), Math.round(b.y), b.ice]), held, next, heldIce, nightNo, got, shots, calm }),
      load(d) { balls = d.b.map(([t, x, y, ice]) => ({ ...ball(t, x, y), ice })); ({ held, next, heldIce, nightNo, got, shots } = d); tune(); calm = d.calm > 0 ? d.calm : now.calm; ring = now.ring; label(); },
      boosted(id) {
        tune();
        if (id === 'tidy') balls = balls.filter((b) => { if (b.t > 1) return true; k.burst(cx + b.x, cy() + b.y, '#fff', 6); return false; });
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
        if (worn >= 2) { balls.push(ball(SNOW, Math.cos(aim + 0.24) * d, Math.sin(aim + 0.24) * d, vx * 0.8, vy * 0.8)); if (worn === 2) k.say('Loose snow! Try another side', '#c22f1c', 18); k.count('drifts'); }
        tracks.push(aim); if (tracks.length > 5) tracks.shift(); if (calm <= 0) storm(); else if (calm === 3) k.pop(cx, Math.max(cy() - ring - 34, k.top + 86), 'A storm is coming', '#e8432e', 20); heldIce = nextIce; nextIce = frost() < now.ice;
        if (now.snow && shots % now.snow === 0) { const a = sky() * TAU; balls.push(ball(SNOW, Math.cos(a) * d, Math.sin(a) * d, -Math.cos(a) * 300, -Math.sin(a) * 300)); } k.sfx.whoosh(); k.buzz('light'); if (shots === 6) k.sub(`Night ${nightNo}`);
      },
      shoot(angle) { aim = angle; this.up(0, 0); },
      jump: (n) => { begin(n); ring = now.ring; },
      get balls() { return balls; }, get ready() { return cool <= 0; }, get held() { return held; }, get info() { return { nightNo, now, got, calm }; },
      update(dt, state) {
        time += dt; cool -= dt; chainT -= dt; if (chainT <= 0) chain = 0;
        for (const f of flakes) { f.y += (20 + f.r * 14) * dt; f.x += Math.sin(time + f.r * 9) * 8 * dt; if (f.y > k.H) f.y = -5; }
        for (const h of homes) h.t += dt; homes = homes.filter((h) => h.t < 1);
        if (state === 'over') return;
        if (hasty !== null && cool <= 0 && state === 'play') { const was = aim; aim = hasty; hasty = null; this.up(0, 0); aim = was; }
        ring += (now.ring - ring) * Math.min(1, dt * 1.5);
        if (now.spin) { const cs = Math.cos(now.spin * dt), sn = Math.sin(now.spin * dt); for (const b of balls) { [b.x, b.y] = [b.x * cs - b.y * sn, b.x * sn + b.y * cs]; [b.vx, b.vy] = [b.vx * cs - b.vy * sn, b.vx * sn + b.vy * cs]; } }
        const wx = now.roam * Math.cos(time * 0.55), wy = now.roam * Math.sin(time * 0.8); fx += (wx - fx) * Math.min(1, dt); fy += (wy - fy) * Math.min(1, dt);
        if (now.gust && state === 'play') {
          gustT -= dt; if (gustT < 0.9 && !blow) { const a = sky() * TAU; blow = { x: Math.cos(a), y: Math.sin(a), t: 0 }; k.sfx.whoosh(); }
          if (gustT <= 0) { gustT = now.gust; const f = k.has('still') ? 105 : 210; for (const b of balls) { b.vx += blow.x * f; b.vy += blow.y * f; } k.shake(7); k.buzz('medium'); }
        }
        if (blow && (blow.t += dt) > 1.3) blow = null;
        const steps = Math.max(1, Math.round(dt * 240)); // equally fine steps on a slow phone and a fast one, or the ranking wouldn't be fair
        for (let s = 0; s < steps; s++) {
          const h = dt / steps;
          for (const b of balls) {
            const gx = b.x - fx, gy = b.y - fy, d = Math.hypot(gx, gy) || 1, pull = PULL * Math.min(1, d / 40);
            b.vx -= (gx / d) * pull * h; b.vy -= (gy / d) * pull * h; b.vx *= 1 - 1.6 * h; b.vy *= 1 - 1.6 * h;
            b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; b.w *= 1 - 2 * h;
          }
          for (let it = 0; it < 3; it++) for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
            const a = balls[i], b = balls[j]; if (a.gone || b.gone) continue;
            const dx = b.x - a.x, dy = b.y - a.y, m = rad(a) + rad(b), q = dx * dx + dy * dy; if (q >= m * m) continue;
            if (a.t === b.t && a.t !== SNOW && !a.ice && !b.ice) { a.gone = b.gone = true; merge(a, b); continue; }
            const d = Math.sqrt(q) || 0.01, nx = dx / d, ny = dy / d, ma = rad(a) ** 2, mb = rad(b) ** 2, over = (m - d) * 0.5, fa = mb / (ma + mb), fb = 1 - fa;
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
          b.out = b.age > 1 && Math.hypot(b.x, b.y) + rad(b) > ring + 3 ? b.out + dt : 0; danger = Math.max(danger, b.out);
        }
        if (danger > 0.35 && close <= 0 && state === 'play') { close = 3; const b = balls.find((q) => q.out === danger); if (b) { k.pop(cx + b.x, Math.max(cy() + b.y - rad(b) - 20, k.top + 86), 'Too cold out here!', '#e8432e', 20); k.buzz('medium'); k.sfx.tick(); } }
        if (danger > now.patience && state === 'play') { const b = balls.find((q) => q.out === danger); if (b) k.blame(cx + b.x, cy() + b.y); }
        if (danger > now.patience && state === 'play') { k.sfx.fail(); k.shake(12); k.buzz('error'); k.over({ cause: 'Somebody froze outside the ring', note: `Night ${nightNo}` }); }
      },
      draw(c) {
        const y0 = cy(), bg = c.createLinearGradient(0, 0, 0, k.H); bg.addColorStop(0, k.look.sky[0]); bg.addColorStop(1, k.look.sky[1]);
        c.fillStyle = bg; c.fillRect(-20, -20, W + 40, k.H + 40);
        c.save(); if (k.home) { const z = Math.min(1, k.slot.h / 340); c.translate(cx, y0); c.scale(z, z); c.translate(-cx, -y0); }
        c.fillStyle = k.look.floor; c.beginPath(); c.arc(cx, y0, ring, 0, TAU); c.fill();
        for (const a of tracks) { const n = tracks.filter((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.42).length; c.fillStyle = n > 1 ? '#fff' : 'rgba(255,255,255,.7)'; c.strokeStyle = n > 1 ? '#e8432e' : '#b8d8e8'; c.lineWidth = 2; c.beginPath(); c.arc(cx + Math.cos(a) * ring, y0 + Math.sin(a) * ring, 5 + n * 3, 0, TAU); c.fill(); c.stroke(); }
        const flick = Math.sin(time * 9) * 5 + Math.sin(time * 23) * 3, glow = c.createRadialGradient(cx + fx, y0 + fy, 8, cx + fx, y0 + fy, 150 + flick);
        glow.addColorStop(0, 'rgba(255,150,50,.75)'); glow.addColorStop(0.5, 'rgba(255,190,90,.28)'); glow.addColorStop(1, 'rgba(255,200,120,0)');
        c.fillStyle = glow; c.beginPath(); c.arc(cx, y0, ring, 0, TAU); c.fill();
        c.fillStyle = '#ff7a2f'; c.beginPath(); c.moveTo(cx + fx - 13, y0 + fy + 10); c.quadraticCurveTo(cx + fx - 13, y0 + fy - 8, cx + fx + flick / 3, y0 + fy - 24); c.quadraticCurveTo(cx + fx + 15, y0 + fy - 6, cx + fx + 13, y0 + fy + 10); c.fill();
        c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(cx + fx, y0 + fy + 6, 7, 0, TAU); c.fill();
        c.lineWidth = 5; c.strokeStyle = danger > 0.25 ? `rgba(232,67,46,${0.5 + Math.sin(time * 16) * 0.5})` : k.look.ring; c.setLineDash([3, 11]); c.lineCap = 'round'; c.beginPath(); c.arc(cx, y0, ring, 0, TAU); c.stroke(); c.setLineDash([]);
        if (blow) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.lineCap = 'round'; for (let i = -3; i < 4; i++) { const q = blow.t * 260 - 190 + (i % 2) * 40, x = cx + blow.x * q - blow.y * i * 44, y = y0 + blow.y * q + blow.x * i * 44; c.beginPath(); c.moveTo(x, y); c.lineTo(x + blow.x * 60, y + blow.y * 60); c.stroke(); } }
        for (const b of balls) {
          const x = cx + b.x, y = y0 + b.y, r = rad(b) * (1 + Math.sin(b.squash * 18) * b.squash * 0.5);
          if (b.t === SNOW) { c.fillStyle = '#c3dcec'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 2, y - 2.5, r * 0.82, 0, TAU); c.fill(); continue; }
          face(c, b.t, x, y, r, k.home ? Math.sin(b.a) * 0.25 : b.a, (time + b.x) % 4 < 0.14 || b.out > 0.2 || b.ice);
          if (b.ice) ice(c, x, y, r);
        }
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
          c.textAlign = 'left'; c.fillStyle = '#23395b'; c.font = '17px Grandstander, system-ui'; c.fillText(`Make ${now.need - got}`, 14, k.top + 18);
          face(c, now.want, 92, k.top + 17, 15);
          c.fillStyle = calm < 4 && Math.sin(time * 10) > 0 ? '#e8432e' : '#23395b'; c.fillText(`Storm after ${calm}`, 14, k.top + 50);
          const top = Math.min(R.length - 1, Math.max(now.want, 4)); // who becomes whom, up to the wish
          for (let i = 0; i <= top; i++) { const q = W / 2 + (i - top / 2) * 36; c.globalAlpha = i === now.want ? 1 : 0.6; face(c, i, q, Math.min(k.H - 30, cy() + ring + 98), 11); c.globalAlpha = 1; if (i < top) { c.fillStyle = 'rgba(35,57,91,.55)'; c.beginPath(); c.arc(q + 18, Math.min(k.H - 30, cy() + ring + 98), 2, 0, TAU); c.fill(); } }
          c.fillStyle = '#23395b'; c.font = '16px Grandstander, system-ui'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText('next', W - 52, k.top + 22); face(c, next, W - 28, k.top + 22, 14); if (nextIce) ice(c, W - 28, k.top + 22, 14);
        }
      },
    };
    function ice(c, x, y, r) { c.fillStyle = 'rgba(150,215,255,.5)'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + Math.cos(i * 1.047 + 0.3) * r * 1.16, y + Math.sin(i * 1.047 + 0.3) * r * 1.16); c.closePath(); c.fill(); c.stroke(); }
    function merge(a, b) {
      const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, t = a.t + 1; chain++; chainT = 0.9; k.count('merges'); k.peak('chain', chain);
      if ((a.sent && a.age < 1) || (b.sent && b.age < 1)) { aimed++; const extra = a.t * 4 + Math.min(aimed, 8) * 6; k.add(extra); k.count('aimed'); if (aimed > 1) k.pop(cx + x, cy() + y + 26, `Good aim x${aimed} +${extra}`, '#1b7a2f', 18); }
      const pts = ((t * (t + 1)) / 2) * (1 + (chain - 1) * (1 + k.has('chain'))); k.add(pts);
      for (const o of balls) { // warmth spreads: ice cracks, snowballs melt
        if (o.gone || Math.hypot(o.x - x, o.y - y) > rad(o) + R[a.t] * 1.6 + 26 + k.has('warm') * 30 + k.up('warm') * 5) continue;
        if (o.ice) { o.ice = false; o.squash = 0.35; k.burst(cx + o.x, cy() + o.y, ['#d4f1ff', '#fff'], 10, 160); }
        if (o.t === SNOW) { o.gone = true; k.add(5); k.count('melted'); k.burst(cx + o.x, cy() + o.y, ['#fff', '#c3dcec'], 14, 190); }
      }
      if (t === now.want && got < now.need && k.playing) {
        got++; homes.push({ k: t, x: cx + x, y: cy() + y, t: 0 }); k.count('home'); k.add(t * 10); k.pop(cx + x, cy() + y, 'Going home!', '#1b7a2f', 24); k.sfx.note(10);
        if (got === now.need) {
          const early = calm * nightNo * 6; if (early > 0) k.pop(cx, cy() + 70, `${calm} to spare! +${early}`, '#1b7a2f', 22);
          k.add(nightNo * 40 + Math.max(0, early)); k.burst(cx, cy(), ['#ffd84a', '#e8432e', '#fff'], 40, 380, 8);
          for (const o of balls) if (!o.gone && (o.t === 0 || o.t === SNOW)) { o.gone = true; k.burst(cx + o.x, cy() + o.y, o.t ? '#fff' : KIND[0].c, 5); } // the smallest ones leave with them
          begin(nightNo + 1);
        }
      } else if (t < R.length) balls.push({ ...ball(t, x, y, (a.vx + b.vx) / 2, (a.vy + b.vy) / 2), age: Math.min(a.age, b.age) });
      else { k.pop(cx, cy() - 60, 'Group hug!', '#e8432e', 46); k.add(200); k.sfx.win(); }
      for (const o of balls) { const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1; if (d < 90) { o.vx += (dx / d) * 50; o.vy += (dy / d) * 50; } }
      k.sfx.note(t + chain - 1); k.buzz(t > 4 ? 'heavy' : 'medium'); if (t > 4) k.shake(t * 1.6);
      k.burst(cx + x, cy() + y, [KIND[a.t].c, '#fff'], 8 + t * 3, 160 + t * 20, 4 + t * 0.5);
      if (chain > 1) k.pop(cx + x, cy() + y - 20, `x${chain}`, '#e8432e', 24 + chain * 5);
    }
  },
};
