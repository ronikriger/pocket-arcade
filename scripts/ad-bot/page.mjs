// The half of the ad bot that lives in the game: plays, loses, takes ads, and checks what the game does afterwards. AdBot.swift closes the ads.
// On an iPhone it starts as somebody new, on an iPad as somebody who has played nine rounds. It takes two offers, then none until an ad came
// between two rounds: every ad brings two minutes of peace, so with all offers taken that one would never come. What it finds goes into the log.
export const bot = (pilots, id) => {
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms)), read = (key, or) => { try { return JSON.parse(localStorage.getItem(key)) ?? or; } catch { return or; } };
  const sum = { rounds: 0, between: 0, kept: 0, doubled: 0, unfinished: 0, wrong: 0 }, say = (line) => console.log(`bot: ${line}`), wrong = (line) => { sum.wrong++; say(`WRONG: ${line}`); };
  const stars = read(`${id}.best.main`, 0) === 1; // STARS=1: Apple's question for stars comes 1.5 seconds after the first round
  let offers = 2;
  addEventListener('error', (e) => wrong(`an error, ${e.message}`));
  addEventListener('unhandledrejection', (e) => wrong(`an error, ${e.reason?.message ?? e.reason}`));
  if (!localStorage.getItem('bot')) { localStorage.setItem('bot', '1'); if (innerHeight < 700 || innerHeight > 1000) { offers = 0; localStorage.setItem(`${id}.games`, '9'); } }
  const start = async () => {
    while (!globalThis.app?.k) await sleep(200);
    const a = globalThis.app, root = document.querySelector('.pa'), c = root.querySelector('canvas');
    const f = (type, x, y) => { const r = c.getBoundingClientRect(), s = r.width / 390; c.dispatchEvent(new PointerEvent(type, { pointerId: 1, isPrimary: true, pointerType: 'touch', bubbles: true, clientX: r.left + Math.max(2, Math.min(388, x)) * s, clientY: r.top + Math.max(2, Math.min(r.height - 2, y * s)) })); };
    const play = pilots(a, f, sleep)[id], sign = document.body.appendChild(document.createElement('div')); // the sign tells the finger outside that no ad is in the way
    sign.style.cssText = 'position:fixed;left:4px;bottom:3px;z-index:99;padding:1px 4px;font:10px monospace;color:#000;background:#fffc;pointer-events:none';
    sign.setAttribute('role', 'img'); sign.setAttribute('aria-label', 'bot in front');
    let seen = '', at = 0, until = 0, turn = 0;
    globalThis.Capacitor?.Plugins?.Ads?.addListener('shown', (e) => { seen = e.kind; at = Date.now(); say(`${e.kind} ad on the screen`); if (a.state === 'play') wrong('an ad in the middle of a round'); });
    let under = false; // only for the log: Apple's question and the ads, as the game sees them
    setInterval(async () => { const on = !!(await globalThis.Capacitor?.Plugins?.GameCenter?.covered().catch(() => null))?.covered; if (on !== under) say(on ? 'something lies over the game' : 'nothing lies over the game any more'); under = on; }, 400);
    const button = (words) => [...root.querySelectorAll('.over:not([hidden]) button')].find((b) => words.test(b.textContent) && !b.disabled);
    const press = async (b) => { seen = ''; b.click(); await sleep(400); while (root.classList.contains('busy')) await sleep(200); const toast = root.querySelector('.toast')?.textContent ?? ''; await sleep(500); return { ad: seen, took: seen ? Math.round((Date.now() - at) / 1000) : 0, toast }; };
    const after = async () => {
      if (stars && !read('asked', false)) { for (let i = 0; i < 120 && !read('asked', false); i++) await sleep(50); await sleep(50 + Math.random() * 400); } // right after the game asked: Apple's question is still on its way. The game asks up to 3 s after the end: a bot that left after 3 s was often never asked
      else await sleep(1200 + Math.random() * 2400);
      if (a.state !== 'over') return;
      const score = a.k.score, coins = read(`${id}.coins`, 0), double = button(/^Double \(ad\)/), keep = button(/^Keep going \(ad\)/);
      if (keep && offers && turn++ % 2 === 0) {
        offers--;
        const r = await press(keep);
        if (!r.ad) wrong(`"Keep going" brought no ad (${r.toast})`);
        else if (/finish/.test(r.toast)) { sum.unfinished++; say('closed too early, so no second chance: right'); if (a.state !== 'over') wrong('a second chance without a finished ad'); }
        else if (['play', 'choose'].includes(a.state) && a.k.score >= score) { sum.kept++; until = Date.now() + 15000; say(`watched to the end (${r.took} s), plays on with ${score} points: right`); return; }
        else wrong(`watched to the end, but no second chance: ${a.state}, ${a.k.score} instead of ${score} points, ${r.toast}`);
        await sleep(2200);
      } else if (double && offers) {
        offers--;
        const r = await press(double), now = read(`${id}.coins`, 0);
        if (!r.ad) wrong(`"Double" brought no ad (${r.toast})`);
        else if (/finish/.test(r.toast)) { sum.unfinished++; say('closed too early, so no coins: right'); if (now !== coins) wrong('coins without a finished ad'); }
        else if (now > coins) { sum.doubled++; say(`watched to the end (${r.took} s), ${now - coins} more coins: right`); }
        else wrong(`watched to the end, but no coins (${r.toast})`);
        await sleep(2200);
      }
      const b = read('ads', {}) || {}, games = read(`${id}.games`, 0), since = Math.round((Date.now() - (b.at || 0)) / 1000), last = b.took || 0, due = games > 4 && b.games >= 3 && since >= Math.max(120, 4 * last) && b.played >= Math.max(90, 3 * last), again = button(/^(Again|Play)/);
      if (!again) return wrong('no button for the next round');
      const r = await press(again);
      if (r.ad === 'interstitial') { sum.between++; offers = 2; say(`ad between rounds, ${r.took} s, after ${games} rounds, ${b.games} of them and ${Math.round(b.played)} s of play since the last ad`); if (!due) wrong(`it came too early (${since} s since the last ad)`); }
      else if (due) say('an ad was due, but none came: none was ready, or Apple had just asked for stars');
      for (let i = 0; i < 30 && a.state === 'over'; i++) await sleep(100);
      if (a.state === 'over') wrong('the next round did not start');
      until = 0;
    };
    say(`starts with ${read(`${id}.games`, 0)} rounds played, on ${innerWidth} x ${innerHeight}`);
    for (;;) {
      if (a.state === 'home') { await sleep(1500); [...root.querySelectorAll('.home .btn')].find((b) => /^(Continue|Play|New game)/.test(b.textContent))?.click(); await sleep(400); until = 0; }
      else if (a.state === 'choose') { await sleep(900); root.querySelector('.picks button')?.click(); await sleep(100); }
      else if (a.state === 'play') {
        if (!until) { sum.rounds++; until = Date.now() + 18000 + Math.random() * 16000; }
        if (Date.now() < until) await play(); else a.k.over({ cause: 'The bot stops here', canRevive: true });
      } else if (a.state === 'paused') { await sleep(1500); if (a.state === 'paused') root.querySelector('.paused .btn')?.click(); await sleep(300); } // something of Apple's was in the way
      else if (a.state === 'over') { await after(); say(`so far ${JSON.stringify(sum)}`); } else await sleep(200);
      sign.textContent = `bot: ${sum.rounds} rounds, ads ${sum.between}+${sum.kept}+${sum.doubled}, wrong ${sum.wrong}`;
    }
  };
  addEventListener('load', start);
};
