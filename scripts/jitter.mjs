// What trembles, jumps or gets stuck? Things that single pictures don't show: node scripts/jitter.mjs
import { bots, start } from '../tests/harness.mjs';
const things = {
  loopsheep: (g) => g.info.herd, cuddlepile: (g) => g.balls.map((b) => b), gumpanic: (g) => [...g.info.bugs, ...g.info.spikes], dangle: (g) => [g.spider, ...(g.lamps || [])].filter(Boolean),
};
const stages = { loopsheep: [1, 4, 6, 7, 11, 12, 15], cuddlepile: [1, 4, 6, 7, 12], gumpanic: [2, 7, 8, 9, 10, 13], dangle: [1, 2, 3, 4, 6, 7, 9] };
const skill = { loopsheep: 0.3, cuddlepile: 0.4, gumpanic: 0.2, dangle: 0.6 };
for (const id of Object.keys(things)) for (const stage of stages[id]) {
  let shake = 0, jump = 0, stuck = 0, frames = 0, worst = 0;
  for (let seed = 1; seed < 4; seed++) {
    const run = start(id, seed * 17), { g, k } = run; g.jump(stage);
    const was = new Map(), dir = new Map(), step = run.step;
    run.step = (...a) => {
      step(...a);
      for (const o of things[id](g)) {
        const p = was.get(o);
        if (p) {
          const dx = o.x - p[0], dy = o.y - p[1], d = Math.hypot(dx, dy), q = dir.get(o); frames++;
          if (d > 26 && !(id === 'loopsheep' && Math.abs(dx) > 300)) { jump++; worst = Math.max(worst, d); }
          if (q && d > 0.25 && q[2] > 0.25 && (dx * q[0] + dy * q[1]) / (d * q[2]) < -0.5) shake++;
          dir.set(o, [dx, dy, d]);
          if (id === 'gumpanic' && (o.vx || o.vy)) { o.box ??= [o.x, o.y, 0]; if (Math.hypot(o.x - o.box[0], o.y - o.box[1]) > 24) o.box = [o.x, o.y, 0]; else if ((o.box[2] += 1) > 180) stuck++; }
        }
        was.set(o, [o.x, o.y]);
      }
    };
    bots[id](run, skill[id], 22);
  }
  const s = (n) => (n / (frames / 60)).toFixed(2);
  console.log(id.padEnd(11), String(stage).padStart(2), `trembles ${s(shake)} a second`, `jumps ${jump}${jump ? ` (up to ${worst.toFixed(0)} px)` : ''}`, id === 'gumpanic' ? `stuck ${(100 * stuck / frames).toFixed(1)}% of the time` : '');
}
