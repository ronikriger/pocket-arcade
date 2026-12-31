import test from 'node:test';
import assert from 'node:assert/strict';
import { art, bots, byHand, calendar, games, kit, median, sheep, start } from './harness.mjs';

const { WEEKENDS, visit, weekend, weekendOf } = calendar, KINDS = Object.keys(sheep.TWISTS), day = (...date) => kit.dayNumber(new Date(...date, 12));
const each = (f) => WEEKENDS.forEach((w, i) => f(w, i, w.id)), wool = (o) => ['white', 'black', 'gold'].includes(o.kind), special = (g, id) => g.info.herd.find((o) => o.kind === 'rare' && o.id === id);

test('loop the sheep: a weekend goes from Friday to Sunday', () => {
  assert.deepEqual([[2026, 11, 31], [2027, 0, 1], [2027, 0, 3], [2027, 0, 4], [2027, 0, 7], [2027, 0, 8], [2027, 0, 10], [2027, 0, 11]].map((d) => weekendOf(day(...d))), [-1, 0, 0, -1, -1, 1, 1, -1]);
  assert.deepEqual([[2026, 11, 31], [2027, 0, 1], [2027, 0, 10], [2027, 0, 16], [2027, 0, 22], [2027, 0, 31], [2027, 1, 1]].map((d) => weekend(day(...d))?.id), [undefined, 'party', 'twins', 'tiny', 'cloud', 'sleep', undefined]);
  for (const d of [-5, 0, 1, 12]) assert.equal(weekend(d), null);
});
test('loop the sheep: there is a weekend for years, New Year comes back in time, and nobody comes twice in a row', () => {
  const ids = Array.from({ length: 150 }, (_, n) => { const d = 13 + n * 7; assert.equal(weekendOf(d), n); assert.equal(weekend(d), weekend(d + 2)); return weekend(d).id; });
  for (let n = 1; n < 150; n++) assert.notEqual(ids[n], ids[n - 1], `weekend ${n}`);
  for (const n of [9, 10, 11]) assert.ok(!['party', 'lucky', 'love'].includes(ids[n]), `weekend ${n} is a feast`);
  assert.equal(weekend(day(2028, 0, 1)).id, 'party'); assert.equal(weekend(day(2029, 0, 1) - 2)?.id ?? weekend(day(2028, 11, 30)).id, 'party');
  for (const w of WEEKENDS) assert.ok(ids.slice(5).includes(w.id), `${w.id} never comes back`);
});
test('loop the sheep: the album says when a weekend sheep comes, and when again', () => {
  assert.deepEqual(visit('twins', day(2026, 11, 31)), { tag: 'Jan 8–10', line: 'Comes January 8 to 10' });
  assert.equal(visit('twins', day(2027, 0, 9)).line, 'Here this weekend'); assert.equal(visit('sleep', day(2027, 0, 9)).tag, 'Jan 29–31');
  assert.match(visit('twins', day(2027, 0, 11)).line, /^Comes again [A-Z]/); assert.equal(visit('party', day(2027, 0, 4)).line, 'Comes again December 31 to January 2, 2028');
  assert.ok(visit('tiny', 9999).line, 'after the last one planned');
  const { album } = games.find((x) => x.id === 'loopsheep'); // the flock of before stays as it was
  assert.equal(album.filter((x) => !x.when).length, 16); assert.deepEqual(album.filter((x) => x.when).map((x) => x.id), WEEKENDS.map((w) => w.id));
  each((w) => { assert.equal(art.RARE[w.id]?.name ?? w.sheep, w.sheep); assert.ok(w.name.length <= 20 && w.how.length <= 30, w.id); });
});

test('loop the sheep: every weekend goes together with every kind of day', () => {
  each((w, i, id) => KINDS.forEach((what, j) => {
    let caught = 0;
    for (const seed of [40 + i * 31 + j, 940 + i * 31 + j]) { // two rounds: even a good player may loop the wolf three times in a row
      const run = start('loopsheep', seed, { weekend: i }), { k, g } = run; g.jump(6, [what]); const { d, fest } = g.info;
      assert.equal(fest, sheep.RESTS[id].includes(what) ? null : id, `${id} on ${what}`);
      if (id === 'cloud' && fest) assert.equal(d.shy, 0);
      bots.loopsheep(run, 0.8, 14); caught += k.run.sheep || k.score;
      for (const o of g.info.herd) assert.ok(Number.isFinite(o.x + o.y), `${id} on ${what}`);
    }
    assert.ok(caught > 0, `${id} on ${what}: nobody could be caught`);
  }));
});
test('loop the sheep: the title says the weekend once, and an ordinary round or today’s run says nothing', () => {
  const titles = (o) => { const { k, step } = start('loopsheep', 3, o), said = []; k.title = (...x) => said.push(x.join(': ')); for (let i = 0; i < 240; i++) step(); return said; };
  each((w, i) => assert.deepEqual(titles({ weekend: i }).filter((x) => x.startsWith(w.name)), [`${w.name}: ${w.how}`]));
  for (const o of [{}, { mode: 'daily' }, { mode: 'daily', weekend: 1 }]) assert.ok(!titles(o).some((x) => WEEKENDS.some((w) => x.startsWith(w.name))));
});
test('loop the sheep: today’s run knows no weekend', () => {
  const field = (weekend) => { const { k, g, step } = start('loopsheep', 5, { mode: 'daily', weekend }); for (let i = 0; i < 300; i++) step(); const { herd, d, fest } = g.info; return JSON.stringify([k.weekend, fest, d, herd.map((o) => [o.kind, o.id, Math.round(o.x), Math.round(o.y)])]); };
  for (let i = 0; i < WEEKENDS.length; i++) assert.equal(field(i), field());
});

test('loop the sheep: each weekend does what its line says', () => {
  const see = (i, seed, f, n = 2, sec = 12) => { const run = start('loopsheep', seed, { weekend: i }), { g } = run; if (n > 1) g.jump(n); const up = g.update; g.update = (dt, st) => { up.call(g, dt, st); f(g.info, run); }; bots.loopsheep(run, 0.5, sec); };
  const at = Object.fromEntries(WEEKENDS.map((w, i) => [w.id, i])), share = { twins: [0, 0], sleep: [0, 0] };
  for (let seed = 1; seed < 9; seed++) {
    const first = start('loopsheep', seed, { weekend: at.twins }).g.info; // at once, before anybody has moved
    for (const o of first.herd.filter((o) => o.kind === 'white')) { const t = first.twinOf(o); assert.ok(t && Math.hypot(t.x - o.x, t.y - o.y) < 45, 'a sheep without its twin'); }
    const sleepy = start('loopsheep', seed, { weekend: at.sleep }).g.info.herd.filter((o) => o.kind === 'white'), down = sleepy.filter((o) => o.asleep).length;
    assert.ok(Math.abs(down - sleepy.length / 2) <= 1, `${down} of ${sleepy.length} sleep`);
    see(at.twins, seed, ({ herd, twinOf }) => { for (const o of herd) if (o.kind === 'white') { share.twins[0] += !!twinOf(o); share.twins[1]++; } });
    see(at.sleep, seed, ({ herd, field: f }) => { for (const o of herd) if (o.kind === 'white' && o.x > f.x0 && o.x < f.x1) { share.sleep[0] += !!o.asleep; share.sleep[1]++; } });
    const few = start('loopsheep', seed), many = start('loopsheep', seed, { weekend: at.tiny }); few.g.jump(2); many.g.jump(2); assert.ok(many.g.info.d.sheep >= few.g.info.d.sheep * 1.3);
  }
  assert.ok(share.twins[0] > share.twins[1] * 0.8, `with a twin: ${share.twins}`); assert.ok(share.sleep[0] > share.sleep[1] * 0.25 && share.sleep[0] < share.sleep[1] * 0.6, `asleep: ${share.sleep}`);
  // Clouds stay where they are when the finger comes close. On an ordinary day they step aside.
  const flight = (weekend) => { let sum = 0; for (let seed = 1; seed < 13; seed++) { const { g, step } = start('loopsheep', seed, { weekend }); g.jump(6, ['black']); g.info.d.shy = weekend === undefined ? 90 : g.info.d.shy; for (let i = 0; i < 30; i++) step(); const o = g.info.herd.find(wool), x = o.x, y = o.y; g.down(x - 30, y); for (let i = 0; i < 30; i++) { g.move(x - 30 + (i % 2), y); step(); } sum += Math.hypot(o.x - x, o.y - y); } return sum / 12; };
  assert.ok(flight(at.cloud) < flight() * 0.7, `${flight(at.cloud)} and ${flight()}`);
  // Five in one loop: fireworks, and more points than on any other day.
  const five = (weekend, m) => { const { k, g, step } = start('loopsheep', 7, { weekend }), said = []; k.pop = (x, y, t) => said.push(t); for (let i = 0; i < 20; i++) step(); g.info.herd.forEach((o, j) => Object.assign(o, { kind: 'white' }, j < m ? { x: 185 + j * 5, y: 450 } : { x: 20, y: 210 }));
    g.down(265, 450); for (let i = 1; i <= 20; i++) g.move(195 + Math.cos(i * 0.32) * 70, 450 + Math.sin(i * 0.32) * 70); g.up(265, 450); return [k.score, said.some((t) => /Fireworks/.test(t))]; };
  assert.equal(five(at.party, 5)[1], true); assert.equal(five(at.party, 4)[1], false); assert.ok(five(at.party, 5)[0] >= five(undefined, 5)[0] + 10, `${five(at.party, 5)} and ${five(undefined, 5)}`);
});
test('loop the sheep: fireworks never come faster than three a second, and small for whoever wants it calm', () => {
  const watch = (calm) => { const { k, g, step } = start('loopsheep', 2, { weekend: 0 }), at = []; k.calm = calm; k.burst = (x, y, c, n, speed) => speed === 270 && at.push([k.time, n]);
    for (let i = 0; i < 480; i++) { step(); if (i % 70 === 69) { g.info.herd.slice(0, 5).forEach((o, j) => Object.assign(o, { kind: 'white', x: 185 + j * 5, y: 450 })); g.down(265, 450); for (let j = 1; j <= 20; j++) g.move(195 + Math.cos(j * 0.32) * 70, 450 + Math.sin(j * 0.32) * 70); g.up(265, 450); } } return at; };
  const at = watch(false).map((x) => x[0]), most = (list) => Math.max(...list.map((x) => x[1]));
  assert.ok(at.length >= 6, `${at.length} rockets`); assert.ok(most(watch(true)) < most(watch(false)) / 2);
  for (let i = 3; i < at.length; i++) assert.ok(at[i] - at[i - 3] >= 1, `fireworks at ${at}`);
});

test('loop the sheep: the sheep of the weekend comes in every round and an ordinary hand gets it', () => {
  each((w, i, id) => {
    const R = kit.rng(90 + i); let came = 0, got = 0, soon = 0; const N = 24;
    for (let s = 0; s < N; s++) {
      const run = start('loopsheep', s * 13 + 4, { weekend: i }), { k, g, step } = run; let tries = 0, here = 0, on = 0; k.collect = (x) => { if (x === id) here = tries || 1; };
      while (!k.ended && k.time < 150 && !here && g.info.n < 6) {
        const o = special(g, id); if (o) on ||= g.info.n; g.info.hearts = 3;
        if (!o || o.x < 30 || o.x > 360) { bots.loopsheep(run, 0.4, k.time + 0.2); continue; }
        for (let j = 0; j < 20; j++) step(); if (!g.info.herd.includes(o)) continue; tries++;
        const pts = byHand(R, { x: o.x + o.vx * 0.25, y: o.y + o.vy * 0.25, r: 45 + R() * 25, speed: 8 + R() * 6, wobble: 0.08 }).map(([x, y]) => [Math.max(4, Math.min(386, x)), Math.max(4, Math.min(796, y))]);
        g.down(...pts[0]); for (const p of pts.slice(1)) { g.move(...p); step(); if (k.ended || here) break; } g.up(...pts.at(-1)); step();
      }
      if (on) { came++; assert.ok(on <= 4, `${id}: only on day ${on}`); } got += !!here; soon += here === 1 || here === 2;
    }
    if (process.env.TELL) console.log(id, { came, got, soon, N });
    assert.ok(came >= N * 0.9, `${id} came in ${came} of ${N}`); assert.ok(got >= came * 0.85, `${id}: caught ${got} of ${came}`); assert.ok(soon >= came * 0.65, `${id}: ${soon} of ${came} in the first or second try`);
  });
});
test('loop the sheep: a round on a weekend is about as long as any other', () => {
  const N = 14, long = (weekend) => { const all = Array.from({ length: N }, (_, s) => { const run = start('loopsheep', s * 17 + 2, { weekend }); bots.loopsheep(run, 0.3, 150); return run.k.time; }); return (median(all) + all.reduce((a, b) => a + b) / N) / 2; };
  const usual = long(); each((w, i, id) => { const x = long(i) / usual; if (process.env.TELL) console.log(id, x.toFixed(2)); assert.ok(x > 0.75 && x < 1.55, `${id}: ${x.toFixed(2)} times as long`); }); // few rounds, so wide borders. scripts/balance.mjs with WEEKEND=0 measures it exactly
});
