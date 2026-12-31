// How long does a round last, and what does it score? node scripts/balance.mjs [game] [rounds]. WEEKEND=1 in front: on the twin weekend (src/weekend.js)
// Every game and skill runs in its own process, a few at a time.
import { execFile } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
const [only = 'all', rounds = 24, skill] = process.argv.slice(2), career = +(process.env.CAREER || 0); // CAREER=1: everything unlocked and bought
const ids = ['loopsheep', 'cuddlepile', 'gumpanic', 'dangle', 'cleancut'].filter((id) => only === 'all' || only === id);
if (skill === undefined) {
  const jobs = ids.flatMap((id) => [0, 0.5, 1].map((s) => [id, rounds, s])), out = [];
  await Promise.all(Array.from({ length: Math.max(1, cpus().length - 1) }, async () => {
    for (let j; (j = jobs.shift());) await new Promise((done) => execFile(process.execPath, [fileURLToPath(import.meta.url), ...j.map(String)], (e, o, err) => { out.push(e ? String(err) : o); done(); }));
  }));
  console.log(out.sort().join('').trim());
} else {
  const { bots, start } = await import('../tests/harness.mjs');
  const id = ids[0], t = [], s = [], more = [];
  for (let i = 0; i < +rounds; i++) { const run = start(id, i * 77 + 5, { ...(career && { level: 20, upgrades: 5 }), ...(process.env.WEEKEND && { weekend: +process.env.WEEKEND }) }); bots[id](run, +skill, 420); t.push(run.k.time); s.push(run.k.score); more.push(run.k.run.day || run.k.run.night || run.k.run.level || run.k.run.stage || 1); }
  const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * p)].toFixed(0);
  console.log(id.padEnd(11), `skill ${skill}`.padEnd(10), `seconds ${q(t, 0.1)} / ${q(t, 0.5)} / ${q(t, 0.9)}`.padEnd(26), `score ${q(s, 0.1)} / ${q(s, 0.5)} / ${q(s, 0.9)}`, `stage ${q(more, 0.1)} / ${q(more, 0.5)} / ${q(more, 0.9)}`);
}
