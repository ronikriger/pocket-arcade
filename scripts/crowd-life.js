// The days of one pretend person with a finished game. Runs inside the browser, started by crowd.mjs, which says what it is good for.
// The game is the real one, exactly as built. Ours are only: the clock (it runs as fast as the computer can), the screen (nothing is painted), and the phone around it.
export default function world(ID, BOT, HTML, LEVEL, FONT) {
  globalThis.cut = { reach: (n, [a, b]) => Math.abs((b[0] - a[0]) * (a[1] - n[1]) - (a[0] - n[0]) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]) }; // the bot of Clean Cut measures with it
  const RealDate = Date, body = document.body, bot = Object.values((0, eval)(`({ async ${BOT} })`))[0];
  const dice = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // Width, height, space at the top and at the bottom, how common. The last four: an iPad, where the game gets a window of its own.
  const letters = Uint8Array.from(atob(FONT.data), (c) => c.charCodeAt(0)).buffer;
  const PHONES = [[375, 667, 20, 0, 8], [375, 812, 50, 34, 8], [390, 844, 47, 34, 20], [393, 852, 59, 34, 20], [402, 874, 62, 34, 22], [430, 932, 59, 34, 8], [440, 956, 62, 34, 9], [320, 568, 20, 0, 2], [400, 1180, 24, 20, 1, 1], [600, 800, 24, 20, 1, 1], [375, 667, 24, 0, 1, 1]];

  function person(r) {
    const bell = () => (r() + r() + r() + r() + r() + r() - 3) / 0.7071, sum = PHONES.reduce((s, p) => s + p[4], 0);
    let at = r() * sum; const [w, h, top, bottom, , pad] = PHONES.find((p) => (at -= p[4]) <= 0) || PHONES[4];
    const fan = r() < 0.004, first = Math.min(0.85, Math.max(0, 0.22 + 0.16 * bell())), limit = Math.min(1, first + Math.max(0.08, 0.35 + 0.15 * bell())), learns = Math.max(2, 9 + 4 * bell()), t = r(), net = r();
    const often = (p) => (r() < p ? 0.15 + r() * 0.75 : 0); // whether somebody does this at all, and then how often
    return {
      w, h, top, bottom, pad: !!pad, fps: [60, 60, 60, 60, 60, 60, 60, 120, 120, 30][Math.floor(r() * 10)], shaky: r() < 0.04, calm: r() < 0.03,
      who: t < 0.02 ? 'toddler' : t < 0.76 ? 'ordinary' : t < 0.92 ? 'good' : 'expert',
      skill: (n) => { const s = limit - (limit - first) * Math.exp(-n / learns); return t < 0.76 ? s - LEVEL : t < 0.92 ? s - LEVEL * 0.45 : ID === 'gumpanic' ? s - 1.2 : Math.min(1, s + 0.25); }, // nobody dodges wasps like a machine
      slow: Math.max(0.7, 1.25 + 0.3 * bell()), fan, days: fan ? 20 : 1 + Math.floor(-Math.log(1 - r() * 0.97) * 0.7), daily: fan ? 9 : 2 + Math.floor(-Math.log(1 - r() * 0.97) * 2.1),
      reads: 300 + r() * 4500, early: often(0.3), today: often(0.45), keep: often(0.5), double: often(0.5), buys: 0.3 + r() * 0.7, looks: often(0.5), nosy: often(0.4), again: 0.4 + r() * 0.55, mute: r() < 0.25, remind: r() < 0.15, shares: often(0.1),
      quit: r() < 0.35 ? r() * 0.18 : 0, call: r() < 0.5 ? r() * 0.2 : 0.01, away: r() < 0.5 ? r() * 0.2 : 0.01, kill: r() < 0.25 ? r() * 0.2 : 0, two: r() < 0.3 ? r() * 0.3 : 0, wiped: r() < 0.03, pause: r() < 0.6 ? r() * 0.5 : 0.02,
      offline: net < 0.05, nofill: net >= 0.05 && net < 0.13, europe: r() < 0.12, signedIn: r() < 0.7,
    };
  }

  // What can be drawn on without a screen. What a real screen refuses, this one refuses, too.
  function paper(ph) {
    const none = () => {}, fine = (...n) => { for (const v of n) if (!(Math.abs(v) < 1e7)) { ph.bad('drawing', `a place that is no number while ${ph.app?.state || 'starting'}`); return; } };
    const round = (r) => { if (r < 0) throw new Error(`The radius provided (${r}) is negative`); }, grad = () => ({ addColorStop(p) { if (!(p >= 0 && p <= 1)) throw new Error(`colour stop at ${p}`); } });
    const c = { measureText: (t) => ({ width: String(t).length * 11 }), arc: (x, y, r) => { fine(x, y, r); round(r); }, ellipse: (x, y, a, b) => { fine(x, y, a, b); round(a); round(b); }, moveTo: fine, lineTo: fine, fillRect: fine, fillText: (t, x, y) => { fine(x, y); if (/NaN|undefined|null|Infinity/.test(t)) ph.bad('text', `on the field: ${t}`); }, strokeText: none, createLinearGradient: grad, createRadialGradient: (a, b, r, x, y, q) => { fine(a, b, r, x, y, q); round(r); round(q); return grad(); } };
    for (const n of 'save restore translate rotate scale beginPath closePath fill stroke clip clearRect strokeRect quadraticCurveTo bezierCurveTo drawImage setTransform setLineDash roundRect rect'.split(' ')) c[n] = none;
    return c;
  }

  async function launch(P, r, disk, prefs, wall, note, aloud) {
    const f = document.createElement('iframe'); f.style.cssText = `position:absolute;left:0;top:0;border:0;width:${P.w}px;height:${P.h}px`; body.append(f);
    const win = f.contentWindow, doc = f.contentDocument, ph = { f, win, doc, now: 0, wall, timers: [], frames: [], next: 0, id: 1, hidden: false, listeners: {}, ad: null, stage: [], since: 0, played: 0, bad: note, over: 0 };
    const gap = () => (P.shaky ? 8 + r() * 42 : 1000 / P.fps);
    win.setTimeout = (fn, ms = 0, ...args) => { const id = ph.id++; ph.timers.push({ id, at: ph.now + Math.max(0, +ms || 0), fn, args }); return id; };
    win.setInterval = (fn, ms = 0, ...args) => { const id = ph.id++; ph.timers.push({ id, at: ph.now + ms, fn, args, every: Math.max(1, ms) }); return id; };
    win.clearTimeout = win.clearInterval = (id) => { const i = ph.timers.findIndex((t) => t.id === id); if (i >= 0) ph.timers.splice(i, 1); };
    win.requestAnimationFrame = (fn) => { const id = ph.id++; ph.frames.push({ id, fn }); return id; };
    win.cancelAnimationFrame = (id) => { ph.frames = ph.frames.filter((x) => x.id !== id); };
    win.Math.random = dice(Math.floor(r() * 4294967296)); // the game's own luck, too: the same person always has the same days
    Object.defineProperty(win.performance, 'now', { value: () => ph.now, configurable: true });
    win.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(ph.wall + ph.now); } static now() { return ph.wall + ph.now; } };
    const face = new win.FontFace(FONT.name, letters.slice(0)); await face.load(); doc.fonts.add(face); // the real letters, or buttons would be wider or narrower than for people
    win.FontFace = class { load() { return Promise.resolve(this); } }; Object.defineProperty(doc, 'fonts', { value: { add() {} }, configurable: true });
    win.ResizeObserver = win.AudioContext = win.webkitAudioContext = undefined; win.console.log = () => {}; win.console.error = (...a) => note('error', a.join(' ')); win.open = () => null;
    win.matchMedia = (q) => ({ matches: q.includes('reduced-motion') && P.calm });
    Object.defineProperty(win, 'localStorage', { value: { getItem: (k) => (disk.has(k) ? disk.get(k) : null), setItem: (k, v) => { disk.set(k, String(v)); }, removeItem: (k) => { disk.delete(k); } }, configurable: true });
    Object.defineProperty(doc, 'hidden', { get: () => ph.hidden, configurable: true });
    const sheet = paper(ph); win.HTMLCanvasElement.prototype.getContext = function () { return (this.pen ||= Object.assign(Object.create(sheet), { canvas: this })); };

    // The phone around the game, after scripts/phone.mjs: ads that are watched, closed early, broken or never say that they are over; Game Center; reminders.
    const later = (ms, v) => new Promise((done) => win.setTimeout(() => done(v), ms)), never = () => new Promise(() => {}), tell = (name, data = {}) => (ph.listeners[name] || []).slice().forEach((l) => l.cb(data));
    const cover = (name) => { const d = doc.createElement('div'); d.className = `fake-${name}`; d.style.cssText = 'position:fixed;inset:0;z-index:999;background:#000'; doc.body.append(d); return d; };
    ph.tell = tell; ph.log = { ads: [], reviews: 0, scores: [], shares: 0, forms: 0 };
    async function advert({ kind }) {
      const how = r(); if (how < 0.03) throw new Error('failed');
      await later(100 + r() * 900); const d = cover('ad'); ph.ad = kind; const lasts = r() < 0.25 ? 45000 + r() * 75000 : 5000 + r() * 30000; // some of the real ones run for two minutes
      ph.log.ads.push({ kind, during: ph.app.state, at: ph.wall + ph.now, wanted: ph.wants, lasts }); tell('shown', { kind }); await later(lasts);
      const full = how > 0.1; ph.earned = kind === 'rewarded' && full; d.remove(); ph.ad = null; if (how > 0.98) { ph.silent = true; ph.earned = false; return never(); } return { earned: ph.earned };
    }
    const get = (ms) => (P.offline ? later(9000).then(() => { throw new Error('offline'); }) : P.nofill && r() < 0.85 ? later(ms).then(() => { throw new Error('no fill'); }) : later(ms, {}));
    const calls = {
      Ads: {
        region: () => later(20 + r() * 300, { country: P.europe ? 'GB' : 'US', zone: P.europe ? 'Europe/London' : 'America/New_York' }), choose: async () => {},
        start: ({ personal }) => { if (P.europe && typeof personal !== 'boolean') note('consent', 'the ads start in Europe without an answer'); return P.offline ? never() : later(30 + r() * 1900); },
        load: ({ kind }) => get(300 + r() * (kind === 'rewarded' ? 5000 : 4000)), show: advert,
      },
      GameCenter: { signIn: () => later(200 + r() * 2500, { signedIn: P.signedIn }), covered: async () => ({ covered: !!doc.querySelector('[class^=fake-]') }), playing: async () => {}, device: async () => ({ pad: P.pad }), submit: async (o) => { ph.log.scores.push(o); if (!Number.isInteger(o.score) || o.score < 0) note('score', `sent ${o.score} to Game Center`); }, show: async () => {}, askForReview: async () => { ph.log.reviews++; if (ph.app.state !== 'over') note('review', `asked for stars during ${ph.app.state}`); } },
      Preferences: { keys: () => later(5, { keys: Object.keys(prefs) }), get: async ({ key }) => ({ value: prefs[key] ?? null }), set: async ({ key, value }) => { prefs[key] = value; } },
      Haptics: { impact: async () => {}, notification: async () => {} }, Share: { share: async () => { ph.log.shares++; if (r() < 0.5) throw new Error('Share canceled'); return {}; } },
      LocalNotifications: { cancel: async () => {}, checkPermissions: async () => ({ display: P.told || 'prompt' }), requestPermissions: async () => ({ display: (P.told ||= r() < 0.7 ? 'granted' : 'denied') }), schedule: async () => ({}), getPending: async () => ({ notifications: [1, 2, 3, 4, 5, 6, 7].map((id) => ({ id })) }) },
    };
    let n = 0; win.webkit = { messageHandlers: { bridge: { postMessage() {} } } }; win.PA_ADS = { key: 'k', interstitial: 'i', rewarded: 'r', test: false }; win.PA_STORE = '1';
    win.Capacitor = {
      PluginHeaders: Object.entries(calls).map(([name, all]) => ({ name, methods: [...Object.keys(all).map((m) => ({ name: m, rtype: 'promise' })), { name: 'addListener', rtype: 'callback' }, { name: 'removeListener', rtype: 'callback' }] })),
      nativePromise: (plugin, method, options) => Promise.resolve().then(() => calls[plugin][method](options)),
      nativeCallback: async (plugin, method, options, cb) => { if (method === 'addListener') { const id = `cb${++n}`; (ph.listeners[options.eventName] ||= []).push({ id, cb }); return id; } if (method === 'removeListener') for (const e of Object.keys(ph.listeners)) ph.listeners[e] = ph.listeners[e].filter((l) => l.id !== options.callbackId); },
    };
    doc.open(); win.addEventListener('error', (e) => note('error', `${e.message} (${e.error?.stack?.split('\n')[1]?.trim().slice(0, 90) || ''})`)); win.addEventListener('unhandledrejection', (e) => note('error', `promise: ${e.reason?.message || e.reason}`));
    doc.write(HTML.replaceAll('env(safe-area-inset-top,0px)', `${P.top}px`).replaceAll('env(safe-area-inset-bottom,0px)', `${P.bottom}px`)); doc.close();

    // Time goes by: timers and pictures come in their order, and promises get their turn in between.
    ph.pass = async (ms) => {
      const until = ph.now + ms;
      for (;;) {
        let t = null; for (const x of ph.timers) if (x.at <= until && (!t || x.at < t.at || (x.at === t.at && x.id < t.id))) t = x;
        const pic = ph.hidden ? Infinity : ph.next;
        if (t && t.at <= pic) { ph.now = Math.max(ph.now, t.at); if (t.every) t.at += t.every; else ph.timers.splice(ph.timers.indexOf(t), 1); try { t.fn(...t.args); } catch (e) { note('error', `timer: ${e.message} ${e.stack?.split('\n')[1]?.trim().slice(0, 90)}`); } await 0; await 0; await 0; continue; }
        if (pic > until) break;
        ph.now = Math.max(ph.now, pic); ph.next = ph.now + gap(); const list = ph.frames; ph.frames = [];
        for (const x of list) try { x.fn(ph.now); } catch (e) { note('error', `picture: ${e.message} ${e.stack?.split('\n')[1]?.trim().slice(0, 90)}`); }
        await 0;
      }
      ph.now = until; await 0; await 0;
    };
    ph.until = async (ok, most, each = 100) => { for (let t = 0; t < most; t += each) { if (ok()) return true; await ph.pass(each); } return !!ok(); };
    ph.hide = async (seconds) => { ph.hidden = true; doc.dispatchEvent(new win.Event('visibilitychange')); await 0; await 0; ph.wall += seconds * 1000; }; // the phone puts the app to sleep: no time goes by in there
    ph.back = async () => { ph.hidden = false; ph.next = ph.now; doc.dispatchEvent(new win.Event('visibilitychange')); await ph.pass(200 + r() * 1500); };
    ph.close = () => { f.remove(); ph.dead = true; };

    // The question about ads in Europe. Whoever sees it reads it and answers, some a little too quickly.
    const question = () => { const h = doc.querySelector('.page h1'); return !!h && h.textContent.startsWith('Ads keep') && ph.seen(h); };
    ph.question = question; ph.answer = async () => {
      if (ph.answering || ph.dead || !question()) return;
      ph.answering = true; ph.log.forms++; if (ph.app && !['home', 'over'].includes(ph.app.state)) note('consent', `asked about ads during ${ph.app.state}`);
      await ph.pass(900 + r() * 5000); await ph.tap(ph.buttons('.page')[r() < 0.6 ? 0 : 1]); await ph.pass(200);
      if (question()) note('consent', 'the question about ads stays after an answer'); if (ph.log.forms > 1) note('consent', 'asked about ads twice'); ph.answering = false;
    };

    // A finger. On the field it goes straight to the game, on a button it has to hit what is really there.
    const poke = (el, type, x, y, id = 1) => el.dispatchEvent(new win.PointerEvent(type, { pointerId: id, isPrimary: id === 1, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true }));
    ph.touch = (type, x, y, id) => { const q = ph.rect, s = q.width / 390; poke(ph.field, type, q.left + x * s, q.top + y * s, id); };
    ph.seen = (el) => !!el && !el.closest('[hidden]') && el.offsetParent !== null;
    ph.buttons = (where = '.pa') => [...doc.querySelectorAll(`${where} button`)].filter(ph.seen);
    ph.find = (words, where) => ph.buttons(where).find((b) => b.textContent.includes(words));
    ph.tap = async (el, must = true, again = false) => {
      if (!ph.answering && question()) await ph.answer(); const forms = ph.log.forms;
      if (must && doc.querySelector('[class^=fake-]')) { await ph.until(() => !doc.querySelector('[class^=fake-]'), 45000, 200); await ph.pass(300); if (!ph.seen(el)) return false; } // a form or an ad lies over it
      if (!ph.seen(el)) { if (must) note('button', 'a button is gone before the finger is there'); return false; }
      { const q = el.getBoundingClientRect(), foot = el.closest('.page') && !el.closest('.foot') && doc.querySelector('.page .foot'), end = foot ? foot.getBoundingClientRect().top : f.clientHeight + 9; if (must && (q.top < -9 || q.bottom > end)) { if (foot && q.bottom > end) el.closest('.page').scrollTop += q.bottom - end + 2; else el.scrollIntoView({ block: 'nearest' }); ph.scrolled = (ph.scrolled || 0) + 1; if (aloud) { console.log(`SCROLL ${Math.round(q.bottom - f.clientHeight)} for "${el.textContent.slice(0, 20)}" in ${doc.querySelector('.panel:not([hidden])')?.className}`); await globalThis.shot?.(); } } } // a page that is longer than the screen
      const name = (el.textContent || el.className).slice(0, 26).replace(/\d+/g, '#'), q = el.getBoundingClientRect(), x = q.left + q.width * (0.25 + r() * 0.5), y = q.top + q.height * (0.25 + r() * 0.5), top = doc.elementFromPoint(x, y), hit = !!top && (top === el || el.contains(top));
      if (!hit && must) await globalThis.shot?.();
      if (!hit && must) note('button', `"${name}" can't be tapped, ${top ? `${top.className || top.tagName} is in the way` : `it is off the screen by ${Math.round(q.bottom - ph.f.clientHeight)}`} (${ph.f.clientWidth}x${ph.f.clientHeight})`);
      poke(top || doc.body, 'pointerdown', x, y); await ph.pass(30 + r() * 90); poke(doc.elementFromPoint(x, y) || doc.body, 'pointerup', x, y); await 0; await 0; await ph.pass(20);
      if (must && !again && ((doc.querySelector('[class^=fake-]') && !ph.ad) || (!ph.answering && question()) || ph.log.forms > forms)) return ph.tap(el, must, true); // something came up under the finger: once more
      return hit;
    };
    if (!(await ph.until(() => win.app, 4000, 20))) { note('start', 'the game does not start'); ph.close(); return ph; }
    ph.app = win.app; ph.field = doc.querySelector('.stage canvas'); ph.measure = () => { ph.rect = ph.field.getBoundingClientRect(); }; ph.measure();
    const stage = ph.app.k.stage; ph.app.k.stage = (...a) => { ph.stage.push(`${a[0]}|${a[1] || ''}`); ph.since = ph.played; return stage(...a); };
    const draw = ph.app.g.draw.bind(ph.app.g); let pics = 0; ph.app.g.draw = (c) => { if (pics++ % 6 === 0) draw(c); }; // every sixth picture is enough to find what can't be drawn
    ph.saved = (key, or = null) => { const v = disk.get(`${ID}.${key}`); return v === undefined ? or : JSON.parse(v); };
    ph.words = () => { const t = doc.querySelector('.pa').textContent, m = t.match(/.{0,24}(NaN|undefined|Infinity|\bnull\b|\[object).{0,24}/); if (m) note('text', m[0]); };
    return ph;
  }

  // What must never happen while somebody plays. Looked at twice a second.
  const RULES = {
    dangle(ph) {
      const s = ph.app.g.spider; if (![s.x, s.y, s.vx, s.vy].every(Number.isFinite)) return 'the spider has no place'; if (s.y < -900) return `the spider flew ${Math.round(-s.y)} above the screen`;
      const l = ph.app.g.lamps; if (l.some((q) => !Number.isFinite(q.x + q.y) || !(q.life > 0.2))) return 'a lantern has no place or no light'; for (let i = 1; i < l.length; i++) if (l[i].x0 - l[i - 1].x0 > 420) return `${Math.round(l[i].x0 - l[i - 1].x0)} between two lanterns`;
    },
    gumpanic(ph) {
      const i = ph.app.g.info; if (![i.fill, i.air, i.lives, i.lv].every(Number.isFinite) || i.air < 0 || i.lives < 0) return `numbers: ${i.fill} ${i.air} ${i.lives}`;
      for (const b of i.bubbles) { if (!Number.isFinite(b.x + b.y + b.r)) return 'a bubble has no place'; if (i.st === 'play' && i.wall(b.x, b.y) < b.r - 5) return `a bubble sticks ${Math.round(b.r - i.wall(b.x, b.y))} out of the box`; }
      for (const w of [...i.bugs, ...i.spikes]) { if (!Number.isFinite(w.x + w.y)) return 'a wasp or tack has no place'; if (i.wall(w.x, w.y) < -12) return `a wasp or tack is ${Math.round(-i.wall(w.x, w.y))} outside the box`; }
      if (i.st === 'play' && !i.grow && i.air > 0 && i.bubbles.length) { // is there still a spot where a finger could blow another one?
        let room = false; for (let y = i.box.y + 7; !room && y < i.box.y + i.box.h - 6; y += 7) for (let x = i.box.x + 7; x < i.box.x + i.box.w - 6; x += 7) if (i.wall(x, y) >= 7 && i.bubbles.every((b) => Math.hypot(b.x - x, b.y - y) >= b.r + 6)) { room = true; break; }
        ph.full = room ? 0 : (ph.full || 0) + 1; if (ph.full > 5) return `stuck: no room for another bubble, ${Math.round((100 * i.fill) / i.target)}% full, ${i.air} breaths left`;
      }
    },
    loopsheep(ph) {
      const i = ph.app.g.info, f = i.field; if (![i.left, i.full, i.got, i.hearts].every(Number.isFinite) || i.got < 0) return `numbers: ${i.left} ${i.got} ${i.hearts}`; if (i.left > i.full + 0.1) return 'more time than the day has';
      for (const o of i.herd) { if (!Number.isFinite(o.x + o.y)) return 'an animal has no place'; if (o.x < f.x0 - 75 || o.x > f.x1 + 75 || o.y < f.y0 - 75 || o.y > f.y1 + 75) return `a ${o.kind} walks ${Math.round(Math.max(f.x0 - o.x, o.x - f.x1, f.y0 - o.y, o.y - f.y1))} outside the meadow (at ${Math.round(o.x)} ${Math.round(o.y)} of ${Math.round(f.x0)}-${Math.round(f.x1)} ${Math.round(f.y0)}-${Math.round(f.y1)}${o.air ? ' in the air' : ''}${o.lift ? ' in the beam' : ''})`; }
      const here = i.herd.filter((o) => i.wanted(o) && o.x > f.x0 && o.x < f.x1 && o.y > f.y0 && o.y < f.y1).length; ph.nobody = i.st !== 'play' || i.d.gift || here >= (i.d.exact || 1) ? 0 : (ph.nobody || 0) + 1; if (ph.nobody > 16) return `nobody to catch for eight seconds (${i.d.rules.join('+') || 'plain day'})`;
    },
  };
  RULES.cuddlepile = (ph) => {
    const g = ph.app.g, i = g.info; if (![i.nightNo, i.got, i.calm, i.heat].every(Number.isFinite) || i.got < 0) return `numbers: ${i.nightNo} ${i.got} ${i.calm} ${i.heat}`;
    for (const b of g.balls) { if (!Number.isFinite(b.x + b.y)) return 'an animal has no place'; if (Math.hypot(b.x, b.y) > 900) return `an animal is ${Math.round(Math.hypot(b.x, b.y))} from the fire`; } if (g.balls.length > 150) return `${g.balls.length} animals`;
  };
  RULES.cleancut = (ph) => { const g = ph.app.g, p = g.polygon; if (!p?.length || p.some((q) => !Number.isFinite(q[0] + q[1]))) return 'the shape has no place'; if (g.nails.some((q) => !Number.isFinite(q[0] + q[1]))) return 'a nail has no place'; if (g.phase === 'aim' && p.every((q) => q[0] < 0 || q[0] > 390 || q[1] < 60 || q[1] > ph.app.k.H)) return 'the shape is off the screen'; };
  const SIGN = { cuddlepile: (g) => { const i = g.info; return `${i.nightNo} ${i.got} ${g.balls.length} ${i.heat.toFixed(2)} ${g.held}`; }, cleancut: (g) => `${g.number} ${g.phase} ${g.share}`, dangle: (g) => { const s = g.spider; return `${Math.round(s.x)}`; }, gumpanic: (g) => { const i = g.info; return `${i.lv} ${i.air} ${i.lives} ${i.bubbles.length} ${i.st} ${!!i.grow}`; }, loopsheep: (g) => { const i = g.info; return `${i.n} ${i.got} ${i.st} ${i.left.toFixed(1)}`; } };
  const FACTS = { dangle: (g) => ({}), cuddlepile: (g) => ({ n: g.info.nightNo }), cleancut: (g) => ({ n: g.number }), gumpanic: (g) => ({ lv: g.info.lv, lives: g.info.lives }), loopsheep: (g) => ({ n: g.info.n, day: g.info.d.rules.join('+'), hearts: g.info.hearts }) };

  async function live(seed, tell) {
    const r = dice(Math.imul(seed + 1, 2654435761) ^ 0x5bd1e995); for (let i = 0; i < 5; i++) r();
    const P = person(r), disk = new Map(), prefs = {}, out = { seed, who: P.who, fan: +P.fan, pad: +P.pad, phone: `${P.w}x${P.h}`, fps: P.shaky ? 0 : P.fps, rounds: [], bad: [], ads: [], today: {}, opened: 0, bought: 0, minutes: 0 };
    let ph = null, where = 'start', rounds = 0; const book = { sinceAd: 0, played: 0, at: -1e15, ever: 0, took: 0 };
    const note = (kind, text) => { if (out.bad.length < 25 && !out.bad.some((b) => b.kind === kind && b.text === text)) out.bad.push({ kind, text: String(text).slice(0, 230), where, round: rounds }); if (tell) console.log('BAD', kind, text, where); };
    const say = (...a) => { if (tell) console.log(`${Math.round((ph?.now || 0) / 100) / 10}s`, ...a); };
    // They begin in eleven different weeks, so that all ten weekends of Loop the Sheep (src/weekend.js) are lived through.
    let wall = new RealDate(2026, 11, 28 + (seed % 4) + 7 * (Math.floor(seed / 4) % 11), 7 + Math.floor(r() * 14), Math.floor(r() * 60)).getTime(), games = 0;

    const checkAds = (more = 0) => { // the promises: none in the first five rounds, one per three rounds and two minutes at most, never in the middle of a round
      for (const a of ph.log.ads.splice(0)) {
        out.ads.push(a.kind[0]);
        if (a.during === 'play') note('ads', `${a.kind} in the middle of a round`);
        if (a.kind === 'interstitial') { if (book.ever + more < 5) note('ads', `an ad after only ${book.ever + more} rounds`); if (book.sinceAd + more < 3) note('ads', `an ad after ${book.sinceAd + more} rounds since the last one`); if (a.at - book.at < Math.max(119000, 4 * book.took - 3000)) note('ads', `an ad ${Math.round((a.at - book.at) / 1000)} s after one of ${Math.round(book.took / 1000)} s`); book.sinceAd = book.took = 0; } else if (!a.wanted) note('ads', 'a rewarded ad nobody asked for');
        book.at = a.at + a.lasts; book.took = Math.max(book.took, a.lasts);
      }
    };
    const settle = async (ok, most = 150000) => { // waits through an ad. If it never says that it is over, people touch the screen
      for (let t = 0; t < most; t += 200) { if (ok()) return true; await ph.pass(200); if (ph.silent && r() < 0.15) { ph.silent = false; ph.doc.querySelector('.pa').dispatchEvent(new ph.win.PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', pointerId: 9 })); } }
      return !!ok();
    };

    async function boost() {
      const cards = ph.buttons('.choose .picks'); if (!cards.length) { note('stuck', 'a choice of boosts without any'); return false; }
      if (r() < 0.25) await ph.tap(cards[Math.floor(r() * cards.length)], false); // too soon: the finger was still playing
      await ph.pass(720 + r() * P.reads); if (ph.app.state !== 'choose') return true;
      ph.words(); const pick = cards[P.who === 'expert' ? 0 : Math.floor(r() * cards.length)]; await ph.tap(pick);
      if (ph.app.state === 'choose' && !(await ph.until(() => ph.app.state !== 'choose', 500))) { note('stuck', 'a boost that can\'t be picked'); return false; }
      ph.since = ph.played; return true;
    }
    // The pause: what people do there, and whether time really stands still. Says 'new' when the round has been started over.
    async function resume() {
      const app = ph.app, what = r(), s = app.k.score, sign = SIGN[ID](app.g); await ph.pass(340 + r() * P.reads); if (app.state !== 'paused') return '';
      ph.words(); if (app.k.score !== s || SIGN[ID](app.g) !== sign) note('pause', `time goes on in the pause: ${sign} > ${SIGN[ID](app.g)}`); if (ph.seen(ph.doc.querySelector('.halt'))) note('pause', 'two pause buttons');
      if (r() < 0.08) for (let i = 0; i < 2; i++) { await ph.tap(ph.doc.querySelector('.mute')); await ph.pass(200); }
      const sure = async (b, ready) => { if (s > 0) { await ph.tap(b); if (app.state !== 'paused') { note('pause', `one tap on "${b.textContent}" is enough`); return; } await ph.pass(300 + r() * 1200); } ready?.(); await ph.tap(b); };
      const over = ph.find('Start over', '.paused') || ph.find('Again', '.paused'), leave = ph.find('Home', '.paused'), end = ph.find('End round', '.paused');
      if (what < 0.08 && over) {
        const coins = ph.saved('coins', 0), mode = app.k.mode; out.restarts = (out.restarts || 0) + 1; await sure(over, () => { ph.stage = []; }); if (!running()) { note('stuck', `Start over leads to ${app.state}`); return ''; }
        if (app.k.score !== 0) note('score', `started over with ${app.k.score}`); if (s > 0) { book.ever++; book.sinceAd++; if (mode === 'main' && ph.saved('best.main', 0) < s) note('saves', `${s} points lost by starting over`); if (ph.saved('coins', 0) < coins + 3) note('coins', 'starting over pays nothing for the old round'); }
        ph.since = ph.played; return 'new';
      }
      if (what < 0.14 && (leave || end)) { await (leave ? ph.tap(leave) : sure(end)); if (!['home', 'over'].includes(app.state)) note('stuck', `out of the pause leads to ${app.state}`); return ''; }
      await ph.tap(ph.find('Continue', '.paused')); if (app.state === 'paused') note('stuck', 'the pause does not end'); out.pauses = (out.pauses || 0) + 1; ph.since = ph.played; ph.why = 'pause'; return '';
    }

    // Plays until the round is over, with whatever comes up in between.
    async function round(go) {
      const app = ph.app, plan = [], from = ph.played, score0 = go ? app.k.score : 0; let last = app.k.score, down = false, steps = 0, sign = '', still = 0, gone = false, x0 = 195, y0 = 400;
      const add = (p, what) => { if (r() < p) plan.push({ at: ph.played + 1.5 + r() * 45, what }); };
      add(P.quit, 'back'); add(P.call, 'call'); add(P.away, 'away'); add(P.kill, 'kill'); add(P.two, 'second finger'); add(P.two / 2, 'cancelled'); add(P.pause, 'pause'); if (P.pad) add(0.3, 'window'); plan.sort((a, b) => a.at - b.at);
      const ended = () => gone || !['play', 'choose', 'paused'].includes(app.state);
      const happen = async ({ what }) => {
        say('happens:', what); const was = app.k.score, before = app.state;
        if (what === 'call') { ph.tell('away'); await 0; if (before === 'play' && app.state === 'play') note('pause', 'a call does not pause the game'); }
        if (what === 'away' || what === 'kill') { await ph.hide(what === 'kill' ? 4000 : 3 + r() * 2000); if (before === 'play' && app.state === 'play') note('pause', 'leaving the app does not pause the game'); if (what === 'kill') { gone = true; ph.killed = { score: was, mode: app.k.mode }; return; } await ph.back(); }
        if (what === 'back') { await ph.tap(ph.doc.querySelector('.back'), false); return; }
        if (what === 'pause') {
          const h = ph.doc.querySelector('.halt'); if (app.state !== 'play') return; if (!ph.seen(h)) { note('pause', 'no pause button in the middle of a round'); return; }
          if (down && r() < 0.6) { ph.touch('pointerup', x0, y0); down = false; await ph.pass(40 + r() * 250); if (app.state !== 'play') return; } // most let go first
          await ph.tap(h, false); if (app.state === 'play') note('pause', 'the pause button does nothing'); if (down) { ph.touch('pointerup', x0, y0); down = false; }
        }
        if (what === 'second finger') { ph.touch('pointerdown', r() * 390, 200 + r() * 400, 2); await ph.pass(60); ph.touch('pointerup', r() * 390, 200 + r() * 400, 2); return; }
        if (what === 'cancelled') { if (down) { ph.touch('pointercancel', x0, y0); down = false; } return; }
        if (what === 'window') { ph.f.style.width = `${320 + Math.floor(r() * 500)}px`; ph.f.style.height = `${560 + Math.floor(r() * 620)}px`; ph.win.dispatchEvent(new ph.win.Event('resize')); await ph.pass(50); ph.measure(); ph.calmUntil = ph.played + 8; }
        if (app.state === 'paused' && app.k.score < was) note('score', `${was - app.k.score} points gone after a pause`); // more is fine: a pause lets go, and that can count
      };
      const step = async () => {
        if (app.state === 'play') { await ph.pass(1000 / 60); ph.played += 1 / 60; }
        if (plan.length && ph.played >= plan[0].at && !ended()) { down = down && ['second finger', 'pause'].includes(plan[0].what); await happen(plan.shift()); }
        for (let i = 0; i < 4 && !gone && (app.state === 'choose' || app.state === 'paused'); i++) { down = false; if (app.state === 'choose') { if (!(await boost())) { gone = true; ph.jam = true; } } else if ((await resume()) === 'new') { last = 0; sign = ''; still = 0; } }
        if (++steps % 30 || ended() || app.state !== 'play') return;
        const s = app.k.score; if (!Number.isInteger(s) || s < last) note('score', `from ${last} to ${s}`); last = s;
        const wrong = RULES[ID](ph); if (wrong && !(ph.played < ph.calmUntil && !wrong.startsWith('stuck'))) note(wrong.startsWith('stuck') ? 'stuck' : 'field', `${wrong} [${ph.stage.at(-1) || 'first stage'}]${P.pad ? ' (iPad)' : ''}`);
        const now = SIGN[ID](app.g); if (now === sign && ID === 'loopsheep' && still % 8 === 7) { const i = app.g.info, o = i.herd.find((x) => i.wanted(x) && x.x > 60 && x.x < 330); if (o) { const at = (n) => [Math.max(4, o.x + Math.cos(n / 2.6) * 36), Math.max(4, o.y + Math.sin(n / 2.6) * 36)]; ph.touch('pointerdown', ...at(0)); for (let n = 1; n < 18; n++) { ph.touch('pointermove', ...at(n)); await ph.pass(17); } ph.touch('pointerup', ...at(18)); } } // people draw, also when it's hopeless
        if (now === sign) { if (++still === 80) { note('stuck', `nothing changes for 40 seconds: ${now} [${ph.stage.at(-1) || 'first stage'}]`); } if (still > 160) gone = ph.jam = true; } else { still = 0; sign = now; }
      };
      let hand = null; const skill = P.skill(rounds), k = { get ended() { return ended(); }, get time() { return ph.played - from; }, rand: r, slow: ID === 'loopsheep' ? P.slow * (1 + 2.6 * Math.max(0, skill)) : P.slow, get H() { return app.k.H; }, boosts: { get iron() { return app.k.has('iron'); } } };
      const g = { get info() { return app.g.info; }, get me() { return app.g.me; }, target: () => app.g.target(), down: (x, y) => { if (!x && !y) { x = 195; y = 420; } hand = { a: r() * 6, b: r() * 6, n: 0, w: ID === 'loopsheep' ? (2 + r() * 7) * Math.max(0.4, 1 - skill * 0.6) : 0 }; x0 = x; y0 = y; down = true; ph.touch('pointerdown', x, y); }, // no hand is quite steady
        move: (x, y) => { hand.n++; x += Math.sin(hand.n / 6 + hand.a) * hand.w; y += Math.sin(hand.n / 4.3 + hand.b) * hand.w; x0 = x; y0 = y; if (down) ph.touch('pointermove', x, y); }, up: (x = x0, y = y0) => { if (!x && !y) { x = x0; y = y0; } if (down) ph.touch('pointerup', x, y); down = false; } };
      Object.defineProperties(g, Object.fromEntries(['balls', 'ready', 'held', 'phase', 'nails', 'number'].map((x) => [x, { get: () => app.g[x] }]))); g.aim = (a) => app.g.aim(a); // what the bots of the other two games look at, and how they touch the screen
      g.shoot = (a) => { const x = 195 + Math.cos(a) * 130, y = app.k.H * 0.53 + Math.sin(a) * 130; ph.touch('pointerdown', x, y); ph.touch('pointerup', x, y); }; g.cutAt = (a, b) => { ph.touch('pointerdown', ...a); ph.touch('pointermove', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); ph.touch('pointermove', ...b); ph.touch('pointerup', ...b); };
      const limit = 480 + r() * 400;
      if (P.who === 'toddler') { let x = 200, y = 400; while (!k.ended && k.time < 120) { if (!down && r() < 0.1) { x = r() * 390; y = 90 + r() * 700; g.down(x, y); } else if (down) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; if (r() < 0.5) g.move(x, y); if (r() < 0.06) g.up(x, y); } await step(); } } else await bot({ k, g, step }, skill, limit);
      if (down && !gone) { ph.touch('pointerup', x0, y0); await ph.pass(20); }
      if (!ended()) { say('leaves a round that does not end'); ph.long = true; await ph.tap(ph.doc.querySelector('.back'), false); }
      return { t: Math.round((ph.played - from) * 10) / 10, s: app.k.score, quick: Math.round((ph.played - ph.since) * 10) / 10, gone };
    }

    async function shop() { // the upgrades page: buys what there is money for, and looks whether the change is right
      for (let i = 0; i < 6 && r() < P.buys; i++) {
        const open = ph.buttons('.page .looks').filter((b) => !b.disabled); if (!open.length) break;
        const b = open[Math.floor(r() * open.length)], price = +b.querySelector('small').textContent, had = ph.saved('coins', 0), n = Object.values(ph.saved('upgrades', {})).reduce((a, x) => a + x, 0);
        await ph.tap(b); const has = ph.saved('coins', 0), m = Object.values(ph.saved('upgrades', {})).reduce((a, x) => a + x, 0);
        if (m === n + 1) { out.bought++; if (has !== had - price || has < 0) note('coins', `an upgrade for ${price} left ${has} of ${had}`); } else if (has !== had) note('coins', `${had - has} coins gone without an upgrade`);
        await ph.pass(200 + r() * 900);
      }
      ph.words();
    }
    async function browse() { // the first screen: looks around before playing
      ph.words(); const a = ph.app;
      if (P.mute && !out.muted) { out.muted = 1; await ph.tap(ph.doc.querySelector('.mute')); }
      if (P.remind && !out.reminded && ph.find('Remind me')) { out.reminded = 1; await ph.tap(ph.find('Remind me')); await ph.pass(300); }
      const visit = async (name, inside) => { const t = ph.buttons('.home .tiles').find((b) => b.textContent.includes(name)); if (!t) return; await ph.tap(t); if (!ph.seen(ph.doc.querySelector('.page h1'))) await ph.tap(t, false); /* the ranking's tile has just come and moved the others */ if (!ph.seen(ph.doc.querySelector('.page h1'))) { await globalThis.shot?.(); note('stuck', `${name} does not open (state ${a.state}, ${ph.doc.querySelector('.pa').className}, tile ${ph.seen(t) ? 'there' : 'gone'}, ${ph.doc.querySelector('[class^=fake-]')?.className || 'nothing over it'})`); return; } await ph.pass(300 + r() * 2000); await inside(); ph.words(); const out2 = ph.find('Back', '.page') || ph.find('Done', '.page'); await ph.tap(out2); if (a.state !== 'home' || !ph.seen(ph.doc.querySelector('.home h1'))) note('stuck', `no way back from ${name}`); };
      if (r() < P.buys * 0.6) await visit('Upgrades', shop);
      if (r() < P.looks) await visit('Looks', async () => { const l = ph.buttons('.page .looks').filter((b) => !b.disabled); if (l.length) { const b = l[Math.floor(r() * l.length)], name = b.querySelector('span').textContent; await ph.tap(b); if (a.k.look.name !== name) note('looks', `${name} is not put on`); out.dressed = 1; } });
      if (r() < P.nosy) await visit('Flock', async () => { const l = ph.buttons('.page .flock'); for (let i = 0; i < 3 && l.length; i++) await ph.tap(l[Math.floor(r() * l.length)]); });
      if (r() < P.nosy * 0.3) { const b = ph.buttons('.home .small').find((x) => x.textContent === 'Privacy'); if (b) { await ph.tap(b); await ph.pass(400); ph.words(); await ph.tap(ph.find('Done', '.page')); if (a.state !== 'home') note('stuck', 'no way back from Privacy'); } }
      if (r() < P.nosy * 0.3 && ph.find('Ranking', '.home')) await ph.tap(ph.find('Ranking', '.home'));
    }
    const running = () => ['play', 'choose', 'paused'].includes(ph.app.state);

    // One round and everything after it, until the next one is wanted. How it ends: 'again', 'home', or 'gone'.
    async function game(from) {
      const a = ph.app, over = from === 'again'; let button, best0 = ph.saved('best.main', 0); where = over ? 'result' : from; if (from !== 'early') ph.stage = []; ph.long = false; ph.why = '';
      if (from === 'shop') button = ph.find('Continue', '.page') || ph.find('Play', '.page');
      else if (over) button = ph.buttons('.over').find((b) => /^(Again|Play)/.test(b.textContent));
      else if (from === 'home') { const today = ph.buttons('.home').find((b) => /^(Today|Daily)/.test(b.textContent)); button = r() < P.today && today && !/back tomorrow|Share it/.test(today.textContent) ? today : ph.find('Continue', '.home') || ph.buttons('.home').find((b) => /^(Play|New game)/.test(b.textContent)); const first = ph.buttons('.home .small').find((b) => b.textContent.startsWith('From ')); if (first && r() < 0.15) button = first; }
      if (!button && from !== 'early') { note('stuck', `no button to play on ${where}`); return 'gone'; }
      if (from === 'home' && ph.find('Continue', '.home') && !/^(Continue|Today|Daily)/.test(button.textContent)) { book.ever++; book.sinceAd++; } // the round that waited is given up for a new one: it counts
      const had = ph.saved('coins', 0), label = button?.textContent || ''; ph.wants = false; if (button) await ph.tap(button); if (!running() && !(await settle(running))) { note('stuck', `"${label.slice(0, 20)}" on ${where} does not start a round (state ${a.state}, ${ph.doc.querySelector('.pa').className}, ${button ? (ph.seen(button) ? 'button still there' : 'button gone') : 'no button'}, ${ph.doc.querySelector('[class^=fake-]')?.className || 'nothing over it'})`); return 'gone'; }
      checkAds(); where = 'round'; ph.since = ph.played; ph.played ||= 0; const mode = a.k.mode, day = Math.round((new RealDate(ph.wall + ph.now).setHours(12, 0, 0, 0) - new RealDate(2026, 11, 20, 12)) / 864e5) + 1, begin = ph.stage.length, start = +(ph.stage[0]?.match(/(?:Day|Stage|Level) (\d+)/)?.[1] || (ph.stage.length ? 0 : 1));
      if (a.k.score !== 0 && from !== 'early' && !/Continue|\d of \d/.test(label)) note('score', `a round begins with ${a.k.score}`);
      say('round', rounds, mode, 'skill', P.skill(rounds).toFixed(2));
      const row = { m: mode[0], t: 0, s: 0, n: 0, rev: 0 }; let went = await round(false), leave = '';
      for (;;) {
        row.t = Math.round((row.t + went.t) * 10) / 10; row.s = Math.max(row.s, went.s); row.quick = went.quick; row.n = Math.max(1, ph.stage.length + 1); row.at = start; row.why = a.state === 'over' ? '' : 'left'; Object.assign(row, FACTS[ID](a.g)); row.way = ph.stage.map((x) => { const [name, line] = x.split('|'); return /^(Night|Day|Level|Stage) \d+$/.test(name) && line ? line : name; }); if (ph.long) row.long = 1; out.minutes += went.t / 60;
        if (went.gone) { if (ph.jam) { leave = 'gone'; break; } leave = 'killed'; break; }
        if (a.state === 'home') { leave = 'home'; break; } // went back before there was a point
        where = 'result'; if (a.state !== 'over') { note('stuck', `the round ended in ${a.state}`); leave = 'gone'; break; }
        if (P.early && r() < P.early) { await ph.pass(r() * 1500); const b = ph.buttons('.over')[0]; if (b) { ph.wants = true; await ph.tap(b, false); if (ph.ad || ph.doc.querySelector('.pa.busy')) await settle(() => !ph.ad && !ph.doc.querySelector('.pa.busy'), 150000); checkAds(1); } } // a finger that is too quick hits whatever is there
        const there = () => ph.seen(ph.doc.querySelector('.over .big')) || running(); await ph.until(() => there() || ph.question(), 4000); await ph.answer(); if (!(await ph.until(there, 4000))) { note('stuck', 'no result screen'); leave = 'gone'; break; }
        if (running()) { leave = 'early'; ph.stage.splice(0, ph.stage.length - +(a.state === 'choose')); break; }
        const no = ph.find('No thanks', '.over'); if (no) { ph.words(); if (out.wondered) note('reminder', 'asked twice'); out.wondered = 1; await ph.pass(1050 + r() * P.reads); await ph.tap(r() < 0.5 ? ph.find('Yes, remind me', '.over') : no); await settle(() => !ph.doc.querySelector('.pa.busy'), 9000); if (ph.ad) note('reminder', 'an ad on top of the question'); }
        await ph.pass(1050 + r() * P.reads); await ph.answer(); if (tell && ph.doc.querySelector('.over.tight')) { console.log('TIGHT'); await globalThis.shot?.(); } ph.words(); row.why = ph.doc.querySelector('.over .cause')?.textContent || row.why; const big = +ph.doc.querySelector('.over .big')?.textContent; if (big !== a.k.score && ph.now) { await ph.pass(700); if (+ph.doc.querySelector('.over .big')?.textContent !== a.k.score) note('score', `the result shows ${ph.doc.querySelector('.over .big')?.textContent} instead of ${a.k.score}`); }
        if (mode === 'main' && ph.saved('best.main', 0) < a.k.score) note('saves', `best ${ph.saved('best.main', 0)} after ${a.k.score}`);
        const double = ph.find('Double (ad)', '.over'); if (double && r() < P.double) { const c = ph.saved('coins', 0); ph.wants = true; ph.earned = undefined; await ph.tap(double); await settle(() => ph.earned !== undefined && !ph.ad && !ph.doc.querySelector('.pa.busy'), 150000); await ph.pass(300); const c2 = ph.saved('coins', 0); if (ph.earned && c2 <= c) note('reward', 'an ad watched to the end, and no coins'); if (!ph.earned && c2 > c) note('reward', 'coins without an ad'); if (ph.earned) out.doubled = (out.doubled || 0) + 1; checkAds(); ph.wants = false; }
        const go = ph.find('Keep going (ad)', '.over'); if (go && !row.rev && r() < P.keep) {
          const s = a.k.score; ph.wants = true; ph.earned = undefined; await ph.tap(go); await settle(() => ph.earned !== undefined && !ph.ad && !ph.doc.querySelector('.pa.busy'), 150000); await ph.pass(120); checkAds(); ph.wants = false;
          if (ph.earned && !running()) note('reward', `an ad watched to the end, but the round does not go on (${a.state})`); if (!ph.earned && running()) note('reward', 'goes on without an ad');
          if (running()) { if (a.k.score !== s) note('score', `${s} before the second chance, ${a.k.score} after`); if (ph.find('Keep going (ad)', '.over')) note('reward', 'a second second chance'); row.rev = 1; ph.since = ph.played; const secs = ph.played; where = 'second chance'; went = await round(true); row.revt = Math.round((ph.played - secs) * 10) / 10; continue; }
        }
        break;
      }
      // The books: whatever was earned is there, nothing is lost.
      rounds++; if (leave !== 'home' && (leave !== 'killed' || row.rev)) { book.ever++; book.sinceAd++; } const level = ph.saved('progress', {})?.level || 1, met = (ph.saved('met', []) || []).length, album = Object.keys(ph.saved('album', {}) || {}).length, best = ph.saved('best.main', 0);
      const goals = Object.values(ph.saved('progress', {})?.tiers || {}).reduce((a, x) => a + x, 0); row.news = +(level > (out.level || 1)) + (met > (out.met || 0)) + (album > (out.album || 0)) + (goals > (out.goals || 0)); out.goals = goals;
      if (ph.timers.length > 60 || ph.frames.length > 12) note('leak', `${ph.timers.length} timers and ${ph.frames.length} pictures are waiting`); const parts = ph.doc.querySelectorAll('*').length; if (parts > 700) note('leak', `${parts} things on the page`); const ears = Object.values(ph.listeners).reduce((a, l) => a + l.length, 0); if (ears > 14) note('leak', `${ears} ears for the phone`); row.record = +(best > best0); out.level = level; out.met = met; out.album = album; out.best = best; row.coins = ph.saved('coins', 0) - had; out.rounds.push(row); if (row.coins < 0) note('coins', `${-row.coins} fewer after a round`);
      if (mode !== 'main' && ph.stage.length && leave !== 'early') (out.today[day] ||= []).push(ph.stage.slice(0, 9).join(' > '));
      if (leave) return leave === 'early' ? 'early' : leave;
      if (P.shares && r() < P.shares && ph.find('Share', '.over')) { await ph.tap(ph.find('Share', '.over')); await ph.pass(300); }
      const up = ph.find('Upgrade', '.over'); if (up && r() < P.buys * 0.5) { await ph.tap(up); await ph.pass(400); where = 'upgrades'; await shop(); if (r() < 0.5) { await ph.tap(ph.find('Back', '.page')); if (!ph.seen(ph.doc.querySelector('.over .big'))) note('stuck', 'no way back from the upgrades to the result'); await ph.pass(300); } else return 'shop'; }
      if (r() < P.again && ph.buttons('.over').some((b) => /^(Again|Play)/.test(b.textContent))) return 'again'; await ph.tap(ph.find('Done', '.over') || ph.doc.querySelector('.back')); if (a.state !== 'home') note('stuck', `the arrow on the result leads to ${a.state}`); return 'home';
    }

    const most = P.fan ? 200 : 40; for (let d = 0; d < P.days && games < most; d++) {
      const before = d ? { best: JSON.parse(disk.get(`${ID}.best.main`) || '0'), coins: JSON.parse(disk.get(`${ID}.coins`) || '0'), level: JSON.parse(disk.get(`${ID}.progress`) || '{}').level || 1, games: JSON.parse(disk.get(`${ID}.games`) || '0') } : null;
      if (d && P.wiped) { await 0; disk.clear(); } // iOS has emptied the web view's storage: the phone's own copy has to help
      ph = await launch(P, r, disk, prefs, wall, note, tell); if (ph.dead) break; out.opened++; say('opens the game', P.who, `${P.w}x${P.h}`);
      if (before) { const now = { best: ph.saved('best.main', 0), coins: ph.saved('coins', 0), level: ph.saved('progress', {})?.level || 1, games: ph.saved('games', 0) }; for (const x of Object.keys(before)) if (now[x] !== before[x]) note('saves', `${x} was ${before[x]} yesterday and is ${now[x]} today${P.wiped ? ' (after iOS had emptied the storage)' : ''}`); }
      await ph.pass(300 + r() * P.reads); await ph.answer();
      let next = 'home';
      for (let i = 0; i < P.daily && games < most; i++) {
        if (next === 'home') { where = 'home'; await ph.answer(); if (ph.app.state !== 'home') { note('stuck', `not at home but in ${ph.app.state}`); break; } await browse(); }
        next = await game(next); games++;
        if (next === 'gone') { ph.jammed = true; break; }
        if (next === 'killed') { // iOS has closed the app in the background. What had been reached has to be there
          const k = ph.killed; ph.close(); const best = JSON.parse(disk.get(`${ID}.best.main`) || '0'); const kept = JSON.parse(disk.get(`${ID}.saved`) || 'null'); if (k.mode === 'main' && best < k.score && !(kept?.score >= k.score)) note('saves', `${k.score} points lost when iOS closed the app (best ${best})`); wall += 5e6; ph = await launch(P, r, disk, prefs, wall, note, tell); if (ph.dead) break; await ph.pass(800); next = 'home';
        }
      }
      checkAds(); if (P.signedIn && !P.wiped && ph.now > 8000 && ph.saved('best.main', 0) > 0) { const sent = Math.max(0, ...ph.log.scores.filter((x) => x.board === 'best').map((x) => x.score)); if (sent < ph.saved('best.main', 0) && next !== 'killed') note('score', `best ${ph.saved('best.main', 0)}, but Game Center knows only ${sent}`); }
      out.reviews = (out.reviews || 0) + ph.log.reviews; out.scrolled = (out.scrolled || 0) + (ph.scrolled || 0); if (!ph.dead) { if (r() < 0.6) await ph.hide(10); ph.close(); }
      wall += (1 + (r() < 0.25 ? Math.floor(r() * 4) : 0)) * 864e5 + (r() - 0.5) * 2e7;
    }
    if (out.reviews > 1) note('review', `asked for stars ${out.reviews} times`);
    const t = new Set(Object.values(out.today).flat()); if (!t.size) delete out.today;
    return out;
  }

  const breathe = () => new Promise((done) => { const c = new MessageChannel(); c.port1.onmessage = () => done(); c.port2.postMessage(0); });
  globalThis.live = async (from, to, tell) => { const all = []; for (let s = from; s < to; s++) { try { all.push(await live(s, tell)); } catch (e) { all.push({ seed: s, rounds: [], ads: [], bad: [{ kind: 'crowd', text: `${e.message} ${e.stack?.split('\n').slice(1, 3).join(' ').slice(0, 200)}`, where: '?' }] }); } document.querySelectorAll('iframe').forEach((f) => f.remove()); await breathe(); } return all; };
}
