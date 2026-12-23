import test from 'node:test';
import assert from 'node:assert/strict';
import { bots, halve, kit, median, puff, rock, start } from './harness.mjs';

test('ads: none in the first games, never two close together', () => {
  assert.equal(kit.adDue({ gamesEver: 3, gamesSinceAd: 3, secondsSinceAd: 1e9 }), false);
  assert.equal(kit.adDue({ gamesEver: 50, gamesSinceAd: 2, secondsSinceAd: 1e9 }), false);
  assert.equal(kit.adDue({ gamesEver: 50, gamesSinceAd: 9, secondsSinceAd: 60 }), false);
  assert.equal(kit.adDue({ gamesEver: 50, gamesSinceAd: 3, secondsSinceAd: 120 }), true);
});

test('streak: once a day, breaks after a missed day', () => {
  let s = kit.nextStreak({}, 5); assert.deepEqual(s, { last: 5, count: 1 });
  s = kit.nextStreak(s, 5); assert.equal(s.count, 1);
  s = kit.nextStreak(s, 6); assert.equal(s.count, 2);
  assert.equal(kit.nextStreak(s, 8).count, 1);
});

test('day number changes at local midnight', () => {
  assert.equal(kit.dayNumber(new Date(2026, 11, 20, 0, 1)), 1);
  assert.equal(kit.dayNumber(new Date(2026, 11, 20, 23, 59)), 1);
  assert.equal(kit.dayNumber(new Date(2027, 0, 1, 12)), 13);
});

test('halve: the two sides always add up to the whole shape', () => {
  for (let i = 0; i < 300; i++) {
    const r = kit.rng(i), p = halve.makeShape(r), whole = halve.area(p), t = r() * 6.28, o = (r() - 0.5) * 100;
    const a = [Math.cos(t) * 300 + o, Math.sin(t) * 300], b = [-Math.cos(t) * 300 + o, -Math.sin(t) * 300];
    const sum = halve.area(halve.side(p, a, b, 1)) + halve.area(halve.side(p, a, b, -1));
    assert.ok(whole > 5000 && Math.abs(sum - whole) < whole * 1e-6, `shape ${i}: ${sum} of ${whole}`);
  }
});

test('halve: the daily puzzle is the same for everyone and ends after five', () => {
  const [a, b] = [start('halve', 1, { mode: 'daily' }), start('halve', 2, { mode: 'daily' })];
  assert.deepEqual(a.g.polygon, b.g.polygon);
  bots.halve(a, 1, 60);
  assert.ok(a.k.ended.share.includes('/500') && a.k.score > 250 && a.k.score <= 500, `${a.k.score}`);
});

test('rockfall: pieces fall whole, and rest on others', () => {
  const g = new Array(64).fill(null);
  g[3] = g[4] = { c: 0, id: 1 }; // two wide, high up
  g[60] = { c: 1, id: 2 }; // a single one on the floor under its right half
  const r = rock.settle(g);
  assert.ok(r.grid[51]?.id === 1 && r.grid[52]?.id === 1 && r.grid[60]?.id === 2);
  assert.equal(r.grid.filter(Boolean).length, 3);
});

test('rockfall: full rows and columns are both found', () => {
  const g = new Array(64).fill(null);
  for (let i = 0; i < 8; i++) { g[56 + i] = { id: 1 }; g[i * 8] = { id: 1 }; }
  const { hit, lines } = rock.fullLines(g);
  assert.equal(lines, 2); assert.equal(hit.size, 15);
});

test('puff: every goal can be reached with the breaths there are', () => {
  for (let lv = 1; lv < 60; lv++) assert.ok(puff.goal(lv) / puff.breaths(lv) < 5, `level ${lv}`);
});

test('huddle: twelve animals sent in from all sides end up packed around the fire', () => {
  for (let seed = 1; seed < 20; seed++) {
    const { k, g, step } = start('huddle', seed);
    for (let i = 0; i < 12; i++) { g.shoot(i * 2.1); for (let j = 0; j < 30; j++) step(); }
    for (let j = 0; j < 180; j++) step();
    assert.equal(k.ended, null);
    const far = Math.max(...g.balls.map((b) => Math.hypot(b.x, b.y)));
    assert.ok(far < 110, `seed ${seed}: one is ${far.toFixed(0)} away`);
  }
});

// Every round has to end, and a beginner's has to last long enough to be fun and be short enough to try again.
for (const [id, least, most] of [['halve', 8, 60], ['silk', 6, 60], ['huddle', 20, 180], ['puff', 20, 180], ['rockfall', 40, 400]]) {
  test(`${id}: a beginner's round lasts ${least} to ${most} seconds`, () => {
    const t = Array.from({ length: 15 }, (_, i) => { const run = start(id, i * 31 + 1); bots[id](run, 0, 600); return run.k.time; });
    assert.ok(median(t) >= least && median(t) <= most, `median ${median(t).toFixed(1)}`);
  });
}

for (const id of ['halve', 'silk', 'huddle', 'puff', 'rockfall']) {
  test(`${id}: goes on after a revive, and saving keeps everything`, () => {
    const run = start(id, 9);
    bots[id](run, 0, 600);
    assert.ok(run.k.ended);
    run.k.ended = null; run.k.playing = true; run.g.revive();
    for (let i = 0; i < 40; i++) run.step();
    assert.equal(run.k.ended, null, 'died again at once');
    if (run.g.save) {
      const data = JSON.parse(JSON.stringify(run.g.save())), other = start(id, 10);
      other.g.load(data);
      assert.deepEqual(JSON.parse(JSON.stringify(other.g.save())), data);
    }
  });
}
