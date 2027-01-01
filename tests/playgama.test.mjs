// The connection to Playgama (src/playgama.js) with a pretend kit of theirs. What both sites share is in portals.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
const code = (await build({ stdin: { contents: `export { translate, shelf } from './src/playgama.js'; export { bridge } from './src/portal.js';`, resolveDir: process.cwd() }, bundle: true, format: 'esm', platform: 'node', write: false, loader: { '.woff2': 'empty' } })).outputFiles[0].text;
const { translate, shelf, bridge } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

const EVENT_NAME = { INTERSTITIAL_STATE_CHANGED: 'i', REWARDED_STATE_CHANGED: 'r', AUDIO_STATE_CHANGED: 'a', PAUSE_STATE_CHANGED: 'p' };
function kitOf(states = [], box = {}, more = {}) { // states: what an ad says, one after another
  const on = {}, said = [], sets = []; let shown = 0; const listen = (e, f) => { (on[e] ||= []).push(f); }, say = (e, s) => (on[e] || []).forEach((f) => f(s));
  const run = (e) => async () => { shown++; for (const s of states) { await null; say(e, s); } };
  return { EVENT_NAME, said, sets, box, say, get shown() { return shown; }, advertisement: { isInterstitialSupported: true, isRewardedSupported: true, on: listen, showInterstitial: run('i'), showRewarded: run('r'), ...more },
    platform: { isAudioEnabled: true, on: listen, sendMessage: async (m) => { said.push(m); } }, storage: { get: async (keys) => keys.map((k) => box[k] ?? null), set: async (keys, values) => { sets.push(values[0]); keys.forEach((k, i) => { box[k] = values[i]; }); } } };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), site = (kit, o = {}) => bridge(translate(kit, { settle: 15 }), { shelf: shelf(), ...o });

test('playgama: only an ad that says "rewarded" pays, in whatever order it says it', async () => {
  for (const good of [['loading', 'opened', 'rewarded', 'closed'], ['opened', 'closed', 'rewarded'], ['rewarded', 'closed']]) assert.equal(await site(kitOf(good)).rewarded(), 'earned', good.join());
  for (const bad of [['loading', 'opened', 'closed'], ['loading', 'failed'], ['failed'], ['opened', 'failed']]) assert.equal(await site(kitOf(bad)).rewarded(), 'failed', bad.join());
});
test('playgama: the break ad', async () => {
  assert.equal(await site(kitOf(['loading', 'opened', 'closed'])).midgame(), true); assert.equal(await site(kitOf(['failed'])).midgame(), false, 'too early, or none there');
  assert.equal(await site(kitOf([]), { patience: 20 }).midgame(), false, 'an answer that never comes lets go');
});
test('playgama: the second ad hears only its own answer', async () => {
  const kit = kitOf(['opened', 'rewarded', 'closed']), s = site(kit); assert.equal(await s.rewarded(), 'earned'); kit.say('r', 'rewarded'); kit.say('i', 'closed'); assert.equal(await s.rewarded(), 'earned'); assert.equal(kit.shown, 2);
});
test('playgama: where there are no ads there are no buttons for them', async () => {
  const s = site(kitOf([], {}, { isRewardedSupported: false })); assert.ok(!s.offers('double', 1, false), 'not even the first time'); assert.equal(await s.rewarded(), 'failed'); assert.ok(!s.offers('again', 2, false) && !s.offers('double', 1, false));
});
test('playgama: what a player has is kept as one piece, in order, and comes back', async () => {
  const box = {}, kit = kitOf([], box), a = translate(kit), first = bridge(a, { shelf: shelf() }); for (let i = 1; i <= 50; i++) first.keep('loopsheep.coins', i); first.keep('muted', true); await wait(5); first.keep('loopsheep.best.main', 900); await wait(5);
  assert.ok(kit.sets.length < 6, 'fifty changes at once are not fifty letters'); assert.deepEqual(JSON.parse(box.loopsheep)['loopsheep.coins'], '50');
  const b = translate(kitOf([], box)), mine = shelf(); await b.load(); await bridge(b, { shelf: mine }).restore(); assert.equal(mine.getItem('loopsheep.coins'), '50'); assert.equal(mine.getItem('loopsheep.best.main'), '900'); assert.equal(mine.getItem('muted'), 'true');
});
test('playgama: storage that is empty, broken or already unpacked', async () => {
  for (const [v, want] of [[null, null], ['[]', null], [{ 'loopsheep.coins': '7', 'pocket.keys': '["loopsheep.coins"]' }, '7']]) { const t = translate(kitOf([], { loopsheep: v })), mine = shelf(); await t.load(); await bridge(t, { shelf: mine }).restore(); assert.equal(mine.getItem('loopsheep.coins'), want); }
  await assert.rejects(translate(kitOf([], { loopsheep: '{broken' })).load()); // open() goes on without it
});
test('playgama: they hear when the game is ready and when a round runs', async () => {
  const kit = kitOf([]), s = site(kit); s.loading(true); s.loading(false); s.playing(true); s.playing(false); assert.deepEqual(kit.said, ['game_ready', 'level_started', 'level_paused']);
});
