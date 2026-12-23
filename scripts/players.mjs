// A crowd of simulated players, each with their own skill, speed and way of learning, plays its first rounds.
//   node scripts/players.mjs [players per game] [rounds each] [game]
// It measures difficulty and time. It can't measure fun: the bots don't feel any.
import { execFile } from 'node:child_process';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const [players = 1000, rounds = 12, only = 'all', from] = process.argv.slice(2);
const ids = ['loopsheep', 'cuddlepile', 'gumpanic', 'dangle', 'cleancut'].filter((id) => only === 'all' || only === id);
const CHUNK = 20;
// How much worse than the bots the crowd is at each game. Set so that it gets as far as the playtesters did:
// a crowd that is too good is exact about the wrong people.
const LEVEL = { loopsheep: 0.5, cuddlepile: 0.5, gumpanic: 4.5, dangle: 0.75, cleancut: 0.85, ...JSON.parse(process.env.LEVEL || '{}') };
// What a player would complain about. A complaint many of them share is a problem of the game.
const COMPLAINTS = {
  'over before it began (two of the first four rounds under 10 s)': (p) => p.rounds.slice(0, 4).filter((r) => r.time < 10).length >= 2,
  'never got past stage 2': (p) => Math.max(...p.rounds.map((r) => r.best)) <= 2,
  'stuck: died at the same stage 5 rounds in a row': (p) => p.rounds.some((_, i, a) => i > 3 && a.slice(i - 4, i + 1).every((r) => r.best === a[i].best)),
  'no progress: last four rounds no better than the first four': (p) => Math.max(...p.rounds.slice(-4).map((r) => r.score)) <= Math.max(...p.rounds.slice(0, 4).map((r) => r.score)),
  'no danger: typical round longer than 4 minutes': (p) => p.rounds.map((r) => r.time).sort((a, b) => a - b)[p.rounds.length >> 1] > 240,
  'nothing new for three rounds or more': (p) => p.wait >= 3,
};
if (from === undefined) {
  const jobs = ids.flatMap((id) => Array.from({ length: Math.ceil(players / CHUNK) }, (_, i) => [players, rounds, id, i * CHUNK])), all = {};
  await Promise.all(Array.from({ length: Math.max(1, cpus().length - 1) }, async () => {
    for (let j; (j = jobs.shift());) await new Promise((done) => execFile(process.execPath, [fileURLToPath(import.meta.url), ...j.map(String)], { maxBuffer: 1e8 }, (e, o, err) => { if (e) console.error(err.slice(-500)); else (all[j[2]] ||= []).push(...JSON.parse(o)); done(); }));
  }));
  const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * p)], mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const spread = (a) => { const m = mean(a), sd = Math.sqrt(mean(a.map((x) => (x - m) ** 2))); return `${m.toFixed(1)} ± ${(1.96 * sd / Math.sqrt(a.length)).toFixed(1)}`; };
  const report = {}, every = (crowd) => crowd.flatMap((p) => p.rounds);
  for (const id of ids) {
    const crowd = all[id], rows = every(crowd), stages = {};
    for (const r of rows) r.stages.forEach(([n, sec, passed]) => { const s = (stages[n] ||= { t: [], passed: 0, tried: 0 }); s.tried++; if (passed) { s.passed++; s.t.push(sec); } });
    report[id] = { players: crowd.length, rounds: rows.length, stages: Object.fromEntries(Object.entries(stages).map(([n, s]) => [n, { tried: s.tried, passed: s.passed / s.tried, seconds: s.t.length ? q(s.t, 0.5) : null }])) };
    console.log(`\n${id}: ${crowd.length} players, ${rows.length} rounds`);
    console.log(`  first round      ${q(crowd.map((p) => p.rounds[0].time), 0.1)} / ${q(crowd.map((p) => p.rounds[0].time), 0.5)} / ${q(crowd.map((p) => p.rounds[0].time), 0.9)} s (lowest tenth / middle / top tenth)`);
    console.log(`  average round    ${spread(crowd.map((p) => mean(p.rounds.map((r) => r.time))))} s (95% range of the average)`);
    console.log(`  over in < 10 s   ${(100 * mean(rows.map((r) => +(r.time < 10)))).toFixed(0)}% of rounds, ${(100 * mean(crowd.map((p) => +(p.rounds[0].time < 10)))).toFixed(0)}% of first rounds`);
    console.log(`  best stage       first round ${spread(crowd.map((p) => p.rounds[0].best))}, last round ${spread(crowd.map((p) => p.rounds.at(-1).best))}`);
    console.log(`  new best / close ${(100 * mean(crowd.flatMap((p) => p.rounds.slice(3).map((r) => +r.record)))).toFixed(0)}% / ${(100 * mean(crowd.flatMap((p) => p.rounds.slice(3).map((r) => +r.close)))).toFixed(0)}% of rounds after the third`);
    console.log(`  something new    in ${(100 * mean(rows.map((r) => +r.fresh))).toFixed(0)}% of rounds; longest wait ${spread(crowd.map((p) => p.wait))} rounds`);
    report[id].complaints = Object.fromEntries(Object.entries(COMPLAINTS).map(([name, test]) => [name, mean(crowd.map((p) => +test(p)))]));
    for (const [name, share] of Object.entries(report[id].complaints)) if (share >= 0.05) { const e = 196 * Math.sqrt((share * (1 - share)) / crowd.length); console.log(`  ${share >= 0.25 ? 'AGREED ' : '       '} ${(100 * share).toFixed(0)}% ± ${e.toFixed(0)}  ${name}`); }
    const walls = Object.entries(stages).map(([n, s]) => [+n, s.passed / s.tried, s.tried]).filter(([, , t]) => t >= 100);
    walls.forEach(([n, pass], i) => { const around = [walls[i - 1], walls[i + 1]].filter(Boolean).map((w) => w[1]); if (around.length === 2 && pass < Math.min(...around) - 0.15) console.log(`  WALL    stage ${n}: ${(100 * pass).toFixed(0)}% get past it, the ones around it ${around.map((x) => (100 * x).toFixed(0)).join('% and ')}%`); });
    console.log('  stage: passed, seconds   ' + Object.entries(stages).filter(([, s]) => s.tried >= 30).slice(0, 14).map(([n, s]) => `${n}: ${(100 * s.passed / s.tried).toFixed(0)}% ${s.t.length ? q(s.t, 0.5).toFixed(0) : '-'}s`).join(' | '));
  }
  // For charts: how rounds and players are spread.
  for (const id of ids) {
    const crowd = all[id], count = (list, step, most) => { const h = Array(Math.ceil(most / step) + 1).fill(0); for (const v of list) h[Math.min(h.length - 1, Math.floor(v / step))]++; return h; };
    Object.assign(report[id], {
      firstRound: count(crowd.map((p) => p.rounds[0].time), 10, 300), averageRound: count(crowd.map((p) => mean(p.rounds.map((r) => r.time))), 5, 300),
      bestStage: count(crowd.map((p) => Math.max(...p.rounds.map((r) => r.best))), 1, 30), byRound: Array.from({ length: +rounds }, (_, i) => ({ stage: mean(crowd.map((p) => p.rounds[i].best)), time: q(crowd.map((p) => p.rounds[i].time), 0.5) })),
      summary: { first: [0.1, 0.5, 0.9].map((x) => q(crowd.map((p) => p.rounds[0].time), x)), mean: mean(crowd.map((p) => mean(p.rounds.map((r) => r.time)))), record: mean(crowd.flatMap((p) => p.rounds.slice(3).map((r) => +r.record))), close: mean(crowd.flatMap((p) => p.rounds.slice(3).map((r) => +r.close))), fresh: mean(every(crowd).map((r) => +r.fresh)), quick: mean(crowd.map((p) => +(p.rounds[0].time < 10))) },
    });
  }
  writeFileSync(process.env.OUT || 'dist/players.json', JSON.stringify(report));
} else {
  const { bots, games, kit, progress, start } = await import('../tests/harness.mjs');
  const id = ids[0], game = games.find((g) => g.id === id), out = [];
  for (let p = +from; p < Math.min(+from + CHUNK, +players); p++) {
    const r = kit.rng(p * 7919 + 17), bell = () => (r() + r() + r() + r() + r() + r() - 3) / 0.7071; // close to a normal distribution
    const first = Math.min(0.85, Math.max(0, 0.22 + 0.16 * bell())), limit = Math.min(1, first + Math.max(0.08, 0.35 + 0.15 * bell())), learns = Math.max(2, 9 + 4 * bell()), slow = Math.max(0.7, 1.25 + 0.3 * bell());
    let prog = progress.fresh(), coins = 0, best = 0, since = 0, wait = 0; const bought = {}, seen = { stage: 1 }, played = [];
    for (let n = 0; n < +rounds; n++) {
      const run = start(id, p * 1000 + n, { level: prog.level, upgrades: Math.floor(Object.values(bought).reduce((a, b) => a + b, 0) / 3) }), k = run.k;
      k.newbie = n < 3; k.slow = slow; if (k.newbie) run.g.reset('main');
      const marks = [0], stage = k.stage; k.stage = (...a) => { marks.push(k.time); stage(...a); };
      bots[id](run, limit - (limit - first) * Math.exp(-n / learns) - LEVEL[id], 420);
      k.run.score = k.score;
      const was = prog.level, f = progress.finish(prog, game.goals, k.run, k.score, game.par); prog = f.state; coins += progress.coinsFor(k.score, game.par, marks.length);
      let fresh = f.done > 0 || [...game.boosts, ...game.looks].some((x) => (x.at || 1) > was && (x.at || 1) <= prog.level) || marks.length > seen.stage;
      seen.stage = Math.max(seen.stage, marks.length);
      const u = game.upgrades.map((x) => x.id).sort((a, b) => (bought[a] || 0) - (bought[b] || 0))[0], price = progress.PRICES[bought[u] || 0];
      if (price && coins >= price) { coins -= price; bought[u] = (bought[u] || 0) + 1; fresh = true; }
      since = fresh ? 0 : since + 1; wait = Math.max(wait, since);
      played.push({ time: Math.round(k.time), score: k.score, best: marks.length, record: k.score > best, close: k.score <= best && k.score >= best * 0.85, fresh, stages: marks.map((t, i) => [i + 1, (marks[i + 1] ?? k.time) - t, i + 1 < marks.length]) });
      best = Math.max(best, k.score);
    }
    out.push({ rounds: played, wait });
  }
  console.log(JSON.stringify(out));
}
