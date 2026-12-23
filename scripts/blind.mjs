// Does it pay to play without looking? The same rounds, blind and watching: node scripts/blind.mjs [rounds]
import { writeFileSync } from 'node:fs';
import { bots, start, median } from '../tests/harness.mjs';
const N = +(process.argv[2] || 60), out = {}, LIMIT = 150;
const wait = (r, n) => { for (let i = 0; i < n && !r.k.ended; i++) r.step(); };
const blind = {
  loopsheep: (r) => { const { k, g, step } = r; while (!k.ended && k.time < LIMIT) { const x = 70 + k.rand() * 250, y = 200 + k.rand() * 500; g.down(x + 62, y); for (let i = 1; i <= 16; i++) { g.move(x + Math.cos(i * 0.4) * 62, y + Math.sin(i * 0.4) * 62); step(); } g.up(x + 62, y); step(); } },
  cuddlepile: (r) => { while (!r.k.ended && r.k.time < LIMIT) { r.g.shoot(-1.57); wait(r, 45); } },
  gumpanic: (r) => { const spots = [[0.25, 0.2], [0.75, 0.2], [0.25, 0.75], [0.75, 0.75], [0.5, 0.48]]; let i = 0; while (!r.k.ended && r.k.time < LIMIT) { const b = r.g.info.box, [x, y] = spots[i++ % 5]; r.g.down(b.x + x * b.w, b.y + y * b.h); wait(r, 55); r.g.up(); wait(r, 20); } },
  dangle: (r) => { while (!r.k.ended && r.k.time < LIMIT) { r.g.down(0, 0); wait(r, 35); r.g.up(0, 0); wait(r, 14); } },
};
const skill = { loopsheep: 0.35, cuddlepile: 0.5, gumpanic: 0.3, dangle: 0.5 };
for (const id of Object.keys(blind)) {
  const run = (f) => median(Array.from({ length: N }, (_, i) => { const r = start(id, i * 13 + 5); f(r); return r.k.score; }));
  out[id] = { blind: run(blind[id]), watching: run((r) => bots[id](r, skill[id], LIMIT)) };
}
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(out));
console.log(out);
