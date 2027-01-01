// The lanterns of the festival in Loop the Sheep: how often they are all lit, and how hard it is to beat the best of an ordinary day, or an ordinary day the best of the festival. node scripts/festival.mjs [rounds]
// Its weeks of play are pretended: the best of `many` rounds, which three rounds of the next day try to beat.
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const [rounds = 60, skill, slow] = process.argv.slice(2), many = 30;
const KINDS = [[0, 9], [0.3, 7], [0.6, 5], [1, 5]]; // how well and how slowly: 1 and 5 is the good player we once measured, below are ordinary people
if (skill === undefined) console.log((await Promise.all(KINDS.map((kind) => new Promise((done) => execFile(process.execPath, [fileURLToPath(import.meta.url), rounds, ...kind], (e, o, err) => done(e ? String(err) : o)))))).join('').trim());
else {
  const { bots, start } = await import('../tests/harness.mjs'), med = (a, p = 0.5) => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * p)];
  const go = (weekend) => Array.from({ length: +rounds }, (_, i) => { const run = start('loopsheep', i * 77 + 5, { weekend }), { k } = run; k.slow = +slow; let luck = 0, first = 0; k.pop = (x, y, t) => { if (t === 'Good fortune!') { luck++; first ||= k.time; } }; bots.loopsheep(run, +skill, 420); return { s: k.score, t: k.time, luck, first }; });
  const fest = go(5), usual = go(undefined), score = (a) => a.map((x) => x.s), better = (a, b) => { // three rounds of a against the best of `many` of b
    let n = 0; for (let i = 0; i < 2000; i++) { const pick = (l, m) => Math.max(...Array.from({ length: m }, () => l[Math.floor(Math.random() * l.length)])); n += pick(a, 3) > pick(b, many); } return Math.round(n / 20); };
  console.log(`skill ${skill}, slow ${slow}: seconds ${med(usual.map((x) => x.t)).toFixed(0)} usual, ${med(fest.map((x) => x.t)).toFixed(0)} festival. Score ${med(score(usual))} and ${med(score(fest))}. All lit in ${Math.round(fest.filter((x) => x.luck).length / rounds * 100)} % of rounds, ${(fest.reduce((a, x) => a + x.luck, 0) / rounds).toFixed(1)} times, first after ${med(fest.filter((x) => x.first).map((x) => x.first) || [0])?.toFixed(0)} s. New best on an ordinary day after an ordinary week ${better(score(usual), score(usual))} %, after a festival week ${better(score(usual), score(fest))} %`);
}
