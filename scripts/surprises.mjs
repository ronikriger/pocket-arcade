// How hard is each surprise of a game? Bots of a given skill start right there: node scripts/surprises.mjs <game> [skills] [stages] [tries] [ufo,night+fire,none]
//   node scripts/surprises.mjs dangle -0.35,0.5 2,5,10
// Skills of ordinary players (see LEVEL in scripts/players.mjs): loopsheep -0.2, cuddlepile -0.35, gumpanic -4.2, dangle -0.35, cleancut -0.5.
import { execFile } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { bots, cut, dangle, gum, median, pile, sheep, start } from '../tests/harness.mjs';
const ORDER = { loopsheep: [...sheep.ORDER, 'pay'], cuddlepile: pile.ORDER, gumpanic: gum.ORDER, dangle: dangle.ORDER, cleancut: cut.ORDER };
const USUAL = { loopsheep: '-0.2,1', cuddlepile: '-0.35,0.4', gumpanic: '-4.2,0', dangle: '-0.35,0.5', cleancut: '-0.5,0.3' };
const [id = 'loopsheep', skills = USUAL[id], stages = '3,6,10', tries = 30, list, one] = process.argv.slice(2);
if (one === undefined) {
  const all = list ? list.split(',') : ['none', ...ORDER[id]], jobs = [...all], out = {};
  await Promise.all(Array.from({ length: Math.max(1, cpus().length - 1) }, async () => {
    for (let j; (j = jobs.shift());) await new Promise((done) => execFile(process.execPath, [fileURLToPath(import.meta.url), id, skills, stages, String(tries), all.join(), j], (e, o, err) => { out[j] = e ? err.slice(-300) : o; done(); }));
  }));
  console.log(`${id}: how many get past it (seconds it takes), for skill ${skills.split(',').join(' and ')}, each at stage ${stages}`);
  for (const x of all) process.stdout.write(out[x]);
} else {
  const row = [];
  for (const skill of skills.split(',').map(Number)) for (const n of stages.split(',').map(Number)) {
    const took = [];
    for (let i = 0; i < +tries; i++) {
      const run = start(id, n * 100 + i, { level: 5, upgrades: 1 }), { k, g } = run; g.jump(n, one === 'none' ? [] : one.split('+')); k.later = null; k.boosts = {}; k.time = 0;
      let next = false; k.stage = () => { next = true; k.ended ||= {}; }; bots[id](run, skill, 120); if (next) took.push(k.time);
    }
    row.push(`${Math.round((100 * took.length) / tries)}% (${took.length ? median(took).toFixed(0) : '-'})`.padStart(10));
  }
  console.log(one.padEnd(15), row.join(' '));
}
