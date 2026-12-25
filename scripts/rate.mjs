// Is a round the same on a slow phone (30 pictures a second, as in Low Power Mode), a normal one (60) and a fast one (120)? node scripts/rate.mjs <game> [skill] [rounds]
import { bots, start, median } from '../tests/harness.mjs';
const [id, skill] = [process.argv[2], +(process.argv[3] || 0.6)], N = +(process.argv[4] || 60);
for (const fps of [30, 60, 120]) {
  const time = [], score = [], stage = [];
  for (let i = 0; i < N; i++) {
    const run = start(id, i * 31 + 7), { k, g } = run; let odd = 0;
    const tick = (dt) => { g.update(dt, 'play'); if (k.later) { const b = k.later; k.later = null; g.boosted?.(b); } };
    run.step = () => { k.time += 1 / 60; if (fps === 60) tick(1 / 60); else if (fps === 120) { tick(1 / 120); if (!k.ended) tick(1 / 120); } else if (++odd % 2 === 0) tick(1 / 30); };
    bots[id](run, skill, 300);
    time.push(k.time); score.push(k.score); stage.push(k.stages.length);
  }
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  console.log(id.padEnd(11), `${fps} fps`.padEnd(8), `seconds ${median(time).toFixed(0)} (mean ${mean(time).toFixed(0)})`.padEnd(26), `score ${median(score)} (mean ${mean(score).toFixed(0)})`.padEnd(30), `stages ${mean(stage).toFixed(1)}`);
}
