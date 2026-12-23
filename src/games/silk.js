// Silk: a spider swings from lantern to lantern. Hold to hang on, let go to fly.
import font from '@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2';
import { TAU, W, clamp } from '../kit.js';

const G = 1150, REACH = 330;
export const burnTime = (i) => Math.max(1.15, 3 - i * 0.045); // seconds a lantern lasts
const SKY = [['#1b1440', '#4b2a78'], ['#132a55', '#2b6a8f'], ['#3b1d4f', '#c2476b'], ['#5a2a4a', '#ff9e57'], ['#0d2f3f', '#2fa07f']];
const mix = (a, b, t) => { const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t))})`; };

export default {
  id: 'silk', name: 'Silk', tag: 'Swing from lantern to lantern. Don’t look down.', hint: 'Hold to hang on. Let go to fly.', oneTouch: true,
  font: { name: 'Baloo', url: font },
  theme: { bg: '#1b1440', ink: '#fff4dc', accent: '#ffc44d', accentInk: '#3a1c4a', edge: '#c77d1d', r: '999px', veil: 'rgba(20,12,48,.74)' },
  create(k) {
    let p, lamps, cam, rope, waiting, passed, flight, time, trail, hills;
    const floor = () => k.H + 30;
    function lamp(i) {
      const prev = lamps[lamps.length - 1], hard = Math.min(i / 55, 1), gap = 165 + hard * 85 + k.rand() * 60;
      return { x: prev ? prev.x + gap : 235, y: k.H * (0.2 + k.rand() * (0.16 + hard * 0.12)), i, lit: 0, burn: 0, life: burnTime(i) };
    }
    const fill = () => { while (lamps[lamps.length - 1].x < cam + W * 2.4) lamps.push(lamp(lamps.length ? lamps[lamps.length - 1].i + 1 : 0)); };
    function target() { // the lantern the next thread would reach
      let best = null, bd = 1e9;
      for (const l of lamps) {
        if (l.burn >= l.life) continue;
        const dx = l.x - p.x, d = Math.hypot(dx, l.y - p.y);
        if (d < REACH && dx > -30 && l.y < p.y + 20) { const v = d + (dx < 20 ? 160 : 0); if (v < bd) { bd = v; best = l; } }
      }
      return best;
    }
    function grab() {
      const l = target();
      if (!l) { k.sfx.tick(); return; }
      rope = { l, len: Math.max(50, Math.hypot(l.x - p.x, l.y - p.y)) };
      flight = 0;
      k.sfx.note((passed % 10) + 1, 0.1); k.buzz('light');
    }
    function drop() {
      if (!rope) return;
      rope = null; p.vx *= 1.06; p.vy *= 1.06; if (p.vy < 0) p.vy -= 40;
      k.sfx.whoosh();
    }
    const api = {
      reset() {
        cam = 0; lamps = []; lamps.push(lamp(0)); if (k.home) lamps[0].y = k.H * 0.4; fill(); rope = null; waiting = true; passed = 0; flight = 0; time = 0; trail = [];
        p = { x: 110, y: lamps[0].y + 150, vx: 120, vy: 0 };
        hills = [0.25, 0.5].map((s, j) => ({ s, seed: 3 + j * 5 }));
      },
      revive() {
        const l = lamps.find((q) => q.x > p.x - 60 && q.x > cam + 120) || lamps[lamps.length - 2];
        l.burn = 0; p = { x: l.x - 125, y: l.y + 150, vx: 160, vy: 0 }; cam = p.x - 110; rope = null; waiting = true; trail = []; flight = 0;
      },
      down() { waiting = false; grab(); },
      up() { drop(); },
      get me() { return { ...p, rope: !!rope, angle: rope ? Math.atan2(p.x - rope.l.x, p.y - rope.l.y) : 0, waiting }; }, target,
      update(dt, state) {
        time += dt;
        if (state === 'over') { p.y = Math.min(p.y + 500 * dt, k.H + 200); return; }
        if (state === 'home' || waiting) return;
        dt *= 1 + Math.min(passed / 160, 0.4);
        for (let s = 0; s < 3; s++) {
          const h = dt / 3;
          p.vy += G * h;
          if (rope) {
            const v = Math.hypot(p.vx, p.vy) || 1, push = v < 620 ? 330 : 0;
            p.vx += (p.vx / v) * push * h; p.vy += (p.vy / v) * push * h;
            rope.len = Math.max(60, rope.len - 34 * h);
          }
          p.x += p.vx * h; p.y += p.vy * h;
          if (rope) {
            const dx = p.x - rope.l.x, dy = p.y - rope.l.y, d = Math.hypot(dx, dy);
            if (d > rope.len) {
              const nx = dx / d, ny = dy / d, out = p.vx * nx + p.vy * ny;
              p.x = rope.l.x + nx * rope.len; p.y = rope.l.y + ny * rope.len;
              if (out > 0) { p.vx -= out * nx; p.vy -= out * ny; }
            }
          }
        }
        if (rope) {
          rope.l.lit = 1; rope.l.burn += dt;
          if (rope.l.burn >= rope.l.life) { k.pop(rope.l.x - cam, rope.l.y + 40, 'Burnt out!', '#ffc44d', 24); k.burst(rope.l.x - cam, rope.l.y, '#ff8a3d', 16); drop(); }
        }
        for (const l of lamps) {
          if (l.done || l.x > p.x) continue;
          l.done = true; passed++;
          if (!l.lit) flight++;
          const bonus = !l.lit && !rope && flight > 0 ? 2 : 1;
          k.add(bonus);
          if (bonus > 1) { k.pop(l.x - cam, l.y - 36, 'Skipped! +2', '#fff', 26); k.sfx.note(passed % 10 + 4); k.shake(5); k.buzz('medium'); k.burst(l.x - cam, l.y, ['#ffc44d', '#fff'], 18); }
          if (passed % 10 === 0) { k.pop(W / 2, k.H * 0.42, `${passed} lanterns`, '#ffc44d', 40); k.sfx.win(); }
        }
        cam += (p.x - W * 0.3 - cam) * Math.min(1, dt * 9);
        lamps = lamps.filter((l) => l.x > cam - 120); fill();
        trail.push([p.x, p.y]); if (trail.length > 16) trail.shift();
        if (passed >= 2) k.sub('');
        if (p.y > floor()) { drop(); k.sfx.fail(); k.shake(12); k.buzz('error'); k.over(); }
      },
      draw(c) {
        const phase = passed / 12, a = SKY[Math.floor(phase) % SKY.length], b = SKY[(Math.floor(phase) + 1) % SKY.length], f = clamp((phase % 1) * 3 - 2, 0, 1);
        const sky = c.createLinearGradient(0, 0, 0, k.H); sky.addColorStop(0, mix(a[0], b[0], f)); sky.addColorStop(1, mix(a[1], b[1], f));
        c.fillStyle = sky; c.fillRect(-20, -20, W + 40, k.H + 40);
        c.fillStyle = 'rgba(255,244,220,.55)';
        for (let i = 0; i < 40; i++) { const x = (((i * 97.3 - cam * 0.06) % (W + 20)) + W + 20) % (W + 20); c.fillRect(x, (i * 53.7) % (k.H * 0.6), 2, 2); }
        hills.forEach(({ s, seed }, j) => { // rooftops of a sleeping town
          c.fillStyle = `rgba(12,6,34,${0.34 + j * 0.3})`;
          const w = 74 + j * 22, off = cam * s, first = Math.floor(off / w);
          for (let i = first - 1; i < first + 9; i++) {
            const q = Math.abs(Math.sin(i * 12.9 + seed) * 43758) % 1, h = k.H * (0.17 - j * 0.07) + q * 70, x = i * w - off, y = k.H - h;
            c.beginPath(); c.moveTo(x, k.H + 30); c.lineTo(x, y); c.lineTo(x + w / 2, y - 18 - q * 26); c.lineTo(x + w, y); c.lineTo(x + w, k.H + 30); c.fill();
          }
        });
        c.save(); c.translate(-cam, 0);
        const aim = k.playing && !rope ? target() : null;
        for (const l of lamps) {
          const left = 1 - l.burn / l.life, sway = Math.sin(time * 1.4 + l.i) * 3;
          c.strokeStyle = 'rgba(12,6,34,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(l.x, -20); c.lineTo(l.x + sway, l.y - 16); c.stroke();
          if (left > 0) {
            const R = 34 + (l === aim ? 22 : 0) + l.lit * 26, gl = c.createRadialGradient(l.x + sway, l.y, 4, l.x + sway, l.y, R);
            gl.addColorStop(0, `rgba(255,196,77,${0.35 + 0.35 * left})`); gl.addColorStop(1, 'rgba(255,196,77,0)'); c.fillStyle = gl; c.fillRect(l.x - R - 4, l.y - R, R * 2 + 8, R * 2);
          }
          c.fillStyle = left > 0 ? (l.lit ? '#ffd97a' : '#ff9a4a') : '#4a3a5c';
          c.beginPath(); c.ellipse(l.x + sway, l.y, 14, 16, 0, 0, TAU); c.fill();
          c.fillStyle = '#5b2333'; c.fillRect(l.x + sway - 7, l.y - 18, 14, 4); c.fillRect(l.x + sway - 7, l.y + 14, 14, 4);
          if (l === aim) { c.strokeStyle = '#fff4dc'; c.lineWidth = 2.5; c.beginPath(); c.arc(l.x, l.y, 25 + Math.sin(time * 7) * 2, 0, TAU); c.stroke(); }
        }
        trail.forEach(([x, y], i) => { c.globalAlpha = (i / trail.length) * 0.4; c.fillStyle = '#fff4dc'; c.beginPath(); c.arc(x, y, (i / trail.length) * 8, 0, TAU); c.fill(); });
        c.globalAlpha = 1;
        if (rope) { c.strokeStyle = '#fff4dc'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(rope.l.x, rope.l.y); c.lineTo(p.x, p.y - 8); c.stroke(); }
        { // the spider: round, big-eyed, and leaning into its flight
          c.save(); c.translate(p.x, p.y); c.rotate(clamp(p.vx / 1500, -0.4, 0.4)); c.strokeStyle = '#ffd3c2'; c.lineWidth = 3.4; c.lineCap = 'round';
          for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const w = Math.sin(time * 12 + i) * 2; c.beginPath(); c.moveTo(s * 8, -4 + i * 4); c.quadraticCurveTo(s * 20, -14 + i * 7 + w, s * 24, -2 + i * 7 + w); c.stroke(); }
          c.fillStyle = '#ff6f61'; c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.fill();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(-1, -3, 5.5, 0, TAU); c.arc(9, -3, 5, 0, TAU); c.fill();
          c.fillStyle = '#120a2a'; c.beginPath(); c.arc(1, -2.5, 2.6, 0, TAU); c.arc(11, -2.5, 2.4, 0, TAU); c.fill();
          c.fillStyle = '#5a1230'; c.beginPath(); c.arc(4, 6, 2.6, 0, Math.PI); c.fill(); c.restore();
        }
        c.restore();
      },
    };
    return api;
  },
};
