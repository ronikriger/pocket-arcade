// The first screen: what it offers to whom, what it says about today, tomorrow, the weekend and the streak. On the engine itself (tests/engine.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { games, kit } from './harness.mjs';
import { keeping, open } from './engine.mjs';

const { brings, nextStreak, weekOf } = kit, DAY = 20; // January 8, 2027, a Friday
const FAN = { games: 12, 'best.main': 900, deepest: 11 }, TWINS = { id: 'twins', name: 'Twin weekend', how: 'Everybody brings a twin', sheep: 'Ewe Two' };
const at = (id, prefs = {}, more = {}) => open(id, { day: DAY, prefs, ...more }), special = (id) => (id === 'cleancut' ? "Today's five" : "Today's run");
const used = (id, score = 640) => (id === 'cleancut' ? { daily: { day: DAY, score, marks: '' } } : { today: { day: DAY, score, stage: 4, seen: [] }, tries: { day: DAY, used: 3 } });
const named = (game, day) => brings(game, day).map((x) => `${x.icon} ${x.name}`).join(' and ');

test('the week of a streak: seven dots, today at the end', () => {
  const row = (was, today) => weekOf(was, today).map((x) => x || '-').join(' ');
  assert.equal(row(null, 9), '- - - - - - now');
  assert.equal(row({ last: 8, count: 3 }, 9), '- - - on on on now');
  assert.equal(row({ last: 9, count: 4 }, 9), '- - - on on on on');
  assert.equal(row({ last: 9, count: 40 }, 9), 'on on on on on on on');
  assert.equal(row({ last: 5, count: 4 }, 9), '- - - - - - now', 'over');
});
test('the week of a streak: a missed day shows, before and after it is forgiven', () => {
  const row = (was, today) => weekOf(was, today).map((x) => x || '-').join(' '), was = { last: 7, count: 3 }, saved = nextStreak(was, 9);
  assert.equal(row(was, 9), '- - on on on skip now');
  assert.equal(row(saved, 9), '- - on on on skip on');
  assert.equal(row(saved, 10), '- on on on skip on now');
  assert.equal(row({ last: 13, count: 1, saved: 11 }, 13), '- - - - - - on', 'a new streak knows nothing of the gap in the old one');
});

for (const game of games) {
  const id = game.id, run = special(id);
  test(`${id}: somebody new sees the game and one button to play`, () => {
    const p = at(id, {}, { game: { ...game, weekend: () => TWINS } }), b = p.buttons();
    assert.deepEqual(b, ['Play', 'Privacy']); assert.ok(p.text().includes(game.tag)); assert.ok(!/Twin|streak|Best/.test(p.text()), p.text());
  });
  test(`${id}: before the third round Play is first, from then on today's run`, () => {
    for (const n of [1, 2, 3, 30]) { const b = at(id, { games: n }).buttons(), [a, c] = n < 3 ? ['Play', run] : [run, 'Play']; assert.ok(b[0].startsWith(a) && b[1].startsWith(c), `${n} rounds: ${b}`); }
  });
  test(`${id}: today's button says what the run brings, and that is what it brings`, () => {
    const p = at(id, FAN), said = named(game, DAY); assert.ok(said.length > 8 && p.buttons()[0].includes(said), p.buttons()[0]);
    const whole = game.preview((what) => p.do((a) => { a.play('daily'); return a.k.dice(what); })); assert.deepEqual(whole.slice(0, 2), brings(game, DAY));
    assert.notEqual(named(game, DAY), named(game, DAY + 1));
  });
  test(`${id}: tries that are left, and the best one so far`, () => {
    if (id === 'cleancut') return assert.match(at(id, FAN).buttons()[0], /one try/);
    assert.match(at(id, FAN).buttons()[0], /3 tries$/);
    assert.match(at(id, { ...FAN, today: { day: DAY, score: 640 }, tries: { day: DAY, used: 1 } }).buttons()[0], /Best today 640, 2 tries left$/);
    assert.match(at(id, { ...FAN, today: { day: DAY, score: 640 }, tries: { day: DAY, used: 2 } }).buttons()[0], /1 try left$/);
  });
  test(`${id}: when today's run is over, Play comes first, and the line tells about tomorrow`, () => {
    const p = at(id, { ...FAN, ...used(id) }), b = p.buttons(); assert.match(b[0], /^Play/); assert.match(b[1], /^Today: 640 Share it$/);
    assert.ok(p.text().includes(`Tomorrow: ${named(game, DAY + 1)}`), p.text());
    p.kill(); const next = open(id, { store: p.store, day: DAY + 1 }); assert.ok(next.buttons()[0].startsWith(run) && next.buttons()[0].includes(named(game, DAY + 1)), 'and tomorrow it is true');
  });
  test(`${id}: a round that waits comes first, then today's run, then a new game`, () => {
    const mine = keeping(game), p = at(id, FAN, { game: mine }); p.do((a) => { a.play('main', null, true); }); p.run(0.1); p.do((a) => { a.k.add(500); a.k.stage('Stage 2', ''); }); p.run(0.1); p.corner('back');
    const b = p.buttons(), { score } = p.get('saved'); assert.equal(b[0], `Continue From ${game.unit} 2, with ${score} points`); assert.ok(b[1].startsWith(run) && b[1].includes(brings(game, DAY)[0].icon), b[1]); assert.match(b[2], /^New game/);
    p.tap('Continue'); assert.equal(p.score, score); p.corner('back');
    for (const [name, v] of Object.entries(used(id))) p.store.set(`${id}.${name}`, JSON.stringify(v)); p.kill();
    const c = open(id, { store: p.store, day: DAY, game: mine }).buttons(); assert.match(c.slice(0, 3).join(), /^Continue.*,New game.*,Today: 640/);
  });
  test(`${id}: whoever left the very first round in the middle can go on with it`, () => {
    const mine = keeping(game), p = at(id, {}, { game: mine }); p.tap('Play'); p.run(0.1); p.do((a) => a.k.add(60)); p.away(); p.kill();
    const q = open(id, { store: p.store, day: DAY, game: mine }); assert.match(q.buttons()[0], /^Continue/); q.tap('Continue'); assert.ok(q.score >= 60);
  });
  test(`${id}: the weekend is named near the top and on the button for normal rounds, not on today's run`, () => {
    const p = at(id, FAN, { game: { ...game, weekend: (d) => (d === DAY ? TWINS : null) } }), b = p.buttons();
    assert.match(p.text(), /Twin weekend, until SundayEverybody brings a twin/); assert.ok(!/Twin/.test(b[0]) && /Twin weekend$/.test(b[1]), `${b}`);
    assert.ok(!/weekend/.test(at(id, FAN, { game: { ...game, weekend: () => null } }).text()));
    assert.match(at(id, FAN, { day: DAY + 2, game: { ...game, weekend: () => TWINS } }).text(), /Twin weekendEverybody/, 'on Sunday itself');
  });
  test(`${id}: a missed day is said kindly, once it is too late nothing is said, and the result tells of the rescue`, () => {
    const p = at(id, { ...FAN, streak: { last: DAY - 2, count: 5 } }); assert.match(p.text(), /5 day streak.*You missed yesterday\. Play today and your 5 days go on/);
    assert.ok(!/missed|streak/.test(at(id, { ...FAN, streak: { last: DAY - 3, count: 5 } }).text())); assert.ok(!/missed/.test(at(id, { ...FAN, streak: { last: DAY - 1, count: 5 } }).text()));
    p.do((a) => { a.play('main', null, true); a.k.add(9); a.k.over({ cause: 'x' }); }); p.run(3); assert.match(p.text(), /Streak saved: 6 days/); p.corner('back'); assert.match(p.text(), /6 day streak/); assert.ok(!/missed/.test(p.text()));
  });
}
test('loopsheep: the real weekends stand on the first screen from Friday to Sunday, and only then', () => {
  const game = games.find((x) => x.id === 'loopsheep'); let n = 0;
  for (let day = 13; day < 95; day++) { const p = at('loopsheep', FAN, { day }), here = game.weekend(day), date = (day - 13) % 7, fest = day >= 48 && day <= 63; assert.equal(!!here, date < 3 || fest); n += !!here;
    if (here) { assert.ok(p.text().includes(here.until ? `${here.name}, until February 200/5 lanterns. Play on 5 days to keep the Jade meadow` : `${here.name}${date < 2 ? ', until Sunday' : ''}${here.how}`), p.text()); assert.ok(p.buttons()[1].endsWith(here.name)); assert.ok(!p.buttons()[0].includes(here.name)); } else assert.ok(!/weekend|until Sunday/i.test(p.text()), p.text()); }
  assert.equal(n, 44);
});
test('loopsheep: every day of the festival lights one lantern, and five of them bring the Jade meadow for good', () => {
  const store = new Map(), play = (day, mode = 'main') => { const p = open('loopsheep', { store, day, prefs: FAN }); p.do((a) => { a.play(mode, null, true); a.k.add(5); a.k.over({ cause: 'x' }); }); p.run(3); return p; };
  play(47); assert.equal(open('loopsheep', { store, day: 47 }).get('feast'), null, 'not before it begins');
  const said = [48, 48, 50, 55, 56].map((day, i) => play(day, i === 2 ? 'daily' : 'main').text());
  assert.match(said[0], /Lantern 1 of 5 lit/); assert.doesNotMatch(said[1], /Lantern \d of/); assert.match(said[2], /Lantern 2 of 5/); assert.match(said[4], /Lantern 4 of 5/);
  const looks = (day) => { const p = open('loopsheep', { store, day }); p.tap('🎨'); return p.text(); }; assert.match(looks(57), /JadeFrom the lanterns/);
  assert.match(play(62).text(), /All 5 lit! The Jade meadow is yours/); assert.match(looks(63), /Jade(?!From)/); assert.match(looks(300), /Jade(?!From)/); assert.doesNotMatch(play(63).text(), /of 5|Jade/);
  assert.doesNotMatch((() => { const p = open('loopsheep', { day: 90, prefs: FAN }); p.tap('🎨'); return p.text(); })(), /Jade/, 'nobody sees what can’t be had');
  assert.equal(JSON.parse(store.get('loopsheep.feast')).days, 5); store.set('loopsheep.own', '7'); store.set('loopsheep.feast', '"x"'); assert.match(open('loopsheep', { store, day: 60 }).text(), /0\/5 lanterns/, 'a broken note breaks nothing');
});
test("clean cut: today's five that was left in the middle says where it goes on", () => {
  const p = at('cleancut', FAN), cut = () => { p.run(1.3); p.do((a) => a.g.cutAt(...a.g.aim(0.6))); }; p.tap("Today's"); cut(); cut(); p.corner('back'); assert.ok(p.buttons()[0].startsWith("Today's five: 3 of 5 "), p.buttons()[0]); p.tap("Today's"); assert.ok(p.score > 0);
});
test('no day of the year says more than fits on the button', () => {
  for (const game of games) for (let d = 1; d < 400; d++) { const [a, b] = brings(game, d); assert.ok(a && b && a.id !== b.id, `${game.id}, day ${d}`); assert.ok(named(game, d).length <= 42, named(game, d)); }
});
