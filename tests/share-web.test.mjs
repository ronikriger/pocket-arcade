import test from 'node:test';
import assert from 'node:assert/strict';
import { games, kit, native } from './harness.mjs';

const game = (id) => games.find((x) => x.id === id), web = 'https://example.org/sheep/', sheep = game('loopsheep');
const lines = (id, what, link = '') => kit.resultLine(game(id), what, link).split('\n');
test('the shared line: today’s run with its day, its surprises in order, and a link to that very run', () => {
  assert.deepEqual(lines('loopsheep', { score: 1240, day: 11, stage: 5, seen: ['ufo', 'flash', 'night'] }, web),
    ['Loop the Sheep, December 30', '🐑 1,240 points, day 5', '🛸⚡🌙', 'Beat that. Same run here:', `${web}?d=11&s=1240`]);
});
test('the shared line: a normal round links to the page alone, and says what was special', () => {
  assert.deepEqual(lines('loopsheep', { score: 90, stage: 2 }, web), ['Loop the Sheep', '🐑 90 points, day 2', 'Beat that. No download:', web]);
  assert.deepEqual(lines('loopsheep', { score: 90, stage: 3, seen: ['hedge'], best: true, found: ['Shrubert'] }, web), ['Loop the Sheep, my new best', '🐑 90 points, day 3', '🌿', 'New sheep: Shrubert', 'Beat that. No download:', web]);
});
test('the shared line: without a page in the browser it promises none', () => {
  assert.deepEqual(lines('gumpanic', { score: 0, day: 13, stage: 1 }), ['Gum Panic, January 1', '🍬 0 points, level 1', 'Beat that.']);
  assert.ok(!lines('loopsheep', { score: 0, day: 13, stage: 1 }, web).at(-1).includes('s='), 'nothing to beat');
});
test('the shared line: Clean Cut keeps its squares', () => {
  assert.deepEqual(lines('cleancut', { score: 431, day: 11, marks: '🟩🟩🟨🟩🟧', of: 500 }), ['Clean Cut, December 30', '✂️ 431 of 500 points', '🟩🟩🟨🟩🟧', 'Beat that.']);
});
test('the shared line: a very long run stays short, in rows of eight', () => {
  const all = lines('loopsheep', { score: 48210, day: 11, stage: 31, seen: sheep.preview((what) => kit.rng(kit.seedOf(what))).slice(0, 41).map((x) => x.id) }, web), rows = all.slice(2, 5);
  for (const row of rows) assert.equal([...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(row)].length, 8, row);
  assert.equal(all[5], 'and 17 more'); assert.equal(all.length, 8);
});
test('the shared line: saves from older versions and broken ones do no harm', () => {
  assert.deepEqual(lines('loopsheep', { day: 11, score: 77 }), ['Loop the Sheep, December 30', '🐑 77 points', 'Beat that.']);
  assert.deepEqual(lines('loopsheep', { day: 11, score: 77, seen: ['gone', null, 4, 'constructor', 'ufo'] }), ['Loop the Sheep, December 30', '🐑 77 points', '🛸', 'Beat that.']);
});
test('the shared line: every picture is a real emoji, so all are equally wide', () => {
  const wide = /^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)$/u;
  for (const g of games) { assert.match(g.icon, wide, g.id); for (const [id, x] of Object.entries(g.surprises)) if (x.icon) { assert.match(x.icon, wide, `${g.id} ${id}`); assert.notEqual(x.icon, g.icon); } }
});
test('the shared line: one link only, the App Store’s where there is no other', async () => {
  const sent = []; Object.defineProperty(navigator, 'share', { value: async ({ text }) => sent.push(text), configurable: true }); globalThis.PA_STORE = '42';
  try { await native.share(kit.resultLine(sheep, { score: 5, day: 11 }, web)); await native.share(kit.resultLine(sheep, { score: 5, day: 11 }, '')); } finally { delete globalThis.PA_STORE; delete navigator.share; }
  assert.deepEqual(sent.map((t) => t.match(/https:\S*/g)), [[`${web}?d=11&s=5`], ['https://apps.apple.com/app/id42']]);
});
test('the shared line: no line is too long for a bubble on a small iPhone', () => {
  const worst = { score: 99999, stage: 40 }, most = Math.max(...games.flatMap((g) => [{ ...worst, day: 285 }, { ...worst, best: true }, ...(g.album || []).map((x) => ({ ...worst, found: [x.name] }))].flatMap((x) => kit.resultLine(g, x, web).split('\n').filter((l) => !l.startsWith('https')).map((l) => l.length))));
  assert.ok(most <= 28, `${most} letters`);
});
