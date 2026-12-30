import test from 'node:test';
import assert from 'node:assert/strict';
import { bots, cut, games, kit, start } from './harness.mjs';

const dice = (id) => (what) => kit.rng(kit.seedOf(`${id} today ${what}`)); // as in the harness
test('today’s run brings exactly what its preview says, stage by stage', () => {
  for (const id of ['loopsheep', 'dangle', 'gumpanic', 'cuddlepile']) {
    const { k, g } = start(id, 1, { mode: 'daily' }), said = games.find((x) => x.id === id).preview(dice(id));
    for (let s = 2; s <= 14; s++) { const met = []; k.meet = (...x) => met.push(...x); g.jump(s); assert.deepEqual(met, said.filter((x) => x.stage === s).map((x) => x.id), `${id}, stage ${s}`); }
  }
});
test('clean cut: the preview of today’s five names the four surprises in their order', () => {
  const run = start('cleancut', 1, { mode: 'daily' }), told = new Set(), said = games.find((x) => x.id === 'cleancut').preview(dice('cleancut'));
  run.k.sub = (text) => told.add(text); bots.cleancut(run, 1, 90);
  for (const x of said) assert.ok(told.has(`${x.stage} of 5: ${cut.TWISTS[x.id].line}`), `${x.id}: ${[...told]}`);
  assert.deepEqual(said.map((x) => x.stage), [2, 3, 4, 5]);
});
test('every surprise has a name without an exclamation mark and a little picture of its own', () => {
  for (const game of games) {
    const all = new Map(); for (let i = 0; i < 60; i++) for (const x of game.preview((what) => kit.rng(kit.seedOf(`${i} ${what}`)))) all.set(x.id, x);
    assert.ok(all.size >= 9, `${game.id}: ${all.size}`);
    for (const x of all.values()) assert.ok(x.name && !x.name.includes('!') && x.icon && x.stage > 0, `${game.id} ${x.id}`);
    assert.equal(new Set([...all.values()].map((x) => x.icon)).size, all.size, `${game.id}: two with the same picture`);
  }
});
