import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { games, kit, start, web } from './harness.mjs';

const game = games.find((x) => x.id === 'loopsheep');
// The first 20 days of one day's run: rules, goal, clock, who is there and where.
const run = (day) => {
  const { k, g } = start('loopsheep', 1, { mode: 'daily' }), all = [];
  k.dice = (what) => kit.rng(kit.seedOf(`loopsheep ${day} ${what}`)); k.rand = k.dice('rest'); g.reset('daily');
  for (let s = 1; s <= 20; s++) { if (s > 1) g.jump(s); const { d, herd, hedges, full } = g.info; all.push([d.rules, d.need, full, herd.map((o) => [o.kind, o.x, o.y].map((v) => (+v ? Math.round(v) : v))), hedges.map((h) => [Math.round(h.x), Math.round(h.y)])]); }
  return createHash('sha1').update(JSON.stringify(all)).digest('hex').slice(0, 10);
};
// Taken from version 2.0.2 (44bf7ae), the one in the App Store when links began. If this fails, a link opens another run than the friend had:
// then the change has to wait for a day on which app and browser change together.
const APP = { 9: '16641d6a2a', 10: '3d1af17f21', 11: 'f7f185d207', 12: '2eb004192b', 13: '333dd74b4d', 14: 'd81013acaa', 15: 'edb71c538e', 16: '864d008358', 20: '7552a69e1e', 31: '22caa5aeef', 43: '43a4af6c8e', 49: '31ead894bb', 100: '3dc5599c7c', 380: '9c8dad71a9' };
test('loop the sheep: a day’s run in the browser is the one in the app', () => { for (const [day, was] of Object.entries(APP)) assert.equal(run(day), was, `day ${day}`); });

test('loop the sheep: the address brings a day and a score, and nothing else', () => {
  assert.deepEqual(web.invited('?d=11&s=1240', 12), { day: 11, score: 1240 });
  assert.deepEqual(web.invited('?d=13&s=5', 12), { day: 13, score: 5 }, 'further east it is tomorrow already');
  assert.deepEqual(web.invited('', 12), { day: 12, score: 0 });
  for (const bad of ['?d=14&s=5', '?d=0&s=5', '?d=-3&s=5', '?d=1e1&s=5', '?d=&s=5', '?s=5', '?d=0x5&s=5', '?d=99999999999&s=1', '?d=<script>&s=1', '?d=5.5&s=9']) assert.deepEqual(web.invited(bad, 12), { day: 12, score: 0 }, bad);
  for (const bad of ['?d=1&s=<script>alert(1)</script>', '?d=1&s=-4', '?d=1&s=9999999', '?d=1&s=1%200', '?d=1']) assert.deepEqual(web.invited(bad, 12), { day: 1, score: 0 }, bad);
});

test('loop the sheep: the line people send has the date, the score, what they met and one link', () => {
  const said = web.line(game, { score: 1240, day: 11, stage: 6 });
  const met = game.preview((what) => kit.rng(kit.seedOf(`loopsheep 11 ${what}`))).filter((x) => x.stage <= 6).map((x) => x.icon).join('');
  assert.equal(said, `Loop the Sheep, December 30\n🐑 1,240  ${met}\nSame run for you. Can you beat it?\nhttps://pocket-arcade-games.web.app/sheep/?d=11&s=1240`);
  assert.deepEqual(web.invited(new URL(said.split('\n').at(-1)).search, 11), { day: 11, score: 1240 }, 'the link leads back to the same run');
  assert.equal(web.dateOf(1), 'December 20'); assert.equal(web.dateOf(13), 'January 1');
  for (const what of [{ score: 5 }, { score: 9, day: 11 }, { score: 3000, day: 11, stage: 30 }]) assert.equal(web.line(game, what).match(/https:/g).length, 1);
  assert.ok(!web.line(game, { score: 5 }).includes('?d='), 'a round of one’s own can’t be played by others');
});

test('loop the sheep: against a friend’s score', () => {
  const friend = { day: 11, score: 100 }, say = (score, day = 11, seeded = true) => web.verdict(friend, { score, day, seeded });
  assert.match(say(101), /You beat/); assert.match(say(100), /draw/); assert.match(say(90), /11 more/);
  assert.equal(say(90, 12), ''); assert.equal(say(90, 11, false), ''); assert.equal(web.verdict({ day: 11, score: 0 }, { score: 5, day: 11, seeded: true }), '');
});

test('loop the sheep: nobody is sent to an App Store that hasn’t got the game', () => {
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_3 like Mac OS X)';
  assert.equal(web.place({ agent: iphone, zone: 'America/New_York' }), 'apple'); assert.equal(web.place({ agent: iphone, zone: 'Europe/London' }), 'apple');
  assert.equal(web.place({ agent: 'Mozilla/5.0 (Macintosh)', fingers: 5, zone: 'Asia/Tokyo' }), 'apple'); assert.equal(web.place({ agent: 'Mozilla/5.0 (Macintosh)', zone: 'Asia/Tokyo' }), 'other');
  for (const zone of ['Europe/Berlin', 'Asia/Shanghai', 'Atlantic/Canary']) assert.equal(web.place({ agent: iphone, zone }), 'nowhere', zone);
});
