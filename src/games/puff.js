// Puff: hold to blow a gum bubble, let go before a wasp reaches it. Fill enough of the box to move on.
import font from '@fontsource/chango/files/chango-latin-400-normal.woff2';
import { TAU, W, clamp } from '../kit.js';

const GUM = ['#ff5fa2', '#ff8fbf', '#b967ff', '#4cc9f0', '#ffb347', '#59d98e'];
export const goal = (lv) => Math.min(34 + lv, 46);
export const breaths = (lv) => Math.max(14 - Math.floor(lv / 3), 10);
export const wasps = (lv) => Math.min(1 + Math.floor((lv + 1) / 2), 8);
export const speed = (lv) => Math.min(135 + lv * 13, 360);

export default {
  id: 'puff', name: 'Puff', tag: 'Blow it big. Let go before the wasps get there.', hint: 'Hold to blow. Let go to keep it.',
  font: { name: 'Chango', url: font },
  theme: { bg: '#fff0c9', ink: '#4a1942', accent: '#ff3d8b', accentInk: '#ffffff', edge: '#b81d5f', soft: 'rgba(74,25,66,.12)', r: '31px', veil: 'rgba(255,240,201,.88)' },
  create(k) {
    let lv, lives, air, bubbles, bugs, grow, fill, st, t, time, clean, shown;
    const box = { x: 12, y: 0, w: W - 24, h: 0 };
    const measure = () => { box.y = k.top + 38; box.h = Math.min(k.H - box.y - 40, 600); };
    function level(n) {
      lv = n; air = breaths(n); bubbles = []; grow = null; fill = 0; shown = 0; st = 'play'; clean = true;
      bugs = Array.from({ length: wasps(n) }, () => { const a = k.rand() * TAU; return { x: box.x + 30 + k.rand() * (box.w - 60), y: box.y + 30 + k.rand() * (box.h * 0.5), vx: Math.cos(a) * speed(n), vy: Math.sin(a) * speed(n) }; });
      if (k.playing) label();
    }
    const label = () => k.sub(lv === 1 && k.newbie ? 'Hold to blow. Let go to keep it.' : `Level ${lv}`);
    function keep() {
      const b = grow; grow = null; if (!b) return;
      bubbles.push({ ...b, squash: 0.3 });
      const pc = ((Math.PI * b.r * b.r) / (box.w * box.h)) * 100, pts = Math.max(1, Math.round(pc * pc * 0.6 + pc));
      fill += pc; k.add(pts); k.sfx.note(Math.min(12, Math.round(pc))); k.buzz(pc > 6 ? 'heavy' : 'light');
      if (pc > 5) { k.pop(b.x, b.y, pc > 13 ? `Huge! +${pts}` : `+${pts}`, '#4a1942', 20 + pc); k.shake(pc * 0.5); }
      if (fill >= goal(lv)) {
        st = 'clear'; t = 0; k.sfx.win(); k.buzz('success');
        if (clean && lives < 3) { lives++; k.pop(W / 2, box.y + box.h / 2 + 50, 'No pops: +1 life', '#ff3d8b', 22); }
        k.pop(W / 2, box.y + box.h / 2, 'Cleared!', '#4a1942', 46);
      } else gasp();
    }
    function gasp() { // out of breath before the box is full: costs a life, gives a second wind
      if (air > 0 || lives <= 0) return;
      lives--; clean = false; k.sfx.fail(); k.buzz('error'); k.shake(8);
      if (lives <= 0) { k.over({ note: `Out of breath on level ${lv}` }); return; }
      air = 4; k.pop(W / 2, box.y + box.h / 2, 'Out of breath!', '#ff3d8b', 30);
    }
    return {
      reset() { measure(); lives = 3; time = 0; level(1); if (!k.playing) { [[90, 200, 58, 0], [270, 300, 80, 3], [130, 390, 66, 2], [300, 470, 44, 4]].forEach(([x, y, r, i]) => bubbles.push({ x, y: box.y + y * (box.h / 600), r, c: GUM[i], squash: 0 })); } },
      resize: measure,
      revive() { lives = 1; air = Math.max(air, 5); st = 'play'; grow = null; label(); },
      down(x, y) {
        if (st !== 'play' || grow) return;
        x = clamp(x, box.x + 7, box.x + box.w - 7); y = clamp(y, box.y + 7, box.y + box.h - 7);
        if (bubbles.some((b) => Math.hypot(b.x - x, b.y - y) < b.r + 6)) { k.sfx.tick(); return; }
        air--;
        grow = { x, y, r: 5, c: GUM[Math.floor(k.rand() * GUM.length)] };
      },
      up() { keep(); },
      get info() { return { lv, lives, air, bubbles, bugs, grow, fill, st, box }; },
      update(dt, state) {
        time += dt; t += dt; shown = (shown || 0) + (fill - (shown || 0)) * Math.min(1, dt * 10);
        for (const b of bubbles) b.squash = Math.max(0, b.squash - dt);
        if (state === 'over') return;
        for (const w of bugs) {
          w.x += w.vx * dt; w.y += w.vy * dt;
          if (w.x < box.x + 9) { w.x = box.x + 9; w.vx = Math.abs(w.vx); } if (w.x > box.x + box.w - 9) { w.x = box.x + box.w - 9; w.vx = -Math.abs(w.vx); }
          if (w.y < box.y + 9) { w.y = box.y + 9; w.vy = Math.abs(w.vy); } if (w.y > box.y + box.h - 9) { w.y = box.y + box.h - 9; w.vy = -Math.abs(w.vy); }
          for (const b of bubbles) {
            const dx = w.x - b.x, dy = w.y - b.y, d = Math.hypot(dx, dy) || 1, m = b.r + 9;
            if (d < m) { const nx = dx / d, ny = dy / d, v = w.vx * nx + w.vy * ny; w.x = b.x + nx * m; w.y = b.y + ny * m; if (v < 0) { w.vx -= 2 * v * nx; w.vy -= 2 * v * ny; b.squash = 0.2; } }
          }
        }
        if (st === 'clear') {
          if (bubbles.length && t > 0.55) { const b = bubbles.shift(); k.burst(b.x, b.y, [b.c, '#fff'], 12, 260); k.sfx.note(8 - Math.min(8, bubbles.length)); t = 0.47; }
          if (!bubbles.length && t > 0.8) level(lv + 1);
          return;
        }
        if (!grow || state !== 'play') return;
        grow.r += (62 + grow.r * 0.55) * dt;
        const hit = bugs.find((w) => Math.hypot(w.x - grow.x, w.y - grow.y) < grow.r + 7);
        if (hit) {
          lives--; clean = false; k.burst(grow.x, grow.y, [grow.c, '#fff'], 30, 340, 8); k.shake(13); k.freeze(0.07); k.sfx.fail(); k.buzz('error'); k.pop(grow.x, grow.y, 'Pop!', '#ff3d8b', 36); grow = null; label();
          if (lives <= 0) k.over({ note: `Level ${lv}` }); else gasp();
          return;
        }
        const wall = Math.min(grow.x - box.x, box.x + box.w - grow.x, grow.y - box.y, box.y + box.h - grow.y);
        if (grow.r >= wall || bubbles.some((b) => Math.hypot(b.x - grow.x, b.y - grow.y) < b.r + grow.r)) keep();
      },
      draw(c) {
        c.fillStyle = '#fff0c9'; c.fillRect(-20, -20, W + 40, k.H + 40);
        if (!k.home) { c.fillStyle = '#ffdf94'; c.beginPath(); c.roundRect(box.x, box.y, box.w, box.h, 14); c.fill(); }
        const gum = (b, live) => {
          const q = 1 + Math.sin(b.squash * 30 || 0) * (b.squash || 0) * 0.25, r = b.r * q + (live ? Math.sin(time * 40) * 0.8 : 0);
          c.fillStyle = b.c; c.beginPath(); c.arc(b.x, b.y, r, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineCap = 'round'; c.lineWidth = Math.max(2, r * 0.1); c.beginPath(); c.arc(b.x, b.y, r * 0.74, -2.7, -1.8); c.stroke();
        };
        bubbles.forEach((b) => gum(b)); if (grow) gum(grow, true);
        for (const w of bugs) {
          c.save(); c.translate(w.x, w.y); c.scale(w.vx < 0 ? -1 : 1, 1); c.rotate(Math.sin(time * 9 + w.x * 0.02) * 0.15);
          c.fillStyle = 'rgba(255,255,255,.85)'; const f = Math.sin(time * 60) * 0.5; c.beginPath(); c.ellipse(-2, -10, 5, 10, -0.5 + f, 0, TAU); c.ellipse(4, -10, 4.5, 9, 0.4 + f, 0, TAU); c.fill();
          c.fillStyle = '#4a1942'; c.beginPath(); c.moveTo(-12, -3); c.lineTo(-21, 1); c.lineTo(-12, 4); c.fill();
          c.fillStyle = '#ffb400'; c.beginPath(); c.ellipse(0, 0, 14, 9.5, 0, 0, TAU); c.fill();
          c.fillStyle = '#4a1942'; c.fillRect(-7, -8.4, 4, 16.8); c.fillRect(0, -9.3, 4, 18.6); c.beginPath(); c.arc(11, -1, 6, 0, TAU); c.fill();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(13, -2.5, 2.2, 0, TAU); c.fill(); c.restore();
        }
        if (k.playing) {
          const g = goal(lv), y = box.y - 22; c.fillStyle = 'rgba(74,25,66,.14)'; c.beginPath(); c.roundRect(12, y, 290, 12, 6); c.fill();
          c.fillStyle = '#ff3d8b'; c.beginPath(); c.roundRect(12, y, Math.max(12, 290 * clamp(shown / g, 0, 1)), 12, 6); c.fill();
          c.fillStyle = '#4a1942'; c.font = '17px Chango, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(air === 1 ? '1 breath left' : `${air} breaths left`, W / 2, box.y + box.h + 20);
          for (let i = 0; i < 3; i++) { c.fillStyle = i < lives ? '#ff3d8b' : 'rgba(74,25,66,.18)'; c.beginPath(); c.arc(326 + i * 22, y + 6, 8, 0, TAU); c.fill(); }
        }
      },
    };
  },
};
