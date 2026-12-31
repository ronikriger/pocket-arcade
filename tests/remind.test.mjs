// The daily reminder: when it comes, and that every word in it is true on its day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { games, kit } from './harness.mjs';
import { open } from './engine.mjs';

const out = await build({ entryPoints: ['src/remind.js'], bundle: true, format: 'esm', write: false });
const { came, messages, noted, usual, words } = await import(`data:text/javascript,${encodeURIComponent(out.outputFiles[0].text)}`);
const game = (id) => games.find((x) => x.id === id), deals = (g) => (day) => g.preview((what) => kit.rng(kit.seedOf(`${g.id} ${day} ${what}`)));
const plan = (id, day, minute, more = {}, g = game(id)) => messages(g, { day, minute, times: [], played: false, told: false, preview: deals(g), row: () => 0, ...more });
const when = (l) => l.map((m) => [m.at.getFullYear(), m.at.getMonth() + 1, m.at.getDate(), m.at.getHours(), m.at.getMinutes()].join('.'));
const fest = (day) => (day >= 13 && (day - 13) % 7 < 3 ? { id: 'twins', name: 'Twin weekend', how: 'Everybody brings a twin', sheep: 'Ewe Two' } : null); // a pretend one, Friday to Sunday

test('reminder: seven days, one a day, across the change of the year', () => {
  assert.deepEqual(when(plan('loopsheep', 11, 720)), ['2026.12.30.18.20', '2026.12.31.18.20', '2027.1.1.18.20', '2027.1.2.18.20', '2027.1.3.18.20', '2027.1.4.18.20', '2027.1.5.18.20']);
  for (let day = 1; day < 800; day++) { const l = plan('loopsheep', day, 720, { played: day % 2 > 0 }, { ...game('loopsheep'), preview: () => deals(game('loopsheep'))(3) }); assert.equal(l.length, 7); l.forEach((m, i) => { assert.equal(m.day, day + i + (day % 2)); assert.equal(kit.dayNumber(m.at), m.day); }); }
});
test('reminder: none for today when its run is played, when one has come, or when it would come within the hour', () => {
  for (const more of [{ played: true }, { told: true }]) assert.equal(plan('dangle', 11, 720, more)[0].day, 12);
  assert.equal(plan('dangle', 11, 1040)[0].day, 11); assert.equal(plan('dangle', 11, 1041)[0].day, 12); assert.equal(plan('dangle', 11, 1439)[0].day, 12);
});
test('reminder: it has come by the clock on the wall or by the time that went by, so nobody gets two on a day', () => {
  const told = [[11, 1100, 5000], [12, 1100, 9000]], n = (day, minute, now) => came(told, { day, minute, now }).length;
  assert.equal(n(11, 1099, 4999), 0); assert.equal(n(11, 1100, 5000), 1); assert.equal(n(12, 700, 7000), 0);
  assert.equal(n(11, 800, 6000), 1, 'flown west: it is earlier there, but it has come'); assert.equal(n(11, 1200, 4000), 1, 'flown east, past its time');
  for (const x of [null, 7, 'x', {}, [null], [['a']], [[11, null, 3]]]) assert.deepEqual(came(x, { day: 11, minute: 1200, now: 9e9 }), []);
});
test('reminder: at the hour somebody usually plays, never before 10:00 or after 20:30', () => {
  assert.equal(usual([]), 1100); assert.equal(usual([[1, 480]]), 600); assert.equal(usual([[1, 1380], [2, 1400]]), 1230); assert.equal(usual([[1, 20]]), 1230, 'after midnight belongs to the evening');
  assert.equal(usual([[1, 780], [2, 783], [3, 1300]]), 785, 'one late evening changes nothing');
  let t = null; for (let d = 1; d < 12; d++) { t = noted(t, d, 700 + d); t = noted(t, d, 1300); } assert.equal(t.length, 7); assert.deepEqual(t[6], [11, 711]);
  for (const x of [null, 5, 'x', {}, [null, 4], [[1, null]]]) assert.equal(usual(x), 1100);
});
test('reminder: in all games, for three years, short, complete and different from the day before', () => {
  for (const g of games) {
    let was = ''; for (let day = 1; day < 1100; day++) {
      const body = words(g, { day, preview: deals(g)(day), row: 12 });
      assert.ok(body.length < 150 && !/undefined|null|NaN|\.\.|!\.|!!/.test(body), `${g.id} ${day}: ${body}`); assert.notEqual(body, was); was = body;
    }
  }
});
test('reminder: the surprises it names are the first ones in the real run of that day, in that order', () => {
  for (const g of games) for (let day = 12; day < 24; day++) {
    const p = open(g.id, { day, prefs: { games: 9 } }); p.do((a) => a.play('daily'));
    const real = p.do((a) => g.preview(a.k.dice)), body = words(g, { day, preview: deals(g)(day) }), named = Object.values(g.surprises).filter((x) => x.icon && body.includes(`${x.icon}\u00a0`)).map((x) => x.icon).sort((a, b) => body.indexOf(a) - body.indexOf(b));
    assert.ok(named.length > 0 && named.length < 4, body); assert.deepEqual(named, real.slice(0, named.length).map((x) => x.icon), `${g.id} ${day}: ${body}`);
  }
});
test('reminder: on the Friday of a special weekend it says what the weekend brings, on the other days what the run brings', () => {
  const l = plan('loopsheep', 18, 720, {}, { ...game('loopsheep'), weekend: fest });
  assert.equal(l[2].at.getDay(), 5); assert.equal(l[2].body, 'Twin weekend, until Sunday: Everybody brings a twin. Ewe Two is visiting, too.');
  assert.deepEqual(l.filter((m) => /weekend/.test(m.body)).length, 1);
});
test('reminder: only the first message speaks of the streak, and only when there is one', () => {
  const l = plan('gumpanic', 18, 720, { row: (day) => day - 12 }); assert.match(l[0].body, / Play today and it’s 6 days in a row\.$/); assert.ok(l.slice(1).every((m) => !/in a row/.test(m.body)));
  assert.ok(plan('gumpanic', 18, 720, { row: () => 2 }).every((m) => !/in a row/.test(m.body)));
});
test('the second finished run of a day is counted, a run somebody leaves or a friend’s run is not', () => {
  const p = open('dangle', { prefs: { games: 9 } }), end = (more, ...how) => { p.do((a) => { a.play('daily', false, false, ...how); a.k.add(20); a.k.over({ cause: 'x', ...more }); }); p.run(3); p.do((a) => a.home()); };
  end({}); assert.equal(p.get('runs'), 1); end({ quick: true }); assert.equal(p.get('runs'), 1); end({}, 5); assert.equal(p.get('runs'), 1); end({}); assert.equal(p.get('runs'), 2);
  assert.equal(p.get('times').length, 1);
});
