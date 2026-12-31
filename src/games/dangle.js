// Dangle: a spider swings from lantern to lantern. Hold to hang on, let go to fly. Every twelve lanterns a new place with a danger of its own.
import font from '@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2';
import { TAU, W, clamp, fine, must } from '../kit.js';
import { deck, listed } from '../deck.js';

const G = 1150, REACH = 330;
export const burnTime = (i) => Math.max(0.62, 3 - Math.min(i, 60) * 0.03 - Math.max(0, i - 60) * 0.006); // seconds a lantern lasts
const mix = (a, b, t) => { const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t))})`; };

export const SPAN = 12; // lanterns to the next place
// Every place has a sky and a danger of its own. word: what it is called when two dangers come together.
export const PLACES = {
  home: { name: 'Rooftops', line: '', sky: ['#1b1440', '#4b2a78'] },
  rise: { name: 'Fireworks', icon: '🎆', line: 'Hold on, they take off', word: 'take-offs', sky: ['#120d38', '#7b2d74'] },
  bob: { name: 'Harbor', icon: '⚓', line: 'The lanterns sway', word: 'swaying', sky: ['#132a55', '#2b6a8f'] },
  moon: { name: 'The moon', icon: '🌙', line: 'You weigh next to nothing', word: 'no weight', sky: ['#04050e', '#3d4266'] },
  bats: { name: 'Belfry', icon: '🦇', line: 'Mind the bats', word: 'bats', sky: ['#3b1d4f', '#c2476b'] },
  mirror: { name: 'Mirror lake', icon: '🪞', line: 'Everything the other way round', word: 'mirrors', sky: ['#0d3444', '#4fa39c'] },
  wind: { name: 'The pass', icon: '💨', line: 'Hold on, it’s windy', word: 'wind', sky: ['#5a2a4a', '#ff9e57'] },
  blue: { name: 'Haunted house', icon: '👻', line: 'Blue flames don’t last', word: 'blue flames', sky: ['#0f2320', '#4a3d80'] },
  spin: { name: 'Clock tower', icon: '🕰️', line: 'Round and round they go', word: 'circling', sky: ['#0d2f3f', '#2fa07f'] },
  tide: { name: 'High tide', icon: '🌊', line: 'The water is rising', word: 'high water', sky: ['#0a2145', '#3b78ad'] },
  dark: { name: 'Old mine', icon: '⛏️', line: 'Lights out', word: 'darkness', sky: ['#1d1226', '#5a3340'] },
  blink: { name: 'Funfair', icon: '🎡', line: 'Some lanterns blink', word: 'blinking', sky: ['#2b1055', '#d2416e'] },
};
export const ORDER = Object.keys(PLACES).slice(1); // as somebody new meets them
const NOT = [['bob', 'spin'], ['dark', 'blink'], ['moon', 'wind'], ['blue', 'bob'], ['blue', 'spin'], ['blue', 'blink']]; // together they'd be a matter of luck
export const fits = (a, b) => a !== b && !NOT.some((x) => x.includes(a) && x.includes(b));
const place = (has, n) => { const [a, b] = has.map((x) => PLACES[x]); return b ? { name: `Night ${n + 1}`, line: `${a.word[0].toUpperCase()}${a.word.slice(1)} and ${b.word}`, has, sky: a.sky } : { ...(a || PLACES.home), has }; };
// The way of one round, anew every time. Whoever is new gets to know the rooftops first. It has no end: `to(n)` deals on when somebody gets there.
export function journey(r, met = ORDER, fromHome = false) {
  const next = deck(r, ORDER, met, fits), road = fromHome ? [place([])] : [];
  road.to = (n) => { while (road.length <= n) road.push(place(next(), road.length)); return road[n]; };
  road.to(89); return road;
}
export const usual = journey(() => 0.5, [], true);

export default {
  id: 'dangle', name: 'Dangle', tag: 'Swing from lantern to lantern. Don’t look down.', hint: 'Hold to hang on. Let go to fly.', oneTouch: true,
  font: { name: 'Baloo', url: font },
  theme: { bg: '#1b1440', ink: '#fff4dc', accent: '#ffc44d', accentInk: '#3a1c4a', edge: '#c77d1d', r: '999px', veil: 'rgba(20,12,48,.74)' },
  par: 60,
  unit: 'stage',
  icon: '🕷️', surprises: PLACES,
  preview: (dice) => listed(journey(dice('places')).map((x) => x.has), PLACES, 1),
  goals: [
    { stat: 'lamps', total: true, text: 'Pass {n} lanterns', steps: [20, 80, 200, 400, 800] },
    { stat: 'skips', text: 'Skip {n} lanterns in one round', steps: [2, 5, 10, 16, 24] },
    { stat: 'flies', total: true, text: 'Catch {n} fireflies', steps: [10, 40, 100, 250, 500] },
    { stat: 'stage', text: 'Reach stage {n}', steps: [2, 3, 4, 5, 6, 8, 10] },
    { stat: 'score', text: 'Score {n} in one round', steps: [25, 60, 120, 200, 350, 600] },
    { stat: 'sharp', total: true, text: 'Let go perfectly {n} times', steps: [5, 20, 60, 150] },
    { stat: 'combo', text: 'Skip {n} times in a row', steps: [2, 3, 4, 5, 6] },
  ],
  boosts: [
    { id: "net", icon: "🥅", name: "Safety net", text: "Catches you once", max: 3 },
    { id: "burn", icon: "🕯️", name: "Slow wicks", text: "Lanterns last 25% longer", max: 2 },
    { id: "reach", icon: "🧵", name: "Long thread", text: "Reach lanterns further away", max: 2 },
    { id: "lure", icon: "✨", name: "Firefly lure", text: "They come to you", max: 2 },
    { id: "skip", icon: "😎", name: "Show-off", text: "One more point per skip", max: 3 },
    { id: "light", icon: "🪶", name: "Feather", text: "You fall more slowly", max: 2, at: 2 },
    { id: "bats", icon: "🦇", name: "Bat friend", text: "Bats leave you alone", max: 1, at: 3 },
    { id: "oil", icon: "🔦", name: "Lamp oil", text: "See more in the dark", max: 1, at: 5 },
    { id: "gold", icon: "🪙", name: "Golden flies", text: "Fireflies are worth 2", max: 1, at: 8 },
  ],
  upgrades: [
    { id: "reach", icon: "🕸️", name: "Silk glands", text: "A longer reach" },
    { id: "burn", icon: "🕯️", name: "Good wax", text: "Lanterns last longer" },
    { id: "lure", icon: "🌸", name: "Sweet smell", text: "Fireflies come closer" },
  ],
  looks: [
    { name: 'Coral', at: 1, dot: '#ff6f61', body: '#ff6f61', legs: '#ffd3c2', thread: '#fff4dc' },
    { name: 'Mint', at: 3, dot: '#5fe0b0', body: '#5fe0b0', legs: '#d4ffef', thread: '#b8ffe4' },
    { name: 'Bumble', at: 6, dot: '#ffd23f', body: '#ffd23f', legs: '#fff', thread: '#ffd23f', stripes: '#3a1c4a' },
    { name: 'Ghost', at: 10, dot: '#f4f1ff', body: '#f4f1ff', legs: '#cfc6ff', thread: '#cfc6ff' },
    { name: 'Neon', at: 15, dot: '#ff3df0', body: '#ff3df0', legs: '#3dfff0', thread: '#3dfff0', stripes: '#3dfff0' },
  ],
  create(k) {
    let area = null, road = usual, sea = 0, flip = 1, lunar = 0, early = 0, stage, here, flies, bats, wind, gust, combo, dark, stun, offered, nets, owed, sharp, why;
    let p, lamps, cam, rope, waiting, passed, flight, time, trail, hills;
    const on = (x) => here.includes(x), floor = () => Math.min(k.H, 850) * (1 - sea * 0.2) + 30; // the tide comes up; in the tall window of an iPad on the rooftops: from further down the net couldn't throw anybody back up
    function lamp(i) {
      const r = k.dice(`lantern ${i}`); // today's run hangs them in the same places for everyone
      const prev = lamps[lamps.length - 1], hard = Math.min(i / 80, 1), has = road.to(Math.floor(Math.max(0, i - 1) / SPAN)).has, gap = (128 + hard * 70 + r() * (i < 3 ? 50 : i < 14 ? 95 : i < 30 ? 125 : 150)) * (has.includes('moon') ? 1.12 : 1);
      const x = prev ? prev.x0 + gap : 235, /* from where it hangs, not from where it has swung to */ y = Math.max(k.top + 78, Math.min(k.H, 850) * (0.17 + r() * ((i < 3 ? 0.12 : i < 14 ? 0.2 : 0.3) + hard * 0.05)));
      if (prev && !k.home) {
        const mid = (x + prev.x0) / 2, low = Math.max(y, prev.y0);
        if (r() < 0.7) for (let j = -1; j < 2; j++) flies.push({ x: mid + j * 26, y: low + 95 + r() * 20 - Math.abs(j) * 14 });
        if (has.includes('bats') && r() < 0.45) bats.push({ x: mid, y0: low + 40 + r() * 90, y: -99, s: r() * 6 });
      }
      return { x, y, y0: y, x0: x, bob: has.includes('bob') ? 26 + hard * 22 : 0, spin: has.includes('spin') ? (i % 2 ? 1 : -1) * 30 : 0, blink: has.includes('blink') && i % 2 === 0, rise: has.includes('rise'), blue: has.includes('blue') && i % 2 === 1, i, lit: 0, burn: 0, life: burnTime(i) * (has.includes('moon') ? 1.35 : 1) * (has.includes('blue') && i % 2 === 1 ? 0.5 : 1) * (1 + k.has('burn') * 0.25 + k.up('burn') * 0.04) };
    }
    const fill = () => { while (lamps[lamps.length - 1].x < cam + W * 2.4) lamps.push(lamp(lamps.length ? lamps[lamps.length - 1].i + 1 : 0)); };
    const where = () => k.sub(`${stage + 1}. ${road.to(stage).name}`);
    function target() { // the lantern the next thread would reach
      let best = null, bd = 1e9;
      for (const l of lamps) {
        if (l.burn >= l.life || l.off) continue;
        const dx = l.x - p.x, d = Math.hypot(dx, l.y - p.y);
        if (d < REACH + (passed < SPAN ? 60 : 0) + k.has('reach') * 45 + k.up('reach') * 9 && dx > -30 && l.y < p.y + 20) { const v = d + (dx < 20 ? 160 : 0); if (v < bd) { bd = v; best = l; } }
      }
      return best;
    }
    function grab() {
      const l = target();
      if (!l) { k.sfx.tick(); early = 0.22; why = 'No lantern in reach'; return; } // pressed a moment too soon: it still counts
      early = 0;
      rope = { l, len: Math.max(50, Math.hypot(l.x - p.x, l.y - p.y)) };
      flight = 0;
      if (owed) { k.add(owed); k.say(`Skipped and caught! +${owed}`, '#ffc44d', 25); k.sfx.note(passed % 10 + 4); k.shake(5); k.buzz('medium'); owed = 0; } // a skip pays when the next lantern is caught
      k.sfx.note((passed % 10) + 1, 0.1); k.buzz('light');
    }
    function drop(mine) {
      if (!rope) return;
      const a = Math.atan2(p.x - rope.l.x, p.y - rope.l.y); if (mine) why = a < 0.3 ? 'You let go too early' : a > 1.15 ? 'You let go too late' : p.vx < 0 ? 'You let go swinging back' : 'You missed the next lantern'; // letting go on the way up, at about 45 degrees, carries furthest
      if (mine && p.vx > 0 && a > 0.62 && a < 0.92) { sharp++; const n = Math.min(sharp, 5); k.add(n); k.count('sharp'); k.say(sharp > 1 ? `Perfect x${sharp} +${n}` : 'Perfect!', '#fff4dc', 20 + n * 2); spark(p.x, p.y, ['#ffc44d', '#fff'], 6 + n * 2, 150, 4); k.sfx.note(4 + n); p.vx *= 1.05; } else if (mine) sharp = 0;
      if (rope.l.rise) { rope.l.fly = 1; rope.l.burn = rope.l.life; } // off it goes
      rope = null; p.vx *= 1.06; p.vy *= 1.06; if (p.vy < 0) p.vy -= 40;
      k.sfx.whoosh();
    }
    // Where something is on the screen. On the mirror lake that's the other side.
    const at = (x) => (flip < 0 ? W - (x - cam) : x - cam), spark = (x, y, ...how) => k.burst(at(x), y, ...how), word = (x, y, ...how) => k.pop(at(x), y, ...how);
    const api = {
      reset() {
        const met = k.met(ORDER), daily = k.mode === 'daily'; road = k.home ? usual : journey(k.dice('places'), daily ? ORDER : met, !daily && met.length < 3); sea = 0; flip = 1; area = [k.top, Math.min(k.H, 850)];
        cam = 0; flies = []; bats = []; stage = 0; here = road[0].has; wind = gust = combo = dark = stun = owed = sharp = 0; why = ''; nets = k.newbie ? 2 : 1; offered = false; lamps = []; lamps.push(lamp(0)); if (k.home) { lamps[0].y = lamps[0].y0 = k.slot.y - k.slot.h * 0.36; lamps[0].x = lamps[0].x0 = W / 2; } fill(); rope = null; early = 0; waiting = true; passed = 0; flight = 0; time = 0; trail = []; if (k.playing && !k.newbie) where(); if (k.playing && here.length) { k.title(road[0].name, road[0].line); k.meet(...here); } if (on('mirror')) flip = -1;
        p = { x: 110, y: k.home ? k.slot.y + k.slot.h * 0.2 : lamps[0].y + 150, vx: 120, vy: 0 };
        hills = [0.25, 0.5].map((s, j) => ({ s, seed: 3 + j * 5 }));
      },
      revive() {
        const l = lamps.find((q) => q.x > p.x - 60 && q.x > cam + 120) || lamps[lamps.length - 2];
        l.burn = 0; p = { x: l.x - 125, y: l.y + 150, vx: 160, vy: 0 }; cam = p.x - 110; rope = null; early = 0; waiting = true; trail = []; flight = 0; stun = combo = owed = 0; nets = Math.max(nets, 1); bats = bats.filter((b) => Math.abs(b.x - p.x) > 260); // a second chance has to be one: with a net
      },
      boosted(id) { if (id === 'net') nets++; if (id === 'burn') for (const l of lamps) l.life *= 1.2; waiting = true; },
      // In the air: whoever leaves has let go. The spider waits there for the next touch, as after a pause.
      save: () => ({
        area: area.map(fine), p: [p.x, p.y, p.vx, p.vy].map(fine), cam: fine(cam), passed, flight, time: fine(time), combo, owed, sharp, nets, why, air: [wind, gust, sea, dark, lunar, flip, stun].map(fine),
        lamps: lamps.map((l) => [...[l.x, l.y, l.x0, l.y0, l.bob, l.spin, l.i, l.lit, l.burn, l.life, l.fly || 0].map(fine), ...[l.blink, l.rise, l.blue, l.off, l.done].map(Boolean)]),
        flies: flies.map((f) => [fine(f.x), fine(f.y)]), bats: bats.map((b) => [b.x, b.y0, b.y, b.s].map(fine)), road: road.slice(stage, stage + 40).map((q) => q.has),
      }),
      load(d) {
        const all = (list, n) => Array.from({ length: n }, (_, i) => must(list[i]));
        passed = Math.max(0, Math.floor(must(d.passed))); stage = Math.floor(passed / SPAN); road.to(stage); d.road.forEach((has, i) => { road[stage + i] = place(has.filter((x) => PLACES[x]?.word), stage + i); }); here = road.to(stage).has;
        const [x, y, vx, vy] = all(d.p, 4); p = { x, y, vx, vy }; cam = must(d.cam); [wind, gust, sea, dark, lunar, flip, stun] = all(d.air, 7); if (Math.abs(x - cam) > 2 * W) throw new Error('nowhere near');
        flight = must(d.flight); time = must(d.time); combo = must(d.combo); owed = must(d.owed); sharp = must(d.sharp); nets = must(d.nets); why = String(d.why || ''); offered = false; rope = null; early = 0; trail = [];
        lamps = d.lamps.map((l) => { const [lx, ly, x0, y0, bob, spin, i, lit, burn, life, fly] = all(l, 11), [blink, rise, blue, off, done] = l.slice(11).map(Boolean); return { x: lx, y: ly, x0, y0, bob, spin, i: Math.max(0, i), lit, burn, life, fly, blink, rise, blue, off, done }; }); if (!lamps.length) throw new Error('no lanterns');
        flies = d.flies.map((f) => { const [fx, fy] = all(f, 2); return { x: fx, y: fy }; }); bats = d.bats.map((b) => { const [bx, y0, by, s] = all(b, 4); return { x: bx, y0, y: by, s }; });
        area = all(d.area, 2); if (area[1] - area[0] < 100) throw new Error('no room'); api.resize(); waiting = true; where(); // the screen may have another shape by now
      },
      resumed() { waiting = true; }, // or whoever comes back from a call falls at once
      resize() { // an iPad's window or a folding iPhone changes its shape: everything moves along, and the spider waits
        const was = area; area = [k.top, Math.min(k.H, 850)]; if (!was || !lamps || k.home || (was[0] === area[0] && was[1] === area[1])) return;
        const y = (v) => area[0] + ((v - was[0]) * (area[1] - area[0])) / (was[1] - was[0]); drop(); waiting = true; trail = []; p.y = y(p.y);
        for (const l of lamps) { l.y = y(l.y); l.y0 = y(l.y0); } for (const f of flies) f.y = y(f.y); for (const b of bats) b.y0 = y(b.y0);
      },
      down() { waiting = false; grab(); },
      up(x, y, cancelled) { early = 0; drop(!cancelled); },
      jump(n, how) { road.to(n); if (Array.isArray(how)) { road[n - 1] = { ...PLACES[how[0] || 'home'], has: how }; } stage = n - 1; passed = stage * SPAN; here = road.to(stage).has; flip = on('mirror') ? -1 : 1; sea = 0; const s = lamps[0].i; for (const l of lamps) l.i += passed + 1 - s; const from = lamps[0]; from.i = passed + 1; lamps = [from]; flies = []; bats = []; fill(); where(); if (here.length) { k.title(road.to(stage).name, `Stage ${n}. ${road.to(stage).line}`); k.meet(...here); } },
      get spider() { return p; }, get lamps() { return lamps; },
      get me() { return { ...p, rope: !!rope, angle: rope ? Math.atan2(p.x - rope.l.x, p.y - rope.l.y) : 0, waiting }; }, target,
      update(dt, state) {
        time += dt; dark += ((on('dark') ? 1 : 0) - dark) * Math.min(1, dt * 1.5); lunar += ((on('moon') ? 1 : 0) - lunar) * Math.min(1, dt * 2); flip = clamp(flip + (on('mirror') ? -1 : 1) * dt * 4, -1, 1);
        for (const l of lamps) {
          l.y = l.y0 + Math.sin(time * 1.7 + l.i * 2) * l.bob + Math.sin(time * 1.5 * Math.sign(l.spin) + l.i) * Math.abs(l.spin);
          l.x = l.x0 + Math.cos(time * 1.5 * Math.sign(l.spin) + l.i) * Math.abs(l.spin);
          if (l.rise && rope?.l === l) l.y0 = Math.max(k.top + 34, l.y0 - 105 * dt);
          if (l.fly) { l.fly += dt; l.y0 -= 640 * dt; if (l.fly && l.y0 < k.top + 10) { l.fly = 0; spark(l.x, l.y, ['#ffd23f', '#ff5fa2', '#4cc9f0', '#fff'], 26, 260, 5); k.sfx.note(9, 0.08); } }
          l.off = l.blink && rope?.l !== l && (time * 0.8 + l.i * 0.37) % 1 > 0.72;
        }
        for (const b of bats) b.y = b.y0 + Math.sin(time * 2.6 + b.s) * 55;
        if (state === 'over') { p.y = Math.min(p.y + 500 * dt, k.H + 200); return; }
        if (state === 'home') { const l = lamps[0], a = Math.sin(time * 1.5) * 0.3, r = k.slot.h * 0.58; l.lit = 1; p.x = l.x + Math.sin(a) * r; p.y = l.y + Math.cos(a) * r; p.vx = Math.cos(time * 1.5) * 260; return; } // dangles, as promised
        if (waiting) return;
        const real = dt; dt *= 1 + Math.min(passed / 260, 0.7);
        if (early > 0) { early -= dt; if (!rope && stun <= 0 && target()) grab(); }
        stun -= dt; gust += dt; sea += ((on('tide') ? 1 : 0) - sea) * Math.min(1, dt * 0.45); wind += ((on('wind') ? (Math.sin(gust * 0.9) > 0 ? 210 : -240) : 0) - wind) * Math.min(1, dt * 3);
        const steps = Math.max(1, Math.round(real * 180)); // equally fine steps on a slow phone and a fast one, or the ranking wouldn't be fair
        for (let s = 0; s < steps; s++) {
          const h = dt / steps; p.vx += wind * h;
          p.vy += G * (on('moon') ? 0.52 : 1) * (1 - k.has('light') * 0.1) * h;
          if (rope) {
            const v = Math.hypot(p.vx, p.vy) || 1, push = v < 620 ? 330 * (on('moon') ? 0.7 : 1) : 0; // with the full push a swing on the moon went over the top, and most people let go too late
            p.vx += (p.vx / v) * push * h; p.vy += (p.vy / v) * push * h;
            rope.len = Math.max(60, rope.len - 34 * h);
          }
          { const v = Math.hypot(p.vx, p.vy); if (v > 860) { p.vx *= 860 / v; p.vy *= 860 / v; } } // faster than this no eye can follow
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
          if (rope.l.burn >= rope.l.life) { word(rope.l.x, rope.l.y + 40, 'Burnt out!', '#ffc44d', 24); spark(rope.l.x, rope.l.y, rope.l.blue ? '#7fd4ff' : '#ff8a3d', 16); drop(); why = 'The lantern burnt out'; }
        }
        for (const l of lamps) {
          if (l.done || l.x > p.x) continue;
          l.done = true; passed++; k.count('lamps');
          if (!l.lit) flight++;
          const skip = !l.lit && !rope; combo = skip ? combo + 1 : l.lit ? combo : 0;
          const bonus = skip ? 1 + Math.min(combo, 5) + k.has('skip') : 1; if (skip) { k.count('skips'); k.peak('combo', combo); }
          if (skip) owed += bonus; else k.add(bonus);
          if (skip) { spark(l.x, l.y, ['#ffc44d', '#fff'], 18); }
          if (passed % SPAN === 0) { stage++; const { name, line, has } = road.to(stage); here = has; gust = 0; k.meet(...has); k.add(5); k.stage(name, line, stage < 6 || stage % 2 === 0); offered = true; where(); k.peak('stage', stage + 1); }
        }
        flies = flies.filter((f) => {
          if (Math.hypot(f.x - p.x, f.y - p.y) < 30 + k.has('lure') * 24 + k.up('lure') * 5) { k.add(1 + k.has('gold')); k.count('flies'); k.sfx.note(Math.floor(f.x / 26) % 5 + 3, 0.07); spark(f.x, f.y, '#d8ff7a', 5, 110, 4); return false; }
          return f.x > cam - 60;
        });
        for (const b of bats) if (stun <= 0 && !k.has('bats') && Math.hypot(b.x - p.x, b.y - p.y) < 24) { stun = 1; rope = null; combo = 0; p.vx *= 0.55; p.vy = -230; why = 'A bat knocked you off'; word(p.x, p.y - 34, 'Bonk!', '#ff9a8a', 28); k.shake(9); k.sfx.thud(); k.buzz('heavy'); }
        bats = bats.filter((b) => b.x > cam - 60);
        cam += (p.x - W * 0.3 - cam) * Math.min(1, dt * 9);
        lamps = lamps.filter((l) => l.x > cam - 120); fill();
        trail.push([p.x, p.y]); if (trail.length > 16) trail.shift();
        if (passed === 2) where();
        if (p.y > floor() && nets > 0) { nets--; rope = null; p.y = floor() - 4; p.vy = -980; p.vx = Math.max(p.vx, 200); word(p.x, floor() - 120, 'Saved!', '#ffc44d', 34); k.sfx.win(); k.buzz('heavy'); k.shake(8); }
        if (offered) { offered = false; if (k.playing === false) waiting = true; } // hang in the air until the next touch
        if (p.y > floor()) { drop(); k.sfx.fail(); k.shake(12); k.buzz('error'); if (sea > 0.4) { spark(p.x, floor() - 20, ['#bfe6ff', '#fff'], 30, 300, 7); k.sfx.thud(); } k.over({ cause: why || 'You missed the lantern', note: `${stage + 1}. ${road.to(stage).name}` }); }
      },
      draw(c) {
        const phase = passed / SPAN, a = road.to(Math.floor(phase)).sky, b = road.to(Math.floor(phase) + 1).sky, f = clamp((phase % 1) * 3 - 2, 0, 1);
        const sky = c.createLinearGradient(0, 0, 0, k.H); sky.addColorStop(0, mix(a[0], b[0], f)); sky.addColorStop(1, mix(a[1], b[1], f));
        c.fillStyle = sky; c.fillRect(-20, -20, W + 40, k.H + 40);
        const turned = Math.abs(flip) < 0.06 ? 0.06 : flip; c.save(); if (turned !== 1) { c.translate(W / 2, 0); c.scale(turned, 1); c.translate(-W / 2, 0); } // on the mirror lake the whole world is the other way round
        c.fillStyle = 'rgba(255,244,220,.55)';
        for (let i = 0; i < 40; i++) { const x = (((i * 97.3 - cam * 0.06) % (W + 20)) + W + 20) % (W + 20); c.fillRect(x, (i * 53.7) % (k.H * 0.6), 2, 2); }
        if (!k.home || k.slot.h > 190) { const x = W * (k.home ? 0.2 : 0.88) - ((cam * 0.012) % (W * 1.5)), at = x < -60 ? x + W * 1.5 : x, y = k.home ? k.slot.y - k.slot.h * 0.28 : k.H * 0.13 + 34; const g = c.createRadialGradient(at, y, 20, at, y, 110); g.addColorStop(0, 'rgba(255,244,220,.2)'); g.addColorStop(1, 'rgba(255,244,220,0)'); c.fillStyle = g; c.fillRect(at - 110, y - 110, 220, 220); c.fillStyle = 'rgba(240,232,255,.3)'; c.beginPath(); c.arc(at, y, 33, 0, TAU); c.fill(); c.fillStyle = 'rgba(40,20,80,.13)'; for (const [mx, my, r] of [[-10, -8, 8], [11, 6, 6], [-4, 14, 5]]) { c.beginPath(); c.arc(at + mx, y + my, r, 0, TAU); c.fill(); }
          if (lunar > 0.02) { c.save(); c.globalAlpha = lunar; c.fillStyle = '#2f7fd6'; c.beginPath(); c.arc(at, y, 33, 0, TAU); c.fill(); c.clip(); c.fillStyle = '#5fc46a'; for (const [mx, my, w, h, a] of [[-14, -10, 15, 10, 0.5], [13, 5, 11, 15, -0.3], [-12, 19, 9, 6, 0], [16, -21, 9, 5, 0.4]]) { c.beginPath(); c.ellipse(at + mx, y + my, w, h, a, 0, TAU); c.fill(); } c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; for (const [a, b] of [[-14, 4], [6, -5], [20, 3]]) { c.beginPath(); c.moveTo(at - 40, y + a); c.quadraticCurveTo(at, y + a + b * 3, at + 40, y + a - b); c.stroke(); } c.restore(); } }
        if (lunar > 0.02) { // no town on the moon, only hills and craters
          c.globalAlpha = lunar; for (const [j, col, dark2] of [[0, '#4d5272', '#3c4060'], [1, '#2c3050', '#20233c']]) { const off = cam * (0.25 + j * 0.25), top = (x) => k.H * (0.83 + j * 0.08) + Math.sin((x + off) * 0.013 + j * 2) * 24 + Math.sin((x + off) * 0.031 + j) * 9; c.fillStyle = col; c.beginPath(); c.moveTo(-20, k.H + 30); for (let x = -20; x <= W + 22; x += 14) c.lineTo(x, top(x)); c.lineTo(W + 22, k.H + 30); c.fill(); c.fillStyle = dark2; for (let i = Math.floor(off / 90) - 1; i < off / 90 + 6; i++) { const x = i * 90 - off + (i * 37) % 40, w = 13 + ((i * 53) % 17 + 17) % 17; c.beginPath(); c.ellipse(x, top(x) + 20 + ((i * 29) % 22 + 22) % 22, w, w * 0.34, 0, 0, TAU); c.fill(); } } c.globalAlpha = 1;
        }
        if (lunar < 0.98) hills.forEach(({ s, seed }, j) => { // rooftops of a sleeping town
          c.globalAlpha = 1 - lunar; c.fillStyle = `rgba(12,6,34,${0.34 + j * 0.3})`;
          const w = 74 + j * 22, off = cam * s, first = Math.floor(off / w);
          for (let i = first - 1; i < first + 9; i++) {
            const q = Math.abs(Math.sin(i * 12.9 + seed) * 43758) % 1, h = k.H * (0.17 - j * 0.07) + q * 70, x = i * w - off, y = k.H - h;
            c.beginPath(); c.moveTo(x, k.H + 30); c.lineTo(x, y); c.lineTo(x + w / 2, y - 18 - q * 26); c.lineTo(x + w, y); c.lineTo(x + w, k.H + 30); c.fill();
            const was = c.fillStyle; c.fillStyle = `rgba(255,196,77,${0.2 + j * 0.22})`; for (let e = 0; e < 4; e++) if ((q * 1000 * (e + 3)) % 5 < 1.7 && !k.home) c.fillRect(x + w * (0.26 + (e % 2) * 0.36), y + 16 + Math.floor(e / 2) * 24, 7 + j * 2, 9 + j * 2); c.fillStyle = was; // somebody is still up
          }
          c.globalAlpha = 1;
        });
        c.save(); c.translate(-cam, 0);
        const aim = k.playing && !rope ? target() : null;
        for (const l of lamps) {
          const left = l.off ? 0 : 1 - l.burn / l.life, sway = Math.sin(time * 1.4 + l.i) * 3;
          c.strokeStyle = 'rgba(12,6,34,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(l.x, -20); c.lineTo(l.x + sway, l.y - 16); c.stroke();
          if (left > 0) {
            const R = 34 + (l === aim ? 22 : 0) + l.lit * 26, gl = c.createRadialGradient(l.x + sway, l.y, 4, l.x + sway, l.y, R);
            const hue = l.blue ? '110,200,255' : '255,196,77'; gl.addColorStop(0, `rgba(${hue},${0.35 + 0.35 * left})`); gl.addColorStop(1, `rgba(${hue},0)`); c.fillStyle = gl; c.fillRect(l.x - R - 4, l.y - R, R * 2 + 8, R * 2);
          }
          c.fillStyle = l.fly ? '#ff5fa2' : left > 0 ? (l.blue ? (l.lit ? '#d6f3ff' : '#56b8f5') : l.lit ? '#ffd97a' : '#ff9a4a') : '#4a3a5c';
          c.beginPath(); c.ellipse(l.x + sway, l.y, 14, 16, 0, 0, TAU); c.fill();
          c.fillStyle = '#5b2333'; c.fillRect(l.x + sway - 7, l.y - 18, 14, 4); c.fillRect(l.x + sway - 7, l.y + 14, 14, 4);
          if (l.fly || (l.rise && rope?.l === l)) for (let i = 0; i < 5; i++) { const e = (time * 3 + i * 0.2) % 1; c.globalAlpha = 1 - e; c.fillStyle = ['#fff3a8', '#ffb01f', '#ff5fa2'][i % 3]; c.beginPath(); c.arc(l.x + sway + Math.sin(i * 7 + time * 20) * 5, l.y + 20 + e * 42, 5.5 - e * 4, 0, TAU); c.fill(); c.globalAlpha = 1; } // a tail of sparks
          if (k.playing && !rope && l !== aim && left > 0 && l.x > p.x - 30 && l.y < p.y + 20 && Math.hypot(l.x - p.x, l.y - p.y) < REACH) { c.strokeStyle = 'rgba(255,244,220,.45)'; c.lineWidth = 2; c.beginPath(); c.arc(l.x, l.y, 23, 0, TAU); c.stroke(); }
          if (l === aim) { c.strokeStyle = '#fff4dc'; c.lineWidth = 2.5; c.beginPath(); c.arc(l.x, l.y, 25 + Math.sin(time * 7) * 2, 0, TAU); c.stroke(); }
        }
        for (const f of flies) { const y = f.y + Math.sin(time * 4 + f.x) * 3; c.fillStyle = 'rgba(216,255,122,.25)'; c.beginPath(); c.arc(f.x, y, 9, 0, TAU); c.fill(); c.fillStyle = '#d8ff7a'; c.beginPath(); c.arc(f.x, y, 3.6, 0, TAU); c.fill(); }
        for (const b of bats) { const w = Math.sin(time * 14 + b.s) * 9; c.fillStyle = '#0c0622'; c.beginPath(); c.moveTo(b.x, b.y - 5); c.quadraticCurveTo(b.x - 14, b.y - 16 - w, b.x - 27, b.y - w); c.quadraticCurveTo(b.x - 14, b.y - 2, b.x, b.y + 8); c.quadraticCurveTo(b.x + 14, b.y - 2, b.x + 27, b.y - w); c.quadraticCurveTo(b.x + 14, b.y - 16 - w, b.x, b.y - 5); c.fill(); c.strokeStyle = 'rgba(255,154,138,.8)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#ff5a4a'; c.beginPath(); c.arc(b.x - 4, b.y, 2, 0, TAU); c.arc(b.x + 4, b.y, 2, 0, TAU); c.fill(); }
        trail.forEach(([x, y], i) => { c.globalAlpha = (i / trail.length) * 0.4; c.fillStyle = '#fff4dc'; c.beginPath(); c.arc(x, y, (i / trail.length) * 8, 0, TAU); c.fill(); });
        c.globalAlpha = 1;
        if (k.home) { c.strokeStyle = k.look.thread; c.lineWidth = 3; c.beginPath(); c.moveTo(lamps[0].x, lamps[0].y + 16); c.lineTo(p.x, p.y); c.stroke(); }
        if (rope) { c.strokeStyle = k.look.thread; c.lineWidth = 2.5; c.beginPath(); c.moveTo(rope.l.x, rope.l.y); c.lineTo(p.x, p.y - 8); c.stroke(); }
        { // the spider: round, big-eyed, and leaning into its flight
          c.save(); c.translate(p.x, p.y); { const z = k.home ? clamp(k.slot.h / 120, 1, 2.7) : 1.2; c.scale(z, z); } c.rotate(clamp(p.vx / 1500, -0.4, 0.4)); c.strokeStyle = k.look.legs; c.lineWidth = 3.4; c.lineCap = 'round';
          for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const w = Math.sin(time * 12 + i) * 2; c.beginPath(); c.moveTo(s * 8, -4 + i * 4); c.quadraticCurveTo(s * 20, -14 + i * 7 + w, s * 24, -2 + i * 7 + w); c.stroke(); }
          c.fillStyle = k.look.body; c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.fill(); if (k.look.stripes) { c.fillStyle = k.look.stripes; c.fillRect(-10, -10, 4, 20); c.fillRect(-3, 5, 4, 9); }
          c.fillStyle = '#fff'; c.beginPath(); c.arc(-1, -3, 5.5, 0, TAU); c.arc(9, -3, 5, 0, TAU); c.fill();
          c.fillStyle = '#120a2a'; c.beginPath(); c.arc(1, -2.5, 2.6, 0, TAU); c.arc(11, -2.5, 2.4, 0, TAU); c.fill();
          c.fillStyle = '#5a1230'; c.beginPath(); c.arc(4, 6, 2.6, 0, Math.PI); c.fill(); c.restore();
        }
        c.restore();
        if (sea > 0.02) { // the tide
          const y = floor() - 14; for (const [dy, col, sp] of [[-9, 'rgba(120,200,240,.45)', 1.3], [0, 'rgba(40,120,180,.75)', -1.8], [12, 'rgba(14,60,110,.9)', 1.1]]) { c.fillStyle = col; c.beginPath(); c.moveTo(-20, k.H + 40); for (let x = -20; x <= W + 24; x += 12) c.lineTo(x, y + dy + Math.sin((x + cam * 0.9) * 0.035 + time * sp) * 5); c.lineTo(W + 24, k.H + 40); c.fill(); }
        }
        c.restore();
        if (Math.abs(wind) > 60) { c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; for (let j = 0; j < 9; j++) { const x = ((((j * 71 + time * wind * 2.4) % 460) + 460) % 460) - 30, y = ((j * 137) % 100) / 100 * k.H * 0.8 + 60; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sign(wind) * 46, y); c.stroke(); } }
        if (dark > 0.02) { const g = c.createRadialGradient(at(p.x), p.y, 60 + k.has('oil') * 90, at(p.x), p.y, 270 + k.has('oil') * 150); g.addColorStop(0, 'rgba(5,3,16,0)'); g.addColorStop(1, `rgba(5,3,16,${0.95 * dark})`); c.fillStyle = g; c.fillRect(-20, -20, W + 40, k.H + 40); }
        if (waiting && k.playing) { // stays until the touch comes: somebody may be back from a phone call
          c.globalAlpha = 0.8 + Math.sin(time * 4) * 0.2; c.fillStyle = '#fff4dc'; c.font = '25px Baloo, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(passed ? 'Hold to go on' : 'Hold to start', W / 2, k.H * 0.62); c.globalAlpha = 1;
        }
      },
    };
    return api;
  },
};
