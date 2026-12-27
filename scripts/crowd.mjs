// Thousands of pretend people live with a finished game for a few days: node scripts/crowd.mjs [people] [game,game] [first person]
//   node scripts/crowd.mjs 10000 dangle,gumpanic,loopsheep     npm run build first: they play what is in dist/ (or DIST=…)
//   TELL=1 node scripts/crowd.mjs 1 dangle 4711                one of them, what happens to them, and pictures of buttons nobody can reach
// Each has a phone, a skill and habits of their own. They play, buy, dress up, watch ads or don't, get calls, leave in the middle, and come back the next day.
// It is the real app with menus, saves and all. Only the clock runs fast, nothing is painted, and the phone, the ads and Game Center are played by us: nothing leaves this computer.
// It finds what breaks, gets stuck or gets lost, and shows how far people come. It can't measure fun: nobody in there feels any.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { cpus } from 'node:os';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import world from './crowd-life.js';
import { bots, games } from '../tests/harness.mjs';
const { chromium } = createRequire('/')('playwright');
const [people = 200, only = 'dangle,gumpanic,loopsheep', first = 0] = process.argv.slice(2), TELL = !!process.env.TELL, CHUNK = 10, DIST = process.env.DIST || 'dist', OUT = process.env.OUT || 'dist/crowd';
const LEVEL = { cuddlepile: 0.6, cleancut: 0.85, loopsheep: 0.5, gumpanic: 4.5, dangle: 2.4 }; // as in players.mjs: so that ordinary people get as far as the playtesters did (in Dangle these bots let go less exactly, but look further ahead)
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor((s.length - 1) * p)] ?? 0; }, mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1), pc = (x) => `${(100 * x).toFixed(x < 0.1 ? 1 : 0)}%`;
const server = createServer((_, res) => { res.setHeader('content-type', 'text/html'); res.end('<!doctype html><body>'); }); await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`, hands = TELL ? 1 : Math.max(1, +(process.env.HANDS || cpus().length - 5)), browser = await chromium.launch();
mkdirSync(OUT, { recursive: true });

for (const id of only.split(',')) {
  const game = games.find((g) => g.id === id), raw = readFileSync(`${DIST}/${id}/index.html`, 'utf8');
  const font = { name: game.font.name, data: raw.match(/data:font\/woff2;base64,([A-Za-z0-9+/=]+)/)[1] }, html = raw.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '').replace(/data:font\/woff2;base64,[A-Za-z0-9+/=]+/g, 'data:,'), bot = (bots[`${id}ByHand`] || bots[id]).toString().replaceAll('step()', 'await step()');
  const jobs = Array.from({ length: Math.ceil(people / CHUNK) }, (_, i) => +first + i * CHUNK), all = [], from = Date.now(); let said = Date.now();
  await Promise.all(Array.from({ length: hands }, async () => {
    let page = null, done = 0;
    const open = async () => { await page?.context().close().catch(() => {}); page = await (await browser.newContext({ viewport: { width: 900, height: 1250 } })).newPage(); page.setDefaultTimeout(0); if (TELL) { page.on('console', (m) => console.log(m.text())); let n = 0; await page.exposeFunction('shot', async () => { await new Promise((r) => setTimeout(r, 1500)); await page.screenshot({ path: `${OUT}/${id}-${first}-${++n}.png` }); }); } await page.goto(url); await page.evaluate(({ src, a }) => (0, eval)(`(${src})`)(...a), { src: world.toString(), a: [id, bot, html, LEVEL[id] || 0, font] }); };
    await open();
    for (let s; (s = jobs.shift()) !== undefined;) {
      try { all.push(...(await page.evaluate(([a, b, t]) => globalThis.live(a, b, t), [s, Math.min(s + CHUNK, +first + +people), TELL]))); } catch (e) { all.push({ seed: s, rounds: [], ads: [], bad: [{ kind: 'crash', text: e.message.split('\n')[0], where: '?' }] }); await open(); }
      if (++done % 25 === 0) await open(); // a fresh page now and then, or the browser keeps too much in mind
      if (Date.now() - said > 60000) { said = Date.now(); console.log(`${id}: ${all.length} of ${people} after ${Math.round((said - from) / 60000)} min, ${all.reduce((n, p) => n + p.bad.length, 0)} notes`); }
    }
    await page.context().close();
  }));
  writeFileSync(`${OUT}/${id}.json`, JSON.stringify(all));

  const rounds = all.flatMap((p) => p.rounds.map((r, i) => ({ ...r, i, who: p.who, seed: p.seed, fps: p.fps, pad: p.pad, phone: p.phone }))), main = rounds.filter((r) => r.m === 'm' && !/stopped here|left/.test(r.why || 'left')), hours = all.reduce((s, p) => s + (p.minutes || 0), 0) / 60;
  console.log(`\n${id}: ${all.length} people, ${rounds.length} rounds, ${Math.round(hours)} hours of play in ${Math.round((Date.now() - from) / 1000)} s`);
  const group = {}; for (const p of all) for (const b of p.bad) { const key = `${b.kind}: ${b.text.replace(/-?\d+(\.\d+)?/g, '#')}`; (group[key] ||= { n: 0, seeds: [], where: {}, one: b.text }).n++; group[key].where[b.where] = (group[key].where[b.where] || 0) + 1; if (group[key].seeds.length < 5) group[key].seeds.push(p.seed); }
  const list = Object.entries(group).sort((a, b) => b[1].n - a[1].n); console.log(list.length ? '  WRONG' : '  nothing broke, got stuck or got lost'); for (const [key, g] of list.slice(0, 40)) console.log(`    ${String(g.n).padStart(5)}x ${key}   e.g. ${g.one.slice(0, 90)} | ${Object.keys(g.where).join(', ')} | people ${g.seeds.join(' ')}`);
  for (const who of ['ordinary', 'good', 'expert', 'toddler']) { const m = main.filter((r) => r.who === who), f = all.filter((p) => p.who === who && p.rounds[0]).map((p) => p.rounds[0]); if (m.length) console.log(`  ${who.padEnd(9)} ${String(all.filter((p) => p.who === who).length).padStart(5)} people | first round ${q(f.map((r) => r.t), 0.1)} / ${q(f.map((r) => r.t), 0.5)} / ${q(f.map((r) => r.t), 0.9)} s | any round ${q(m.map((r) => r.t), 0.1)} / ${q(m.map((r) => r.t), 0.5)} / ${q(m.map((r) => r.t), 0.9)} s | under 10 s ${pc(mean(m.map((r) => +(r.t < 10))))} | stages passed ${q(m.map((r) => r.n), 0.1)} / ${q(m.map((r) => r.n), 0.5)} / ${q(m.map((r) => r.n), 0.9)} | too long ${m.filter((r) => r.long).length}`); }
  const inter = all.reduce((n, p) => n + p.ads.filter((x) => x === 'i').length, 0), rew = all.reduce((n, p) => n + p.ads.filter((x) => x === 'r').length, 0); console.log(`  ads: ${inter} between rounds, ${rew} by choice, ${((inter + rew) / hours).toFixed(1)} per hour of play`);
  console.log(`  had to scroll to a button: ${all.reduce((n, p) => n + (p.scrolled || 0), 0)} times on ${[...new Set(all.filter((p) => p.scrolled).map((p) => p.phone + (p.pad ? ' iPad' : '')))].join(', ') || 'no phone'}`);
  const why = {}; for (const r of main) why[r.why || '?'] = (why[r.why || '?'] || 0) + 1; console.log('  how rounds end: ' + Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([w, n]) => `${w} ${pc(n / main.length)}`).join(', '));
  const places = {}; for (const r of main) r.way?.forEach((x, i) => { const p = (places[x] ||= { n: 0, end: 0 }); p.n++; if (i === r.way.length - 1) p.end++; }); console.log('  where rounds end, of all who get there: ' + Object.entries(places).filter(([, p]) => p.n >= people / 40).sort((a, b) => b[1].end / b[1].n - a[1].end / a[1].n).slice(0, 14).map(([x, p]) => `${x} ${pc(p.end / p.n)} of ${p.n}`).join(', '));
  const plain = main.filter((r) => r.who === 'ordinary' && !r.rev && !r.pad), line = (name, list) => `${name} ${q(list.map((r) => r.n), 0.5)} (${mean(list.map((r) => r.n)).toFixed(2)}), ${q(list.map((r) => r.t), 0.5)} s`;
  console.log('  stages by pictures a second: ' + [30, 60, 120, 0].map((f) => line(f || 'uneven', plain.filter((r) => r.fps === f))).join(' | ')); const tall = (r) => +r.phone.split('x')[1]; console.log('  stages by phone: ' + [['small', (r) => tall(r) < 700], ['usual', (r) => tall(r) > 700 && tall(r) < 900], ['large', (r) => tall(r) > 900]].map(([name, is]) => line(name, plain.filter(is))).join(' | '));
  console.log('  by round: ' + [0, 1, 2, 4, 7, 11, 19, 49, 99, 149].map((i) => [i, main.filter((r) => r.i === i)]).filter(([, l]) => l.length > 5).map(([i, l]) => `${i + 1}: ${mean(l.map((r) => r.n)).toFixed(1)} stages, ${pc(mean(l.map((r) => +(r.news > 0))))} new`).join(' | ')); const dull = all.filter((p) => p.rounds.length >= 5).map((p) => { let most = 0, now = 0; for (const r of p.rounds) { now = r.news || r.record ? 0 : now + 1; most = Math.max(most, now); } return most; }); console.log(`  rounds in a row with nothing new and no record: ${q(dull, 0.5)} usual, ${q(dull, 0.95)} at worst for 95%`);
  console.log(`  over within 2 s of a new stage, a boost or a pause: ${pc(mean(main.filter((r) => r.n > 1).map((r) => +(r.quick < 2))))} of rounds`);
  const chance = main.filter((r) => r.rev); console.log(`  second chances: ${chance.length}, over again within 3 s: ${pc(mean(chance.map((r) => +(r.revt < 3))))}, middle ${q(chance.map((r) => r.revt || 0), 0.5)} s`);
  const days = {}; for (const p of all) for (const [day, runs] of Object.entries(p.today || {})) for (const run of runs) (days[day] ||= []).push(run); let odd = 0; for (const runs of Object.values(days)) { const long = runs.slice().sort((a, b) => b.length - a.length)[0]; odd += runs.filter((x) => !long.startsWith(x)).length; } console.log(`  today's run: ${Object.values(days).flat().length} on ${Object.keys(days).length} days, not the same as everybody's: ${odd}`);
}
await browser.close(); server.close();
