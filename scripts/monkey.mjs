// Random fingers on every game, at every stage, for errors nobody thought of: node scripts/monkey.mjs [game] [seconds]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright');
const all = Object.keys(JSON.parse(readFileSync('apps.json', 'utf8')).games), ids = all.includes(process.argv[2]) ? [process.argv[2]] : all, seconds = +(process.argv[3] || 30);
const browser = await chromium.launch(), problems = new Set(), seen = {};
await Promise.all(ids.map(async (id) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, hasTouch: true });
  page.setDefaultTimeout(5000);
  let doing = 'start';
  page.on('pageerror', (e) => problems.add(`${id}: ${e.message} (${doing}) ${e.stack?.split('\n')[1] || ''}`));
  page.on('console', (m) => m.type() === 'error' && problems.add(`${id}: ${m.text()} (${doing})`));
  const url = pathToFileURL(`dist/${id}/index.html`).href;
  await page.goto(url);
  // Saves from a broken or older version: the game has to open and play anyway.
  for (const bad of ['null', '{', '[]', '"x"', '-5', '{"xp":null,"level":"a","active":[99,1]}', '{"game":{"b":null}}', '1e999']) {
    doing = `saved data ${bad}`;
    await page.evaluate(([g, v]) => { for (const k of ['progress', 'streak', 'saved', 'coins', 'upgrades', 'look', 'daily', 'today', 'games', 'best.main', 'album', 'met', 'seenFlock', 'deepest', 'tries']) localStorage.setItem(`${g}.${k}`, v); localStorage.setItem('ads', v); }, [id, bad]);
    await page.reload(); await page.waitForTimeout(120);
    const ok = await page.evaluate(() => { const a = globalThis.app; if (!a || a.state !== 'home') return 'does not open'; a.play('main'); a.k.add(10); a.k.over({}); return a.state === 'over' ? '' : `state ${a.state}`; }).catch((e) => e.message.split('\n')[0]);
    await page.waitForTimeout(1000);
    const shown = await page.evaluate(() => !!document.querySelector('.over .big') && !/NaN|undefined|null/.test(document.querySelector('.pa').innerText)).catch(() => false);
    if (ok || !shown) problems.add(`${id}: with saved data ${bad}: ${ok || 'no proper result screen'}`);
  }
  await page.evaluate(() => localStorage.clear()); await page.reload();
  // The monkey runs inside the page, one step per frame.
  await page.waitForTimeout(300); doing = 'monkey';
  const r = await page.evaluate(async (seconds) => {
    const a = globalThis.app, states = {}, bad = new Set(), canvas = document.querySelector('canvas'), R = Math.random, until = performance.now() + seconds * 1000;
    const fire = (type, x, y) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, bubbles: true }));
    let down = false, x = 200, y = 400, vx = 0, vy = 0, steps = 0, last = '', since = performance.now(), top = 0;
    while (performance.now() < until) {
      await new Promise(requestAnimationFrame);
      steps++; states[a.state] = (states[a.state] || 0) + 1;
      if (a.state !== last) { last = a.state; since = performance.now(); }
      if (a.state === 'play') {
        if (R() < 0.006 && (a.k.mode === 'main' || a.k.look.name !== 'Cutting mat')) { const n = 1 + Math.floor(R() * 40); top = Math.max(top, n); if (down) { fire('pointerup', x, y); down = false; } a.g.jump(n); }
        if (!down && R() < 0.2) { x = R() * 390; y = 130 + R() * 620; vx = (R() - 0.5) * 40; vy = (R() - 0.5) * 40; fire('pointerdown', x, y); down = true; }
        else if (down) { vx += (R() - 0.5) * 22; vy += (R() - 0.5) * 22; x += vx; y += vy; if (R() < 0.3) { vx *= 0.5; vy *= 0.5; } fire('pointermove', x, y); if (R() < 0.05) { fire(R() < 0.1 ? 'pointercancel' : 'pointerup', x, y); down = false; } }
        if (R() < 0.001) document.querySelector('.back').click();
        if (R() < 0.002) { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; }
      } else if (R() < 0.12) { const b = [...document.querySelectorAll('button,.paused')].filter((e) => e.offsetParent && !e.disabled); if (b.length) b[Math.floor(R() * b.length)].click(); if (down) { fire('pointerup', x, y); down = false; } }
      if (!Number.isFinite(a.k.score) || a.k.score < 0 || a.k.score % 1) bad.add(`score ${a.k.score}`);
      if (steps % 20 === 0) { const t = document.querySelector('.pa').innerText; if (/NaN|undefined|Infinity|null/.test(t)) bad.add(`text: ${t.match(/.{0,30}(NaN|undefined|Infinity|null).{0,20}/)[0]}`); }
      if (steps % 20 === 0) { const i = a.g.info || {}, list = [...(a.g.balls || []), ...(i.herd || []), ...(i.bubbles || []), ...(i.bugs || []), ...(a.g.me ? [a.g.me] : [])]; if (list.some((o) => !Number.isFinite(o.x) || !Number.isFinite(o.y))) bad.add('something has no place on the screen'); }
      if (performance.now() - since > 20000 && a.state !== 'play') { bad.add(`stuck in ${a.state}`); break; }
    }
    return { states, bad: [...bad], steps, top, level: JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith('.progress')) || '') || '{}').level };
  }, seconds).catch((e) => ({ bad: [e.message.split('\n')[0]] }));
  r.bad.forEach((b) => problems.add(`${id}: ${b}`));
  seen[id] = `${r.steps} frames, ${JSON.stringify(r.states)}, up to stage ${r.top}`;
}));
await browser.close();
for (const id of ids) console.log(id.padEnd(11), seen[id]);
console.log(problems.size ? [...problems].join('\n') : 'nothing broke');
process.exit(problems.size ? 1 : 0);
