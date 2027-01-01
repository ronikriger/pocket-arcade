// The connection to CrazyGames (src/portal.js) with a pretend kit of theirs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
const code = (await build({ entryPoints: ['src/portal.js'], bundle: true, format: 'esm', platform: 'node', write: false, loader: { '.woff2': 'empty' } })).outputFiles[0].text;
const { bridge, OURS } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

const shelfOf = (o = {}) => { const m = new Map(Object.entries(o)); return { get length() { return m.size; }, key: (i) => [...m.keys()][i], getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), all: () => Object.fromEntries(m) }; };
const sdkOf = (ad, data = shelfOf()) => { const asked = [], told = []; return { asked, told, data, ad: { requestAd(kind, calls) { asked.push(kind); ad(calls); } }, game: { gameplayStart: () => told.push('start'), gameplayStop: () => told.push('stop'), loadingStart() {}, loadingStop() {} } }; };
const seen = (c) => { c.adStarted(); c.adFinished(); }, fails = (code) => (c) => c.adError({ code });

test('an ad that was seen pays, one that fails never does', async () => {
  let up = 0; assert.equal(await bridge(sdkOf(seen)).rewarded(() => up++), 'earned'); assert.equal(up, 1);
  assert.equal(await bridge(sdkOf(seen)).midgame(), true);
  for (const code of ['unfilled', 'adCooldown', 'adblock', 'adsDisabled', 'other']) { assert.equal(await bridge(sdkOf(fails(code))).rewarded(), 'failed', code); assert.equal(await bridge(sdkOf(fails(code))).midgame(), false, code); }
  assert.equal(await bridge(sdkOf((c) => { c.adStarted(); c.adError({ code: 'other' }); })).rewarded(), 'failed', 'broken off');
  assert.equal(await bridge(sdkOf(() => { throw new Error('broken'); })).rewarded(), 'failed');
  assert.equal(await bridge(null).rewarded(), 'failed', 'their kit never came');
});
test('an answer that never comes lets go, and one that comes twice counts once', async () => {
  const never = bridge(sdkOf(() => {}), { patience: 20 }); assert.equal(await never.rewarded(), 'failed');
  let calls; const site = bridge(sdkOf((c) => { calls = c; c.adStarted(); c.adError({ code: 'other' }); c.adFinished(); })); assert.equal(await site.rewarded(), 'failed'); calls.adFinished();
});
test('one offer per result, they take turns, and none where a break ad comes', () => {
  const site = bridge(sdkOf(seen)); let none = 0;
  for (let round = 1; round < 20; round++) { const now = ['again', 'double'].filter((w) => site.offers(w, round, false)); assert.equal(now.length, 1); if (now[0] !== 'again') none++; assert.ok(!site.offers('again', round, true) && !site.offers('double', round, true)); }
  assert.ok(none >= 9, 'never a second chance for an ad after every loss');
});
test('without ads there are no buttons that do nothing', async () => {
  for (const code of ['adsDisabled', 'adblock']) { let t = 1e9; const site = bridge(sdkOf(fails(code)), { now: () => t }); assert.ok(site.offers('again', 2, false)); await site.rewarded(); t += 1e9; assert.ok(!site.offers('again', 2, false) && !site.offers('double', 1, false), code); }
  let t = 1e9; const site = bridge(sdkOf(fails('unfilled')), { now: () => t }); await site.midgame(); assert.ok(!site.offers('again', 2, false)); t += 200000; assert.ok(site.offers('again', 2, false), 'three minutes later there may be one again');
});
test('the test weeks: no ad is ever asked for, and every other round a second chance is free', async () => {
  const sdk = sdkOf(seen), site = bridge(sdk, { ads: false }); assert.ok(site.free); await site.midgame(); await site.rewarded(); assert.deepEqual(sdk.asked, []);
  assert.ok(site.offers('again', 2, true) && !site.offers('again', 3, false) && !site.offers('double', 2, false));
});
test('what somebody has is kept on the site and comes back on another computer, unmixed', async () => {
  const data = shelfOf(), first = bridge(sdkOf(seen, data), { shelf: shelfOf() }); first.keep('loopsheep.coins', 40); first.keep('loopsheep.best.main', 900); first.keep('loopsheep.coins', 55);
  const shelf = shelfOf({ 'loopsheep.coins': '7', 'loopsheep.upgrades': '{"rope":3}', muted: 'true', theirs: 'x' }); await bridge(sdkOf(seen, data), { shelf }).restore();
  assert.deepEqual(shelf.all(), { theirs: 'x', 'loopsheep.coins': '55', 'loopsheep.best.main': '900' });
  const own = shelfOf({ 'loopsheep.coins': '7' }); await bridge(sdkOf(seen), { shelf: own }).restore(); assert.deepEqual(own.all(), { 'loopsheep.coins': '7' }, 'nothing saved there: what this browser has stays');
  const off = { ...sdkOf(seen), data: { setItem() { throw new Error('dataModuleDisabled'); }, getItem() { throw new Error('dataModuleDisabled'); } } }, site = bridge(off, { shelf: own }); await site.restore(); site.keep('a', 1); site.keep('b', 2); assert.deepEqual(own.all(), { 'loopsheep.coins': '7' });
});
test('no value of the engine is forgotten when somebody else signs in', async () => {
  const { readFile } = await import('node:fs/promises'), names = [...(await readFile('src/kit.js', 'utf8')).matchAll(/(?<![.\w])store\.(?:get|set)\('([a-zA-Z]+)'/g)].map((m) => m[1]); assert.ok(names.length > 5);
  for (const n of names) assert.match(n, OURS);
});
test('their kit hears when a round runs', () => { const sdk = sdkOf(seen), site = bridge(sdk); site.playing(false); site.playing(true); site.playing(false); assert.deepEqual(sdk.told, ['start', 'stop']); });
