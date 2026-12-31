import test from 'node:test';
import assert from 'node:assert/strict';
import { hands, art, byHand, bots, cut, dangle, games, gum, kit, median, native, pile, progress, sheep, start } from './harness.mjs';

test('ads: none in the first games, never two close together', () => {
  assert.equal(kit.adDue({ gamesEver: 3, gamesSinceAd: 3, secondsSinceAd: 1e9, playedSinceAd: 1e9 }), false);
  assert.equal(kit.adDue({ gamesEver: 50, gamesSinceAd: 2, secondsSinceAd: 1e9, playedSinceAd: 1e9 }), false);
  assert.equal(kit.adDue({ gamesEver: 50, gamesSinceAd: 9, secondsSinceAd: 60, playedSinceAd: 1e9 }), false);
  assert.equal(kit.adDue({ gamesEver: 50, gamesSinceAd: 3, secondsSinceAd: 120, playedSinceAd: 90 }), true);
  assert.equal(kit.adDue({ gamesEver: 50, gamesSinceAd: 9, secondsSinceAd: 1e9, playedSinceAd: 40 }), false, 'after a few very short rounds');
  assert.equal(kit.adDue({ gamesEver: 50, gamesSinceAd: 3, secondsSinceAd: 120, playedSinceAd: 90, lastAd: 30 }), true, 'an ordinary ad changes nothing');
  assert.equal(kit.adDue({ gamesEver: 50, gamesSinceAd: 9, secondsSinceAd: 390, playedSinceAd: 1e9, lastAd: 100 }), false, 'a long ad was only just there');
  assert.equal(kit.adDue({ gamesEver: 50, gamesSinceAd: 9, secondsSinceAd: 1e9, playedSinceAd: 290, lastAd: 100 }), false, 'hardly played since a long ad');
  assert.equal(kit.adDue({ gamesEver: 50, gamesSinceAd: 9, secondsSinceAd: 400, playedSinceAd: 300, lastAd: 100 }), true);
});

test('ads: silence counts as a failure, an answer gets through', async () => {
  await assert.rejects(native.within(20, new Promise(() => {}), 'consent'), /consent: no answer/);
  assert.equal(await native.within(1000, Promise.resolve(7), 'x'), 7);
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

test('clean cut: the two sides always add up, and a fair line exists at every angle', () => {
  for (let i = 0; i < 200; i++) {
    const r = kit.rng(i), p = cut.makeShape(r), whole = cut.area(p), share = [50, 30, 25][i % 3], [a, b] = cut.solve(p, r() * 6.28, share);
    const one = cut.area(cut.side(p, a, b, 1)), two = cut.area(cut.side(p, a, b, -1));
    assert.ok(whole > 5000 && Math.abs(one + two - whole) < whole * 1e-6, `shape ${i}`);
    assert.ok(Math.abs((Math.min(one, two) / whole) * 100 - share) < 0.1, `shape ${i}: ${(one / whole) * 100} instead of ${share}`);
  }
});

test('clean cut: the daily five are the same for everyone and end after five', () => {
  const [a, b] = [start('cleancut', 1, { mode: 'daily' }), start('cleancut', 2, { mode: 'daily' })];
  assert.deepEqual(a.g.polygon, b.g.polygon);
  bots.cleancut(a, 1, 90);
  assert.ok(/^(🟩|🟨|🟧|🟥){5}$/u.test(a.k.ended.marks) && a.k.score > 200 && a.k.score <= 500, `${a.k.score}`);
});

test('loop the sheep: more sheep in one loop are worth more than one by one', () => {
  assert.ok(sheep.worth(6) > 3 * sheep.worth(3) && sheep.worth(1) === 1);
});

test('loop the sheep: aimed loops beat blind scribbling by far', () => {
  const play = (seed, blind) => {
    const run = start('loopsheep', seed), { k, g, step } = run;
    if (!blind) bots.loopsheep(run, 0.35, 120);
    else while (!k.ended && k.time < 120) { const x = 70 + k.rand() * 250, y = 200 + k.rand() * 500; g.down(x + 62, y); for (let i = 1; i <= 16; i++) { g.move(x + Math.cos(i * 0.4) * 62, y + Math.sin(i * 0.4) * 62); step(); } g.up(x + 62, y); step(); }
    return k.score;
  };
  const seeds = Array.from({ length: 25 }, (_, i) => i * 3 + 1), aimed = median(seeds.map((s) => play(s, false))), blind = median(seeds.map((s) => play(s, true)));
  assert.ok(aimed > blind * 3, `aimed ${aimed}, blind ${blind}`);
});

// Real fingers aren't bots: a small curl in the line once threw away the rope before it, and circling on after a catch cost two seconds.
test('loop the sheep: a hand that isn’t quite steady catches what it circles', () => {
  const R = kit.rng(11);
  for (const [what, hand, least] of [['one turn', {}, 1], ['a wobbly turn', { wobble: 0.13 }, 1], ['a tick at the start', { tick: true }, 1], ['a curl on the way', { curl: true }, 0.99], ['a third too far', { turns: 1.35 }, 1], ['round twice', { turns: 2.1 }, 1], ['a bit too short', { turns: 0.88 }, 0.75]]) {
    let caught = 0, fined = 0; const N = 150;
    for (let i = 0; i < N; i++) {
      const { k, g, step } = start('loopsheep', i * 3 + 1); k.pop = (x, y, t) => { if (/Empty|Wrong/.test(t)) fined++; }; for (let j = 0; j < 20; j++) step();
      g.info.herd.forEach((o, j) => { Object.assign(o, j < 2 ? { x: 195 + (j ? 12 : -12), y: 450 } : { x: 20 + j * 4, y: 210 }, { vx: 0, vy: 0 }); });
      const pts = byHand(R, { r: 45 + R() * 50, speed: 7 + R() * 9, ...hand }); g.down(...pts[0]); for (const p of pts.slice(1)) { g.move(...p); if (k.score) step(); } g.up(...pts.at(-1)); if (k.score) caught++;
    }
    assert.ok(caught >= N * least, `${what}: ${caught} of ${N} loops caught their sheep`); assert.equal(fined, 0, `${what}: punished ${fined} times`);
  }
});

test('loop the sheep: circling a wolf twice costs one heart, not two', () => {
  const R = kit.rng(5); let hit = 0;
  for (let i = 0; i < 120; i++) {
    const { g, step } = start('loopsheep', i * 5 + 2); g.jump(2); const w = g.info.herd.find((o) => o.kind === 'wolf'), had = g.info.hearts; g.info.herd.forEach((o, j) => { o.x = 20 + j * 4; o.y = 210; }); Object.assign(w, { x: 195, y: 450, vx: 0, vy: 0 });
    const pts = byHand(R, { r: 60 + R() * 30, turns: 2.1 }); g.down(...pts[0]); for (const p of pts.slice(1)) { g.move(...p); step(); } g.up(...pts.at(-1)); const lost = had - g.info.hearts; assert.ok(lost <= 1, `lost ${lost} hearts`); hit += lost;
  }
  assert.ok(hit > 60, `only ${hit} loops held the wolf, so this proves nothing`);
});

test('dangle: a blind steady rhythm doesn’t get far', () => {
  const far = Array.from({ length: 75 }, (_, i) => { const { k, g, step } = start('dangle', i * 5 + 2); while (!k.ended && k.time < 120) { g.down(0, 0); for (let j = 0; j < 35; j++) step(); g.up(0, 0); for (let j = 0; j < 14; j++) step(); } return k.run.lamps || 0; });
  const seen = Array.from({ length: 75 }, (_, i) => { const run = start('dangle', i * 5 + 2); bots.dangle(run, 0.5, 120); return run.k.run.lamps || 0; });
  assert.ok(median(seen) > median(far) * 2.5, `watching ${median(seen)} lanterns, blind ${median(far)}`);
  assert.ok(median(far) < 45, `blind play passes ${median(far)} lanterns`); // not even three places
});

test('cuddle pile: sending everyone from the same spot loses to aiming', () => {
  const seeds = Array.from({ length: 9 }, (_, i) => i * 7 + 3), nights = (f) => median(seeds.map((x) => { const r = start('cuddlepile', x); f(r); return r.k.run.night || 1; }));
  const blind = nights((r) => { while (!r.k.ended && r.k.time < 200) { r.g.shoot(-1.57); for (let j = 0; j < 45 && !r.k.ended; j++) r.step(); } }), aimed = nights((r) => bots.cuddlepile(r, 0.6, 200));
  assert.ok(aimed >= blind + 3, `aimed night ${aimed}, blind night ${blind}`);
});

test('loop the sheep: the flock stays where a finger can loop it', () => {
  for (const H of [640, 800]) for (const [day, ...what] of [[1], [4, 'bull'], [6, 'fake'], [7, 'hedge'], [11, 'black', 'hedge'], [13, 'night', 'run'], [17, 'black', 'run'], [12, 'ice'], [16, 'hedge', 'ice'], [9, 'exact'], [14, 'gold']]) for (let seed = 1; seed < 5; seed++) {
    const { k, g, step } = start('loopsheep', seed * 31, { H }); g.jump(day, what);
    let edge = 0, stacked = 0, flips = 0, all = 0; const face = new Map();
    for (let i = 0; i < 60 * 25 && !k.ended; i++) {
      step(); if (i < 300 || i % 6) continue;
      const { herd, field: f, d } = g.info, sheep = herd.filter((o) => o.kind !== 'wolf' && o.kind !== 'bull');
      for (const o of sheep) { all++; if ((!d.rules.includes('run') && (o.x < 38 || o.x > 352)) || o.y > H - 48) edge++; if (sheep.some((q) => q !== o && Math.hypot(q.x - o.x, q.y - o.y) < 17)) stacked++; if (face.has(o) && face.get(o) !== o.face) flips++; face.set(o, o.face); }
    }
    assert.ok(edge / all < 0.04, `day ${day}, height ${H}: ${(100 * edge / all).toFixed(0)}% of the time at the edge`);
    assert.ok(stacked / all < 0.06, `day ${day}, height ${H}: ${(100 * stacked / all).toFixed(0)}% stacked`);
    assert.ok(flips / all < 0.08, `day ${day}: ${(100 * flips / all).toFixed(0)}% turning round`);
  }
});

test('loop the sheep: on a black-sheep day there is always somebody to catch', () => {
  let days = 0;
  for (const [day, ...what] of [[3], [11, 'hedge'], [17, 'run'], [23, 'night']]) for (let seed = 1; seed <= 40; seed++) {
    const { k, g, step } = start('loopsheep', seed * 7 + day); g.jump(day, ['black', ...what]); const s = () => g.info; if (!s().d.rules.includes('black')) continue; days++; // caught one by one
    for (let go = 0; go < 60 && s().n === day && s().st === 'play' && !k.ended; go++) { // catches everybody in reach, one small loop after another
      const black = s().herd.filter(s().wanted); assert.ok(black.length >= 3, `day ${day}, seed ${seed}: ${black.length} black sheep left, ${s().d.need} needed`);
      const o = black[go % black.length]; s().herd.forEach((x) => { if (!s().wanted(x) && Math.hypot(x.x - o.x, x.y - o.y) < 60) { x.x += 130; } });
      g.down(o.x + 30, o.y); for (let i = 1; i <= 14; i++) g.move(o.x + Math.cos(i * 0.48) * 30, o.y + Math.sin(i * 0.48) * 30); g.up(o.x + 30, o.y); step();
    }
  }
  assert.ok(days >= 80);
});

test('cuddle pile: a quick second tap is kept and sent a moment later', () => {
  const { k, g, step } = start('cuddlepile', 5); let aim;
  g.down(195, 100); g.up(195, 100); const sent = g.info.calm; g.down(20, 424); g.up(20, 424); // at once, from the left
  assert.equal(g.info.calm, sent, 'two at the same moment'); for (let i = 0; i < 40; i++) step(); assert.equal(g.info.calm, sent - 1, 'the second tap was thrown away');
  aim = g.balls.map((b) => b.x); assert.ok(aim.length >= 1 && k.ended === null); for (let i = 0; i < 60; i++) step(); assert.equal(g.info.calm, sent - 1, 'sent twice');
  g.up(195, 100); g.up(20, 424); g.jump(2); const night = g.info.calm; for (let i = 0; i < 60; i++) step(); assert.equal(g.info.calm, night, 'a tap from the last night was sent in the next one');
});

test('today’s run is the same for everyone, however they play', () => {
  const what = {
    loopsheep: ({ g, k }, out) => { k.boosts.gold = 0; const s = g.info; out[`day ${s.n}`] ??= [s.d.rules.join('+'), s.hedges.map((o) => Math.round(o.x)).join(), ...['white', 'black', 'gold'].map((x) => s.herd.filter((o) => o.kind === x).length)].join(' '); },
    gumpanic: ({ g }, out) => { const s = g.info; out[`level ${s.lv}`] ??= [...s.spikes, ...s.stars].map((o) => `${Math.round(o.x)},${Math.round(o.y)}`).join(' '); },
    dangle: ({ g }, out) => { for (const l of g.lamps) out[`lantern ${l.i}`] ??= `${Math.round(l.x0)},${Math.round(l.y0)}`; },
  };
  for (const id of ['loopsheep', 'cuddlepile', 'gumpanic', 'dangle']) {
    const [a, b] = [0.75, 1].map((skill, seed) => {
      const run = start(id, seed + 1, { mode: 'daily' }), out = {}, step = run.step; let i = 0;
      if (id === 'cuddlepile') { const up = run.g.up; run.g.up = function (...x) { if (!x[2] && run.g.ready) out[`animal ${++i}`] = run.g.held; return up.apply(run.g, x); }; } else { what[id](run, out); run.step = (d) => { step(d); what[id](run, out); }; }
      bots[id](run, skill, 150); return out;
    });
    const both = Object.keys(a).filter((x) => x in b); assert.ok(both.length >= 3, id);
    for (const x of both) assert.equal(a[x], b[x], `${id}, ${x}`);
  }
  assert.notEqual(kit.seedOf('dangle 5 lantern 1'), kit.seedOf('dangle 6 lantern 1')); // and another one tomorrow
});

test('dangle: the next lantern is measured from where the last one hangs, not from where it swings', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const run = start('dangle', seed); run.g.jump(6, ['spin']); let widest = 0; const step = run.step; // the clock tower: they circle
    run.step = (d) => { step(d); const l = run.g.lamps; for (let i = 1; i < l.length; i++) widest = Math.max(widest, l[i].x0 - l[i - 1].x0); };
    bots.dangle(run, 1, 40); assert.ok(widest <= (128 + 70 + 150) * 1.12, `a gap of ${widest.toFixed(0)}`);
  }
});

test('animals turn round smoothly and never jitter', () => {
  const o = {}; let last, most = 0, turns = 0;
  for (let i = 0; i < 600; i++) { const vx = i % 2 ? 30 : -30, was = o.face; kit.turnRound(o, vx, 1 / 60); if (last !== undefined) most = Math.max(most, Math.abs(o.look - last)); if (was !== undefined && was !== o.face) turns++; last = o.look; }
  assert.ok(turns === 0, `${turns} turns while only trembling`); assert.ok(most <= 0.16);
  for (const [id, stage, list] of [['loopsheep', 7, (g) => g.info.herd], ['loopsheep', 12, (g) => g.info.herd], ['loopsheep', 16, (g) => g.info.herd], ['gumpanic', 9, (g) => g.info.bugs]]) {
    const { g, k, step } = start(id, 5); g.jump(stage); const was = new Map(), face = new Map(); let jump = 0, turned = 0, seen = 0;
    for (let i = 0; i < 1500 && !k.ended; i++) { step(); for (const q of list(g)) { if (was.has(q)) { jump = Math.max(jump, Math.abs(q.look - was.get(q))); seen++; if (face.get(q) !== q.face) turned++; } was.set(q, q.look); face.set(q, q.face); } }
    assert.ok(jump <= 0.2, `${id}: turns ${jump.toFixed(2)} in one frame`);
    assert.ok(turned / (seen / 60) < 0.6, `${id}: ${(turned / (seen / 60)).toFixed(2)} turns a second for each animal`);
  }
});

test('loop the sheep: a square around a point holds it, and crossing lines are found', () => {
  const q = [[0, 0], [10, 0], [10, 10], [0, 10]];
  assert.ok(sheep.inside(q, 5, 5) && !sheep.inside(q, 15, 5));
  assert.deepEqual(sheep.crossing([0, 0], [10, 10], [0, 10], [10, 0]), [5, 5]);
  assert.equal(sheep.crossing([0, 0], [1, 1], [5, 0], [5, 9]), null);
});

test('loop the sheep: looping a wolf costs a heart, looping sheep scores', () => {
  const { k, g } = start('loopsheep', 3), s = g.info;
  const loop = () => { g.down(150, 350); for (const p of [[250, 350], [250, 450], [150, 450]]) g.move(...p); for (let i = 0; i < 8; i++) g.move(150, 440 - i * 11); g.up(152, 352); };
  s.herd.forEach((o) => { o.x = 40; o.y = 200; }); s.herd[0].x = 200; s.herd[0].y = 400; s.herd[1].x = 210; s.herd[1].y = 405; s.herd.forEach((o) => { o.kind = 'white'; });
  loop();
  assert.equal(k.score, 3); assert.equal(g.info.hearts, 3);
  Object.assign(g.info.herd[0], { kind: 'wolf', x: 200, y: 400 });
  loop();
  assert.equal(g.info.hearts, 2); assert.equal(k.score, 3);
});

test('gum panic: every goal can be reached with the breaths there are', () => {
  for (let lv = 1; lv < 60; lv++) if (!gum.jackpot(lv)) assert.ok(gum.goal(lv) / gum.breaths(lv) <= 5, `level ${lv}`);
});

test('every game brings something new again and again', () => {
  const differs = (f, n, what) => { for (let i = 1; i < n; i++) assert.notDeepEqual(f(i), f(i + 1), `${what} ${i} and ${i + 1} are the same`); };
  differs((n) => sheep.day(n), 10, 'day'); differs((n) => pile.night(n), 9, 'night'); differs((n) => dangle.usual[n].has, 30, 'place');
  for (const id of Object.keys(bots)) { const first = median(Array.from({ length: 7 }, (_, i) => { const run = start(id, i * 3 + 1); bots[id](run, 0.6, 90); return run.k.stages[0]?.[0] ?? 99; })); assert.ok(first <= 35, `${id}: first news after ${first} seconds`); }
});

test('goals: finished ones are replaced, others keep their count, experience adds up to levels', () => {
  for (const { goals, id } of games) {
    let p = progress.fresh(), levels = 0;
    for (let i = 0; i < 300; i++) {
      const run = Object.fromEntries(goals.map((g) => [g.stat, 40]));
      const r = progress.finish(p, goals, run, 100, 100); levels += r.levels; p = r.state;
      assert.equal(new Set(p.active).size, 3, id); assert.ok(p.xp >= 0 && p.xp < progress.needed(p.level));
    }
    assert.equal(p.level, 1 + levels); assert.ok(p.level > 10, `${id}: level ${p.level}`);
  }
  const goals = games[0].goals, r = progress.finish(progress.fresh(), goals, { sheep: 7 }, 10, 100);
  assert.equal(r.done, 0); assert.equal(r.state.have[0], 7);
});

test('something new comes often in the first weeks, and there is still something left after a hundred rounds', () => {
  for (const { id, goals, boosts, looks } of games) {
    let p = progress.fresh(), coins = 0, bought = [0, 0, 0]; const news = [];
    for (let round = 1; round <= 400; round++) {
      const skill = 0.6 + Math.min(round / 60, 1.6), was = p.level; // gets better with practice
      const run = Object.fromEntries(goals.map((g) => [g.stat, g.total ? g.steps[0] * skill : g.steps[Math.min(g.steps.length - 1, Math.floor(skill * 1.5))]]));
      p = progress.finish(p, goals, run, 100 * skill, 100).state;
      coins += progress.coinsFor(100 * skill, 100, 1 + skill * 3);
      let got = [...boosts, ...looks].some((x) => (x.at || 1) > was && (x.at || 1) <= p.level);
      const cheap = bought.indexOf(Math.min(...bought)), price = progress.PRICES[bought[cheap]];
      if (price && coins >= price) { coins -= price; bought[cheap]++; got = true; }
      if (got) news.push(round);
    }
    const gaps = news.filter((r) => r <= 30).map((r, i, a) => r - (a[i - 1] || 0));
    assert.ok(news[0] <= 3 && Math.max(...gaps) <= 5, `${id}: news in rounds ${news.join(' ')}`);
    assert.ok(news.at(-1) >= 100, `${id}: everything is there after round ${news.at(-1)}`);
    if (process.env.PACE) console.log(id, news.join(' '));
  }
});

test('saves: whatever is in them, the game can go on, and good ones stay as they are', () => {
  for (const { goals } of games) {
    for (const bad of [null, 5, 'x', [], {}, { xp: null, level: 'a', active: [99, 1] }, { active: [0, 0, 0], level: -3, next: 1e9, have: 'no', tiers: 7 }]) {
      const p = progress.repair(bad, goals); progress.goalsNow(p, goals, {}); const r = progress.finish(p, goals, {}, 10, 10);
      assert.ok(Number.isInteger(r.state.level) && r.state.level >= 1 && r.state.xp >= 0);
    }
    const good = progress.finish(progress.fresh(), goals, { [goals[0].stat]: 3 }, 100, 100).state;
    const again = progress.repair(JSON.parse(JSON.stringify(good)), goals);
    assert.deepEqual([again.xp, again.level, again.active, again.next, again.have], [good.xp, good.level, good.active, good.next, good.have]);
  }
  assert.deepEqual(progress.amounts({ a: 9, b: -1, c: 2 }, [{ id: 'a', max: 3 }, { id: 'b' }], 5), { a: 3 });
});

test('boosts: three different ones, only unlocked ones, never more than their maximum', () => {
  for (const { boosts } of games) for (let i = 0; i < 200; i++) {
    const have = { [boosts[0].id]: boosts[0].max }, got = progress.offer(boosts, have, 1, kit.rng(i));
    assert.equal(new Set(got.map((b) => b.id)).size, 3);
    assert.ok(got.every((b) => (b.at || 1) === 1 && b !== boosts[0]));
  }
});

test('every boost does something: the game asks for it by name', async () => {
  const { readFileSync } = await import('node:fs');
  for (const { id, boosts, upgrades } of games) {
    const code = readFileSync(`src/games/${id}.js`, 'utf8');
    for (const b of boosts) assert.ok(code.includes(`k.has('${b.id}')`) || code.includes(`id === '${b.id}'`), `${id}: ${b.id}`);
    for (const u of upgrades) assert.ok(code.includes(`k.up('${u.id}')`), `${id}: upgrade ${u.id}`);
  }
});

test('every round still ends with everything unlocked and bought', () => {
  for (const id of Object.keys(bots)) for (let i = 0; i < 4; i++) { const run = start(id, i * 13 + 1, { level: 20, upgrades: 7 }); bots[id](run, 0.5, 4000); assert.ok(run.k.ended, `${id} goes on for ever`); }
});

test('every goal uses a count that its game really makes', () => {
  for (const g of games) {
    const seen = new Set(['score']);
    for (let i = 0; i < 12; i++) { const run = start(g.id, i * 7 + 2); bots[g.id](run, i % 2 ? 1 : 0.5, 150); Object.keys(run.k.run).forEach((s) => seen.add(s)); }
    for (const goal of g.goals) assert.ok(seen.has(goal.stat), `${g.id}: nothing ever counts "${goal.stat}"`);
  }
});

test('cuddle pile: twelve animals sent in from all sides end up packed around the fire', () => {
  for (let seed = 1; seed < 20; seed++) {
    const { k, g, step } = start('cuddlepile', seed);
    for (let i = 0; i < 12; i++) { g.shoot(i * 2.1); for (let j = 0; j < 30; j++) step(); }
    for (let j = 0; j < 180; j++) step();
    assert.equal(k.ended, null);
    const far = Math.max(...g.balls.map((b) => Math.hypot(b.x, b.y)));
    assert.ok(far < 115, `seed ${seed}: one is ${far.toFixed(0)} away`);
  }
});

const LEVEL = { loopsheep: 0.5, cuddlepile: 0.6, gumpanic: 4.5, dangle: 0.75, cleancut: 0.85 }; // as in scripts/players.mjs: matched to the playtesters
// Every round has to end, and a beginner's has to last long enough to be fun and be short enough to try again.
for (const [id, least, most] of [['loopsheep', 20, 150], ['cuddlepile', 40, 300], ['gumpanic', 20, 180], ['dangle', 6, 60], ['cleancut', 8, 60]]) {
  test(`${id}: a beginner's round lasts ${least} to ${most} seconds`, () => {
    const t = Array.from({ length: 15 }, (_, i) => { const run = start(id, i * 31 + 1); bots[id](run, 0.22 - LEVEL[id], 600); return run.k.time; });
    assert.ok(median(t) >= least && median(t) <= most, `median ${median(t).toFixed(1)}`);
  });
}

for (const id of ['loopsheep', 'cuddlepile', 'gumpanic', 'dangle', 'cleancut']) {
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

// ---- Loop the Sheep 2.0: a new kind of day almost every time

const everything = [...sheep.ORDER, ...sheep.BONUS];
test('loop the sheep: somebody new meets every kind of day one by one, and every third day at the latest is new until all are known', () => {
  const days = sheep.deal(() => 0.5, []), seen = new Set(); let two = 0;
  for (let n = 3; n < 60; n++) {
    const fresh = days[n].filter((x) => !seen.has(x)); fresh.forEach((x) => seen.add(x));
    if (n < 18) assert.ok(days[n].length === 1, `day ${n} already brings two`); two += days[n].length === 2;
    assert.equal(sheep.bonusDay(n), days[n].some((x) => sheep.BONUS.includes(x)), `day ${n}`); assert.equal(sheep.payday(n), days[n].includes('pay'), `day ${n}`);
  }
  assert.equal(seen.size, Object.keys(sheep.TWISTS).length, 'somebody never comes'); assert.ok(two > 25);
  for (const x of everything) assert.ok(days.slice(3, 18).flat().includes(x), `${x} comes only after day 17`);
});

test('loop the sheep: every round is dealt anew, nothing comes twice in a row, and what doesn’t go together never does', () => {
  const openings = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const from = 2 + (seed % 7), days = sheep.deal(kit.rng(seed), everything, from); openings.add(days.slice(from, from + 6).join());
    const first = days.slice(from).filter((d, i) => !sheep.bonusDay(from + i) && !sheep.payday(from + i)).slice(0, sheep.ORDER.length).flat(); assert.equal(new Set(first).size, sheep.ORDER.length, `seed ${seed}: something came twice before everything was there: ${first}`);
    for (let n = from; n < 120; n++) {
      const d = days[n]; assert.ok(d.length >= 1 && d.length <= 2 && d.every((x) => sheep.TWISTS[x]), `seed ${seed}, day ${n}: ${d}`);
      if (d.length === 2 && !d.includes('pay')) assert.ok(sheep.fits(...d), `seed ${seed}, day ${n}: ${d}`);
      if (n > from) assert.ok(!d.some((x) => days[n - 1].includes(x)), `seed ${seed}: ${d} on day ${n}, right after ${days[n - 1]}`);
    }
  }
  assert.ok(openings.size > 190, `only ${openings.size} different beginnings in 200 rounds`);
});

test('loop the sheep: what a player hasn’t met yet comes within the first days of a round, not only far away', () => {
  for (let seed = 1; seed <= 100; seed++) for (const known of [2, 5, 8, 10]) {
    const met = [...sheep.ORDER.slice(0, known), 'flash'], days = sheep.deal(kit.rng(seed), met), next = sheep.ORDER[known];
    const at = days.findIndex((d) => d?.includes(next)); assert.ok(at <= 5, `seed ${seed}: ${next} waits until day ${at}`);
  }
});

const calmly = (seed, day, what, saved) => { const run = start('loopsheep', seed, { saved }); run.g.jump(day, what); run.k.pops = []; run.k.pop = (x, y, t) => run.k.pops.push(t); return run; };
const place = (g, list) => { const herd = g.info.herd; herd.length = 0; for (const o of list) herd.push({ vx: 0, vy: 0, a: 0, turn: 99, hop: 0, scare: 0, bold: 0, life: 1e9, air: 0, lift: 0, face: 1, look: 1, mind: 0, ...o }); return herd; };
const around = (g, x, y, r = 60, step) => { g.down(x + r, y); for (let i = 1; i <= 26; i++) { g.move(x + Math.cos(i * 0.25) * r, y + Math.sin(i * 0.25) * r); step?.(); } g.up(x + r, y); };

test('loop the sheep: every kind of day can be won, early and late, alone and with every other that fits', () => {
  const lost = [];
  for (const x of [...sheep.ORDER, 'pay']) for (const day of [5, 12, 18]) {
    let won = 0; for (let i = 0; i < 6; i++) { const run = start('loopsheep', day * 50 + i, { level: 10, upgrades: 2 }); run.g.jump(day, [x]); let next = false; run.k.stage = () => { next = true; run.k.ended ||= {}; }; bots.loopsheep(run, 1, 60); won += next; }
    if (won < 4) lost.push(`${x} on day ${day}: ${won} of 6`);
  }
  for (const a of sheep.ORDER) for (const b of sheep.ORDER) if (a < b && sheep.fits(a, b)) {
    let won = 0; for (let i = 0; i < 6; i++) { const run = start('loopsheep', i * 9 + 1, { level: 10, upgrades: 2 }); run.g.jump(18, [a, b]); let next = false; run.k.stage = () => { next = true; run.k.ended ||= {}; }; bots.loopsheep(run, 1, 60); won += next; }
    if (won < 2) lost.push(`${a} and ${b}: ${won} of 6`);
  }
  assert.deepEqual(lost, []);
});

test('loop the sheep: in a bonus round nothing can go wrong, and it ends by itself', () => {
  for (const what of sheep.BONUS) for (let seed = 1; seed <= 6; seed++) {
    const { k, g, step } = calmly(seed, 9, [what]); assert.ok(!g.info.herd.some((o) => ['wolf', 'fake', 'bull'].includes(o.kind))); g.down(200, 400); g.up(200, 400, true);
    for (let i = 0; i < 60 * 14 && g.info.n === 9; i++) { if (i % 25 === 0) around(g, 90 + (i % 200), 300 + (i % 300), 50); step(); }
    assert.equal(k.ended, null, what); assert.equal(g.info.n, 10, `${what} never ended`); assert.ok(g.info.hearts >= 3);
  }
});

test('loop the sheep: the wolf in disguise costs a heart and drops its costume', () => {
  const { k, g } = calmly(4, 6, ['fake']); place(g, [{ kind: 'fake', x: 200, y: 420 }, { kind: 'white', x: 215, y: 420 }]);
  around(g, 205, 420); assert.equal(g.info.hearts, 2); assert.equal(k.score, 0); assert.ok(g.info.herd.some((o) => o.kind === 'wolf') && !g.info.herd.some((o) => o.kind === 'fake')); assert.ok(k.pops.includes('That was no sheep!'));
});

test('loop the sheep: counting sheep takes loops of three and no others, and a wrong one costs no heart', () => {
  const herd = (n) => Array.from({ length: n }, (_, i) => ({ kind: 'white', x: 185 + i * 12, y: 420 }));
  for (const n of [1, 2, 3, 4]) { const { k, g } = calmly(4, 6, ['exact']); place(g, herd(n)); around(g, 203, 420); assert.equal(k.score > 0, n === 3, `${n} sheep: ${k.score} points`); assert.equal(g.info.hearts, 3); assert.equal(g.info.got, n === 3 ? 3 : 0); }
});

test('loop the sheep: on payback day the wolves count, and a sheep in the loop costs a second, not a heart', () => {
  const { k, g } = calmly(4, 10, ['pay']); place(g, [{ kind: 'wolf', x: 190, y: 420 }, { kind: 'wolf', x: 220, y: 420 }]); around(g, 205, 420);
  assert.equal(g.info.got, 2); assert.equal(k.run.wolves, 2); assert.ok(k.score > 0); const had = g.info.left, score = k.score;
  place(g, [{ kind: 'white', x: 200, y: 420 }]); around(g, 205, 420); assert.equal(k.score, score); assert.equal(g.info.hearts, 3); assert.equal(g.info.left, had - 1);
});

test('loop the sheep: the UFO takes a sheep that nobody loops, and gives back one that somebody does', () => {
  const wait = (g, step, until) => { for (let i = 0; i < 900 && !until(); i++) step(); };
  { const { g, step } = calmly(4, 6, ['ufo']); around(g, 60, 700, 20); wait(g, step, () => g.info.saucer?.to?.lift > 0.5); const o = g.info.saucer.to; assert.ok(o, 'it never took anybody'); wait(g, step, () => !g.info.herd.includes(o)); assert.ok(!g.info.herd.includes(o)); assert.ok(g.info.got >= 0); }
  { const { k, g, step } = calmly(5, 6, ['ufo']); wait(g, step, () => g.info.saucer?.to?.lift > 0.4); const o = g.info.saucer.to; g.info.herd.splice(0, 99, o); around(g, o.x, o.y, 40); assert.equal(k.run.saved, 1); assert.ok(k.pops.some((t) => t.startsWith('Saved!'))); }
});

test('loop the sheep: a hot rope burns away behind the finger; who is quick closes the loop in time', () => {
  const draw = (frames) => { const { k, g, step } = calmly(6, 8, ['fire']); place(g, [{ kind: 'white', x: 195, y: 450 }]); g.down(255, 450); for (let i = 1; i <= frames; i++) { const a = (i / frames) * 6.5; g.move(195 + Math.cos(a) * 60, 450 + Math.sin(a) * 60); const o = g.info.herd[0]; Object.assign(o, { x: 195, y: 450 }); step(); } g.up(255, 450); return k.score; };
  assert.ok(draw(30) > 0, 'half a second is too slow'); assert.equal(draw(150), 0, 'two and a half seconds are still quick enough');
});

test('loop the sheep: lightning never flickers', () => { // three flashes a second and more can cause seizures
  for (const day of [5, 12, 30]) { const { k, g, step } = calmly(7, day, ['storm']); let last = -9, was = 0, least = 99, n = 0; for (let i = 0; i < 60 * 40; i++) { if (g.info.left < 3) g.revive(); step(); const light = g.info.light; if (light > 0.9 && was <= 0.9) { if (n++) least = Math.min(least, k.time - last); last = k.time; } was = light; } assert.ok(n > 8, `${n} flashes`); assert.ok(least > 1.2, `two flashes within ${least.toFixed(2)} s`); }
});

test('loop the sheep: the album has one rare sheep for every kind of day, each with a name, a hint and a face, and each really comes', () => {
  const all = games.find((x) => x.id === 'loopsheep').album, game = { album: all.filter((a) => !a.when) }, kinds = ['plain', ...Object.keys(sheep.TWISTS)]; assert.deepEqual(game.album.map((a) => a.id).sort(), kinds.sort());
  assert.equal(new Set(game.album.map((a) => a.name)).size, game.album.length); for (const a of game.album) { assert.ok(a.name.length <= 15 && a.hint.length > 5); assert.ok(art.RARE[a.id].head || art.RARE[a.id].body); }
  for (const { id } of game.album) { let came = 0; for (let seed = 1; seed <= 40 && !came; seed++) { const { g, step } = calmly(seed, id === 'plain' ? 2 : 6, id === 'plain' ? [] : [id]); g.revive(); for (let i = 0; i < 60 * 9 && !came; i++) { step(); came = g.info.herd.some((o) => o.kind === 'rare' && o.id === id); } } assert.ok(came, `${id} never comes`); }
});

test('loop the sheep: a rare sheep that is caught goes into the album', () => { const { k, g, step } = calmly(3, 6, ['night']); const got = []; k.collect = (id) => got.push(id); g.invite('night'); step(); const o = g.info.herd.find((x) => x.kind === 'rare'); g.info.herd.splice(0, 99, o); Object.assign(o, { x: 200, y: 420 }); around(g, 200, 420, 45); assert.deepEqual(got, ['night']); });

test('loop the sheep: the clock gets faster, never slower, and every day is long enough', () => {
  let last = 99; for (let n = 1; n < 60; n++) { const d = sheep.day(n, []); assert.ok(d.secs <= last && d.secs >= 8, `day ${n}: ${d.secs}`); last = d.secs; } assert.ok(sheep.day(20, []).secs < sheep.day(1, []).secs / 2.5);
});

test('today’s run brings the same days, whoever plays it', () => {
  const plan = (saved) => { const run = start('loopsheep', 1, { mode: 'daily', saved }), out = []; for (let n = 3; n < 20; n++) { run.g.jump(n); out.push(run.g.info.d.rules.join('+')); } return out; };
  assert.deepEqual(plan({}), plan({ met: everything })); assert.deepEqual(plan({ met: 'broken' }), plan({ met: [null, 7, 'x', 'toString'] }));
});

// ---- Dangle: twelve places, another way every round

test('dangle: somebody new begins on the rooftops and then meets one new place after another; later no two journeys are alike', () => {
  assert.equal(dangle.usual[0].name, 'Rooftops'); assert.deepEqual(dangle.usual.slice(1, 1 + dangle.ORDER.length).map((p) => p.has[0]), dangle.ORDER);
  const ways = new Set(); for (let seed = 1; seed <= 150; seed++) { const road = dangle.journey(kit.rng(seed)); ways.add(road.slice(0, 4).map((p) => p.name).join()); assert.equal(new Set(road.slice(0, dangle.ORDER.length).map((p) => p.has[0])).size, dangle.ORDER.length); for (let s = 1; s < 60; s++) { assert.ok(!road[s].has.some((x) => road[s - 1].has.includes(x)), `seed ${seed}, place ${s}: ${road[s].has} after ${road[s - 1].has}`); if (road[s].has.length > 1) assert.ok(dangle.fits(...road[s].has)); } }
  assert.ok(ways.size > 140, `only ${ways.size} different beginnings in 150 rounds`);
});

test('dangle: every place can be passed by a good player, alone and with every other that fits', () => {
  const lost = [], pass = (what, tries, n) => { let won = 0; for (let i = 0; i < tries; i++) { const run = start('dangle', i * 7 + 1, { level: 5, upgrades: 1 }); run.g.jump(n, what); let next = false; run.k.stage = () => { next = true; run.k.ended ||= {}; }; bots.dangle(run, 0.9, 60); won += next; } return won; };
  for (const x of dangle.ORDER) { const won = pass([x], 8, 5); if (won < 5) lost.push(`${x}: ${won} of 8`); }
  for (const a of dangle.ORDER) for (const b of dangle.ORDER) if (a < b && dangle.fits(a, b)) { const won = pass([a, b], 6, 13); if (won < 2) lost.push(`${a} and ${b}: ${won} of 6`); }
  assert.deepEqual(lost, []);
});

test('dangle: on the moon a jump lasts longer, a rocket carries you up, a blue flame is gone sooner, and the tide comes in', () => {
  const fall = (what) => { const { k, g, step } = start('dangle', 3); g.jump(4, what); g.down(0, 0); g.up(0, 0); const y = g.me.y; for (let i = 0; i < 24; i++) step(); return [g.me.y - y, k, g, step]; };
  assert.ok(fall(['moon'])[0] < fall([])[0] * 0.8);
  { const { g, step } = start('dangle', 3); g.jump(4, ['rise']); const l = g.lamps.find((q) => q.rise), y = l.y0; Object.assign(g.spider, { x: l.x - 30, y: l.y + 150, vx: 60, vy: 0 }); g.down(0, 0); for (let i = 0; i < 40; i++) step(); assert.ok(l.y0 < y - 15, 'the rocket stays where it is'); g.up(0, 0); for (let i = 0; i < 5; i++) step(); assert.ok(l.y0 < y - 60, 'it doesn’t take off'); }
  { const { g } = start('dangle', 3); g.jump(4, ['blue']); const blue = g.lamps.filter((l) => l.blue), others = g.lamps.filter((l) => !l.blue); assert.ok(blue.length && Math.max(...blue.map((l) => l.life)) < Math.min(...others.map((l) => l.life)) * 0.7); }
});

// ---- Clean Cut: thirteen surprises, dealt anew every round

test('clean cut: there is always one line that halves two shapes at once, and the game finds it', () => {
  for (let i = 0; i < 120; i++) {
    const r = kit.rng(i * 7 + 1), at = (p, x, y) => p.map(([u, v]) => [u * 0.56 + x, v * 0.56 + y]), p = at(cut.makeShape(r), -82, -62), q = at(cut.makeShape(r), 82, 62), l = cut.both(p, q);
    for (const s of [p, q]) assert.ok(Math.abs(cut.area(cut.side(s, ...l, 1)) / cut.area(s) - 0.5) < 0.012, `pair ${i}: ${cut.area(cut.side(s, ...l, 1)) / cut.area(s)}`);
  }
});

test('clean cut: a hole has no paper, heavy paper counts double, and there is a fair line at every angle', () => {
  let n = 0;
  for (let i = 0; i < 200; i++) {
    const r = kit.rng(i * 5 + 3), p = cut.makeShape(r, [0, 3, 6, 7, 1][i % 5]), h = cut.patch(p, r); if (!h) continue; n++;
    const holed = cut.pierced(p, h), round = Math.PI * h.r ** 2; assert.ok(Math.abs(cut.area(p) - round - cut.area(holed)) < round * 0.02 + 5, `shape ${i}`);
    for (const a of [0.3, 1.4, 2.6]) { const l = cut.solve(holed, a, 50); assert.ok(Math.abs(cut.area(cut.side(holed, ...l, 1)) / cut.area(holed) - 0.5) < 0.002, `shape ${i} at ${a}`); }
    const disc = Array.from({ length: 36 }, (_, j) => [h.x + Math.cos(j / 36 * 6.2832) * h.r, h.y + Math.sin(j / 36 * 6.2832) * h.r]), l = cut.solve(p, 0.8, 50, disc), w = (s) => cut.area(cut.side(p, ...l, s)) + cut.area(cut.side(disc, ...l, s)); assert.ok(Math.abs(w(1) / (w(1) + w(-1)) - 0.5) < 0.002);
  }
  assert.ok(n > 150, `only ${n} of 200 shapes have room for a hole`);
});

test('clean cut: a cut for three friends leaves two equal parts to share, and all three get the same', () => {
  const run = start('cleancut', 5), { k, g, step } = run; g.jump(2, ['thirds']); const ready = () => { for (let i = 0; i < 400 && g.phase !== 'aim'; i++) step(); };
  ready(); assert.ok(Math.abs(g.share - 100 / 3) < 0.01); g.cutAt(...g.aim(1)); assert.ok(k.score > 0); ready(); assert.equal(g.share, 50); g.cutAt(...g.aim(2)); ready(); assert.ok(Math.abs(g.share - 100 / 3) < 0.01, 'the next friends wait'); assert.equal(k.ended, null);
});

test('clean cut: today’s five begin plain, then bring four surprises, the same for everyone and others tomorrow', () => {
  const lines = (saved) => { const run = start('cleancut', 1, { mode: 'daily', saved }), out = []; run.k.sub = (t) => { if (!out.includes(t)) out.push(t); }; bots.cleancut(run, 1, 90); return out; };
  const a = lines({}); assert.deepEqual(a, lines({ met: cut.ORDER })); assert.equal(new Set(a.map((t) => t.split(': ')[1])).size, 4, a.join(' | ')); assert.ok(!a.join().includes(cut.TWISTS.quick.line) && !a.join().includes(cut.TWISTS.thirds.line));
});

test('clean cut: every surprise can be passed by a good player, alone and with every other that fits', () => {
  const lost = [], pass = (what, tries, s) => { let won = 0; for (let i = 0; i < tries; i++) { const run = start('cleancut', i * 7 + 1, { level: 5, upgrades: 1 }); run.g.jump(s, what); let next = false; run.k.stage = () => { next = true; run.k.ended ||= {}; }; bots.cleancut(run, 0.8, 60); won += next; } return won; };
  for (const x of cut.ORDER) { const won = pass([x], 8, 5); if (won < 5) lost.push(`${x}: ${won} of 8`); }
  for (const a of cut.ORDER) for (const b of cut.ORDER) if (a < b && cut.fits(a, b)) { const won = pass([a, b], 5, 14); if (won < 2) lost.push(`${a} and ${b}: ${won} of 5`); }
  assert.deepEqual(lost, []);
});

// ---- Gum Panic: nine flavours, another menu every round

test('gum panic: somebody new meets wasps, tacks and hornets plain, then one flavour after another; later no two menus are alike', () => {
  const plain = gum.menu(() => 0.5, [], true), met = []; for (let n = 1; n < 60; n++) { assert.ok(!(gum.jackpot(n) || gum.queen(n)) || !plain[n].length); met.push(...plain[n]); } for (const n of [1, 2, 4, 7]) assert.deepEqual(plain[n], []); assert.deepEqual([...new Set(met)], gum.ORDER);
  const menus = new Set(); for (let seed = 1; seed <= 150; seed++) { const m = gum.menu(kit.rng(seed)), taste = m.slice(2, 80).filter((x) => x.length); menus.add(taste.slice(0, 4).join()); for (let i = 1; i < taste.length; i++) { assert.ok(!taste[i].some((x) => taste[i - 1].includes(x)), `seed ${seed}: ${taste[i]} after ${taste[i - 1]}`); if (taste[i].length > 1) assert.ok(gum.fits(...taste[i])); } }
  assert.ok(menus.size > 140, `only ${menus.size} different menus in 150 rounds`);
});

const blow = (what, lv = 6) => { const run = start('gumpanic', 4); run.g.jump(lv, what); const s = run.g.info; s.bugs.length = 0; s.spikes.length = 0; s.stars.length = 0; run.hold = (x, y, frames) => { run.g.down(x, y); for (let i = 0; i < frames && run.g.info.grow; i++) run.step(); run.g.up(); }; return run; };
test('gum panic: twin gum blows two, and a sting on one costs both, but only one life', () => {
  { const { g, hold } = blow(['twin']); hold(110, 400, 30); assert.equal(g.info.bubbles.length, 2); const [a, b] = g.info.bubbles; assert.ok(Math.abs(a.x + b.x - 390) < 1 && a.y === b.y && a.r === b.r); }
  { const { g, step } = blow(['twin']); g.down(110, 400); for (let i = 0; i < 20; i++) step(); const { twin, lives } = g.info; g.info.bugs.push({ x: twin.x, y: twin.y, vx: 1, vy: 1 }); step(); assert.equal(g.info.lives, lives - 1); assert.equal(g.info.grow, null); assert.equal(g.info.twin, null); assert.equal(g.info.bubbles.length, 0); }
});

test('gum panic: balloon gum floats to the lid and then lies still', () => {
  const { g, step, hold } = blow(['helium']); for (const [x, y] of [[195, 560], [110, 430], [290, 500], [200, 420]]) hold(x, y, 26); for (let i = 0; i < 400; i++) step();
  const { bubbles, box } = g.info, top = Math.min(...bubbles.map((b) => b.y - b.r)); assert.ok(top - box.y < 3, `${top - box.y} below the lid`); const was = bubbles.map((b) => [b.x, b.y]); let most = 0; for (let i = 0; i < 60; i++) { const b4 = bubbles.map((b) => [b.x, b.y]); step(); bubbles.forEach((b, j) => { most = Math.max(most, Math.hypot(b.x - b4[j][0], b.y - b4[j][1])); }); }
  assert.ok(most < 0.6, `trembles by ${most}`); for (const a of bubbles) for (const b of bubbles) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > (a.r + b.r) * 0.9); assert.ok(was.length === 4);
});

test('gum panic: popping candy throws wasps back, and for a moment they can’t sting', () => {
  const { k, g, step } = blow(['popping']); g.down(195, 420); for (let i = 0; i < 25; i++) step(); const { grow } = g.info, w = { x: grow.x + grow.r + 40, y: grow.y, vx: -1, vy: 0, seen: 0 }; g.info.bugs.push(w); g.up(); assert.ok(w.vx > 0 && w.dizzy > 1 && k.score > 0);
  g.down(w.x, w.y + 60); for (let i = 0; i < 12; i++) { const q = g.info.grow; if (q) Object.assign(w, { x: q.x, y: q.y }); step(); } assert.equal(g.info.lives, 3);
});

test('gum panic: nobody leaves the round jar', () => {
  for (let seed = 1; seed < 8; seed++) { const run = start('gumpanic', seed), { g, k, step } = run; g.jump(9, ['jar']); const { box } = g.info, cx = box.x + box.w / 2, cy = box.y + box.h / 2, R = box.w / 2; bots.gumpanic({ ...run, step: (d) => { step(d); const s = g.info; if (s.lv === 9) for (const o of [...s.bugs, ...s.spikes, ...s.stars, ...s.bubbles]) assert.ok(Math.hypot(o.x - cx, o.y - cy) + (o.full ? o.r : 0) < R + 1.5, 'out of the jar'); } }, 0, 25); assert.ok(k.score > 0); }
});

test('gum panic: wasps get stuck on sticky gum and come free again, chili grows twice as fast, sour gum shrinks, magnets pull', () => {
  { const { g, step, hold } = blow(['sticky']); hold(195, 420, 30); const b = g.info.bubbles[0], w = { x: b.x + b.r + 12, y: b.y, vx: -150, vy: 0, seen: 0 }; g.info.bugs.push(w); for (let i = 0; i < 20; i++) step(); assert.ok(w.stuck > 0, 'it flew on'); for (let i = 0; i < 200; i++) step(); assert.ok(!(w.stuck > 0) || w.on, 'never came free'); assert.ok(Math.hypot(w.vx, w.vy) > 50); }
  const size = (what) => { const { g, step } = blow(what); g.down(195, 420); for (let i = 0; i < 30; i++) step(); return g.info.grow.r; }; assert.ok(size(['chili']) > size([]) * 1.6);
  { const { g, step, hold } = blow(['sour']); hold(195, 420, 40); const had = g.info.fill; for (let i = 0; i < 300; i++) step(); assert.ok(g.info.fill < had * 0.9 && g.info.fill > had * 0.5); }
  { const { g, step } = blow(['magnet']); const s = { x: 60, y: 300, vx: 0, vy: 0 }; g.info.spikes.push(s); g.down(300, 560); const far = Math.hypot(s.x - 300, s.y - 560); for (let i = 0; i < 40; i++) step(); assert.ok(Math.hypot(s.x - 300, s.y - 560) < far - 8); }
});

test('gum panic: every flavour can be passed by a good player, alone and with every other that fits', () => {
  const lost = [], pass = (what, tries, n) => { let won = 0; for (let i = 0; i < tries; i++) { const run = start('gumpanic', i * 7 + 1, { level: 5, upgrades: 1 }); run.g.jump(n, what); let next = false; run.k.stage = () => { next = true; run.k.ended ||= {}; }; bots.gumpanic(run, 0.3, 90); won += next; } return won; };
  for (const x of gum.ORDER) { const won = pass([x], 6, 8); if (won < 4) lost.push(`${x}: ${won} of 6`); }
  for (const a of gum.ORDER) for (const b of gum.ORDER) if (a < b && gum.fits(a, b)) { const won = pass([a, b], 4, 16); if (won < 2) lost.push(`${a} and ${b}: ${won} of 4`); }
  assert.deepEqual(lost, []);
});

// ---- Cuddle Pile: ten kinds of night, another forecast every round

test('cuddle pile: somebody new meets snow and ice first, then one surprise a night; later no two forecasts are alike', () => {
  const usual = pile.forecast(() => 0.5, [], true); assert.deepEqual([usual[1], usual[2], usual[3]], [[], [], []]); assert.deepEqual(usual.slice(4, 4 + pile.ORDER.length).flat(), pile.ORDER);
  const all = new Set(); for (let seed = 1; seed <= 150; seed++) { const f = pile.forecast(kit.rng(seed)); all.add(f.slice(2, 6).join()); for (let n = 3; n < 60; n++) { assert.ok(!f[n].some((x) => f[n - 1].includes(x)), `seed ${seed}, night ${n}`); if (f[n].length > 1) assert.ok(pile.fits(...f[n])); } }
  assert.ok(all.size > 140, `only ${all.size} different forecasts in 150 rounds`);
});

const nightOf = (what, n = 5, seed = 3) => { const run = start('cuddlepile', seed); run.g.jump(n, what); run.put = (...list) => { run.g.balls.length = 0; for (const [t, x, y] of list) run.g.balls.push({ t, x, y, vx: 0, vy: 0, a: 0, w: 0, age: 2, squash: 0, out: 0, ice: false }); }; run.wait = (frames) => { for (let i = 0; i < frames; i++) run.step(); }; return run; };
test('cuddle pile: under the northern lights a cuddle skips a size, but never the size that is wanted', () => {
  { const { g, put, wait } = nightOf(['aurora'], 5); assert.equal(g.info.now.want, 5); put([1, -18, 0], [1, 18, 0]); wait(30); assert.deepEqual(g.balls.map((b) => b.t), [3]); }
  { const { g, put, wait } = nightOf(['aurora'], 5); put([4, -45, 0], [4, 45, 0]); wait(40); assert.equal(g.info.got, 1, 'two cats made something bigger than the dog that was wanted'); }
});

test('cuddle pile: with a second fire there are two piles, a shooting star makes somebody grow, and a dying fire lives on cuddles', () => {
  { const { g, put, wait } = nightOf(['camp']); put([0, -90, 10], [1, 90, -10], [2, -80, -40], [3, 80, 40]); wait(200); const x = g.balls.map((b) => Math.sign(b.x)); assert.deepEqual(x, [-1, 1, -1, 1]); assert.equal(g.info.fires.length, 2); }
  { const { g, put, wait } = nightOf(['meteor']); put([0, 0, 0]); for (let i = 0; i < 500 && g.balls[0]?.t === 0; i++) wait(1); assert.equal(g.balls[0].t, 1); }
  { const { g, put, wait } = nightOf(['embers']); put([0, 0, 0]); wait(600); const low = g.info.heat; assert.ok(low < 0.4); put([0, -12, 0], [0, 12, 0]); wait(10); assert.ok(g.info.heat > low + 0.2); }
});

test('cuddle pile: the penguin pushes, but never merges, never freezes and leaves in the morning', () => {
  const { k, g, step } = nightOf(['penguin']); assert.equal(g.balls.filter((b) => b.t === pile.GUEST).length, 1); let moved = 0; const was = g.balls.find((b) => b.t === pile.GUEST), from = [was.x, was.y];
  for (let i = 0; i < 1500; i++) { step(); const p = g.balls.find((b) => b.t === pile.GUEST); assert.ok(p, 'it is gone'); moved = Math.max(moved, Math.hypot(p.x - from[0], p.y - from[1])); } assert.equal(k.ended, null); assert.ok(moved > 60);
  const saved = JSON.parse(JSON.stringify(g.save())), other = start('cuddlepile', 9); other.g.load(saved); assert.deepEqual(JSON.parse(JSON.stringify(other.g.save())), saved); assert.equal(other.g.balls.filter((b) => b.t === pile.GUEST).length, 1);
  g.jump(6, ['spin']); step(); assert.equal(g.balls.filter((b) => b.t === pile.GUEST).length, 0);
});

test('cuddle pile: a round that is taken up again brings the nights it would have brought, and old saves still open', () => {
  const a = start('cuddlepile', 21), b = start('cuddlepile', 77); a.g.jump(5); const d = JSON.parse(JSON.stringify(a.g.save())); b.g.load(d); const nights = (r) => { const out = []; for (let n = 6; n < 20; n++) { r.g.jump(n); out.push(r.g.info.now.spin.toFixed(2), r.g.info.now.roam, r.g.info.fires.length); } return out; }; assert.deepEqual(nights(a), nights(b));
  delete d.plan; const c = start('cuddlepile', 5); c.g.load(d); for (let i = 0; i < 60; i++) c.step(); assert.equal(c.k.ended, null);
});

test('cuddle pile: every kind of night can be passed by a good player, alone and with every other that fits', () => {
  const lost = [], pass = (what, tries, n) => { let won = 0; for (let i = 0; i < tries; i++) { const run = start('cuddlepile', i * 7 + 1, { level: 5, upgrades: 1 }); run.g.jump(n, what); let next = false; run.k.stage = () => { next = true; run.k.ended ||= {}; }; bots.cuddlepile(run, 0.7, 110); won += next; } return won; };
  for (const x of pile.ORDER) { const won = pass([x], 5, 6); if (won < 4) lost.push(`${x}: ${won} of 5`); }
  for (const a of pile.ORDER) for (const b of pile.ORDER) if (a < b && pile.fits(a, b)) { const won = pass([a, b], 3, 14); if (won < 1) lost.push(`${a} and ${b}: ${won} of 3`); }
  assert.deepEqual(lost, []);
});

test('ads: one that was loaded long ago is fetched again', () => {
  assert.equal(native.stale(0, 10 * 60000), false);
  assert.equal(native.stale(0, 55 * 60000), true); // most networks' ads expire after an hour
});

test('people are asked about ads where the law wants it, and nowhere else', () => {
  const ask = (country, zone) => native.mustAsk({ country, zone });
  for (const [country, zone] of [['GB', 'Europe/London'], ['DE', 'Europe/Berlin'], ['CH', 'Europe/Zurich'], ['NO', 'Europe/Oslo'], ['IS', 'Atlantic/Reykjavik'], ['LI', 'Europe/Vaduz'], ['CY', 'Asia/Nicosia'], ['US', 'Europe/Paris'], ['FR', 'America/New_York'], ['', 'Europe/London'], ['ES', 'Atlantic/Canary']]) assert.equal(ask(country, zone), true, `${country} ${zone}`);
  for (const [country, zone] of [['US', 'America/New_York'], ['CA', 'America/Toronto'], ['IL', 'Asia/Jerusalem'], ['BR', 'America/Sao_Paulo'], ['JP', 'Asia/Tokyo'], ['AU', 'Australia/Sydney'], ['TR', 'Europe/Istanbul'], ['UA', 'Europe/Kyiv'], ['', '']]) assert.equal(ask(country, zone), false, `${country} ${zone}`);
  assert.equal(native.mustAsk(), false);
});

// ---- What a crowd of 9,000 pretend people found (scripts/crowd.mjs)
test('loop the sheep: after an ad for a second chance the wolves are gone for a while, then come back one by one', () => {
  for (const [day, ...what] of [[2], [6, 'fake'], [8, 'night'], [13, 'bull', 'hedge']]) for (let seed = 1; seed < 6; seed++) {
    const { k, g, step } = start('loopsheep', seed * 17, {}), wolves = () => g.info.herd.filter((o) => o.kind === 'wolf' || o.kind === 'fake').length; g.jump(day, what); g.down(200, 700); g.up(200, 700); const usual = g.info.d.wolves;
    g.revive(); assert.equal(wolves(), 0, `day ${day}: a wolf stayed`); assert.ok(g.info.hearts >= 1);
    for (let i = 0; i < 60 * 4.8; i++) { step(); assert.equal(wolves(), 0, `day ${day}: a wolf is back after ${(i / 60).toFixed(1)} s`); }
    for (let i = 0; i < 60 * 8 && !k.ended && g.info.n === day; i++) step(); if (!k.ended && g.info.n === day) assert.equal(wolves(), usual, `day ${day}: ${wolves()} of ${usual} wolves came back`);
  }
  const { g } = start('loopsheep', 5, {}); g.jump(10); const before = g.info.herd.filter((o) => o.kind === 'wolf').length; g.revive(); assert.equal(g.info.herd.filter((o) => o.kind === 'wolf').length, before, 'on payback day the wolves are what counts');
});

test('dangle: ordinary people get past the moon about as often as past any other place', () => { // it once stopped twice as many as the others
  const past = (place) => { let n = 0; for (let i = 0; i < 70; i++) { const run = start('dangle', i * 31 + 7, { level: 3 }), { k, g } = run; g.jump(3, place); k.later = null; k.boosts = {}; let next = false; k.stage = () => { next = true; k.ended ||= {}; }; hands.dangle(run, -1.9, 90); n += next; } return n / 70; };
  const plain = past([]); for (const place of ['moon', 'rise', 'bob', 'bats', 'mirror']) { const n = past([place]); assert.ok(n > plain * 0.6, `${place}: ${(100 * n).toFixed(0)}% get past it, on plain rooftops ${(100 * plain).toFixed(0)}%`); }
});

test('a second chance forgives one more mistake: a net in dangle, a life in gum panic, a miss in clean cut', () => {
  for (let seed = 1; seed < 12; seed++) {
    { const { k, g, step } = start('cleancut', seed, {}); const miss = () => { for (let i = 0; i < 400 && g.phase !== 'aim' && !k.ended; i++) step(); for (const part of [0.13, 0.2, 0.27]) if (g.phase === 'aim') { const ys = g.polygon.map((q) => q[1]), y = Math.min(...ys) + (Math.max(...ys) - Math.min(...ys)) * part; g.cutAt([5, y], [385, y]); } /* deeper if only a thin tip was there */ for (let i = 0; i < 300 && !k.ended && g.phase !== 'aim'; i++) step(); }; for (let i = 0; i < 12 && !k.ended; i++) miss(); assert.ok(k.ended, 'whoever always cuts badly is out'); k.ended = null; k.playing = true; g.revive(); miss(); assert.ok(!k.ended, 'the first miss after the ad is free'); }
    { const { k, g, step } = start('dangle', seed, {}); const fall = () => { g.down(0, 0); step(); g.up(0, 0); for (let i = 0; i < 60 * 6 && !k.ended; i++) step(); }; fall(); assert.ok(k.ended, 'whoever lets go at once falls'); k.ended = null; k.playing = true; g.revive(); g.down(0, 0); step(); g.up(0, 0); let up = false; for (let i = 0; i < 60 * 6 && !k.ended && !up; i++) { step(); up = g.spider.vy < -900; } assert.ok(up, 'the net throws the spider back up'); }
    { const { k, g } = start('gumpanic', seed, {}); g.jump(6, []); k.over({}); k.ended = null; k.playing = true; g.revive(); assert.ok(g.info.lives >= 2 && g.info.air >= 6, `${g.info.lives} lives and ${g.info.air} breaths`); }
  }
});

test('no game breaks off: far beyond everything that was dealt it still goes on', () => {
  const far = { loopsheep: [120, 199, 205, 400], dangle: [88, 90, 91, 130, 400], gumpanic: [149, 151, 300], cuddlepile: [119, 121, 300], cleancut: [118, 120, 121, 400] };
  for (const [id, stages] of Object.entries(far)) for (const n of stages) for (let seed = 1; seed < 4; seed++) { const run = start(id, seed, {}), { k, g } = run; g.jump(n); bots[id](run, 1, 40); k.ended = null; k.playing = true; g.revive(); bots[id](run, 1, 20); }
  const road = dangle.journey(kit.rng(3)); for (let n = 100; n < 400; n++) assert.ok(road.to(n).has.length, `place ${n} of dangle is an ordinary one`);
});

test('loop the sheep: a head start puts everybody on the meadow, also in the tall window of an iPad', () => {
  for (const H of [640, 800, 1150]) for (let seed = 1; seed < 8; seed++) { const { g } = start('loopsheep', seed, { H }); g.jump(7, true); const { herd, field: f } = g.info; for (const o of herd.filter((x) => x.kind !== 'bull')) assert.ok(o.y > f.y0 && o.y < f.y1, `${o.kind} at ${o.y.toFixed(0)} of ${f.y0} to ${f.y1}, height ${H}`); }
});

test('an iPad window or a folding iPhone changes its shape: nobody is left outside, and the round goes on', () => {
  for (const [from, to] of [[1100, 560], [800, 620], [620, 1000]]) for (let seed = 1; seed < 5; seed++) {
    { const { k, g, step } = start('loopsheep', seed, { H: from }); g.jump(7, ['hedge']); for (let i = 0; i < 240; i++) step(); k.H = to; g.resize(); const { herd, hedges, field: f } = g.info; for (const o of [...herd.filter((x) => x.x > f.x0 && x.x < f.x1), ...hedges]) assert.ok(o.y > f.y0 - 45 && o.y < f.y1 + 45, `sheep: ${o.kind || 'hedge'} at ${o.y.toFixed(0)} of ${f.y0.toFixed(0)} to ${f.y1.toFixed(0)}`); step(); }
    { const { k, g, step } = start('dangle', seed, { H: from }); g.down(0, 0); for (let i = 0; i < 40 && !k.ended; i++) step(); k.H = to; g.resize(); const y = g.spider.y; for (let i = 0; i < 120; i++) step(); assert.ok(!k.ended && g.me.waiting && g.spider.y === y, 'dangle: the spider waits for a finger'); assert.ok(y < Math.min(to, 850) + 30, `dangle: the spider is at ${y.toFixed(0)} of ${to}`); assert.ok(g.lamps.every((l) => l.y0 > k.top && l.y0 < to * 0.75), 'dangle: a lantern hangs outside'); }
    { const { k, g, step } = start('gumpanic', seed, { H: from }); g.jump(4, []); for (const [x, y] of [[90, 260], [280, 300], [180, from - 160]]) { g.down(x, y); for (let i = 0; i < 22; i++) step(); g.up(); } k.H = to; g.resize(); const { bubbles, wall } = g.info; for (const b of bubbles) assert.ok(wall(b.x, b.y) > b.r - 1, `gum panic: a bubble sticks ${(b.r - wall(b.x, b.y)).toFixed(0)} out of the box`); }
  }
});

test('gum panic: no wasp and no tack ever gets out of the box, whatever pushes it and wherever it sticks', () => {
  const once = [[11, 17, 'helium+sticky'], [9, 17, 'helium+sticky'], [11, 32, 'helium+sticky'], [14, 3, 'helium+magnet'], [14, 38, 'helium+magnet'], [17, 14, 'helium+magnet'], [17, 18, 'helium'], [14, 28, 'helium']], out = []; // here it once happened
  for (const [level, seed, how] of once) {
    const run = start('gumpanic', seed, {}), step = run.step; let least = 99, who = ''; run.g.jump(level, how.split('+'));
    run.step = () => { step(); const i = run.g.info; for (const [kind, list] of [['wasp', i.bugs], ['tack', i.spikes]]) for (const w of list) if (i.wall(w.x, w.y) < least) { least = i.wall(w.x, w.y); who = kind; } }; bots.gumpanic(run, 1, 40);
    if (least < 0) out.push(`level ${level}, ${how}: a ${who} ${(-least).toFixed(1)} outside`);
  }
  assert.deepEqual(out, []);
});

test('gum panic: balloon gum never pushes a bubble out of the box, however crowded it is under the lid', () => {
  for (const how of [['helium'], ['helium', 'jar'], ['helium', 'twin']]) for (let seed = 1; seed < 20; seed++) {
    const { k, g, step } = start('gumpanic', seed * 7, {}); g.jump(8, how); const { box, bubbles, wall } = g.info; let most = 0; // level 8: a narrow box
    for (let i = 0; i < 16; i++) { const r = 26 + k.rand() * 30; bubbles.push({ x: box.x + r + k.rand() * (box.w - 2 * r), y: box.y + box.h * (0.3 + k.rand() * 0.3), r, full: r, counts: 1, squash: 0, age: 0, c: '#fff' }); }
    for (let i = 0; i < 60 * 9 && !k.ended; i++) { step(); if (i > 90) for (const b of g.info.bubbles) most = Math.max(most, b.r - wall(b.x, b.y)); }
    assert.ok(most < 2, `${how.join('+')}: ${most.toFixed(1)} out of the box`);
  }
});
