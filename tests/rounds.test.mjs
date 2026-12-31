// Rounds that wait, and the streak: what is kept, what counts, and that nothing ever counts twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import loose from 'node:assert'; // 0 and -0 are the same to it
import { bots, games, kit, start } from './harness.mjs';
import { keeping, open } from './engine.mjs';

const { nextStreak, streakOf } = kit;
const after = (days, was = null) => days.reduce((s, d) => nextStreak(s, d), was);

test('streak: one missed day is forgiven, two are not', () => {
  assert.deepEqual(after([5, 6, 7]), { last: 7, count: 3 });
  assert.deepEqual(after([5, 6, 7, 9]), { last: 9, count: 4, saved: 9 });
  assert.equal(after([5, 6, 7, 10]).count, 1);
  assert.equal(after([9, 9], { last: 7, count: 3 }).count, 4, 'a second round on the same day changes nothing');
});
test('streak: that happens at most once in seven days', () => {
  assert.equal(after([5, 6, 8, 9, 10, 12]).count, 1, 'four days later');
  assert.equal(after([5, 6, 8, 9, 10, 11, 12, 14]).count, 1, 'six days later');
  assert.deepEqual(after([5, 6, 8, 9, 10, 11, 12, 13, 15]), { last: 15, count: 9, saved: 15 }, 'seven days later');
  assert.equal(after([5, 6, 8, 9, 10, 12]).saved, 8, 'and a broken streak doesn’t bring it back sooner');
});
test('streak: what people have saved so far still opens, and nonsense starts again at one', () => {
  assert.deepEqual(nextStreak({ last: 4, count: 12 }, 5), { last: 5, count: 13 });
  assert.deepEqual(nextStreak({ last: 3, count: 12 }, 5), { last: 5, count: 13, saved: 5 });
  for (const was of [null, undefined, 7, 'x', [], {}, { last: 'a', count: null }, { last: 3 }, { last: NaN, count: 3 }, { last: 99, count: 3 }]) assert.equal(nextStreak(was, 5).count, 1, JSON.stringify(was));
  assert.equal(nextStreak({ last: 3, count: 4, saved: 'x' }, 5).count, 5);
  assert.equal(nextStreak({ last: 3, count: 4, saved: 900 }, 5).count, 5, 'the clock was once wrong');
});
test('streak: what the first screen can say about it', () => {
  const was = { last: 7, count: 3 };
  assert.deepEqual(streakOf(was, 7), { days: 3, played: true, missed: false, saved: false });
  assert.deepEqual(streakOf(was, 8), { days: 3, played: false, missed: false, saved: false });
  assert.deepEqual(streakOf(was, 9), { days: 3, played: false, missed: true, saved: false });
  assert.deepEqual(streakOf(nextStreak(was, 9), 9), { days: 4, played: true, missed: false, saved: true });
  assert.deepEqual(streakOf(nextStreak(was, 9), 10), { days: 4, played: false, missed: false, saved: false });
  assert.deepEqual(streakOf({ ...was, saved: 4 }, 9), { days: 0, played: false, missed: false, saved: false });
  assert.deepEqual(streakOf(null, 9), { days: 0, played: false, missed: false, saved: false });
});

// ---- Rounds that wait. In all five games, on the engine itself (tests/engine.mjs); a game that has no save() yet borrows a simple one.
const VETERAN = { games: 9, tries: { day: 1, used: 0 } };
const books = (p) => ({ best: p.get('best.main'), coins: p.get('coins'), games: p.get('games'), progress: p.get('progress'), deepest: p.get('deepest'), streak: p.get('streak'), rounds: JSON.parse(p.store.get('ads')).games });
const begin = (game, more = {}) => { const p = open(game.id, { game, prefs: VETERAN, ...more }); p.do((a) => a.play('main', null, true)); p.run(0.1); return p; };
const again = (p, game, more = {}) => { p.kill(); return open(game.id, { game, store: p.store, ...more }); };
const points = (p, n) => p.do((a) => a.k.add(n)), lose = (p) => p.do((a) => a.k.over({ cause: 'x' }));
const pick = (p, i = 0) => { p.run(0.8); p.tap(p.buttons()[i]); };

for (const real of games) {
  const game = keeping(real), id = real.id, still = (p) => p.do((a) => { let n = 0; const was = a.g.update; a.g.update = (...x) => { n++; return was.apply(a.g, x); }; return () => n; });
  test(`${id}: whoever leaves finds the same round again, however they leave`, () => {
    const ways = { arrow: (p) => p.corner('back'), pause: (p) => { p.corner('halt'); p.tap('Home'); }, 'closing the app': (p) => p.away(), 'an empty battery': (p) => p.run(10) };
    for (const [way, leave] of Object.entries(ways)) {
      const p = begin(game); points(p, 500); p.do((a) => { a.k.count('x', 3); a.k.stage('Stage 2', '', true); }); pick(p, 1); const { boosts, stageNo } = (p.run(0.1), p.get('saved'));
      assert.equal(Object.keys(boosts).length, 1, `${way}: a new stage is kept at once`); if (p.state === 'play') points(p, 7); const score = p.score; leave(p);
      if (p.state === 'over') continue; // the battery took too long: nobody was playing
      const q = again(p, game, { day: 23 }); assert.match(q.buttons()[0], /^Continue/, way); q.tap('Continue');
      assert.ok(q.score >= score, `${way}: ${q.score} of ${score}`); assert.equal(q.state, 'play'); q.away(); const s = q.get('saved');
      assert.deepEqual([s.boosts, s.stageNo, s.run.x], [boosts, stageNo, 3], way); assert.equal(q.get('games'), 9, `${way}: it has not ended`);
    }
  });
  test(`${id}: after coming back time stands still until the finger is there, and never longer than after a pause`, () => {
    const p = begin(game); points(p, 500); p.corner('back'); p.tap('Continue'); const n = still(p); p.run(0.4); assert.equal(n(), 0); assert.equal(p.state, 'play');
    if (!p.app.g.resumed) { p.finger('down'); p.run(0.1); assert.ok(n() > 0, 'the finger is back: time runs'); p.finger('up'); } p.run(1.5); assert.ok(n() > 0);
  });
  test(`${id}: leaving and coming back earns nothing extra`, () => {
    const straight = begin(game), often = begin(game);
    points(straight, 500); lose(straight);
    points(often, 200); for (const day of [20, 20, 20]) { often.corner('back'); assert.equal(often.get('coins'), null); often.tap('Continue'); points(often, 100); void day; } lose(often);
    assert.deepEqual(books(often), books(straight)); often.run(2); assert.ok(!often.buttons().includes('Continue')); often.corner('back'); assert.ok(!often.buttons().includes('Continue'), 'a finished round doesn’t wait');
  });
  test(`${id}: a new round while one waits: the old one counts as if it had ended there, once`, () => {
    const straight = begin(game), left = begin(game); for (const p of [straight, left]) points(p, 500);
    lose(straight); left.corner('back'); left.tap('New game'); assert.match(left.toast(), /500 points/);
    const a = books(straight), b = books(left); assert.deepEqual([b.best, b.games, b.rounds, b.deepest], [a.best, a.games, a.rounds, a.deepest]); assert.ok(b.coins > 0 && a.coins - b.coins === 5, `only the gift of the day is still to come: ${a.coins}, ${b.coins}`);
    const now = books(left); left.do((x) => { x.home(); x.play('main', null, true); x.home(); }); assert.deepEqual(books(left), now); assert.equal(left.get('saved'), null);
  });
  test(`${id}: a second chance is given once, and paid once`, async () => {
    const straight = begin(game), left = begin(game);
    for (const p of [straight, left]) { points(p, 500); lose(p); p.run(2); await p.ad('Keep going'); assert.equal(p.state, 'play'); }
    assert.equal(left.get('games'), 10); left.corner('back'); const q = again(left, game); q.tap('Continue');
    for (const p of [straight, q]) { points(p, 50); lose(p); p.run(2); assert.ok(!p.buttons().some((b) => b.startsWith('Keep going')), 'a third life'); }
    assert.deepEqual(books(q), books(straight));
    const thrown = begin(game); points(thrown, 500); lose(thrown); thrown.run(2); await thrown.ad('Keep going'); points(thrown, 1); thrown.corner('back'); const was = thrown.get('coins'); thrown.tap('New game'); assert.equal(thrown.get('games'), 10, 'one round, not two'); assert.ok(thrown.get('coins') - was < was, 'paid out twice');
  });
  test(`${id}: leaving while choosing a boost deals no new cards`, () => {
    const p = begin(game); points(p, 500); p.do((a) => a.k.stage('Stage 2', 'x', true)); const cards = p.buttons();
    for (let i = 0; i < 6; i++) { p.corner('back'); p.tap('Continue'); assert.equal(p.state, 'choose'); assert.deepEqual(p.buttons(), cards); }
    pick(p); assert.equal(p.state, 'play'); const n = still(p); p.run(0.3); assert.equal(n(), 0, 'after the choice there is time to find one’s place'); p.corner('back'); p.tap('Continue'); assert.equal(p.state, 'play', 'and a second boost isn’t given');
  });
  test(`${id}: a round that no longer opens counts, and the way is free`, () => {
    for (const [name, other] of Object.entries({ 'load fails': keeping(real, { broken: true }), 'the game keeps nothing any more': { ...real, create: (k) => Object.assign(Object.create(real.create(k)), { save: undefined, load: undefined }) } })) {
      const p = begin(game); points(p, 500); p.corner('back'); const q = again(p, other); if (name === 'load fails') { q.tap('Continue'); assert.equal(q.state, 'home', name); }
      assert.match(q.toast(), /500 points/, name); assert.deepEqual([q.get('best.main'), q.get('games'), q.get('saved')], [500, 10, null], name); const coins = q.get('coins'); assert.ok(coins > 0);
      assert.equal(q.buttons().includes('Continue'), false); assert.equal(again(q, other).get('coins'), coins, name);
    }
  });
  test(`${id}: nonsense in the place of a round never stops the game, and never gives points that aren’t there`, () => {
    const p = begin(game); points(p, 500); p.corner('back'); const good = p.get('saved');
    const bad = [0, 'x', [], {}, true, { score: 500 }, { game: {}, score: 'many' }, { game: 7, score: -3 }, { ...good, score: null }, { ...good, game: 'x' }, { ...good, run: 'abc', boosts: [9], pick: [1], paid: 1e9, stageNo: -4, found: 7, weekend: 'x', before: 'y' }, { ...good, pick: ['a', 'b', ['none', 3, null]] }, { ...good, pick: [null, null, 'x'], boosts: { [real.boosts[0].id]: 999 }, run: { x: NaN, y: 'z' } }];
    for (const saved of bad) for (const go of ['Continue', 'first']) {
      const q = open(id, { game, prefs: { ...VETERAN, saved } }), b = q.buttons()[0]; q.tap(go === 'first' || !q.buttons().includes('Continue') ? q.buttons().find((x) => /^(New game|Play)/.test(x)) : 'Continue'); q.run(1);
      assert.ok(['play', 'choose', 'over'].includes(q.state), `${JSON.stringify(saved)}, ${b}: ${q.state}`); assert.ok(Number.isFinite(q.score) && (q.get('best.main') ?? 0) <= 500 + q.score, JSON.stringify(saved)); assert.ok(Number.isFinite(q.get('coins') ?? 0));
    }
  });
  test(`${id}: today’s run leaves the round that waits alone, and is never kept itself`, async () => {
    const p = begin(game); points(p, 500); p.corner('back'); const was = p.get('saved'), today = game.modes?.find((m) => m.daily)?.id || 'daily';
    p.do((a) => a.play(today)); p.run(0.2); points(p, 30); p.away(); assert.deepEqual(p.get('saved'), was); p.back(); p.do((a) => a.home()); assert.match(p.buttons()[0], /^Continue/);
    p.do((a) => a.play(today)); p.run(0.2); points(p, 30); p.do((a) => a.k.over({ share: 'x' })); assert.deepEqual(p.get('saved'), was); p.run(2); p.corner('back'); p.tap('Continue'); assert.equal(p.score, 500);
    if (id === 'cleancut') return;
    p.corner('back'); p.do((a) => { a.k.store.set('tries', { day: 20, used: 2 }); a.play('daily'); a.k.add(5); a.k.over({}); }); p.run(2); await p.ad('Continue'); assert.equal(p.score, 500, 'after the last try the button goes on with it');
  });
  test(`${id}: today’s run over midnight stays the run it was, and counts for its own day`, () => {
    const p = open(id, { game, prefs: VETERAN, hour: 23.9 }), today = game.modes?.find((m) => m.daily)?.id || 'daily'; p.do((a) => a.play(today)); p.run(0.1); points(p, 300);
    const dice = () => p.do((a) => a.k.dice('x')()), was = dice(); p.away(); p.sleep(1); p.back(); assert.equal(p.state, 'paused'); assert.equal(dice(), was, 'the rest of the run comes from another day'); assert.equal(p.do((a) => a.k.day), 20);
    p.tap('Continue'); points(p, 11); p.do((a) => a.k.over({ share: 'x' })); p.run(2); const kept = p.get(id === 'cleancut' ? 'daily' : 'today'); assert.deepEqual([kept.day, kept.score], [20, p.score]);
    if (id !== 'cleancut') { assert.match(p.text(), /yesterday’s run/); assert.ok(p.buttons().includes('Again (3 left today)')); }
    p.corner('back'); const b = p.buttons().find((x) => x.startsWith('Today')); assert.match(b, /(3 tries|one try)$/, `the new day begins with "${b}"`); assert.equal(p.do((a) => a.k.day), 21);
  });
  test(`${id}: opened yesterday by mistake: gives today no extra try`, () => {
    if (id === 'cleancut') return; const p = open(id, { game, prefs: VETERAN }); p.do((a) => a.play('daily')); p.away(); p.sleep(1); p.back(); p.do((a) => a.k.store.set('tries', { day: 21, used: 2 })); p.tap('Home'); assert.equal(p.get('tries').used, 2);
  });
  test(`${id}: a lost round can’t be brought back by leaving during its ending`, () => {
    let lost = false; const dying = { ...game, create(k) { const g = game.create(k), save = g.save; return Object.assign(Object.create(g), { save: () => (lost ? null : save.call(g)) }); } };
    const p = begin(dying); points(p, 500); p.run(9); assert.ok(p.get('saved').game); lost = true; p.away(); const q = again(p, dying); assert.ok(!q.buttons().includes('Continue')); assert.deepEqual([q.get('best.main'), q.get('games'), q.get('saved')], [Math.max(500, p.score), 10, null]);
    lost = false; const r = begin(dying); points(r, 500); lost = true; r.corner('back'); assert.equal(r.state, 'over', 'the arrow shows the result'); assert.equal(r.get('games'), 10);
  });
  test(`${id}: a round is never kept under a finger or in the middle of a step`, () => {
    let down = false, busy = false, asked = 0; const watched = { ...game, create(k) { const g = game.create(k), of = (n) => (...a) => g[n]?.(...a); return Object.assign(Object.create(g), { down: (...a) => { down = true; of('down')(...a); }, up: (...a) => { down = false; of('up')(...a); }, update: (...a) => { busy = true; of('update')(...a); busy = false; }, save: () => { asked++; assert.ok(!down && !busy, `${down} ${busy}`); return { any: 1 }; }, load() {} }); } };
    for (const leave of [(p) => p.away(), (p) => p.corner('back'), (p) => p.corner('halt'), (p) => p.run(12)]) { const p = begin(watched); points(p, 500); p.run(1.3); p.finger('down'); p.run(0.2); if (p.state === 'play') leave(p); down = false; } assert.ok(asked > 0);
  });
  test(`${id}: a round that waits counts for the streak on the day it was played, and the gift comes with the first result`, () => {
    const p = begin(game, { prefs: { ...VETERAN, streak: { last: 19, count: 4 } } }); points(p, 500); p.corner('back'); assert.deepEqual([p.get('streak').last, p.get('streak').count], [20, 5]);
    const q = again(p, game, { day: 21 }); assert.match(q.text(), /5 day streak/); q.tap('Continue'); lose(q); q.run(2); assert.equal(q.get('streak').count, 6); assert.match(q.text(), /30 for day 6 in a row/);
    const r = begin(game, { prefs: { ...VETERAN, streak: { last: 19, count: 4 } } }); points(r, 500); r.corner('back'); r.tap('Continue'); lose(r); r.run(2); assert.match(r.text(), /25 for day 5 in a row/, 'the first result of the day has the gift, although the round was left once'); r.do((a) => a.play('main', null, true)); points(r, 9); lose(r); r.run(2); assert.doesNotMatch(r.text(), /in a row/);
    const s = begin(game, { prefs: { ...VETERAN, streak: { last: 18, count: 4 } } }); points(s, 9); lose(s); s.run(2); assert.match(s.text(), /Streak saved: 5 days/);
  });
  test(`${id}: the weekend a round began with goes on in it`, () => {
    const theme = { id: 'twins', name: 'Twin weekend', how: 'x', sheep: 'y' }, special = { ...game, weekend: (d) => (d === 20 ? theme : null) }, p = begin(special); assert.equal(p.app.k.weekend.id, 'twins'); points(p, 500); p.corner('back');
    const q = again(p, special, { day: 23 }); q.tap('Continue'); assert.deepEqual(q.do((a) => a.k.weekend), theme); q.corner('back'); q.tap('New game'); assert.equal(q.do((a) => a.k.weekend), null);
  });
  test(`${id}: a game that can’t keep a round behaves as before`, () => {
    const plain = { ...real, create: (k) => Object.assign(Object.create(real.create(k)), { save: undefined, load: undefined }) }, p = begin(plain); points(p, 500); p.corner('back'); assert.equal(p.state, 'over'); assert.equal(p.get('games'), 10);
    const q = begin(plain); points(q, 500); q.away(); assert.deepEqual([q.get('best.main'), q.get('saved')], [500, null]);
  });
  // The game's own save and load, as soon as it has them.
  test(`${id}: save and load bring back exactly the same moment`, () => {
    if (!start(id, 1).g.save) return;
    for (const [seed, seconds, skill] of [[1, 3, 0.3], [2, 14, 0.6], [3, 40, 1], [4, 75, 1], [5, 140, 1]]) {
      const run = start(id, seed); bots[id](run, skill, seconds); if (run.k.ended) continue; run.g.up?.(0, 0, true);
      const data = run.g.save(); if (!data) continue; const text = JSON.stringify(data); loose.deepEqual(JSON.parse(text), data, `seed ${seed}: JSON changes it`); assert.deepEqual(run.g.save(), data, `seed ${seed}: save() changes something`);
      const other = start(id, seed + 100); other.k.boosts = { ...run.k.boosts }; other.k.score = run.k.score; other.g.load(JSON.parse(text)); loose.deepEqual(other.g.save(), data, `seed ${seed}: not the same after load`);
      for (let i = 0; i < 30; i++) other.step(); assert.equal(other.k.ended, null, `seed ${seed}: over at once`);
    }
  });
  test(`${id}: a round goes on on a screen of another shape`, () => {
    for (const [H, to] of [[800, 1180], [800, 620], [1180, 667]]) for (const seed of [3, 4]) {
      const run = start(id, seed, { H }); if (!run.g.save) return; bots[id](run, 1, 40); run.g.up?.(0, 0, true); const data = run.g.save(); if (run.k.ended || !data) continue;
      const other = start(id, 9, { H: to }); other.k.boosts = { ...run.k.boosts }; other.g.load(JSON.parse(JSON.stringify(data))); const was = other.k.score; for (let i = 0; i < 60; i++) other.step(); assert.equal(other.k.ended, null, `${H} to ${to}, seed ${seed}`); bots[id](other, 1, 60); assert.ok(other.k.score > was, `${H} to ${to}, seed ${seed}: nobody can play on`);
    }
  });
  test(`${id}: load says no to broken data, or can live with it`, () => {
    const run = start(id, 7); if (!run.g.save) return; bots[id](run, 1, 30); run.g.up?.(0, 0, true); const data = JSON.parse(JSON.stringify(run.g.save())), roll = kit.rng(5), places = [], walk = (o, path) => { for (const n of Object.keys(o)) { places.push([...path, n]); if (o[n] && typeof o[n] === 'object') walk(o[n], [...path, n]); } }; walk(data, []);
    for (let i = 0; i < 400; i++) {
      const bad = JSON.parse(JSON.stringify(data)), path = places[Math.floor(roll() * places.length)], value = [null, 'x', -5, 1e9, [], {}, undefined][i % 7]; let o = bad; for (const n of path.slice(0, -1)) o = o[n]; if (value === undefined) delete o[path.at(-1)]; else o[path.at(-1)] = value;
      const other = start(id, i), what = `${path.join('.')} = ${JSON.stringify(value)}`; try { other.g.load(JSON.parse(JSON.stringify(bad))); } catch { continue; }
      assert.doesNotThrow(() => { for (let n = 0; n < 30; n++) other.step(1 / 30); }, what); assert.ok(Number.isFinite(other.k.score), what); const s = JSON.stringify(other.g.save()); assert.ok(s, what);
    }
  });
}

test('cuddle pile: leaving saves nobody from the cold, and a round from version 2.0 still opens', () => {
  const { g, step } = start('cuddlepile', 3); for (let i = 0; i < 4; i++) { g.shoot(i * 1.5); for (let j = 0; j < 90; j++) step(); } Object.assign(g.balls[0], { x: 175, y: 0, out: 1.2 }); step(); const cold = g.balls[0].out; assert.ok(cold > 1.2);
  const other = start('cuddlepile', 4); other.g.load(JSON.parse(JSON.stringify(g.save()))); assert.ok(Math.abs(other.g.balls[0].out - cold) < 0.01); assert.ok(Math.abs(other.g.balls[0].vx - g.balls[0].vx) < 0.01);
  const old = { game: { b: [[0, 10, 20, false], [2, -30, 5, true], [-1, 40, 40, false]], held: 1, next: 0, heldIce: false, nightNo: 3, got: 1, shots: 20, calm: 9, plan: [[], ['fog'], ['spin']] }, score: 1200, revived: false, run: { merges: 9 }, boosts: { wide: 1 }, stageNo: 3, weekend: null, pick: null };
  const p = open('cuddlepile', { prefs: { ...VETERAN, saved: old } }); p.tap('Continue'); assert.deepEqual([p.state, p.score, p.app.g.info.nightNo, p.app.g.balls.length], ['play', 1200, 3, 3]); p.run(3); assert.equal(p.state, 'play');
  const q = open('cuddlepile', { prefs: { ...VETERAN, saved: { ...old, pick: ['Night 3', 'Fog'] } } }); q.tap('Continue'); assert.equal(q.state, 'choose'); assert.equal(q.buttons().length, 3);
});
test('clean cut: today’s five begun before midnight never becomes tomorrow’s', () => {
  const p = open('cleancut', { prefs: VETERAN }), cut = () => { p.run(1.3); p.do((a) => a.g.cutAt(...a.g.aim(0.6))); }; p.tap('Today’s'.replace('’', "'")); cut(); cut(); assert.equal(p.get('five').marks.length, 2); p.away(); p.sleep(1); p.back(); p.tap('Continue'); cut(); assert.equal(p.get('five').day, 20);
  p.corner('back'); assert.match(p.buttons()[0], /^Today's five .*one try$/); p.tap("Today's five"); assert.equal(p.score, 0);
});
for (const real of games) {
  const game = keeping(real), id = real.id, ids = Object.keys(real.surprises).slice(0, 3);
  test(`${id}: the surprises a round has met wait with it, none twice and none lost`, () => {
    const p = begin(game); p.do((a) => a.k.meet(...ids)); points(p, 500); p.corner('back'); const was = p.get('saved').seen; assert.deepEqual(was.slice(-3), ids);
    const q = again(p, game); q.tap('Continue'); q.corner('back'); assert.deepEqual(q.get('saved').seen, was);
    const old = open(id, { game, prefs: { ...VETERAN, saved: { ...q.get('saved'), seen: undefined } } }); old.tap('Continue'); old.corner('back'); assert.deepEqual(old.get('saved').seen, [], 'a round from before');
  });
  if (id === 'cleancut') continue; // its five have no surprises to send, and no link
  test(`${id}: today’s best try keeps its stage and its surprises, a worse one changes nothing`, () => {
    const p = open(id, { game, prefs: VETERAN }), go = (n, stage) => p.do((a) => { a.play('daily'); a.k.meet(ids[stage - 1]); for (let i = 1; i < stage; i++) a.k.stage('x'); a.k.setScore(n); a.k.over({}); });
    go(300, 3); const best = p.get('today'); assert.deepEqual([best.day, best.score, best.stage], [20, 300, 3]); assert.equal(best.seen.at(-1), ids[2]); go(100, 2); assert.deepEqual(p.get('today'), best); go(400, 1); assert.deepEqual([p.get('today').score, p.get('today').stage], [400, 1]);
  });
  test(`${id}: a friend’s run of another day costs no try and changes nothing of today`, () => {
    const p = open(id, { game, prefs: { ...VETERAN, streak: { last: 19, count: 4 } } }), dice = () => p.do((a) => a.k.dice('x')()), look = () => ['today', 'tries', 'streak', 'best.main'].map((n) => p.get(n));
    p.do((a) => { a.play('daily'); a.k.add(50); }); const today = dice(); lose(p); const was = look();
    p.do((a) => a.play('daily', false, false, 11)); assert.equal(p.do((a) => a.k.day), 11); assert.notEqual(dice(), today); assert.equal(dice(), kit.rng(kit.seedOf(`${id} 11 x`))(), 'the very run of that day');
    points(p, 900); p.corner('halt'); p.tap('Start over'); p.run(0.4); p.tap('Really?'); assert.equal(p.do((a) => a.k.day), 11, 'starting over is the same run'); points(p, 900); p.away(); p.back(); p.corner('back'); p.run(2);
    assert.equal(p.state, 'over'); assert.deepEqual(look(), was); assert.ok(p.buttons().includes('Again') && p.buttons().includes('Share'), `${p.buttons()}`); p.do((a) => a.play('daily')); assert.equal(p.do((a) => a.k.day), 20); assert.equal(p.get('tries').used, 2);
  });
}
