// Can every stage be beaten? Expert bots start at each one: node scripts/stages.mjs [game] [stages] [tries]
import { execFile } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
const [only = 'all', stages = 30, tries = 8, from] = process.argv.slice(2);
const ids = ['loopsheep', 'cuddlepile', 'gumpanic', 'dangle', 'cleancut'].filter((id) => only === 'all' || only === id);
if (from === undefined) {
  const jobs = ids.flatMap((id) => Array.from({ length: Math.ceil(stages / 6) }, (_, i) => [id, stages, tries, i * 6 + 1])), out = {};
  await Promise.all(Array.from({ length: Math.max(1, cpus().length - 1) }, async () => {
    for (let j; (j = jobs.shift());) await new Promise((done) => execFile(process.execPath, [fileURLToPath(import.meta.url), ...j.map(String)], (e, o, err) => { (out[j[0]] ||= {})[j[3]] = e ? err.slice(-400) : o.trim(); done(); }));
  }));
  for (const id of ids) console.log(id.padEnd(11), Object.values(out[id]).join('  '));
  console.log('Each number: how many of', tries, 'tries got past that stage, from stage 1 on.');
} else {
  const { bots, start } = await import('../tests/harness.mjs');
  const id = ids[0], row = [];
  for (let n = +from; n < +from + 6 && n <= +stages; n++) {
    let won = 0;
    for (let i = 0; i < +tries; i++) {
      const run = start(id, n * 100 + i, { level: 10, upgrades: 2 }), k = run.k;
      run.g.jump(n); k.stages.length = 0;
      // Stop as soon as the next stage begins.
      let next = false; const stage = k.stage; k.stage = (...a) => { next = true; stage(...a); k.ended ||= {}; };
      bots[id](run, id === 'gumpanic' ? 0.4 : 1, 150);
      if (next) won++;
    }
    row.push(won);
  }
  console.log(row.join(' '));
}
