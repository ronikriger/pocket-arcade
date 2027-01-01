// A round of Loop the Sheep that waits goes on exactly as if nobody had left: every kind of day, every weekend, saved at any moment.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bots, calendar, kit, sheep, start } from './harness.mjs';

const KINDS = [[], ...Object.keys(sheep.TWISTS).map((x) => [x]), ['night', 'fire'], ['ice', 'hedge']], roll = kit.rng(77);
const same = (run, seed) => { const r = kit.rng(seed); run.k.rand = r; run.k.dice = () => () => run.k.rand(); };
// Plays to some moment in the middle. Two of these with the same words are the same round.
function played(weekend, what, seed, secs, more) {
  const run = start('loopsheep', seed, { weekend }), { g, k } = run; k.stage = () => {}; same(run, seed); run.step(); if (more.dog) k.boosts = { dog: 1 };
  if (!more.first) g.jump(6 + (seed % 3) * 5, what); if (more.back) { g.revive(); } if (more.guest) g.invite('plain');
  bots.loopsheep(run, 0.8, what.includes('ufo') ? 1 : secs); g.up(0, 0, true);
  if (what.includes('ufo') && !more.back) for (let i = 0; i < 400 && !k.ended && !(g.info.saucer?.to?.lift > 0.2); i++) run.step(); // somebody hangs in the beam
  return run;
}
const again = (run, data, weekend, seed) => { const other = start('loopsheep', seed + 500, { weekend }); same(other, 1); other.k.stage = () => {}; other.k.boosts = { ...run.k.boosts }; Object.assign(other.k, { score: run.k.score, time: run.k.time }); other.g.load(JSON.parse(JSON.stringify(data))); return other; };

test('loop the sheep: a round that waits goes on as if nobody had left, on every kind of day and every weekend', () => {
  const seen = {}, note = (x, yes) => { seen[x] = (seen[x] || 0) + !!yes; };
  for (const weekend of [undefined, ...calendar.WEEKENDS.keys()]) KINDS.forEach((what, j) => {
    const seed = 300 + j * 7 + (weekend ?? 10) * 41, secs = what[0] === 'storm' && weekend % 2 ? 1.3 + roll() * 0.5 : 0.4 + roll() * 9, /* some right after the lightning */ more = { dog: j % 5 === 1, back: j % 6 === 2, guest: j % 4 === 3, first: !what.length && secs < 5 }, who = `weekend ${weekend}, ${what.join('+') || 'plain'}, seed ${seed}, ${secs.toFixed(1)} s`;
    const run = played(weekend, what, seed, secs, more), data = run.g.save(); if (run.k.ended || !data) { note('lost', 1); return; }
    const a = again(run, data, weekend, seed), b = again(run, data, weekend, seed + 1), c = again(run, data, weekend, seed + 2); assert.deepEqual(a.g.save(), JSON.parse(JSON.stringify(data)), who);
    for (const [x, yes] of Object.entries({ beam: data.saucer?.[5] >= 0, light: data.bolt[1] > 0, dog: data.dog, guest: data.guest, rockets: data.rockets.length, late: data.clock[6] > 0, away: data.away.length, air: data.herd.some((o) => o[4][13] > 0), asleep: data.herd.some((o) => o[5][1]), big: data.herd.some((o) => o[5][2]), clear: data.st === 'clear', gift: run.g.info.d.gift })) note(x, yes);
    // The very round, never left: a thousandth is lost on the way and the next day may begin one picture later, so after a second everybody stands as good as in the same place.
    for (const r of [run, a]) { same(r, 5); for (let i = 0; i < 60; i++) r.step(); } const [p, q] = [run, a].map((r) => r.g.info);
    assert.deepEqual([q.n, q.got, q.hearts, q.st, q.herd.map((o) => o.kind)], [p.n, p.got, p.hearts, p.st, p.herd.map((o) => o.kind)], who); assert.ok(Math.abs(p.left - q.left) < 0.02, `${who}: ${p.left} and ${q.left} seconds left, ${run.k.score} and ${a.k.score} points, ${JSON.stringify(data.clock)}`);
    p.herd.forEach((o, i) => assert.ok(Math.hypot(o.x - q.herd[i].x, o.y - q.herd[i].y) < (data.st === 'clear' ? 15 : 6), `${who}: ${o.kind} ${i} is ${Math.hypot(o.x - q.herd[i].x, o.y - q.herd[i].y).toFixed(1)} away`));
    // Taken up twice and played on by the same hand: the same to the last digit, so nothing is missing in what is kept.
    for (const r of [b, c]) { same(r, 6); bots.loopsheep(r, 0.8, r.k.time + 5); r.g.up(0, 0, true); }
    assert.equal(b.k.score, c.k.score, who); const [x, y] = [b, c].map((r) => { const z = r.g.save(); return z && { ...z, days: z.days.slice(0, 25) }; }); assert.deepEqual(x, y, who); // forty days are kept, what comes after is dealt anew
  });
  if (process.env.TELL) console.log(seen); for (const [x, m] of Object.entries(seen)) if (x !== 'lost') assert.ok(m > 2, `hardly a round was saved with ${x}`); assert.ok((seen.lost || 0) < 20, `${seen.lost} rounds were over too soon`);
});
