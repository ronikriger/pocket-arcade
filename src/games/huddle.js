// Huddle: cold animals run to the fire in the middle. Two of a kind cuddle up into a bigger one.
import font from '@fontsource/grandstander/files/grandstander-latin-800-normal.woff2';
import { TAU, W, clamp } from '../kit.js';

export const R = [14, 19, 25, 32, 40, 49, 59, 70, 83], RING = 163, PULL = 950;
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
  id: 'huddle', name: 'Huddle', tag: 'It’s freezing out. Bring everyone to the fire.', hint: 'Drag to aim, let go to send',
  font: { name: 'Grandstander', url: font },
  theme: { bg: '#bfe3f2', ink: '#23395b', accent: '#e8432e', accentInk: '#ffffff', edge: '#a32414', soft: 'rgba(255,255,255,.7)', r: '24px', veil: 'rgba(191,227,242,.86)' },
  create(k) {
    let balls, aim, held, next, cool, time, chain, chainT, danger, flakes;
    const cx = W / 2, cy = () => k.H * 0.53, roll = () => { const v = k.rand(); return v < 0.38 ? 0 : v < 0.68 ? 1 : v < 0.89 ? 2 : 3; };
    const ball = (t, x, y, vx = 0, vy = 0) => ({ t, x, y, vx, vy, a: 0, w: 0, age: 0, squash: 0.35, out: 0 });
    const point = (x, y) => { aim = Math.atan2(y - cy(), x - cx); };
    return {
      reset() {
        balls = []; aim = -Math.PI / 2; held = 0; next = roll(); cool = 0; time = 0; chain = 0; chainT = 0; danger = 0;
        flakes = Array.from({ length: 46 }, () => ({ x: Math.random() * W, y: Math.random() * 900, r: 1 + Math.random() * 2.6 }));
        if (!k.playing) [[4, 0, 6], [2, -62, 18], [3, 58, -34], [1, -30, -52], [0, 42, 42], [5, -52, 88]].forEach(([t, x, y]) => balls.push(ball(t, x, y)));
        else balls = [];
      },
      save: () => ({ b: balls.map((b) => [b.t, Math.round(b.x), Math.round(b.y)]), held, next }),
      load(d) { balls = d.b.map(([t, x, y]) => ball(t, x, y)); held = d.held; next = d.next; },
      revive() { balls.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)); for (const b of balls.splice(Math.ceil(balls.length * 0.45))) k.burst(cx + b.x, cy() + b.y, KIND[b.t].c, 8); danger = 0; },
      down: point, move: point,
      up(x, y, cancelled) {
        if (cancelled || cool > 0) return;
        const d = RING + 14, vx = -Math.cos(aim) * 420, vy = -Math.sin(aim) * 420;
        balls.push(ball(held, Math.cos(aim) * d, Math.sin(aim) * d, vx, vy));
        held = next; next = roll(); cool = 0.38; k.sfx.whoosh(); k.buzz('light'); if (balls.length > 3) k.sub('');
      },
      shoot(angle) { aim = angle; this.up(0, 0); },
      get balls() { return balls; }, get ready() { return cool <= 0; }, get held() { return held; },
      update(dt, state) {
        time += dt; cool -= dt; chainT -= dt; if (chainT <= 0) chain = 0;
        for (const f of flakes) { f.y += (20 + f.r * 14) * dt; f.x += Math.sin(time + f.r * 9) * 8 * dt; if (f.y > k.H) f.y = -5; }
        if (state === 'over') return;
        for (let s = 0; s < 4; s++) {
          const h = dt / 4;
          for (const b of balls) {
            const d = Math.hypot(b.x, b.y) || 1, pull = PULL * Math.min(1, d / 40);
            b.vx -= (b.x / d) * pull * h; b.vy -= (b.y / d) * pull * h; b.vx *= 1 - 1.6 * h; b.vy *= 1 - 1.6 * h;
            b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; b.w *= 1 - 2 * h;
          }
          for (let it = 0; it < 3; it++) for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
            const a = balls[i], b = balls[j]; if (a.gone || b.gone) continue;
            const dx = b.x - a.x, dy = b.y - a.y, m = R[a.t] + R[b.t], q = dx * dx + dy * dy; if (q >= m * m) continue;
            if (a.t === b.t) { a.gone = b.gone = true; merge(a, b); continue; }
            const d = Math.sqrt(q) || 0.01, nx = dx / d, ny = dy / d, ma = R[a.t] ** 2, mb = R[b.t] ** 2, over = (m - d) * 0.5, fa = mb / (ma + mb), fb = 1 - fa;
            a.x -= nx * over * fa; a.y -= ny * over * fa; b.x += nx * over * fb; b.y += ny * over * fb;
            const hit = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; // closing speed: take it out, with a little bounce
            if (hit < 0) { const j = hit * (hit < -120 ? 1.15 : 1); a.vx += nx * j * fa; a.vy += ny * j * fa; b.vx -= nx * j * fb; b.vy -= ny * j * fb; }
            const slip = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx; a.w += (slip / R[a.t]) * 0.02; b.w += (slip / R[b.t]) * 0.02;
          }
          balls = balls.filter((b) => !b.gone);
          for (const b of balls) { const v = Math.hypot(b.vx, b.vy); if (v > 700) { b.vx *= 700 / v; b.vy *= 700 / v; } }
        }
        danger = 0;
        for (const b of balls) {
          b.age += dt; b.squash = Math.max(0, b.squash - dt * 1.6);
          b.out = b.age > 1 && Math.hypot(b.x, b.y) + R[b.t] > RING + 3 ? b.out + dt : 0; danger = Math.max(danger, b.out);
        }
        if (danger > 1.6 && state === 'play') { k.sfx.fail(); k.shake(12); k.buzz('error'); k.over({ note: `Biggest friend: ${KIND[Math.max(...balls.map((b) => b.t))].n}` }); }
      },
      draw(c) {
        const y0 = cy(), bg = c.createLinearGradient(0, 0, 0, k.H); bg.addColorStop(0, '#a9d6ec'); bg.addColorStop(1, '#e6f5fa');
        c.fillStyle = bg; c.fillRect(-20, -20, W + 40, k.H + 40);
        c.fillStyle = '#f7fcfe'; c.beginPath(); c.arc(cx, y0, RING, 0, TAU); c.fill();
        const flick = Math.sin(time * 9) * 5 + Math.sin(time * 23) * 3, glow = c.createRadialGradient(cx, y0, 8, cx, y0, 150 + flick);
        glow.addColorStop(0, 'rgba(255,150,50,.75)'); glow.addColorStop(0.5, 'rgba(255,190,90,.28)'); glow.addColorStop(1, 'rgba(255,200,120,0)');
        c.fillStyle = glow; c.beginPath(); c.arc(cx, y0, RING, 0, TAU); c.fill();
        c.fillStyle = '#ff7a2f'; c.beginPath(); c.moveTo(cx - 13, y0 + 10); c.quadraticCurveTo(cx - 13, y0 - 8, cx + flick / 3, y0 - 24); c.quadraticCurveTo(cx + 15, y0 - 6, cx + 13, y0 + 10); c.fill();
        c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(cx, y0 + 6, 7, 0, TAU); c.fill();
        c.lineWidth = 5; c.strokeStyle = danger > 0.25 ? `rgba(232,67,46,${0.5 + Math.sin(time * 16) * 0.5})` : '#7db8d3'; c.setLineDash([3, 11]); c.lineCap = 'round'; c.beginPath(); c.arc(cx, y0, RING, 0, TAU); c.stroke(); c.setLineDash([]);
        for (const b of balls) face(c, b.t, cx + b.x, y0 + b.y, R[b.t] * (1 + Math.sin(b.squash * 18) * b.squash * 0.5), b.a, (time + b.x) % 4 < 0.14 || b.out > 0.2);
        if (k.playing) {
          const d = RING + 14, x = cx + Math.cos(aim) * d, y = y0 + Math.sin(aim) * d;
          c.strokeStyle = 'rgba(35,57,91,.28)'; c.lineWidth = 3; c.setLineDash([2, 10]); c.beginPath(); c.moveTo(x, y); c.lineTo(cx, y0); c.stroke(); c.setLineDash([]);
          face(c, held, clamp(x, R[held] + 3, W - R[held] - 3), y, R[held] * clamp(1 - cool * 1.5, 0.3, 1), Math.sin(time * 20) * 0.05);
          c.fillStyle = '#23395b'; c.font = '16px Grandstander, system-ui'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText('next', W - 52, k.top + 22); face(c, next, W - 28, k.top + 22, 14);
        }
        c.fillStyle = '#fff'; for (const f of flakes) { c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.fill(); }
      },
    };
    function merge(a, b) {
      const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, t = a.t + 1; chain++; chainT = 0.9;
      const pts = ((t * (t + 1)) / 2) * chain; k.add(pts);
      if (t < R.length) balls.push({ ...ball(t, x, y, (a.vx + b.vx) / 2, (a.vy + b.vy) / 2), age: Math.min(a.age, b.age) });
      else { k.pop(cx, cy() - 60, 'Group hug!', '#e8432e', 46); k.add(200); k.sfx.win(); }
      for (const o of balls) { const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1; if (d < 90) { o.vx += (dx / d) * 50; o.vy += (dy / d) * 50; } }
      k.sfx.note(t + chain - 1); k.buzz(t > 4 ? 'heavy' : 'medium'); if (t > 4) k.shake(t * 1.6);
      k.burst(cx + x, cy() + y, [KIND[a.t].c, '#fff'], 8 + t * 3, 160 + t * 20, 4 + t * 0.5);
      if (chain > 1) k.pop(cx + x, cy() + y - 20, `x${chain}`, '#e8432e', 24 + chain * 5);
    }
  },
};
