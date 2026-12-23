// The engine every game shares: canvas, loop, touch, sound, haptics, saving, menus, ads.
// A game is an object: { id, name, tag, hint, font, theme, modes, create(k) }.
// create(k) returns { reset(mode), update(dt), draw(ctx), down(x,y), move(x,y), up(x,y), revive?(), save?(), load?(data) }.
import * as native from './native.js';

export const W = 390;
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function rng(seed) { // mulberry32: the same seed gives everyone the same daily puzzle
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Days in the player's own time zone, counted from 20 December 2026 = 1.
export function dayNumber(d = new Date()) {
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 20)) / 864e5) + 1;
}

const memory = {};
export const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v === null ? (memory[key] ?? fallback) : JSON.parse(v); } catch { return memory[key] ?? fallback; }
  },
  set(key, value) {
    memory[key] = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window: this visit only */ }
  },
};

// When an ad may show. Pure, so tests can hold it to its promises.
export function adDue({ gamesEver, gamesSinceAd, secondsSinceAd }) {
  return gamesEver > 4 && gamesSinceAd >= 3 && secondsSinceAd >= 120;
}

// Streak after playing today.
export function nextStreak({ last = -1e9, count = 0 }, today) {
  if (last === today) return { last, count };
  return { last: today, count: last === today - 1 ? count + 1 : 1 };
}

let ac;
const wakeAudio = () => {
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch { /* no sound here */ }
};
const SCALE = [0, 2, 4, 7, 9];
function tone(freq, { to = freq, time = 0.12, type = 'triangle', vol = 0.16, wait = 0 } = {}) {
  if (!ac || ac.state !== 'running' || store.get('muted', false)) return;
  const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + time);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + time + 0.02);
}
export const sfx = {
  // n climbs a pentatonic scale, so any combo sounds like a tune
  note: (n = 0, vol) => { const i = Math.min(n, 14); tone(330 * 2 ** ((SCALE[i % 5] + 12 * Math.floor(i / 5)) / 12), { time: 0.2, vol }); },
  tick: () => tone(700, { time: 0.04, type: 'square', vol: 0.04 }),
  thud: () => tone(170, { to: 60, time: 0.12, type: 'sine', vol: 0.3 }),
  whoosh: () => tone(300, { to: 900, time: 0.13, type: 'sine', vol: 0.08 }),
  fail: () => { tone(320, { to: 90, time: 0.4, type: 'sawtooth', vol: 0.1 }); },
  win: () => [0, 2, 4, 5, 7].forEach((n, i) => setTimeout(() => sfx.note(n + 3), i * 70)),
};

const CSS = `
.pa{position:fixed;inset:0;overflow:hidden;background:var(--bg);color:var(--ink);font-family:var(--font),ui-rounded,system-ui,sans-serif;
 -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none}
.pa *{box-sizing:border-box;margin:0}
.pa .stage{position:absolute;top:0;bottom:0;left:50%;transform:translateX(-50%);overflow:hidden}
.pa canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.pa button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;touch-action:manipulation}
.pa button:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.pa .hud{position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);left:0;right:0;text-align:center;pointer-events:none}
.pa .score{font-size:56px;line-height:1;font-variant-numeric:tabular-nums;transition:transform .12s}
.pa .score.bump{transform:scale(1.18);transition:none}
.pa .sub{font-size:15px;margin-top:4px;min-height:1.3em}
.pa .corner{position:absolute;z-index:2;top:calc(env(safe-area-inset-top,0px) + 10px);min-width:44px;height:44px;font-size:15px;padding:0 14px}
.pa .corner svg{width:24px;height:24px;display:block;margin:auto}
.pa .l{left:4px}.pa .r{right:4px}
.pa .panel{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 13vh) 28px calc(env(safe-area-inset-bottom,0px) + 34px);text-align:center}
.pa .panel.dim{background:var(--veil)}
.pa h1{font-size:min(76px,19vw);line-height:.92;font-weight:inherit;letter-spacing:-.01em}
.pa .tag{font-size:18px;margin-top:12px;max-width:17em;line-height:1.3;text-wrap:balance}
.pa .gap{flex:1}
.pa .notch{position:absolute;visibility:hidden;height:env(safe-area-inset-top,0px)}
.pa .stats{display:flex;gap:30px;margin:0 0 18px;font-size:14px}
.pa .stats b{display:block;font-size:26px;font-weight:inherit;font-variant-numeric:tabular-nums}
.pa .big{font-size:104px;line-height:1;font-variant-numeric:tabular-nums}
.pa .note{font-size:18px;line-height:1.35;margin-top:8px;white-space:pre-line}
.pa .btn{display:block;width:100%;max-width:300px;min-height:62px;font-size:24px;border-radius:var(--r);background:var(--accent);color:var(--accentInk);margin-top:12px;padding:8px 18px;box-shadow:0 5px 0 var(--edge);transition:transform .06s,box-shadow .06s}
.pa .btn:active{transform:translateY(4px);box-shadow:0 1px 0 var(--edge)}
.pa .btn.alt{background:var(--soft);color:var(--ink);box-shadow:none;font-size:18px;min-height:50px}
.pa .toast{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);background:var(--ink);color:var(--bg);font:500 14px system-ui;padding:9px 14px;border-radius:10px;white-space:nowrap}
.pa [hidden]{display:none!important}
@keyframes pa-in{from{opacity:0;transform:translateY(14px)}}
.pa .in>*{animation:pa-in .28s backwards}.pa .in>:nth-child(2){animation-delay:.05s}.pa .in>:nth-child(3){animation-delay:.1s}
@media (prefers-reduced-motion:reduce){.pa .in>*{animation:none}}
`;
const ICON = {
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9a4 4 0 0 1 0 6"/></svg>',
  muted: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 10l4 4m0-4l-4 4"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
};

export function mount(game, { onExit } = {}) {
  const key = (name) => `${game.id}.${name}`;
  const modes = game.modes || [{ id: 'main', label: 'Play' }];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  if (!document.getElementById('pa-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'pa-css', textContent: CSS }));
  const root = document.createElement('div');
  root.className = 'pa';
  const theme = { r: '18px', soft: 'rgba(255,255,255,.18)', veil: 'rgba(0,0,0,.45)', ...game.theme };
  for (const [name, value] of Object.entries(theme)) root.style.setProperty(`--${name}`, value);
  root.style.setProperty('--font', `"${game.font.name}"`);
  new FontFace(game.font.name, `url(${game.font.url})`).load().then((f) => document.fonts.add(f)).catch(() => {});
  root.innerHTML = `<div class="stage"><i class="notch"></i><canvas></canvas>
    <div class="hud"><div class="score"></div><div class="sub"></div></div>
    <button class="corner l back" aria-label="Back">${ICON.back}</button>
    <div class="panel home in"></div><div class="panel over dim in" hidden></div>
    <div class="panel paused dim" hidden><div class="gap"></div><h1>Paused</h1><p class="tag">Tap to go on</p><div class="gap"></div></div>
    <button class="corner r mute" aria-label="Sound"></button></div>`;
  document.body.append(root);
  const $ = (q) => root.querySelector(q);
  const stage = $('.stage'), canvas = $('canvas'), ctx = canvas.getContext('2d');

  let state = 'home', mode = modes[0].id, score = 0, scale = 1, raf = 0, last = 0, revived = false, shake = 0, freeze = 0, endedAt = 0, gone = false;
  let parts = [], pops = [];

  const k = {
    W, H: 780, top: 100, rand: Math.random, store: { get: (n, f) => store.get(key(n), f), set: (n, v) => store.set(key(n), v) },
    sfx, get newbie() { return store.get(key('games'), 0) < 3; }, get playing() { return state === 'play'; }, get home() { return state === 'home'; }, get score() { return score; }, get mode() { return mode; },
    setScore(n) { if (n !== score && n) { const s = $('.score'); s.classList.add('bump'); requestAnimationFrame(() => requestAnimationFrame(() => s.classList.remove('bump'))); } score = n; $('.score').textContent = n; },
    add(n) { k.setScore(score + n); },
    sub(text) { const s = $('.sub'); if (s.textContent !== text) s.textContent = text; },
    shake(n) { if (!calm) shake = Math.max(shake, n); },
    freeze(t) { freeze = t; }, // a few still frames make a hit feel heavy
    buzz: (kind) => { if (!store.get('muted', false) || native.isNative) native.haptic(kind); },
    burst(x, y, color, n = 14, speed = 220, size = 6) {
      if (parts.length > 500) return;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.7);
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, size: size * (0.5 + Math.random() * 0.7), color: Array.isArray(color) ? color[i % color.length] : color });
      }
    },
    pop(x, y, text, color, size = 30) { pops.push({ x: clamp(x, 50, W - 50), y, text, color, size, life: 1 }); },
    over(result = {}) { if (state === 'play') end(result); },
  };
  const g = game.create(k);

  function resize() {
    const vw = root.clientWidth, vh = root.clientHeight;
    if (!vw || !vh) return;
    const w = Math.min(vw, vh * 0.62), dpr = Math.min(devicePixelRatio || 1, 3);
    stage.style.width = `${w}px`;
    scale = w / W;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(vh * dpr);
    k.H = vh / scale;
    k.top = 100 + $('.notch').offsetHeight / scale; // games draw below the score, and the score sits below the notch
    g.resize?.();
  }

  const button = (label, run, alt) => {
    const b = document.createElement('button');
    b.className = alt ? 'btn alt' : 'btn';
    b.textContent = label;
    b.onclick = () => { wakeAudio(); sfx.tick(); native.haptic('light'); run(b); };
    return b;
  };
  const text = (cls, t, tag = 'p') => Object.assign(document.createElement(tag), { className: cls, textContent: t });
  const gap = () => text('gap', '', 'div');
  const best = (m = mode) => k.store.get(`best.${m}`, 0);
  const streakNow = () => { const s = k.store.get('streak', {}); return s.last >= dayNumber() - 1 ? s.count : 0; };
  const show = (name) => { for (const p of ['home', 'over', 'paused']) $(`.${p}`).hidden = p !== name; };

  function home() {
    state = 'home';
    score = 0;
    mode = modes[0].id;
    g.reset(mode);
    parts = []; pops = [];
    $('.hud').hidden = true;
    $('.back').hidden = !onExit;
    $('.mute').hidden = false;
    const p = $('.home');
    const stats = text('stats', '', 'div');
    for (const [label, value] of [['best', best()], ['day streak', streakNow()]]) {
      if (!value) continue;
      const d = text('', '', 'div');
      d.append(text('', value, 'b'), label);
      stats.append(d);
    }
    p.replaceChildren(text('', game.name, 'h1'), text('tag', game.tag), gap(), stats);
    const saved = g.load && k.store.get('saved', null);
    if (saved) p.append(button('Continue', () => play(modes[0].id, saved)));
    modes.forEach((m, i) => {
      const done = m.daily && k.store.get('daily', {});
      if (done && done.day === dayNumber()) p.append(button(`Today: ${done.score}. Share it`, (b) => share(done.share, b), true));
      else p.append(button(saved ? 'New game' : m.label, () => play(m.id), i > 0 || !!saved));
    });
    show('home');
  }

  function play(m, saved) {
    mode = m;
    revived = false;
    parts = []; pops = [];
    state = 'play'; // before reset: games set up a demo scene when nobody is playing
    k.setScore(0);
    k.sub(k.newbie ? game.hint : '');
    g.reset(mode);
    if (saved) { g.load(saved.game); k.setScore(saved.score); revived = saved.revived; }
    k.store.set('saved', null);
    $('.hud').hidden = false;
    $('.back').hidden = false;
    $('.mute').hidden = true;
    show(null);
  }

  function end({ note = '', canRevive = true, share: shareText } = {}) {
    state = 'over';
    endedAt = performance.now();
    const isDaily = modes.find((m) => m.id === mode)?.daily, old = best(), record = !isDaily && score > old;
    if (!isDaily) k.store.set(`best.${mode}`, Math.max(old, score));
    else k.store.set('daily', { day: dayNumber(), score, share: shareText });
    k.store.set('games', k.store.get('games', 0) + 1);
    k.store.set('streak', nextStreak(k.store.get('streak', {}), dayNumber()));
    k.store.set('saved', null);
    if (record && old) setTimeout(() => { if (gone) return; sfx.win(); k.burst(W / 2, k.H * 0.3, [theme.accent, '#fff', theme.ink], 60, 420, 9); native.haptic('success'); }, 350);
    setTimeout(() => { if (state === 'over' && !gone) results({ note, canRevive, isDaily, record, old, shareText }); }, 650);
  }

  function results({ note, canRevive, isDaily, record, old, shareText }) {
    const p = $('.over');
    const line = isDaily ? '' : record ? (old ? `New best! You beat ${old}` : 'Your first best score') : old - score <= Math.max(3, old * 0.15) ? `So close! ${old - score + 1} more for a new best` : `Best ${old}`;
    p.replaceChildren(text('big', score, 'div'), text('note', [line, note].filter(Boolean).join('\n')), gap());
    if (canRevive && g.revive && !revived && !isDaily && score > 0 && native.rewardedReady()) {
      p.append(button('Keep going (ad)', async (b) => {
        b.disabled = true;
        if (!(await native.rewarded(toast))) { b.disabled = false; toast('No ad right now'); return; }
        if (state !== 'over' || gone) return;
        revived = true;
        g.revive();
        state = 'play';
        show(null);
      }, true));
    }
    if (isDaily) p.append(button('Share', (b) => share(shareText, b)), button('Done', home, true));
    else {
      p.append(button('Again', async (b) => { b.disabled = true; await maybeAd(); if (!gone) play(mode); }));
      p.append(button('Share', (b) => share(`${score} in ${game.name}. Beat that.`, b), true));
    }
    $('.back').hidden = false;
    $('.hud').hidden = true;
    show('over');
  }

  async function maybeAd() {
    const a = { games: 0, at: 0, ...store.get('ads', {}) };
    a.games++;
    if (adDue({ gamesEver: k.store.get('games', 0), gamesSinceAd: a.games, secondsSinceAd: (Date.now() - a.at) / 1000 }) && (await native.interstitial(toast))) { a.games = 0; a.at = Date.now(); }
    store.set('ads', a);
  }

  async function share(message, b) {
    const how = await native.share(message);
    if (how === 'copied') { const was = b.textContent; b.textContent = 'Copied'; setTimeout(() => { b.textContent = was; }, 1200); }
    if (how === 'failed') toast(message);
  }
  function toast(message) {
    $('.toast')?.remove();
    const t = text('toast', message, 'div');
    stage.append(t);
    setTimeout(() => t.remove(), 1800);
  }

  const save = () => { if (state === 'play' || state === 'paused') { const data = score > 0 && g.save?.(); if (data) k.store.set('saved', { game: data, score, revived }); } };
  const hide = () => { if (!document.hidden) return; save(); if (state === 'play') { g.up?.(0, 0, true); state = 'paused'; show('paused'); } };
  $('.back').onclick = () => { if (state === 'home') return onExit?.(); save(); home(); };
  $('.paused').onclick = () => { state = 'play'; last = 0; show(null); };
  const paintMute = () => { $('.mute').innerHTML = store.get('muted', false) ? ICON.muted : ICON.sound; };
  $('.mute').onclick = () => { store.set('muted', !store.get('muted', false)); paintMute(); wakeAudio(); sfx.tick(); };
  paintMute();

  let finger = null;
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; };
  canvas.addEventListener('pointerdown', (e) => {
    wakeAudio();
    if (state !== 'play' || finger !== null) return;
    finger = e.pointerId;
    try { canvas.setPointerCapture(finger); } catch { /* synthetic pointer */ }
    g.down?.(...at(e));
  });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId === finger && state === 'play') g.move?.(...at(e)); });
  const lift = (cancelled) => (e) => { if (e.pointerId !== finger) return; finger = null; if (state === 'play') g.up?.(...at(e), cancelled); };
  canvas.addEventListener('pointerup', lift(false));
  canvas.addEventListener('pointercancel', lift(true));
  const keys = (e) => { // Space plays the one-touch games on a computer
    if (e.code !== 'Space' || e.repeat || e.target.closest?.('button')) return;
    e.preventDefault();
    wakeAudio();
    if (state === 'play' && game.oneTouch) g[e.type === 'keydown' ? 'down' : 'up']?.(W / 2, k.H / 2);
  };
  const noMenu = (e) => e.preventDefault();
  root.addEventListener('contextmenu', noMenu);
  addEventListener('keydown', keys);
  addEventListener('keyup', keys);
  addEventListener('resize', resize);
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', hide);

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (last || now)) / 1000, 0.034);
    last = now;
    if (freeze > 0) freeze -= dt;
    else if (state !== 'paused' && dt > 0) g.update(dt, state);
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.vx *= 0.985; p.life -= dt * 1.5; }
    for (const p of pops) { p.y -= 46 * dt; p.life -= dt * 1.1; }
    parts = parts.filter((p) => p.life > 0);
    pops = pops.filter((p) => p.life > 0);
    shake = Math.max(0, shake - dt * 40);
    const s = canvas.width / W;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.save();
    if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    g.draw(ctx);
    for (const p of parts) { ctx.globalAlpha = clamp(p.life * 1.6, 0, 1); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + p.life * 0.6), 0, TAU); ctx.fill(); }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of pops) {
      const grow = 1 + Math.max(0, p.life - 0.85) * 3;
      ctx.globalAlpha = clamp(p.life * 2, 0, 1);
      ctx.fillStyle = p.color;
      ctx.font = `${p.size * grow}px "${game.font.name}", system-ui`;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  resize();
  home();
  raf = requestAnimationFrame(frame);
  native.init();
  return {
    k, g, get state() { return state; }, play,
    destroy() {
      save();
      gone = true;
      cancelAnimationFrame(raf);
      removeEventListener('keydown', keys);
      removeEventListener('keyup', keys);
      removeEventListener('resize', resize);
      removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', hide);
      root.remove();
    },
  };
}
