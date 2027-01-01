// Does what ordinary people do at awkward moments, and looks for anything lost, stuck, wrong or cut off: node scripts/people.mjs [game]
// Every check here was once a real mistake that no bot had noticed, because bots play and people live.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright');
const shift = process.env.WHEN ? new Date(`${process.env.WHEN}T12:00`) - Date.now() : 0, other = (ms) => { const D = Date; globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + ms); } static now() { return D.now() + ms; } }; }; // WHEN=2027-02-13 in front: everything on another day, also of the festival
if (shift) other(shift);
const ids = process.argv[2] ? [process.argv[2]] : ['loopsheep', 'cuddlepile', 'gumpanic', 'dangle', 'cleancut'];
const problems = [], wait = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir('shots/fit', { recursive: true });
const browser = await chromium.launch();
async function open(id, saved = {}, size = { width: 390, height: 844 }) {
  const p = await (await browser.newContext({ viewport: size, hasTouch: true })).newPage(); p.setDefaultTimeout(4000);
  p.on('pageerror', (e) => problems.push(`${id}: ${e.message}`));
  if (shift) await p.addInitScript(`(${other})(${shift})`);
  await p.addInitScript(([i, s]) => {
    Object.defineProperty(navigator, 'share', { value: async (d) => { globalThis.SHARED = d.text; }, configurable: true });
    if (!sessionStorage.getItem('begun')) { sessionStorage.setItem('begun', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k.startsWith('.') ? i + k : k, JSON.stringify(v)); }
  }, [id, saved]);
  await p.goto(pathToFileURL(`dist/${id}/index.html`).href); await wait(350); return p;
}
const today = Math.round((Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) - Date.UTC(2026, 11, 20)) / 864e5) + 1;
const got = (p, id, name) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), `${id}.${name}`), state = (p) => p.evaluate(() => globalThis.app.state), score = (p) => p.evaluate(() => globalThis.app.k.score);
const hide = (p) => p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; });
const keeping = new Set(), keeps = (id) => keeping.has(id), buttons = (p) => p.locator('.home .btn').allTextContents();
const counted = async (p, id, points) => { // the score is either waiting to go on, or it has been counted and paid for
  if (keeps(id)) return (await got(p, id, 'saved'))?.score === points ? '' : `the round isn't waiting: ${JSON.stringify(await got(p, id, 'saved'))}`;
  await wait(500); const best = await got(p, id, 'best.main'), coins = await got(p, id, 'coins'); return best === points && coins > 0 ? '' : `best ${best}, coins ${coins}`;
};
const begin = async (p) => { await p.locator('.home .btn', { hasText: /^(Continue|Play|New game)/ }).first().click(); await wait(150); }; // a normal round: the first button may be today's run

const tests = {
  async 'a call comes in, then Back on the pause screen'(id) {
    const p = await open(id); await begin(p); await p.evaluate(() => globalThis.app.k.add(500)); await hide(p); if ((await state(p)) !== 'paused') return 'does not pause'; await p.click('.back'); return counted(p, id, 500);
  },
  async 'after a pause nobody falls'(id) {
    if (id !== 'dangle') return; const p = await open(id, { '.games': 9 }); await begin(p); await p.mouse.move(200, 500); await p.mouse.down(); await wait(500); await p.mouse.up(); await hide(p); await p.click('.paused .btn'); await wait(1800); if ((await state(p)) !== 'play') return 'the spider fell while its player was still looking for the place to touch';
  },
  async 'Back while choosing a boost'(id) {
    const p = await open(id); await begin(p); await p.evaluate(() => { globalThis.app.k.add(500); globalThis.app.k.stage('Stage 2', 'x', true); }); await p.click('.back'); const bad = await counted(p, id, 500); if (bad) return bad;
    if (keeps(id)) { await p.click('.home .btn:has-text("Continue")'); await wait(200); if ((await state(p)) !== 'choose') return 'the boost is gone after Continue'; }
  },
  async 'Back in the second after losing'(id) {
    const p = await open(id); await begin(p); await p.evaluate(() => { globalThis.app.k.add(500); globalThis.app.k.over({ cause: 'x' }); }); await wait(150); await p.click('.back'); await wait(200);
    if (!((await got(p, id, 'coins')) > 0) || !(await got(p, id, 'progress'))) return 'no coins or experience for the round';
  },
  async 'the sound rests while the game is away, and comes back'(id) {
    const p = await open(id, { '.games': 9 }), sound = () => p.evaluate(() => globalThis.sound?.state);
    await p.evaluate(() => { const A = window.AudioContext; window.AudioContext = class extends A { constructor() { super(); globalThis.sound = this; } }; });
    await p.click('.home .btn'); await wait(300); if ((await sound()) !== 'running') return `playing: ${await sound()}`;
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await wait(300); if ((await sound()) !== 'suspended') return `away: ${await sound()}`;
    await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); await wait(300); if ((await sound()) !== 'running') return `back: ${await sound()}`;
  },
  async 'iOS closes the app in the background'(id) {
    const p = await open(id); await begin(p); await p.evaluate(() => globalThis.app.k.add(640)); await hide(p); await p.reload(); await wait(350);
    if (keeps(id) ? !(await buttons(p))[0].startsWith('Continue') : (await got(p, id, 'best.main')) !== 640) return 'the score is gone';
  },
  async 'leaving today’s run'(id) {
    const p = await open(id, { '.games': 9 }); await p.click('.home .btn:has-text("Today")'); await wait(150); await p.evaluate(() => globalThis.app.k.add(50)); await p.click('.back'); await wait(700);
    if (id === 'cleancut') return; // has its own check
    if ((await got(p, id, 'today'))?.score !== 50) return `counted as ${JSON.stringify(await got(p, id, 'today'))}`; if (await got(p, id, 'saved')) return 'goes on as an ordinary round';
    await p.click('.over .btn:has-text("Share")'); if (/undefined/.test(await p.evaluate(() => globalThis.SHARED))) return 'shares "undefined"';
  },
  async 'the third time, one tap starts today’s run'(id) {
    const p = await open(id, { '.games': 3 }); await p.click('.home .btn'); await wait(150); if ((await state(p)) !== 'play' || (await p.evaluate(() => globalThis.app.k.mode)) !== 'daily') return `${await state(p)}, ${await p.evaluate(() => globalThis.app.k.mode)}`; await p.click('.back'); await wait(150); if (!/^Today/.test((await buttons(p))[0])) return `then ${await buttons(p)}`;
  },
  async 'opening today’s run by mistake costs nothing'(id) {
    const p = await open(id, { '.games': 9 }); for (let i = 0; i < 4; i++) { await p.click('.home .btn:has-text("Today")'); await wait(120); if ((await state(p)) !== 'play') return `the ${i + 1}. time it doesn't start`; await p.click('.back'); await wait(120); }
  },
  async 'two buttons never say the same'(id) {
    for (const more of [{}, { '.deepest': 14 }, { '.deepest': 14, '.today': { day: today, score: 70 }, '.tries': { day: today, used: 3 } }, { '.deepest': 14, '.daily': { day: today, score: 70 } }]) { const p = await open(id, { '.games': 20, ...more }), b = await buttons(p); if (new Set(b).size < b.length) return b.join(' | '); if (!b.some((x) => x.startsWith('Today'))) return `today's run has another name: ${b.join(' | ')}`; await p.close(); }
  },
  async 'the next morning there is a new run'(id) {
    const p = await open(id, { '.games': 9 }); await p.clock.install({ time: new Date(2026, 11, 24, 21, 0) }); await p.reload(); await p.clock.runFor(500);
    await p.evaluate((i) => { const day = 5; for (const [k, v] of Object.entries({ today: { day, score: 77 }, tries: { day, used: 3 }, daily: { day, score: 432, share: 'old' } })) localStorage.setItem(`${i}.${k}`, JSON.stringify(v)); globalThis.app.home(); }, id);
    if (!/77|432/.test((await buttons(p))[1])) return `the test doesn't work any more: ${await buttons(p)}`;
    await p.clock.setSystemTime(new Date(2026, 11, 25, 8, 0)); await p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); }); await p.clock.runFor(200); const b = (await buttons(p))[0]; if (!/^Today.*(3 tries|one try)$/.test(b)) return `it says "${b}"`;
  },
  async 'a quick finger: every tap counts once, never twice'(id) {
    const p = await open(id, { '.games': 9 }), tap = async (q) => { const b = await p.locator(q).first().boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
    const muted = () => p.evaluate(() => JSON.parse(localStorage.getItem('muted') || 'false')); await tap('.mute'); if (!(await muted())) return 'one tap on the speaker does nothing, or counts twice'; await tap('.mute'); if (await muted()) return 'two quick taps on the speaker';
    // iOS: down and up arrive, the click never does.
    const lift = (q) => p.evaluate((s) => { const b = document.querySelector(s), r = b.getBoundingClientRect(), o = { bubbles: true, pointerType: 'touch', pointerId: 5, isPrimary: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }; b.dispatchEvent(new PointerEvent('pointerdown', o)); b.dispatchEvent(new PointerEvent('pointerup', o)); }, q);
    await lift('.home .btn'); await wait(60); if ((await state(p)) !== 'play') return 'Play needs a click that iOS may drop'; await hide(p); await wait(350); await lift('.paused .btn'); await wait(60); if ((await state(p)) !== 'play') return 'the pause needs a click that iOS may drop';
    // A finger that slides off a button has changed its mind.
    await p.evaluate(() => globalThis.app.home()); await wait(50); await p.evaluate(() => { const b = document.querySelector('.home .btn'), r = b.getBoundingClientRect(), o = { bubbles: true, pointerType: 'touch', pointerId: 6, isPrimary: true }; b.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: r.x + 20, clientY: r.y + 20 })); b.dispatchEvent(new PointerEvent('pointerup', { ...o, clientX: 20, clientY: 300 })); }); await wait(60); if ((await state(p)) !== 'home') return 'sliding off the button starts it anyway';
  },
  async 'today’s run is used up'(id) {
    if (id === 'cleancut') return; let p = await open(id, { '.games': 9, '.tries': { day: today, used: 3 } }), b = (await buttons(p))[1]; if (!/tomorrow/.test(b)) return `the button says "${b}"`; await p.click('.home .btn:nth-of-type(2)'); await wait(80); if ((await state(p)) !== 'home' || (await p.evaluate(() => globalThis.SHARED))) return 'with 0 points it wants to share, or starts';
    p = await open(id, { '.games': 9, '.today': { day: today, score: 88 }, '.tries': { day: today, used: 3 } }); b = (await buttons(p))[1]; if (!/88.*Share/.test(b)) return `the button says "${b}"`; await p.click('.home .btn:nth-of-type(2)'); await wait(80); if (!/ 88 points/.test(await p.evaluate(() => globalThis.SHARED))) return 'does not share the score';
  },
  async 'the screen is folded in the middle of a round'(id) {
    const p = await open(id); await begin(p); await p.setViewportSize({ width: 760, height: 620 }); await wait(200); if ((await state(p)) !== 'paused') return `state ${await state(p)}`; await p.click('.paused .btn'); await wait(900); if (!['play', 'choose'].includes(await state(p))) return `after going on: ${await state(p)}`;
  },
  async 'somebody has every boost'(id) {
    const p = await open(id, { '.games': 9 }); await begin(p); await p.evaluate(() => { const a = globalThis.app; for (let i = 0; i < 40; i++) { a.k.stage(`Stage ${i}`, 'x', true); if (a.state !== 'choose') return; } }); await wait(800);
    for (let i = 0; i < 40; i++) { if ((await state(p)) !== 'choose') { await p.evaluate(() => globalThis.app.k.stage('Next', 'x', true)); if ((await state(p)) !== 'choose') break; } await p.evaluate(() => { const real = performance.now; performance.now = () => real.call(performance) + 5000; document.querySelector('.picks button').click(); performance.now = real; }); }
    await wait(300); if ((await state(p)) !== 'play') return `stuck in "${await state(p)}"`;
  },
  async 'a second chance at any moment'(id) {
    const p = await open(id, { '.games': 9 }); for (const stage of [1, 2, 3, 6]) { await p.evaluate((n) => { const a = globalThis.app; a.home(); a.play('main', null, true); if (n > 1) a.g.jump(n); }, stage); await wait(60); await p.evaluate(() => { const real = performance.now; performance.now = () => real.call(performance) + 5000; document.querySelector('.choose:not([hidden]) .picks button')?.click(); performance.now = real; globalThis.app.k.add(9); globalThis.app.k.over({ cause: 'x' }); }); await wait(2650); await p.click('.over .btn:has-text("Keep going")'); await wait(1050);
      const seen = await p.evaluate(() => ({ s: globalThis.app.state, cards: !document.querySelector('.choose').hidden })); if (seen.s === 'choose' ? !seen.cards : seen.s !== 'play') return `stage ${stage}: ${JSON.stringify(seen)}`; }
  },
  async 'buying something keeps the round that waits'(id) {
    if (!keeps(id)) return; const p = await open(id, { '.games': 9, '.coins': 100 }); await begin(p); await p.evaluate(() => { globalThis.app.g.up(195, 100); globalThis.app.k.add(777); }); await p.click('.back'); await wait(150); const n = (await got(p, id, 'saved')).score;
    await p.click('.tiles button:has-text("Upgrades")'); await p.click('.looks button:first-child'); await wait(100); await p.locator('.page .btn').first().click(); await wait(150); if ((await score(p)) !== n) return `had ${n} points, now ${await score(p)}`;
  },
  async 'a round that waits, and today’s run in between'(id) {
    if (!keeps(id)) return; const p = await open(id, { '.games': 9 }); await begin(p); await p.evaluate(() => { globalThis.app.g.up?.(195, 100, true); globalThis.app.k.add(777); }); await p.click('.back'); await wait(150); const was = JSON.stringify(await got(p, id, 'saved'));
    await p.click('.home .btn:has-text("Today")'); await wait(200); await p.evaluate(() => globalThis.app.k.add(30)); await hide(p); await p.reload(); await wait(350); if (JSON.stringify(await got(p, id, 'saved')) !== was) return 'today’s run has changed the round that waits';
    await p.click('.home .btn:has-text("Continue")'); await wait(150); if ((await score(p)) !== JSON.parse(was).score) return `goes on with ${await score(p)} points`;
  },
  async 'a new round while one waits: the old one counts, once'(id) {
    if (!keeps(id)) return; const p = await open(id, { '.games': 9 }); await begin(p); await p.evaluate(() => { globalThis.app.g.up?.(195, 100, true); globalThis.app.k.add(777); }); await p.click('.back'); await wait(150); if (await got(p, id, 'coins')) return 'paid out although it can go on'; const n = (await got(p, id, 'saved')).score;
    await p.click('.home .btn:has-text("New game")'); await wait(150); const look = async () => JSON.stringify([await got(p, id, 'best.main'), await got(p, id, 'games'), await got(p, id, 'coins'), await got(p, id, 'saved')]), a = await look(); if (!a.startsWith(`[${n},10,`) || !a.endsWith(',null]') || !(await got(p, id, 'coins') > 0)) return `best, rounds, coins, waiting: ${a}`;
    if (!/waited counts/.test(await p.locator('.toast').first().textContent())) return 'nobody says so'; await p.evaluate(() => globalThis.app.home()); await p.reload(); await wait(300); if ((await look()) !== a) return `counted again: ${await look()}`;
  },
  async 'the battery is empty in the middle of a round'(id) {
    const p = await open(id, { '.games': 9 }); await p.evaluate(() => globalThis.app.play('main', null, true)); await p.evaluate(() => { const a = globalThis.app; a.g.update = () => {}; a.k.add(640); }); let s; for (let i = 0; i < 80 && s !== 640; i++) { await wait(500); s = keeps(id) ? (await got(p, id, 'saved'))?.score : await got(p, id, 'best.main'); } // nobody says goodbye: only what has been written down on the way is there. Eight seconds of the game, more on a busy computer
    if (s !== 640) return `${s} points are written down`;
  },
  async 'a missed day, and midnight in today’s run'(id) {
    let p = await open(id, { '.games': 9, '.streak': { last: today - 2, count: 5 } }); await begin(p); await p.evaluate(() => { globalThis.app.k.add(9); globalThis.app.k.over({ cause: 'x' }); }); await wait(2600); if ((await got(p, id, 'streak')).count !== 6 || !/Streak saved: 6 days/.test(await p.locator('.over').textContent())) return `one missed day: ${JSON.stringify(await got(p, id, 'streak'))}`;
    if (id === 'cleancut') return; p = await open(id, { '.games': 9 }); await p.clock.install({ time: new Date(2027, 0, 5, 23, 59) }); await p.reload(); await p.clock.runFor(500); await p.evaluate(() => { globalThis.app.play('daily'); globalThis.app.k.add(70); }); await hide(p); await p.clock.setSystemTime(new Date(2027, 0, 6, 0, 5)); await p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); }); await p.clock.runFor(500);
    await p.click('.paused .btn:has-text("Continue")'); await p.evaluate(() => globalThis.app.k.over({ cause: 'x' })); await p.clock.runFor(3000); if ((await got(p, id, 'today')).day !== 17) return 'yesterday’s run counts for today'; if (!/yesterday’s run/.test(await p.locator('.over').textContent())) return 'the result says nothing about it';
    await p.click('.back'); await p.clock.runFor(200); if (!/^Today's run .*3 tries$/.test((await buttons(p))[0])) return `the new day begins with ${await buttons(p)}`;
  },
  async 'today’s five can be left and taken up again'(id) {
    if (id !== 'cleancut') return; const p = await open(id, { '.games': 9 }); await p.click('.home .btn:has-text("Today")'); const cut = async () => { await wait(1300); await p.evaluate(() => { const g = globalThis.app.g; g.cutAt(...g.aim(0.6)); }); }; /* the shapes are others every day: a swipe down the middle can go between two of them */ await cut(); await cut(); await wait(100); const s = await score(p), shape = async () => { await wait(1500); return p.evaluate(() => { const { polygon, share } = globalThis.app.g; return `${polygon.length} ${share} ${document.querySelector('.sub').textContent}`; }); }; const third = await shape();
    await p.click('.back'); await wait(200); const b = (await buttons(p))[0]; if (!b.startsWith("Today's five: 3 of 5 ")) return `the button says "${b}"`; await p.click('.home .btn:has-text("Today")'); if ((await score(p)) !== s) return `had ${s} points, now ${await score(p)}`; if ((await shape()) !== third) return 'the third shape is another one now';
    await cut(); await cut(); await cut(); await wait(2600); if (!(await got(p, id, 'daily'))?.marks) return `finished, but ${JSON.stringify(await got(p, id, 'daily'))}`;
  },
  async 'the pause button stops everything, and Continue goes on'(id) {
    const p = await open(id, { '.games': 9 }), look = () => p.evaluate(() => { const { g, k } = globalThis.app, i = g.info || {}, at = (l) => l?.map((o) => [o.x, o.y]); return JSON.stringify([k.score, i.left, at(i.herd), at(i.bugs), g.spider && at([g.spider]), at(g.balls), g.polygon]); }), seen = () => p.locator('.halt').isVisible();
    if (await seen()) return 'a pause button on the first screen'; await begin(p); await p.evaluate(() => globalThis.app.k.add(12)); await p.click('.halt'); if ((await state(p)) !== 'paused') return `state ${await state(p)}`; if (await seen()) return 'two pause buttons';
    const a = await look(); await wait(600); if ((await look()) !== a) return 'something moves in the pause'; await p.click('.paused .btn:has-text("Continue")'); await wait(300); if ((await state(p)) !== 'play' || !(await seen())) return `after Continue: ${await state(p)}`; if ((await look()) !== a) return 'something moves before the player is back';
    if (!['loopsheep', 'gumpanic'].includes(id)) return; await p.mouse.move(200, 640); await p.mouse.down(); await wait(250); if ((await look()) === a) return 'the finger is back, but time still stands: a free move'; await p.mouse.up(); await wait(100); if ((await state(p)) !== 'play') return;
    await p.click('.halt'); const b = await look(); await p.click('.paused .btn:has-text("Continue")'); for (let i = 0; i < 40; i++) { await wait(200); if ((await look()) !== b) return; } return 'without a touch it never goes on';
  },
  async 'starting over from the pause asks once more, and the old round counts'(id) {
    const p = await open(id, { '.games': 9 }), b = (t) => p.locator(`.paused .btn:has-text("${t}")`); await begin(p); await p.evaluate(() => globalThis.app.k.add(500)); await p.click('.halt'); await wait(350); await b('Start over').dblclick(); await wait(80); if ((await state(p)) !== 'paused') return 'a nervous double tap throws the round away';
    await wait(300); await b('Really?').click(); await wait(120); if (!['play', 'choose'].includes(await state(p)) || (await score(p)) !== 0) return `state ${await state(p)}, score ${await score(p)}`; await wait(900); if (!['play', 'choose'].includes(await state(p))) return 'the result of the old round comes up in the new one';
    const [best, coins, games] = [await got(p, id, 'best.main'), await got(p, id, 'coins'), await got(p, id, 'games')]; if (best !== 500 || !(coins > 0) || games !== 10) return `best ${best}, coins ${coins}, rounds ${games}`;
  },
  async 'the way out of the pause'(id) {
    let p = await open(id, { '.games': 9 }); await begin(p); await p.click('.halt'); await p.click('.paused .btn:has-text("Home")'); await wait(80); if ((await state(p)) !== 'home') return `without a point: ${await state(p)}`;
    p = await open(id, { '.games': 9 }); await begin(p); await p.evaluate(() => globalThis.app.k.add(500)); await p.click('.halt'); if (keeps(id)) await p.click('.paused .btn:has-text("Home")'); else { await p.click('.paused .btn:has-text("End round")'); await wait(350); await p.click('.paused .btn:has-text("Really?")'); } await wait(80); if ((await state(p)) !== (keeps(id) ? 'home' : 'over')) return `with points: ${await state(p)}`; return counted(p, id, 500);
  },
  async 'the pause in today’s run'(id) {
    if (id === 'cleancut') { const p = await open(id, { '.games': 9 }); await p.click('.home .btn:has-text("Today")'); await wait(150); await p.click('.halt'); const t = await p.locator('.paused .btn').allTextContents(); return t.join() === 'Continue,Home' ? '' : `buttons: ${t.join()}`; }
    const p = await open(id, { '.games': 9 }), again = p.locator('.paused .btn:has-text("Again")'); await p.click('.home .btn:has-text("Today")');
    for (const left of [2, 1]) { await wait(150); await p.evaluate(() => globalThis.app.k.add(30)); await p.click('.halt'); const t = await again.textContent(); if (t !== `Again (${left} left)`) return `the button says "${t}"`; await again.click(); await wait(350); await p.click('.paused .btn:has-text("Really?")'); }
    await wait(150); await p.evaluate(() => globalThis.app.k.add(30)); await p.click('.halt'); if (await again.count()) return 'a fourth try'; const t = await got(p, id, 'tries'); if (t.used !== 3) return `${t.used} tries used`;
  },
  async 'a call in the pause, and the sound switch there'(id) {
    const p = await open(id, { '.games': 9 }); await begin(p); await p.evaluate(() => globalThis.app.k.add(40)); await p.click('.halt'); await hide(p); await wait(100); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await wait(400); if ((await state(p)) !== 'paused' || (await p.locator('.paused .btn').count()) !== 3) return `state ${await state(p)}, ${await p.locator('.paused .btn').count()} buttons`;
    await p.click('.mute'); if ((await p.evaluate(() => localStorage.getItem('muted'))) !== 'true') return 'the sound can’t be switched off'; await p.click('.paused .btn:has-text("Continue")'); await wait(100); if ((await state(p)) !== 'play' || (await score(p)) < 40) return `after Continue: ${await state(p)}, ${await score(p)}`; if (await p.locator('.mute').isVisible()) return 'the speaker stays over the round';
  },
  async 'everything fits on every iPhone'(id) {
    const p = await open(id, { '.progress': { xp: 100, level: 2, tiers: { 1: 4, 2: 5 }, active: [1, 2, 3], next: 4, have: [300, 0, 0] }, '.best.main': 12345, '.games': 20, '.coins': 1500, '.deepest': 9, '.streak': { last: today - 1, count: 12 } }), bad = new Set();
    for (const [name, [width, height, top, bottom]] of Object.entries({ 'SE zoomed': [320, 568, 20, 0], SE: [375, 667, 20, 0], 'mini zoomed': [320, 693, 50, 34], '17 Pro': [402, 874, 62, 34], 'Pro Max': [440, 956, 62, 34] })) {
      await p.setViewportSize({ width, height }); await p.reload(); await wait(150);
      await p.evaluate(([t, b]) => { const s = document.getElementById('pa-css'); s.textContent = s.textContent.replaceAll('env(safe-area-inset-top,0px)', `${t}px`).replaceAll('env(safe-area-inset-bottom,0px)', `${b}px`); dispatchEvent(new Event('resize')); globalThis.app.home(); }, [top, bottom]);
      const look = async (screen) => { await wait(420); (await p.evaluate(() => { const st = document.querySelector('.stage').getBoundingClientRect(); return [...document.querySelectorAll('.panel:not([hidden]) :is(h1,p,button,.card,.big)')].filter((e) => e.textContent.trim() && e.getBoundingClientRect().height).filter((e) => { const r = e.getBoundingClientRect(), page = e.closest('.page'), foot = e.closest('.foot') ? null : page?.querySelector('.foot'); return (foot ? r.bottom - (page.scrollHeight - page.clientHeight - page.scrollTop) > foot.getBoundingClientRect().top + 1 : r.bottom > innerHeight - 1) || r.top < 0 || r.left < st.left - 1 || r.right > st.right + 1 || (e.tagName === 'BUTTON' && r.height < 40); }).map((e) => e.textContent.trim().slice(0, 24)); })).forEach((t) => bad.add(`${name}, ${screen}: "${t}"`)); };
      await look('first screen'); const small = await p.evaluate(() => globalThis.app.k.slot.h); if (small < 90) bad.add(`${name}: only ${Math.round(small)} left for the picture`);
      for (const [what, more] of Object.entries({ 'after a missed day': { streak: { last: today - 2, count: 12 } }, 'today used up': { today: { day: today, score: 12345 }, daily: { day: today, score: 412 }, tries: { day: today, used: 3 } }, 'a round waits': { saved: { game: {}, score: 12345, stageNo: 12 } } })) {
        await p.evaluate(([i, m]) => { for (const [k, v] of Object.entries(m)) globalThis.app.k.store.set(k, v); globalThis.app.g.load ||= () => {}; globalThis.app.home(); }, [id, more]); await look(`first screen, ${what}`); }
      await p.evaluate((d) => { const { store } = globalThis.app.k; for (const k of ['today', 'daily', 'tries', 'saved']) store.set(k, null); store.set('streak', { last: d - 1, count: 12 }); globalThis.app.home(); }, today);
      await p.click('.tiles button:has-text("Upgrades")'); await look('upgrades'); await p.click('.page .btn:has-text("Back")'); await p.click('.tiles button:has-text("Looks")'); await look('looks'); await p.click('.page .btn:has-text("Done")'); if (await p.$('.tiles button:has-text("Flock")')) { await p.click('.tiles button:has-text("Flock")'); await p.click('.flock button:nth-child(12)'); await look('album'); await p.click('.page .btn:has-text("Done")'); } await p.click('.small button:has-text("Privacy")'); await look('privacy'); await p.click('.page .btn:has-text("Done")');
      await p.evaluate(() => { globalThis.app.play('main', null, true); globalThis.app.k.stage('The queen', 'Fill the box before she fills it', true); }); await look('boosts'); for (const [mode, name] of [['main', 'pause'], ['daily', 'pause of today']]) { await p.evaluate((m) => { globalThis.app.home(); globalThis.app.play(m, null, true); globalThis.app.k.add(12345); }, mode); await p.click('.halt'); await look(name); const over = await p.evaluate(() => { const [x, y] = ['.back', '.mute'].map((q) => document.querySelector(q).getBoundingClientRect()); return x.right > y.left && y.right > x.left; }); if (over) bad.add(`${name}: the arrow and the speaker lie on each other`); } await p.evaluate(() => { globalThis.app.home(); globalThis.app.play('main', null, true); globalThis.app.k.setScore(12346); globalThis.app.k.over({ cause: 'You let go swinging back', note: '6. Clock tower' }); }); await wait(1500); await look('result'); await p.screenshot({ path: `shots/fit/${id}-${name.replace(' ', '-')}.png` });
    }
    return [...bad].join('; ');
  },
};
const only = process.argv[3];
for (const id of ids) { const p = await open(id); if (await p.evaluate(() => !!(globalThis.app.g.save && globalThis.app.g.load))) keeping.add(id); await p.close(); } // which games can keep a round: they say so themselves
await Promise.all(ids.map(async (id) => {
  const jobs = Object.entries(tests).filter(([name]) => !only || name.includes(only));
  await Promise.all([0, 1, 2, 3].map(async (w) => { for (let i = w; i < jobs.length; i += 4) { const [name, run] = jobs[i], bad = await run(id).catch((e) => e.message.split('\n')[0]); if (bad) problems.push(`${id}: ${name}: ${bad}`); } }));
}));
await browser.close();
console.log(problems.length ? problems.sort().join('\n') : `${Object.keys(tests).length} awkward moments: nothing lost, stuck or cut off`);
process.exit(problems.length ? 1 : 0);
