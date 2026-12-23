// Rockfall: place pieces, clear a row or column, and everything above it comes crashing down.
import font from '@fontsource/russo-one/files/russo-one-latin-400-normal.woff2';
import { W, clamp } from '../kit.js';

export const N = 8;
const GEM = [['#e4572e', '#ff8f66', '#a83514'], ['#2ec4b6', '#7ff0e2', '#167f75'], ['#ffbf3c', '#ffe08e', '#b97c0c'], ['#8f6bf2', '#c0a8ff', '#5b3bb5'], ['#5fbf4a', '#a4ec8f', '#36802a'], ['#4d9de0', '#9fd2ff', '#256aa3']];
const raw = ['x', 'xx', 'xxx', 'xxxx', 'xx/xx', 'xx/xx', 'x./xx', 'x./xx', 'x../xxx', '..x/xxx', '.x./xxx', '.xx/xx.', 'xx./.xx', 'xxx/xxx', 'x../x../xxx', 'xxx/xxx/xxx', 'xxxxx'];
export const PIECES = raw.map((s) => s.split('/').flatMap((row, y) => [...row].flatMap((ch, x) => (ch === 'x' ? [[x, y]] : []))));
const turn = (cells) => { const h = Math.max(...cells.map((c) => c[1])); return cells.map(([x, y]) => [h - y, x]); };
export const at = (g, x, y) => g[y * N + x];
export const fits = (g, cells, px, py) => cells.every(([x, y]) => x + px >= 0 && x + px < N && y + py >= 0 && y + py < N && !at(g, x + px, y + py));
export const anyFit = (g, cells) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(g, cells, x, y)) return true; return false; };
export function fullLines(g) {
  const hit = new Set(); let lines = 0;
  for (let i = 0; i < N; i++) {
    let r = true, c = true;
    for (let j = 0; j < N; j++) { if (!at(g, j, i)) r = false; if (!at(g, i, j)) c = false; }
    if (r) { lines++; for (let j = 0; j < N; j++) hit.add(i * N + j); }
    if (c) { lines++; for (let j = 0; j < N; j++) hit.add(j * N + i); }
  }
  return { hit, lines };
}
// Pieces fall as whole rocks until something holds them. Returns the new grid and how far each cell fell.
export function settle(grid) {
  let g = grid.slice(); const seen = new Array(N * N).fill(false), rocks = [];
  for (let i = 0; i < N * N; i++) {
    if (!g[i] || seen[i]) continue;
    const rock = [], todo = [i]; seen[i] = true;
    while (todo.length) {
      const c = todo.pop(), x = c % N; rock.push(c);
      for (const [n, ok] of [[c - 1, x > 0], [c + 1, x < N - 1], [c - N, c >= N], [c + N, c < N * (N - 1)]]) if (ok && !seen[n] && g[n] && g[n].id === g[i].id) { seen[n] = true; todo.push(n); }
    }
    rocks.push({ cells: rock, fell: 0 });
  }
  for (let moved = true; moved;) {
    moved = false;
    const owner = new Array(N * N).fill(null); for (const r of rocks) for (const c of r.cells) owner[c] = r;
    const held = new Set(); // rocks that rest on the floor, or on a rock that does
    for (let more = true; more;) { more = false; for (const r of rocks) if (!held.has(r) && r.cells.some((c) => c >= N * (N - 1) || (owner[c + N] && owner[c + N] !== r && held.has(owner[c + N])))) { held.add(r); more = true; } }
    for (const r of rocks) if (!held.has(r)) { r.next = r.cells.map((c) => c + N); r.fell++; moved = true; }
    const ng = new Array(N * N).fill(null); for (const r of rocks) { const to = r.next || r.cells; r.cells.forEach((c, i) => { ng[to[i]] = g[c]; }); r.cells = to; r.next = null; } g = ng;
  }
  const fell = new Array(N * N).fill(0); for (const r of rocks) for (const c of r.cells) fell[c] = r.fell;
  return { grid: g, fell, moved: rocks.some((r) => r.fell) };
}

export default {
  id: 'rockfall', name: 'Rockfall', tag: 'Clear a line and the whole mountain moves.', hint: 'Drag the rocks. Fill a row or a column.',
  font: { name: 'Russo', url: font },
  theme: { bg: '#2a2320', ink: '#f6e7d2', accent: '#ffbf3c', accentInk: '#2a2320', edge: '#a56f10', r: '6px', veil: 'rgba(32,25,22,.82)' },
  create(k) {
    let g, tray, drag, id, fall, st, t, chain, flash, time, streak;
    const S = 44, X = (W - S * N) / 2, Y = () => k.top + 22 + Math.max(0, (k.H - k.top - 600) * 0.3) + (k.home ? 110 : 0), trayY = () => Y() + S * N + 78;
    const newId = () => ++id;
    function deal() {
      const make = () => { const i = Math.floor(k.rand() * PIECES.length); let c = PIECES[i]; for (let n = Math.floor(k.rand() * 4); n > 0; n--) c = turn(c); return { cells: c, c: Math.floor(k.rand() * GEM.length), pop: 0.3 }; };
      tray = [make(), make(), make()];
      for (let tries = 0; tries < 60 && !tray.some((p) => anyFit(g, p.cells)); tries++) tray[0] = make(); // never a dead hand if one can be helped
    }
    const size = (cells) => [Math.max(...cells.map((c) => c[0])) + 1, Math.max(...cells.map((c) => c[1])) + 1];
    function spot() {
      if (!drag) return null;
      const [w, h] = size(drag.p.cells), px = Math.round((drag.x - (w * S) / 2 - X) / S), py = Math.round((drag.y - 74 - (h * S) / 2 - Y()) / S);
      return fits(g, drag.p.cells, px, py) ? [px, py] : null;
    }
    function check() { if (k.playing && !tray.some((p) => p && anyFit(g, p.cells))) { k.sfx.fail(); k.shake(10); k.buzz('error'); k.over({ note: 'No room left' }); } }
    function clear() {
      const { hit, lines } = fullLines(g);
      if (!lines) { if (chain > 0) streak++; st = 'idle'; if (!tray.some(Boolean)) deal(); check(); return; }
      chain++;
      const pts = lines * lines * 10 * chain * (1 + Math.min(streak, 5)); k.add(pts);
      flash = [...hit]; st = 'flash'; t = 0;
      k.freeze(0.04); k.shake(5 + lines * 3 + chain * 4); k.sfx.thud(); for (let i = 0; i < lines; i++) setTimeout(() => k.sfx.note(chain * 2 + i + streak), i * 60); k.buzz(chain > 1 || lines > 1 ? 'heavy' : 'medium');
      const xs = flash.reduce((s, c) => s + (c % N), 0) / flash.length, ys = flash.reduce((s, c) => s + Math.floor(c / N), 0) / flash.length;
      k.pop(X + (xs + 0.5) * S, Y() + (ys + 0.5) * S, chain > 1 ? `Avalanche x${chain}` : `+${pts}`, '#fff', chain > 1 ? 34 + chain * 4 : 30);
      for (const c of flash) k.burst(X + ((c % N) + 0.5) * S, Y() + (Math.floor(c / N) + 0.5) * S, [GEM[g[c].c][0], GEM[g[c].c][1]], 4, 190, 6);
    }
    function place(i, px, py) {
      const p = tray[i], me = newId(); for (const [x, y] of p.cells) g[(y + py) * N + x + px] = { c: p.c, id: me, pop: 0.2 };
      tray[i] = null; k.add(p.cells.length); k.sfx.thud(); k.buzz('light'); k.sub(''); chain = 0;
      if (!fullLines(g).lines) streak = 0; clear();
    }
    const block = (c, x, y, s, gem) => {
      const [m, l, d] = GEM[gem], q = s * 0.16; c.fillStyle = d; c.beginPath(); c.roundRect(x + 1, y + 1, s - 2, s - 2, s * 0.13); c.fill();
      c.fillStyle = m; c.beginPath(); c.roundRect(x + 1, y + 1, s - 2, s - 2 - q * 0.8, s * 0.13); c.fill();
      c.fillStyle = l; c.beginPath(); c.moveTo(x + q, y + q); c.lineTo(x + s * 0.62, y + q); c.lineTo(x + q, y + s * 0.58); c.fill();
    };
    return {
      reset() { g = new Array(N * N).fill(null); id = 1; chain = streak = 0; st = 'idle'; t = time = 0; drag = null; flash = []; fall = null; deal(); if (!k.playing) for (let i = 0; i < 26; i++) { const c = N * N - 1 - Math.floor(i * 1.2); g[c] = { c: (c * 7) % 6, id: newId() }; } },
      save: () => (st === 'idle' ? { g: g.map((c) => c && [c.c, c.id]), tray: tray.map((p) => p && { cells: p.cells, c: p.c }), id, streak } : null),
      load(d) { g = d.g.map((c) => c && { c: c[0], id: c[1] }); tray = d.tray.map((p) => p && { ...p, pop: 0 }); id = d.id; streak = d.streak; k.sub(''); },
      revive() { // clears the middle four rows and lets the rest fall
        for (let i = N * 2; i < N * 6; i++) { if (g[i]) k.burst(X + ((i % N) + 0.5) * S, Y() + (Math.floor(i / N) + 0.5) * S, GEM[g[i].c][0], 5); g[i] = null; }
        k.sfx.thud(); k.shake(16); const r = settle(g); g = r.grid; fall = r.fell; deal(); st = 'fall'; t = 0; chain = 0;
      },
      down(x, y) {
        if (st !== 'idle' || y < trayY() - 70) return; const i = clamp(Math.floor(x / (W / 3)), 0, 2);
        if (tray[i]) { drag = { p: tray[i], i, x, y }; k.sfx.tick(); k.buzz('light'); }
      },
      move(x, y) { if (drag) { drag.x = x; drag.y = y; } },
      up(x, y, cancelled) { if (!drag) return; const s = cancelled ? null : spot(), { i, p } = drag; drag = null; if (s) place(i, ...s); else p.pop = 0.2; },
      place, get view() { return { g, tray, st }; }, layout: () => ({ S, X, Y: Y(), trayY: trayY() }),
      update(dt) {
        time += dt; t += dt; for (const p of tray) if (p) p.pop = Math.max(0, p.pop - dt); for (const c of g) if (c?.pop) c.pop = Math.max(0, c.pop - dt);
        if (st === 'flash' && t > 0.16) { for (const c of flash) g[c] = null; const r = settle(g); g = r.grid; fall = r.fell; st = 'fall'; t = 0; if (!r.moved) { st = 'idle'; streak++; chain = 0; if (!tray.some(Boolean)) deal(); check(); } }
        else if (st === 'fall' && t > 0.3) { fall = null; k.sfx.thud(); k.shake(6); clear(); }
      },
      draw(c) {
        const y0 = Y(); c.fillStyle = '#2a2320'; c.fillRect(-20, -20, W + 40, k.H + 40);
        ['#332a26', '#3b302a', '#43362e'].forEach((col, i) => { c.fillStyle = col; const y = k.H * (0.62 + i * 0.13); c.beginPath(); c.moveTo(-20, k.H + 20); for (let x = -20; x <= W + 20; x += 41) c.lineTo(x, y + Math.sin(x * 0.7 + i * 4) * 16); c.lineTo(W + 20, k.H + 20); c.fill(); });
        if (!k.home) {
        c.fillStyle = '#1b1614'; c.beginPath(); c.roundRect(X - 6, y0 - 6, S * N + 12, S * N + 12, 8); c.fill();
        c.fillStyle = '#29211e'; for (let i = 0; i < N * N; i++) c.fillRect(X + (i % N) * S + 1.5, y0 + Math.floor(i / N) * S + 1.5, S - 3, S - 3);
        }
        const drop = fall ? 1 - clamp(t / 0.24, 0, 1) ** 2 : 0, s = spot(); let will = null;
        if (s) { const test = g.slice(); for (const [x, y] of drag.p.cells) test[(y + s[1]) * N + x + s[0]] = { c: drag.p.c }; will = fullLines(test).hit; }
        g.forEach((cell, i) => {
          if (!cell) return; const x = X + (i % N) * S, y = y0 + Math.floor(i / N) * S - (fall ? fall[i] * S * drop : 0), z = 1 + Math.sin((cell.pop || 0) * 16) * 0.09;
          block(c, x + (S * (1 - z)) / 2, y + (S * (1 - z)) / 2, S * z, will?.has(i) ? drag.p.c : cell.c);
          if (will?.has(i)) { c.fillStyle = `rgba(255,255,255,${0.22 + Math.sin(time * 12) * 0.12})`; c.fillRect(x + 1, y + 1, S - 2, S - 2); }
          if (st === 'flash' && flash.includes(i)) { c.fillStyle = `rgba(255,255,255,${clamp(t * 7, 0, 1)})`; c.fillRect(x + 1, y + 1, S - 2, S - 2); }
        });
        if (s) { c.globalAlpha = 0.45; for (const [x, y] of drag.p.cells) block(c, X + (x + s[0]) * S, y0 + (y + s[1]) * S, S, drag.p.c); c.globalAlpha = 1; }
        if (k.home) return;
        tray.forEach((p, i) => {
          if (!p || drag?.i === i) return; const [w, h] = size(p.cells), q = Math.min(28, 122 / Math.max(w, h)) * (1 - Math.sin(p.pop * 10) * 0.25), ox = (W / 3) * (i + 0.5) - (w * q) / 2, oy = trayY() - (h * q) / 2;
          c.globalAlpha = st === 'idle' && !anyFit(g, p.cells) ? 0.35 : 1; for (const [x, y] of p.cells) block(c, ox + x * q, oy + y * q, q, p.c); c.globalAlpha = 1;
        });
        if (drag) { const [w, h] = size(drag.p.cells); for (const [x, y] of drag.p.cells) block(c, drag.x - (w * S) / 2 + x * S, drag.y - 74 - (h * S) / 2 + y * S, S, drag.p.c); }
      },
    };
  },
};
