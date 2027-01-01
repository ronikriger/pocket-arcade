import test from 'node:test';
import assert from 'node:assert/strict';
import { open } from './engine.mjs';
import { art, bots, byHand, calendar, games, kit, median, sheep, start } from './harness.mjs';

const { WEEKENDS, visit, weekend, weekendOf } = calendar, KINDS = Object.keys(sheep.TWISTS), day = (...date) => kit.dayNumber(new Date(...date, 12));
const each = (f) => WEEKENDS.forEach((w, i) => f(w, i, w.id)), wool = (o) => ['white', 'black', 'gold'].includes(o.kind), special = (g, id) => g.info.herd.find((o) => o.kind === 'rare' && o.id === id);

test('loop the sheep: a weekend goes from Friday to Sunday', () => {
  assert.deepEqual([[2026, 11, 31], [2027, 0, 1], [2027, 0, 3], [2027, 0, 4], [2027, 0, 7], [2027, 0, 8], [2027, 0, 10], [2027, 0, 11]].map((d) => weekendOf(day(...d))), [-1, 0, 0, -1, -1, 1, 1, -1]);
  assert.deepEqual([[2026, 11, 31], [2027, 0, 1], [2027, 0, 10], [2027, 0, 16], [2027, 0, 22], [2027, 0, 31], [2027, 1, 1]].map((d) => weekend(day(...d))?.id), [undefined, 'party', 'twins', 'tiny', 'cloud', 'sleep', undefined]);
  for (const d of [-5, 0, 1, 12]) assert.equal(weekend(d), null);
});
test('loop the sheep: there is a weekend for years, New Year comes back in time, and nobody comes twice in a row', () => {
  const ids = Array.from({ length: 150 }, (_, n) => { const d = 13 + n * 7; assert.equal(weekendOf(d), n); assert.equal(weekend(d).id, weekend(d + 2).id); return weekend(d).id; });
  for (let n = 1; n < 150; n++) assert.notEqual(ids[n], ids[n - 1], `weekend ${n}`);
  for (const n of [9, 10, 11]) assert.ok(!['party', 'lucky', 'love'].includes(ids[n]), `weekend ${n} is a feast`);
  assert.equal(weekend(day(2028, 0, 1)).id, 'party'); assert.equal(weekend(day(2029, 0, 1) - 2)?.id ?? weekend(day(2028, 11, 30)).id, 'party');
  for (const w of WEEKENDS) assert.ok(ids.slice(5).includes(w.id), `${w.id} never comes back`);
});
test('loop the sheep: the album says when a weekend sheep comes, and when again', () => {
  assert.deepEqual(visit('twins', day(2026, 11, 31)), { soon: true, tag: 'Jan 8–10', line: 'Comes January 8 to 10' });
  assert.equal(visit('twins', day(2027, 0, 9)).line, 'Here this weekend'); assert.equal(visit('sleep', day(2027, 0, 9)).tag, 'Jan 29–31');
  assert.match(visit('twins', day(2027, 0, 11)).line, /^Comes again [A-Z]/); assert.equal(visit('party', day(2027, 0, 4)).line, 'Comes again December 31 to January 2, 2028');
  assert.ok(visit('tiny', 9999).line, 'after the last one planned');
  const { album } = games.find((x) => x.id === 'loopsheep'); // the flock of before stays as it was
  assert.equal(album.filter((x) => !x.when).length, 16); assert.deepEqual(album.filter((x) => x.when).map((x) => x.id), WEEKENDS.map((w) => w.id));
  each((w) => { assert.ok(art.RARE[w.id], w.id); assert.ok(w.name.length <= 20 && w.how.length <= 33, w.id); });
});
test('loop the sheep: the album shows a weekend sheep once it is caught, or when it comes within ten weeks', () => {
  const page = (date, album = {}) => { const p = open('loopsheep', { day: day(...date), prefs: { album, games: 9 } }), tile = p.buttons().find((x) => /Flock/.test(x)); p.tap(tile); return { words: p.text(), tile }; };
  const seasons = WEEKENDS.length - ['party', 'lucky', 'love'].length;
  assert.match(page([2027, 0, 5]).words, new RegExp(`Weekend sheep 0/${seasons + 2}`)); // New Year is a year away, the feasts of February are close
  assert.match(page([2027, 2, 20]).words, new RegExp(`Weekend sheep 0/${seasons}`));
  assert.match(page([2027, 11, 20]).words, new RegExp(`Weekend sheep 0/${WEEKENDS.length}`));
  const mine = page([2027, 2, 20], { party: 2, twins: 1, plain: 1 }).words; assert.match(mine, new RegExp(`Weekend sheep 2/${seasons + 1}`)); assert.match(mine, /Fizzy/); assert.match(mine, /Flock 1\/16/);
  assert.match(page([2027, 2, 20], { party: 2, plain: 1 }).tile, /Flock 1\/16/); // the first screen counts the everyday flock
});

test('loop the sheep: every weekend goes together with every kind of day', () => {
  each((w, i, id) => KINDS.forEach((what, j) => {
    let caught = 0;
    for (const seed of [40 + i * 31 + j, 940 + i * 31 + j]) { if (caught) break; // a second try, because even a good player may loop the wolf three times in a row
      const run = start('loopsheep', seed, { weekend: i }), { k, g } = run; g.jump(6, [what]); watch(run, id); const { d, fest } = g.info;
      assert.equal(fest, sheep.RESTS[id].includes(what) ? null : id, `${id} on ${what}`);
      if (id === 'cloud' && fest) assert.equal(d.shy, 0);
      bots.loopsheep(run, 0.8, 9); caught += k.run.sheep || k.score;
      for (const o of g.info.herd) assert.ok(Number.isFinite(o.x + o.y), `${id} on ${what}`);
    }
    assert.ok(caught > 0, `${id} on ${what}: nobody could be caught`);
  }));
});
// Nobody walks about outside. Whoever comes in starts 40 beyond the edge, a few points more when others push, is in after four seconds and stays in. On a stampede everybody runs out and in again.
function watch(run, who) {
  const { g } = run, since = new Map(), up = g.update; let day = 0;
  g.update = (dt, st) => { up.call(g, dt, st); const { herd, field: f, n, d } = g.info; if (n !== day) { day = n; since.clear(); }
    for (const o of herd) { const out = Math.max(f.x0 - o.x, o.x - f.x1, f.y0 - o.y, o.y - f.y1), age = d.rules.includes('run') ? 0 : out < 0 ? 9 : (since.get(o) || 0) + dt; since.set(o, Math.max(age, since.get(o) || 0)); if (out > (since.get(o) > 4 ? 20 : 65)) assert.fail(`${who}, day ${n} ${d.rules.join('+')}: a ${o.kind} is ${Math.round(out)} outside`); } };
}
test('loop the sheep: pairs come in from the edge and stay on the meadow, also on the ice', () => {
  for (const weekend of [1, 9]) {
    for (let s = 0; s < 6; s++) { const run = start('loopsheep', 700 + s, { weekend }); run.g.jump(6, [s % 2 ? 'ice' : 'flash']); run.k.over = () => {}; watch(run, `weekend ${weekend}, seed ${700 + s}`); run.g.info.d.need = 1e9; bots.loopsheep(run, 0.8, 9); }
    // One is still outside, its twin already slides about: sliding along with it would mean staying outside for good.
    const { g, step } = start('loopsheep', 5, { weekend }); g.jump(6, ['ice']); step(); const f = g.info.field, o = g.info.herd.find((x) => wool(x) && g.info.twinOf(x)), t = g.info.twinOf(o);
    Object.assign(o, { x: f.x0 - 40, y: 500, slid: 0 }); Object.assign(t, { x: 200, y: 500, vx: 0, vy: 40 }); for (let i = 0; i < 240; i++) step(); assert.ok(o.x > f.x0 - 20, `weekend ${weekend}: still ${Math.round(f.x0 - o.x)} outside`);
  }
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
    const few = start('loopsheep', seed), many = start('loopsheep', seed, { weekend: at.tiny }); few.g.jump(2); many.g.jump(2); assert.ok(many.g.info.d.sheep >= few.g.info.d.sheep * 1.2);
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
// A loop around exactly these, on a meadow where nobody else is near.
const ring = (id, who, before = () => {}, what = []) => {
  const { k, g, step } = start('loopsheep', 7, { weekend: WEEKENDS.findIndex((w) => w.id === id) }), said = []; k.pop = (x, y, t) => said.push(t); g.jump(6, what); for (let i = 0; i < 20; i++) step(); before(g, k);
  const { herd } = g.info; herd.forEach((o) => Object.assign(o, { x: 20, y: 210, vx: 0, vy: 0 })); who.forEach((x, i) => Object.assign(herd[i], { big: false, tint: undefined, slot: undefined, kind: 'white', x: 180 + i * 8, y: 450, ...x }));
  const loop = (r = 70) => { g.down(195 + r, 450); for (let i = 1; i <= 20; i++) g.move(195 + Math.cos(i * 0.32) * r, 450 + Math.sin(i * 0.32) * r); g.up(195 + r, 450); };
  loop(); return { k, g, said, info: g.info, loop };
};
const FEB = (d) => day(2027, 1, d), lamps = (weekend, sizes, what = []) => { // loops of these sizes, one after the other
  const { k, g, step } = start('loopsheep', 7, { weekend }), said = []; k.pop = (x, y, t) => said.push(t); g.jump(6, what); g.info.d.need = 1e9; const had = [g.info.lit];
  for (const m of sizes) { for (let i = 0; i < 5; i++) step(); g.info.d.need = 1e9; while (g.info.herd.length < m) g.invite('plain'), step(); g.info.herd.forEach((o, i) => Object.assign(o, i < m ? { kind: what[0] === 'pay' ? 'wolf' : 'white', x: 180 + i * 6, y: 450, lift: 0, air: 0 } : { x: 20, y: 210 })); g.down(265, 450); for (let i = 1; i <= 20; i++) g.move(195 + Math.cos(i * 0.32) * 70, 450 + Math.sin(i * 0.32) * 70); g.up(265, 450); had.push(g.info.lit); step(); }
  return { had, said, g, k, step, gold: g.info.herd.filter((o) => o.kind === 'gold').length };
};
test('loop the sheep: the festival goes from the Friday before Lunar New Year to the Lantern Festival, in every year that has one', () => {
  for (const [y, from, to] of [[2027, [1, 5], [1, 20]], [2028, [0, 28], [1, 9]], [2029, [1, 9], [1, 27]]]) {
    const a = day(y, ...from), b = day(y, ...to); assert.equal(calendar.festival(a - 1), null); assert.equal(calendar.festival(b + 1), null);
    for (let d = a; d <= b; d++) { assert.ok(calendar.festival(d), `${y}, ${d}`); assert.ok(weekend(d).lanterns); assert.equal(visit('lucky', d).soon, true); if (weekendOf(d) < 0) assert.equal(weekend(d).id, 'lucky'); }
  }
  assert.deepEqual([4, 5, 9, 12, 15, 19, 20, 21, 22].map((d) => [weekend(FEB(d))?.id, !!weekend(FEB(d))?.lanterns]), [[undefined, false], ['lucky', true], ['lucky', true], ['love', true], ['lucky', true], ['rainbow', true], ['rainbow', true], ['rainbow', false], [undefined, false]]);
  assert.equal(weekend(FEB(9)).until, 'until February 20'); assert.equal(visit('lucky', FEB(13)).tag, 'Until Feb 20'); assert.equal(visit('lucky', day(2027, 0, 20)).line, 'Comes February 5 to 20'); assert.equal(visit('lucky', FEB(22)).soon, false);
});
test('loop the sheep: in the festival a loop of four lights a lantern, and when all are lit gold comes running', () => {
  assert.deepEqual(lamps(5, [3, 4, 2, 6]).had, [4, 4, 5, 5, 6]); assert.deepEqual(lamps(undefined, [4, 5]).had, [0, 0, 0], 'only in the festival');
  const all = lamps(5, [4, 4, 4, 4]); assert.ok(all.said.includes('Good fortune!')); assert.equal(all.g.info.lit, 0); assert.ok(all.gold >= sheep.GIFTS);
  assert.ok(lamps(6, [4, 4, 4, 4]).said.includes('Good fortune!'), 'also on Valentine’s'); assert.deepEqual(lamps(5, [4], ['pay']).had, [4, 4], 'wolves light nothing');
  const { k, g } = start('loopsheep', 7, { weekend: 5, mode: 'daily' }); assert.equal(g.info.lit, 0); assert.equal(k.weekend, null, 'today’s run is the same as ever');
});
test('loop the sheep: on the other weekends of the festival Lucky looks in, too', () => {
  for (const w of [6, 7]) { let met = 0; for (let s = 0; s < 8; s++) { const run = start('loopsheep', s, { weekend: w }), { g, k } = run; k.over = () => {}; for (let n = 2; n < 9 && !special(g, 'lucky'); n++) { g.jump(n, []); for (let i = 0; i < 240 && !special(g, 'lucky'); i++) { g.info.hearts = 3; run.step(); } } met += !!special(g, 'lucky'); } assert.equal(met, 8, `weekend ${w}`); }
});
test('loop the sheep: a round from before the festival version can still be opened', () => {
  const run = start('loopsheep', 9, { weekend: 5 }); bots.loopsheep(run, 0.8, 6); const old = JSON.parse(JSON.stringify(run.g.save())); delete old.lamps;
  const next = start('loopsheep', 9, { weekend: 5 }); next.g.load(old); assert.equal(next.g.info.lit, 0); assert.equal(next.g.info.got, run.g.info.got);
});
test('loop the sheep: on Valentine’s a loop of exactly two gives one heart back, never more than three', () => {
  const hearts = (n, had) => ring('love', Array(n).fill({}), (g) => { while (g.info.hearts < had) g.boosted('heart'); });
  assert.equal(hearts(2, 5).info.hearts, 5, 'a heart from a boost stays'); assert.ok(!hearts(2, 3).said.includes('Heart back!'));
  const hurt = (n) => { const { k, g, step } = start('loopsheep', 7, { weekend: 6 }); g.jump(6, []); k.over = () => {}; const loop = (list) => { for (let i = 0; i < 6; i++) step(); g.info.herd.forEach((o) => Object.assign(o, { x: 20, y: 210 })); list.forEach((o, i) => Object.assign(o, { x: 185 + i * 9, y: 450 })); g.down(265, 450); for (let i = 1; i <= 20; i++) g.move(195 + Math.cos(i * 0.32) * 70, 450 + Math.sin(i * 0.32) * 70); g.up(265, 450); };
    const some = (m) => g.info.herd.filter((o) => o.kind === 'white').slice(0, m); loop([g.info.herd.find((o) => o.kind === 'wolf')]); loop([g.info.herd.find((o) => o.kind === 'wolf')]); const had = g.info.hearts; loop(some(n)); const one = g.info.hearts; loop(some(2)); return [had, one, g.info.hearts]; };
  const [two, three] = [hurt(2), hurt(3)], had = two[0]; assert.ok(had < 3, `${had} hearts left`); assert.deepEqual(two, [had, had + 1, had + 1], 'once a round'); assert.deepEqual(three, [had, had, had + 1], 'three are not two');
});
test('loop the sheep: on the rainbow weekend three of one color count double, and nobody needs to see colors for it', () => {
  const t = (...x) => x.map((tint) => ({ tint })), same = ring('rainbow', t('red', 'red', 'red')), mixed = ring('rainbow', t('red', 'red', 'blue'));
  assert.ok(same.said.some((x) => x.startsWith('3 reds!'))); assert.ok(Math.abs(same.k.score / mixed.k.score - 2) < 0.1, `${same.k.score} and ${mixed.k.score}`);
  const drawn = (tint) => { const said = [], c = new Proxy({ globalAlpha: 1 }, { get: (o, n) => o[n] ?? ((...a) => said.push([n, ...a].join(' '))), set: (o, n, v) => ((o[n] = v), true) }); art.animal(c, { kind: 'white', hop: 0, tint }, { time: 1 }); return said.join(); };
  const shapes = Object.values(art.TINTS).map(drawn); assert.equal(new Set(shapes).size, 3, 'a mark of its own for every color');
  const { herd } = start('loopsheep', 9, { weekend: 7 }).g.info; for (const o of herd) if (o.kind === 'white') assert.ok(art.TINTS[o.tint]);
});
test('loop the sheep: on the giant weekend a big one counts as three, fits into the rope and stays inside', () => {
  const big = ring('giant', [{ big: true }]), three = ring('giant', [{}, {}, {}]); assert.equal(big.info.got, 3); assert.equal(big.k.score, three.k.score); assert.equal(big.k.run.sheep, 3);
  assert.ok(sheep.day(30).rope > 2 * Math.PI * 70); let out = 0, bigs = 0;
  for (let s = 0; s < 10; s++) for (const what of [[], ['ice'], ['hedge'], ['run']]) { const run = start('loopsheep', s, { weekend: 8 }), { g } = run; g.jump(6, what); for (let i = 0; i < 60 * 9; i++) { run.step(); if (i < 240 || what[0] === 'run') continue; const { herd, field: f } = g.info; for (const o of herd) if (o.big) { bigs++; out += o.x < f.x0 + 8 || o.x > f.x1 - 8 || o.y > f.y1; } } }
  assert.ok(bigs > 1000 && out < bigs * 0.02, `${out} of ${bigs} at the edge`);
});
test('loop the sheep: in spring every sheep has a lamb that stays close, counts, and makes the day’s goal grow', () => {
  let near = 0, all = 0; for (let s = 0; s < 8; s++) { const run = start('loopsheep', s, { weekend: 9 }), { g } = run, up = g.update; g.jump(3, []); g.update = (dt, st) => { up.call(g, dt, st); const { herd, twinOf, little } = g.info; for (const o of herd) if (o.kind === 'white' && !little(o)) { const l = twinOf(o); all++; near += !!l && little(l) && Math.hypot(l.x - o.x, l.y - o.y) < 60; } }; bots.loopsheep(run, 0.4, 10); }
  assert.ok(near > all * 0.75, `${near} of ${all}`);
  const need = (weekend) => { const { g } = start('loopsheep', 2, { weekend }); g.jump(5, []); return g.info.d.need; }; assert.ok(need(9) > need() * 1.1);
  assert.equal(ring('spring', [{ slot: 0 }, { slot: 1 }]).info.got, 2);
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
    const R = kit.rng(90 + i); let came = 0, got = 0, soon = 0; const N = 18;
    for (let s = 0; s < N; s++) {
      const run = start('loopsheep', s * 13 + 4, { weekend: i }), { k, g, step } = run; watch(run, id); let tries = 0, here = 0, on = 0; k.collect = (x) => { if (x === id) here = tries || 1; };
      while (!k.ended && k.time < 150 && !here && g.info.n < 6) {
        const o = special(g, id); if (o) on ||= g.info.n; g.info.hearts = 3;
        if (!o || o.x < 30 || o.x > 360) { bots.loopsheep(run, 0.4, k.time + 0.2); continue; }
        for (let j = 0; j < 20; j++) step(); if (!g.info.herd.includes(o)) continue; tries++;
        const pts = byHand(R, { x: o.x + o.vx * 0.25, y: o.y + o.vy * 0.25, r: 45 + R() * 25, speed: 8 + R() * 6, wobble: 0.08 }).map(([x, y]) => [Math.max(4, Math.min(386, x)), Math.max(4, Math.min(796, y))]);
        g.down(...pts[0]); for (const p of pts.slice(1)) { g.move(...p); step(); if (k.ended || here) break; } g.up(...pts.at(-1)); step();
      }
      if (on || here) { came++; assert.ok(on <= 4, `${id}: only on day ${on}`); } got += !!here; soon += here === 1 || here === 2;
    }
    if (process.env.TELL) console.log(id, { came, got, soon, N });
    assert.ok(came >= N * 0.9, `${id} came in ${came} of ${N}`); assert.ok(got >= came * 0.85, `${id}: caught ${got} of ${came}`); assert.ok(soon >= came * 0.65, `${id}: ${soon} of ${came} in the first or second try`);
  });
});
test('loop the sheep: a round on a weekend is about as long as any other', () => {
  const N = 4, long = (weekend) => { const all = Array.from({ length: N }, (_, s) => { const run = start('loopsheep', s * 17 + 2, { weekend }); bots.loopsheep(run, 0.3, 60); return run.k.time; }); return (median(all) + all.reduce((a, b) => a + b) / N) / 2; };
  const usual = long(); each((w, i, id) => { const x = long(i) / usual; if (process.env.TELL) console.log(id, x.toFixed(2)); assert.ok(x > 0.6 && x < 1.7, `${id}: ${x.toFixed(2)} times as long`); }); // few rounds, so wide borders. scripts/balance.mjs with WEEKEND=0 measures it exactly
});
