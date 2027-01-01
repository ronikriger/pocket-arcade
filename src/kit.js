// The engine every game shares: canvas, loop, touch, sound, haptics, saving, menus, ads.
// A game is an object: { id, name, tag, hint, font, theme, modes, par, goals, looks, create(k) }.
// boosts are picked during a round, upgrades are bought for good: k.has(id) and k.up(id) say how many there are.
// par is a normal score, goals are in progress.js, looks are colours that unlock with levels.
// create(k) returns { reset(mode), update(dt), draw(ctx), down(x,y), move(x,y), up(x,y), revive?(), resumed?(), save?(), load?(data) }.
//
// A round that waits: a game with save() and load() can be left in the middle and taken up again, days later and after an update.
// - save() gives everything needed to go on from exactly this moment, as plain data that JSON doesn't change (no NaN, undefined, functions or
//   references between objects). Also what works against the player: clocks that run down, who is about to be lost, what is coming next.
//   It is called about every eight seconds, on every new stage and whenever somebody leaves, never with a finger down and never in the middle of update().
//   It changes nothing. null means: this round is already lost, only its ending is still playing. Then it counts and can't be taken up again.
// - load(data) comes right after reset('main') and brings that moment back. Time stands still afterwards, so what usually fades in (a night sky) has to be there at once.
//   k.has, k.up, k.score, k.look and k.weekend are right by then.
//   It throws when something doesn't fit (another version, broken data): then the round counts as it was. Right after load(), save() gives the same data again.
//   While it runs, k.add, count, peak, stage, meet, collect and over do nothing: all that has been counted already.
// - The engine keeps the rest by itself: score, boosts, stage number, this round's counts, the surprises met, the second chance, what has been paid out, the weekend, an open choice of boosts.
//   After load() it calls resumed() or shows "Ready?", as after a pause.
// Only normal rounds wait. Today's run (seeded, daily) is played in one go, always as the run of the day it began on: k.day.
// play('daily', false, false, day) plays today's run of another day, for a friend's link: it costs no try and leaves today's score, the ranking and the streak alone.
import * as native from './native.js';
import { came, messages, noted } from './remind.js';
import { PRICES, amounts, coinsFor, finish, goalsNow, kept, needed, number, offer, repair, streakCoins } from './progress.js';

export const W = 390;
export const TAU = Math.PI * 2;
// For save() and load(): a thousandth is exact enough, and whatever isn't a sensible number is a reason to say no.
export const fine = (v) => Math.round(v * 1000) / 1000 + 0;
export const must = (v, otherwise) => { if (v === undefined && otherwise !== undefined) return otherwise; if (!Number.isFinite(v) || Math.abs(v) > 1e6) throw new Error('not a number to go on with'); return v; };
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Animals turn round instead of flipping: only when they really mean it, and then in a smooth quarter of a second.
export function turnRound(o, vx, dt, least = 12) {
  if (o.face === undefined) { o.face = vx < 0 ? -1 : 1; o.look = o.face; o.mind = 0; }
  if (Math.abs(vx) > least && Math.sign(vx) !== o.face) { o.mind += dt; if (o.mind > 0.22) { o.face = -o.face; o.mind = 0; } } else o.mind = Math.max(0, o.mind - dt * 2);
  const step = dt * 9;
  o.look += Math.max(-step, Math.min(step, o.face - o.look));
}
export const lookScale = (o, least = 0.6) => { const s = o.look ?? 1; return Math.abs(s) < least ? (o.face || 1) * least : s; }; // never paper-thin

// A background that is drawn once and then only copied. `key` says when it has to be drawn again.
export function backdrop(paint) {
  let sheet = null, was = '';
  return (c, key, h) => {
    const s = c.canvas.width / W, now = `${key}|${c.canvas.width}|${c.canvas.height}`;
    if (now !== was) {
      was = now; sheet ||= document.createElement('canvas'); sheet.width = c.canvas.width; sheet.height = c.canvas.height;
      const q = sheet.getContext('2d'); q.setTransform(s, 0, 0, s, 0, 0); paint(q, h);
    }
    c.drawImage(sheet, 0, 0, W, sheet.height / s);
  };
}

export function rng(seed) { // mulberry32: the same seed gives everyone the same daily puzzle
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const seedOf = (words) => [...words].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
export const diceOf = (game, day) => (what) => rng(seedOf(`${game.id} ${day} ${what}`)); // the dice of a day's run, the same for everyone
// The first two surprises a day's run brings, for one line on the first screen: [{ icon, name }, …].
export const brings = (game, day) => (game.preview?.(diceOf(game, day)) || []).slice(0, 2);

// Days in the player's own time zone, counted from 20 December 2026 = 1.
export function dayNumber(d = new Date()) {
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 20)) / 864e5) + 1;
}

// What people send to friends: the game and the day, how far it went, a little picture for every surprise on the way. The link comes last: then messengers show the page behind it.
// The pictures come in rows of eight, so that nobody's messenger breaks them somewhere else and friends can compare. The other lines have at most 28 letters: more don't fit into a bubble on a small iPhone.
export function resultLine(game, { score, day = 0, stage = 0, seen = [], marks = '', of = 0, best = false, found = [] }, web = globalThis.PA_WEB) {
  const pics = [].concat(seen).map((id) => game.surprises[id]?.icon).filter(Boolean), more = pics.length - 24, rows = [], n = score.toLocaleString('en-US');
  for (let i = 0; i < Math.min(pics.length, 24); i += 8) rows.push(pics.slice(i, i + 8).join(''));
  const date = day && new Date(2026, 11, 19 + day).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  return [`${game.name}${date ? `, ${date}` : best ? ', my new best' : ''}`, `${game.icon} ${n}${of ? ` of ${of} points` : +n === 1 ? ' point' : ' points'}${stage ? `, ${game.unit} ${stage}` : ''}`, ...rows, more > 0 && `and ${more} more`, marks,
    found.length && `New sheep: ${found.join(', ')}`, !web ? 'Beat that.' : day ? 'Beat that. Same run here:' : 'Beat that. No download:', web && (day ? `${web}?d=${day}${score > 0 ? `&s=${score}` : ''}` : web)].filter(Boolean).join('\n');
}

const memory = {};
export const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v === null ? (memory[key] ?? fallback) : JSON.parse(v); } catch { return memory[key] ?? fallback; }
  },
  set(key, value) {
    memory[key] = value;
    native.keep(key, value);
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window: this visit only */ }
  },
};

// When an ad may show. Pure, so tests can hold it to its promises.
// `lastAd` is how many seconds the last one took. The network alone decides that, and some run for two minutes: the longer it was, the longer the peace.
export function adDue({ gamesEver, gamesSinceAd, secondsSinceAd, playedSinceAd, lastAd = 0 }) {
  return gamesEver > 4 && gamesSinceAd >= 3 && secondsSinceAd >= Math.max(120, 4 * lastAd) && playedSinceAd >= Math.max(90, 3 * lastAd);
}

// Streak after playing today. One missed day is forgiven, at most once in seven days: `saved` is the day on which that last happened.
export function nextStreak(was, today) {
  const { last, count, saved } = days(was), rest = saved === null ? {} : { saved };
  if (last === today) return { last, count, ...rest };
  if (last === today - 1) return { last: today, count: count + 1, ...rest };
  const saves = last === today - 2 && count > 0 && !(saved !== null && today - saved >= 0 && today - saved < 7);
  return saves ? { last: today, count: count + 1, saved: today } : { last: today, count: 1, ...rest };
}
const days = (s) => ({ last: Number.isFinite(s?.last) ? s.last : -1e9, count: Number.isFinite(s?.count) ? Math.max(0, Math.floor(s.count)) : 0, saved: Number.isFinite(s?.saved) ? s.saved : null });
// What there is to say about it. days: how many in a row, 0 when it's over. played: today already counts.
// missed: yesterday is missing, and a round today still saves the streak. saved: that has happened today.
export function streakOf(was, today) {
  const { last, count } = days(was), next = nextStreak(was, today), played = last === today, missed = !played && next.saved === today;
  return { days: last >= today - 1 || missed ? count : 0, played, missed, saved: played && next.saved === today };
}
// The last seven days as dots, today at the end. on: played. skip: missed, but forgiven. now: today, still open. Empty: before the streak.
export function weekOf(was, today) {
  const { days: row, played, missed } = streakOf(was, today), { saved } = days(was), gap = missed ? today - 1 : saved === null ? null : saved - 1, week = [];
  for (let d = today, left = row; d > today - 7; d--) week.unshift(d === today && !played ? 'now' : left > 0 && d === gap ? 'skip' : left-- > 0 ? 'on' : '');
  return week;
}

let ac;
let hushed = false; // a website's ad is running, or its own sound switch is off
export const hush = (on) => { hushed = on; restAudio(on); };
export const wakeAudio = () => {
  if (hushed) return;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume()?.catch?.(() => {}); } catch { /* no sound here */ }
};
// After a call or another app, iOS sometimes says the sound is running and plays nothing. Stopping and starting it ourselves prevents that.
const restAudio = (rest) => { if (!ac) return; if (rest) ac.suspend()?.catch?.(() => {}); else wakeAudio(); };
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
  coin: () => { tone(988, { time: 0.07, type: 'square', vol: 0.035 }); tone(1319, { time: 0.16, type: 'square', vol: 0.035, wait: 0.06 }); },
  win: () => [0, 2, 4, 5, 7].forEach((n, i) => setTimeout(() => sfx.note(n + 3), i * 70)),
  zap: () => { tone(480, { to: 1500, time: 0.12, type: 'square', vol: 0.035 }); tone(720, { to: 2200, time: 0.16, type: 'square', vol: 0.03, wait: 0.1 }); },
  beam: () => { tone(440, { to: 830, time: 0.55, type: 'sine', vol: 0.07 }); tone(447, { to: 846, time: 0.55, type: 'sine', vol: 0.07 }); },
  thunder: () => { tone(96, { to: 36, time: 0.7, type: 'sawtooth', vol: 0.13 }); tone(58, { to: 30, time: 1.1, type: 'triangle', vol: 0.34, wait: 0.05 }); },
};

const CSS = `
.pa{position:fixed;inset:0;overflow:hidden;background:var(--bg);color:var(--ink);font-family:var(--font),ui-rounded,system-ui,sans-serif;
 -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none}
.pa *{box-sizing:border-box;margin:0}
.pa .stage{position:absolute;top:0;bottom:0;left:50%;transform:translateX(-50%);overflow:hidden}
.pa canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.pa button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;touch-action:manipulation}
.pa button:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.pa .hud{position:absolute;top:calc(env(safe-area-inset-top,0px) + var(--w)*.036);left:0;right:0;text-align:center;pointer-events:none}
.pa .score{font-size:calc(var(--w)*.1436);line-height:1;font-variant-numeric:tabular-nums;transition:transform .12s}
.pa .score.bump{transform:scale(1.18);transition:none}
.pa.toned .hud,.pa.toned .back,.pa.toned .halt{color:var(--tone)}
.pa .sub{font-size:max(12.5px,calc(var(--w)*.0385));margin-top:calc(var(--w)*.01);min-height:1.3em}
.pa .corner{position:absolute;z-index:2;top:calc(env(safe-area-inset-top,0px) + 10px);min-width:44px;height:44px;font-size:15px;padding:0 14px}
.pa .corner svg{width:24px;height:24px;display:block;margin:auto}
.pa .l{left:4px}.pa .r{right:4px}
.pa.pad .l{left:auto;right:4px}.pa.pad .halt,.pa.pad .back:not([hidden])~.mute{right:58px}
.pa .paused{-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}.pa .paused h1{font-size:min(60px,calc(var(--w)*.15))}.pa .paused .two .btn{padding:8px 6px}
.pa .panel{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 9vh) 24px calc(env(safe-area-inset-bottom,0px) + 20px);text-align:center;
 overflow:hidden auto;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-y}.pa .panel::-webkit-scrollbar{display:none}
.pa .over.tight .goal:not(.done),.pa .over.tight .next:not(.up){display:none}
.pa .over.tight .big{font-size:min(50px,calc(var(--w)*1.1/var(--n)))}.pa .over.tight .btn{min-height:42px;font-size:19px;margin-top:6px;padding:4px 14px}.pa .over.tight .btn.alt{min-height:41px;font-size:15px;margin-top:10px}
.pa .panel.dim{background:var(--veil)}.pa .panel.solid{background:var(--bg)}
.pa h1{font-size:min(76px,calc(var(--w)*.19));line-height:.92;font-weight:inherit;letter-spacing:-.01em}
.pa .page h1,.pa .choose h1{font-size:min(50px,calc(var(--w)*.125))}
.pa .tag{font-size:18px;margin-top:12px;max-width:17em;line-height:1.3;text-wrap:balance}
.pa .gap{flex:1}
.pa .fx{z-index:4;pointer-events:none}
.pa .tiles{display:flex;gap:8px;width:100%;max-width:330px;margin-top:10px}
.pa .tiles button{position:relative;flex:1 1 0;min-width:0;min-height:58px;border-radius:14px;background:var(--soft);padding:7px 4px;font:700 13px/1.2 ui-rounded,system-ui,sans-serif;transition:transform .06s}
.pa .tiles button:active{transform:scale(.95)}.pa .tiles .pic{display:block;font-style:normal;font-size:21px;line-height:1.15}
.pa .purse{white-space:nowrap}.pa .tiles .dot::after{content:'';position:absolute;top:-3px;right:-3px;width:14px;height:14px;border-radius:50%;background:#ff2d55;border:2.5px solid var(--bg)}
.pa i.coin{display:inline-block;width:.95em;height:.95em;border:0;border-radius:50%;background:#ffc933;box-shadow:inset 0 0 0 .13em #e39a00;vertical-align:-.12em;margin-right:.3em}
.pa .notch{position:absolute;visibility:hidden;width:1px;height:env(safe-area-inset-top,0px)}
.pa .goal.top{font-size:15px;padding-bottom:5px}
.pa .card{width:100%;max-width:330px;background:var(--card);border-radius:14px;padding:10px 14px;font:600 15px/1.3 ui-rounded,system-ui,sans-serif;text-align:left}
.pa .goal{display:flex;gap:10px;padding:3px 0}.pa .goal span{flex:1}.pa .goal b{font-variant-numeric:tabular-nums}
.pa .goal.done{color:var(--good)}
.pa .level{display:flex;align-items:center;gap:10px;margin-top:6px}
.pa .bar{flex:1;height:8px;border-radius:4px;background:var(--soft);overflow:hidden}.pa .bar i{display:block;height:100%;width:0;border-radius:4px;background:var(--accent);transition:width .7s ease-out}
.pa .small{display:flex;flex-wrap:wrap;justify-content:center;gap:0 2px;margin-top:4px}.pa .small button{min-height:44px;padding:0 11px;font:600 14px ui-rounded,system-ui,sans-serif;opacity:.9}
.pa .looks{display:grid;gap:10px;width:100%;max-width:330px;margin-top:22px}
.pa .looks button{display:flex;align-items:center;gap:14px;min-height:56px;border-radius:14px;background:var(--card);padding:10px 14px;font-size:18px;text-align:left}
.pa .looks i{width:32px;height:32px;border-radius:50%;flex:none;border:3px solid var(--ink)}.pa .looks i.coin{width:.95em;height:.95em;border:0}.pa .looks span{flex:1}.pa .looks .pic{border:0;border-radius:0;width:34px;height:auto;font-style:normal;font-size:29px;line-height:1.1;text-align:center}.pa .looks small{font:600 16px system-ui;white-space:nowrap}
.pa .looks [aria-pressed=true]{outline:3px solid var(--accent)}.pa .looks :disabled{opacity:.8}.pa .looks :disabled i{opacity:.5}
.pa .picks{display:grid;gap:10px;width:100%;max-width:320px;margin-top:14px}
.pa .picks button{display:grid;grid-template-columns:44px 1fr;align-items:center;column-gap:12px;min-height:78px;border-radius:16px;background:var(--accent);color:var(--accentInk);box-shadow:0 4px 0 var(--edge);padding:10px 18px;text-align:left}
.pa .picks i{font-style:normal;font-size:35px;line-height:1;text-align:center}.pa .picks button:active{transform:translateY(3px)}
.pa .picks b{display:block;font-size:22px;font-weight:inherit}.pa .picks span{display:block;font:600 16px/1.3 ui-rounded,system-ui,sans-serif;margin-top:3px}
.pa .looks .pips{display:block;letter-spacing:3px;font:700 12px system-ui;margin-top:3px}.pa .looks em{display:block;font:600 15px/1.3 system-ui}
.pa .coins{display:flex;align-items:center;gap:8px;padding:6px 0 2px}.pa .coins small{display:block;font:600 13px/1.35 ui-rounded,system-ui,sans-serif;opacity:.85}
.pa .next{font-size:13px;opacity:.85;padding-top:5px}.pa .next.up{font-size:15px;opacity:1;color:var(--good);animation:pa-pop .5s .9s backwards}.pa .coins span{flex:1}.pa .coins button{background:var(--accent);color:var(--accentInk);border-radius:12px;min-height:42px;padding:0 14px;font:700 13px system-ui}
.pa .letter{display:flex;gap:11px;align-items:center;width:100%;max-width:340px;margin-top:16px;padding:12px 14px 12px 12px;border-radius:20px;background:#fffffff0;color:#15151a;box-shadow:0 6px 22px rgba(0,0,0,.22);font:400 15px/1.3 system-ui;text-align:left}
.pa .letter i{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:var(--accent);font-style:normal;font-size:25px}.pa .letter div{flex:1;min-width:0}.pa .letter b{display:flex;gap:8px;justify-content:space-between;align-items:baseline;font-weight:650}.pa .letter small{font:400 13px system-ui;opacity:.65;white-space:nowrap}
.pa .fine{font:500 14px/1.4 ui-rounded,system-ui,sans-serif;max-width:320px;margin-top:14px;text-wrap:balance}
.pa .two{display:flex;gap:9px;width:100%;max-width:300px}.pa .two .btn{min-width:0}
.pa .long{font:400 15px/1.5 system-ui;text-align:left;max-width:310px;margin-top:18px}
.pa.busy .stage{pointer-events:none}.pa.busy .btn,.pa.busy .coins button{opacity:.6}
.pa .big{font-size:min(96px,13vh,calc(var(--w)*1.1/var(--n)));line-height:1;font-variant-numeric:tabular-nums}
.pa .cause{font-size:23px;line-height:1.2;margin-top:6px}.pa .cause:empty{display:none}
.pa .note{font-size:18px;line-height:1.35;margin-top:8px;white-space:pre-line}
.pa .btn{display:block;width:100%;max-width:300px;min-height:58px;font-size:23px;border-radius:var(--r);background:var(--accent);color:var(--accentInk);margin-top:12px;padding:8px 18px;box-shadow:0 5px 0 var(--edge);transition:transform .06s,box-shadow .06s}
.pa .btn:active{transform:translateY(4px);box-shadow:0 1px 0 var(--edge)}
.pa .btn.go{background:var(--ink);color:var(--bg);box-shadow:none;font-size:20px;min-height:52px;margin-top:10px}.pa .btn.go::before{content:'';display:inline-block;border:solid transparent;border-width:.36em 0 .36em .6em;border-left-color:currentColor;margin-right:.5em}
.pa .btn.alt{background:var(--soft);color:var(--ink);box-shadow:none;font-size:17px;min-height:46px;margin-top:9px}
.pa .btn small{display:block;font:600 14px/1.35 ui-rounded,system-ui,sans-serif;white-space:normal;text-wrap:balance;margin-top:2px}.pa .btn.alt small{font-size:13px;margin-top:0;opacity:.85}
.pa .known{padding-top:calc(env(safe-area-inset-top,0px) + 6.5vh)}.pa .known h1{width:100%;font-size:min(62px,calc(var(--w)*.14))}
.pa .known .btn{max-width:330px;padding:7px 12px}.pa .known .two{max-width:330px}.pa .known .two .btn{padding:6px 4px}
.pa .fest{font-size:16px;margin-top:8px}.pa .fest b{display:block;font-size:19px;font-weight:inherit}
.pa .top b{white-space:nowrap}.pa .goal.top{gap:8px}.pa .goal .week{flex:none;display:flex;gap:3px;align-items:center}.pa .week i{width:8px;height:8px;border-radius:50%;background:var(--soft)}
.pa .week .on{background:var(--accent)}.pa .week .skip{background:none;box-shadow:inset 0 0 0 2px var(--accent);opacity:.55}.pa .week .now{background:none;box-shadow:inset 0 0 0 2px var(--accent)}
.pa .icon{font-style:normal;filter:drop-shadow(0 0 1px rgba(0,0,0,.6))} /* a yellow moon on a yellow button */
.pa .soon{font:600 14px/1.35 ui-rounded,system-ui,sans-serif;margin-top:10px;text-wrap:balance}.pa .keep{color:var(--good);padding-bottom:4px;text-wrap:balance}
.pa .toast{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 6px);z-index:3;transform:translateX(-50%);background:var(--ink);color:var(--bg);font:600 14px system-ui;padding:10px 14px;border-radius:12px;width:max-content;max-width:92%;text-align:center;pointer-events:none}
.pa .toast.low{top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 16px)}
.pa [hidden]{display:none!important}
.pa .flock{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:100%;max-width:342px;margin-top:12px}
.pa .flock button{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;border-radius:14px;background:var(--card);padding:5px 2px 6px;font:700 12px/1.15 ui-rounded,system-ui,sans-serif}
.pa .flock canvas{position:static;width:64px;height:52px}.pa .flock span{display:grid;place-items:center;min-height:2.3em}.pa .flock .no canvas{filter:brightness(0) opacity(.26)}.pa .flock .no span{opacity:.6}
.pa .page .tag.two-lines{min-height:2.6em}.pa .page h2{font-size:27px;line-height:1;font-weight:inherit;margin-top:26px}
.pa .flock button{scroll-margin-bottom:140px}.pa .foot{--under:calc(env(safe-area-inset-bottom,0px) + 20px);flex:none;position:sticky;bottom:calc(-1*var(--under));z-index:1;display:flex;justify-content:center;width:100%;margin-bottom:calc(-1*var(--under));padding-bottom:var(--under);background:var(--bg)}
@media (max-height:900px){.pa .packed .top~.goal~.goal{display:none}}
@media (max-height:700px){.pa .looks{gap:7px;margin-top:12px}.pa .looks button{min-height:50px;padding:7px 14px}.pa .full .top~.goal~.goal,.pa .packed .goal:not(.top){display:none}.pa .panel{padding-top:calc(env(safe-area-inset-top,0px) + 5vh)}.pa .home h1{font-size:min(58px,calc(var(--w)*.134))}.pa .home.known h1{width:calc(100% - 40px);font-size:calc(var(--w)*.12)}.pa .tiles button{min-height:44px;padding:4px}.pa .tiles .pic{display:inline;font-size:16px;margin-right:5px}}
@media (max-height:620px),(max-width:340px){.pa .week{display:none!important}.pa .home h1{font-size:calc(var(--w)*.118)}.pa .panel{padding-top:calc(env(safe-area-inset-top,0px) + 12px);padding-bottom:calc(env(safe-area-inset-bottom,0px) + 10px)}.pa .btn{min-height:46px;font-size:20px;margin-top:8px}.pa .btn.go{min-height:44px;font-size:18px;margin-top:8px}.pa .btn.alt{min-height:42px;font-size:16px;margin-top:8px}
 .pa .big{font-size:min(60px,calc(var(--w)*1.1/var(--n)))}.pa .cause{font-size:20px;margin-top:2px}.pa .note{font-size:15px;margin-top:3px}.pa .over .goal:not(.done){display:none}.pa .card{padding:7px 12px}.pa .tag{font-size:16px;margin-top:6px}
 .pa .foot{--under:calc(env(safe-area-inset-bottom,0px) + 10px)}.pa .flock{gap:6px;margin-top:6px}.pa .flock canvas{width:52px;height:42px}.pa .flock button{font-size:10.5px;letter-spacing:-.03em;padding:3px 0 4px}
 .pa .looks{gap:7px;margin-top:10px}.pa .looks button{min-height:50px;padding:7px 12px}.pa .long{margin-top:10px}.pa .picks{gap:8px;margin-top:8px}.pa .picks button{min-height:62px;padding:7px 14px;grid-template-columns:36px 1fr}.pa .picks i{font-size:28px}.pa .picks b{font-size:18px}.pa .picks span{font-size:14px;margin-top:1px}.pa .page h1,.pa .choose h1{font-size:min(40px,calc(var(--w)*.11))}}
@media (max-height:620px){.pa .home .top~.goal~.goal~.goal,.pa .full .goal:not(.top){display:none}.pa .fest{font-size:14px;line-height:1.2;margin-top:4px}.pa .fest b{font-size:17px}}
@media (max-height:560px){.pa .home .goal:not(.top){display:none}}
@media (max-height:520px){.pa .home .card{display:none}}
.pa.site::before{content:"";position:absolute;inset:0;opacity:.13;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='150' fill='none' stroke='%23123' stroke-width='5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M24 30l7 11 7-11M118 64l7 11 7-11M62 112l7 11 7-11M150 132l6 9 6-9'/%3E%3Ccircle cx='84' cy='34' r='3'/%3E%3Ccircle cx='20' cy='92' r='3'/%3E%3C/svg%3E")}
.pa.site .stage{box-shadow:0 0 44px rgba(0,0,0,.28)}
.pa.pad .panel{padding-top:calc(env(safe-area-inset-top,0px) + 48px)}
@keyframes pa-in{from{opacity:0;transform:translateY(14px)}}
.pa .in>*{animation:pa-in .28s backwards}.pa .in>:nth-child(2){animation-delay:.05s}.pa .in>:nth-child(3){animation-delay:.1s}
@keyframes pa-pop{from{opacity:0;transform:scale(.7)}60%{transform:scale(1.05)}}
.pa .picks button{animation:pa-pop .34s backwards}.pa .picks button:nth-child(2){animation-delay:.08s}.pa .picks button:nth-child(3){animation-delay:.16s}
.pa .best .big{animation:pa-best .7s .55s}@keyframes pa-best{30%{transform:scale(1.22) rotate(-3deg)}60%{transform:scale(.96) rotate(2deg)}}
@media (prefers-reduced-motion:reduce){.pa .in>*,.pa .picks button,.pa .best .big{animation:none}}
`;
const ICON = {
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9a4 4 0 0 1 0 6"/></svg>',
  muted: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 10l4 4m0-4l-4 4"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M8 6v12M16 6v12"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
};

// `web`: the version in the browser (src/web.js). It has no ads, says some things in its own words, and can play a friend's run of another day.
// `site`: on a website for games (src/portal.js), with that site's ads, no links that lead away, and everything larger on a large screen.
export function mount(game, { onExit, web, site } = {}) {
  const key = (name) => `${game.id}.${name}`;
  const modes = game.modes || [{ id: 'main', label: 'Play' }, { id: 'daily', label: "Today's run", seeded: true }];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const now = () => modes.find((m) => m.id === mode) || modes[0], fixed = () => !!(now().seeded || now().daily);

  if (!document.getElementById('pa-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'pa-css', textContent: CSS }));
  const root = document.createElement('div');
  root.className = site ? 'pa site' : 'pa';
  const theme = { card: 'rgba(0,0,0,.28)', good: '#8df0a8', r: '18px', soft: 'rgba(255,255,255,.18)', veil: 'rgba(0,0,0,.45)', ...game.theme };
  for (const [name, value] of Object.entries(theme)) root.style.setProperty(`--${name}`, value);
  root.style.setProperty('--font', `"${game.font.name}"`);
  new FontFace(game.font.name, `url(${game.font.url})`).load().then((f) => { document.fonts.add(f); if (state === 'home' && !$('.home').hidden) home(); }).catch(() => {});
  root.innerHTML = `<div class="stage"><i class="notch"></i><canvas></canvas>
    <div class="hud"><div class="score"></div><div class="sub"></div></div>
    <button class="corner l back" aria-label="Back">${ICON.back}</button><button class="corner r halt" aria-label="Pause" hidden>${ICON.pause}</button>
    <div class="panel home in"></div><div class="panel over dim in" hidden></div><div class="panel page solid in" hidden></div><div class="panel choose dim in" hidden></div>
    <div class="panel paused dim" hidden></div>
    <button class="corner r mute" aria-label="Sound"></button><canvas class="fx"></canvas></div>`;
  document.body.append(root);
  const $ = (q) => root.querySelector(q);
  const stage = $('.stage'), canvas = $('canvas'), ctx = canvas.getContext('2d'), fx = $('.fx'), fxc = fx.getContext('2d');

  let state = 'home', held = null, mode = modes[0].id, score = 0, scale = 1, zoom = 1, raf = 0, last = 0, revived = false, shake = 0, freeze = 0, ready = false, gone = false;
  let day = dayNumber(), guest = false, loading = false, returned = false, unsaved = 0; // day: whose run it is, also after midnight. guest: a friend's run of another day. returned: just taken up again
  let stars = null; // Apple's question for stars, as long as it may still come
  let asking = false; // the question about the reminder came in this break: no other question and no ad in it
  let said = null, toned = '', bits = [], topped = false; // paper rain over every screen, and whether this round has passed the old best
  let parts = [], pops = [], run = {}, told = 0, slot = null, lasted = 0, before = 0, blamed = null, boosts = {}, stageNo = 1, weekend = null, seen = []; // seen: the surprises this round has met, in order
  let upgrades = amounts(store.get(key('upgrades'), {}), game.upgrades, PRICES.length), coins = number(store.get(key('coins'), 0));
  let prog = repair(store.get(key('progress'), null), game.goals), album = amounts(store.get(key('album'), {}), game.album || [], 99999), found = []; // found: whom this round has brought into the album

  const k = {
    W, H: 780, top: 100, rand: Math.random, store: { get: (n, f) => store.get(key(n), f), set: (n, v) => store.set(key(n), v) },
    // In today's run everyone gets the same, in every other round it's new. One die for each thing: what a player does with one never changes another.
    dice: (what) => (fixed() ? diceOf(game, day)(what) : Math.random),
    sfx, calm, get newbie() { return number(store.get(key('games'), 0)) < 3; }, get playing() { return state === 'play'; }, get home() { return state === 'home'; },
    // On the home screen: the free space between the title and the buttons, for the picture.
    get slot() {
      if (slot) return slot;
      const hole = web?.hole(); if (hole) return (slot = { y: (hole.y + hole.h / 2) / scale, h: hole.h / scale });
      const above = ($('.home .tag') || $('.home h1'))?.getBoundingClientRect(), below = $('.home .gap')?.getBoundingClientRect();
      if (!above?.height || !below) return { y: k.H * 0.5, h: 340 };
      const y0 = above.bottom / zoom / scale + 10, y1 = below.bottom / zoom / scale - 8;
      return (slot = { y: (y0 + y1) / 2, h: Math.max(60, y1 - y0) });
    }, get score() { return score; }, get mode() { return mode; },
    get day() { return state === 'home' ? dayNumber() : day; }, // whose run this is: after midnight still the one it began as
    get weekend() { return weekend; }, // what is special from Friday to Sunday. The round it began with keeps it, today's run has none
    setScore(n) { if (n !== score && n) { const s = $('.score'); s.classList.add('bump'); requestAnimationFrame(() => requestAnimationFrame(() => s.classList.remove('bump'))); } score = n; $('.score').textContent = n; },
    // What happened, for the goals: count adds up, peak keeps the highest.
    count(stat, n = 1) { if (loading) return; run[stat] = (run[stat] || 0) + n; goalCheck(); },
    peak(stat, n) { if (!loading && n > (run[stat] || 0)) { run[stat] = n; goalCheck(); } },
    get look() { return looks.find((l) => l.name === chosen && mine(l)) || looks[0]; },
    get feast() { return feast(); }, // for the first screen: { days, of, last } while a festival lasts
    has: (id) => boosts[id] || 0,
    up: (id) => (state === 'home' || fixed() ? 0 : upgrades[id] || 0), // the daily run is equal for everyone
    // A new stage. With `pick`, the player chooses a boost first and the game waits.
    stage(name, line = '', pick = false) {
      if (loading) return;
      stageNo++; unsaved = 99;
      if (pick && state === 'play' && choose(name, line)) return;
      k.title(name, line); sfx.win(); native.haptic('success'); },
    // The colour of the numbers above the game, for a moment when it's darker or lighter than usual. Nothing: as always.
    tone(color = '') { toned = color; root.style.setProperty('--tone', color); root.classList.toggle('toned', !!color && state === 'play'); },
    title(name, line = '') { said = [name, line]; const at = Math.max(k.H * 0.3, k.top + 118), ink = toned || theme.ink; pops.push({ x: W / 2, y: at, text: name, color: ink, size: 40, life: 1.7, halo: theme.halo }); if (line) pops.push({ x: W / 2, y: at + 38, text: line, color: ink, size: 19, life: 2, halo: theme.halo }); },
    add(n) {
      if (loading) return;
      k.setScore(score + n);
      if (!topped && state === 'play' && before > 0 && score > before && !now().daily) { // the moment itself, not only the result
        topped = true; k.say('New best!', theme.accent, 34); rain(26); sfx.win(); native.haptic('success');
      }
    },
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
    // Shows what went wrong: a ring that closes in on the culprit.
    blame(x, y) { blamed = { x, y, t: 0 }; },
    say(text, color, size = 26) { pops = pops.filter((p) => !p.line); pops.push({ x: W / 2, y: k.top + (game.sayAt || 62), text, color, size, life: 1, line: true, halo: theme.halo }); },
    pop(x, y, text, color, size = 30) { for (const o of [...pops].sort((a, b) => b.y - a.y)) if (o.life > 0.35 && Math.abs(o.y - y) < (o.size + size) * 0.55 && Math.abs(o.x - x) < 170) y = o.y - (o.size + size) * 0.56; if (pops.length > 4) pops.shift(); y = Math.max(y, k.top + 34); pops.push({ x: clamp(x, 50, W - 50), y, text, color, size, life: 1 }); },
    over(result = {}) { if (state === 'play' && !loading) end(result); },
    // What this player has met in earlier rounds, so that something new can come early (src/deck.js).
    met: (all) => [].concat(k.store.get('met', [])).filter((x) => all.includes(x)),
    meet(...list) { if (loading) return; if (state === 'play') seen.push(...list); const had = [].concat(k.store.get('met', [])).filter((x) => typeof x === 'string'), now = [...new Set([...had, ...list])]; if (now.length > had.length) k.store.set('met', now); },
    // Somebody for the album. The first of its kind is a small celebration, and stays whatever happens to the round.
    collect(id) {
      const who = game.album?.find((x) => x.id === id), had = album[id] || 0; if (!who || loading) return;
      album[id] = had + 1; k.store.set('album', album); k.say(had ? `${who.name}!` : `New: ${who.name}!`, theme.accent, had ? 28 : 34);
      if (!had) { found.push(who.name); coins += 20; k.store.set('coins', coins); rain(46); sfx.win(); native.haptic('success'); }
    },
  };
  const looks = game.looks || [{ name: 'Classic', at: 1 }];
  let chosen = store.get(key('look'), looks[0].name), picking = null;
  // A look colours every page, not only the game: the choice of boosts, the result, the album. On a dark ground the veil is darker still.
  function wear() {
    const bg = k.look.bg, rgb = bg && [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16)), dark = rgb && rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11 < 128;
    for (const name of ['accent', 'edge']) root.style.setProperty(`--${name}`, k.look[name] || theme[name]);
    root.style.setProperty('--bg', bg || theme.bg); root.style.setProperty('--veil', bg && bg !== theme.bg ? `rgba(${rgb.map((v) => Math.round(dark ? v * 0.55 : v)).join()},.88)` : theme.veil);
  }
  function choose(name, line, ids) { // ids: the same three as before, or leaving and coming back would deal new ones
    const same = (ids || []).map((id) => game.boosts.find((b) => b.id === id)).filter((b) => b && (boosts[b.id] || 0) < b.max);
    const cards = same.length ? same : offer(game.boosts, boosts, prog.level, k.dice(`boost ${stageNo}`), fixed());
    if (!cards.length) return false; // has them all: then only the title
    g.up?.(0, 0, true);
    state = 'choose'; picking = [name, line, cards.map((b) => b.id)];
    sfx.win(); native.haptic('success');
    const list = text('picks', '', 'div'), from = performance.now();
    for (const b of cards) {
      const card = document.createElement('button'), n = boosts[b.id] || 0;
      const words = text('', '', 'div'); words.append(text('', b.name + (n ? ` ${'I'.repeat(n + 1)}` : ''), 'b'), text('', n ? `Once more: ${b.text[0].toLowerCase()}${b.text.slice(1)}` : b.text, 'span'));
      card.append(text('', b.icon, 'i'), words);
      card.onclick = () => {
        if (performance.now() - from < 700 || state !== 'choose') return; // a finger that was still playing
        boosts[b.id] = n + 1;
        sfx.note(7); native.haptic('medium');
        state = 'play'; last = 0; picking = null;
        show(null);
        $('.hud').hidden = false;
        g.boosted?.(b.id);
        unsaved = 99;
        if (returned) steady();
      };
      list.append(card);
    }
    $('.choose').replaceChildren(text('', name, 'h1'), text('tag', line), gap(), text('tag', 'Pick a boost for this round'), list, gap());
    show('choose');
    $('.hud').hidden = true;
    return true;
  }
  const purseLine = () => { const t = text('tag', ''); t.append(coin(), `${coins}. Upgrades stay for good.`); return t; };
  function goalCheck() {
    if (state !== 'play') return;
    const now = goalsNow(prog, game.goals, run);
    now.forEach((o, i) => { if (o.done && !(told & (1 << i))) { told |= 1 << i; toast(`Goal done: ${o.text}`); sfx.note(9); native.haptic('success'); } });
  }
  const g = game.create(k);

  function resize() {
    if (site) { const wide = innerWidth, tall = innerHeight; zoom = wide > 600 && tall > 760 ? tall / 760 : wide > tall && tall < 400 ? tall / 400 : 1; root.style.cssText += `;width:${wide / zoom}px;height:${tall / zoom}px;right:auto;bottom:auto;transform-origin:0 0;transform:${zoom !== 1 ? `scale(${zoom})` : 'none'}`; }
    const vw = root.clientWidth, vh = root.clientHeight;
    if (!vw || !vh) return;
    const w = Math.min(vw, vh * 0.62), dpr = Math.min((devicePixelRatio || 1) * zoom, 3);
    stage.style.width = `${w}px`;
    scale = w / W;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(vh * dpr);
    fx.width = canvas.width; fx.height = canvas.height;
    root.style.setProperty('--w', `${w}px`);
    const folded = Math.abs(vh / scale - k.H) > 90;
    k.H = vh / scale;
    k.top = 100 + $('.notch').offsetHeight / scale; // games draw below the score, and the score sits below the notch
    slot = null;
    g.resize?.();
    if (state === 'home') g.reset(mode); // the picture moves along with the title
    else if (folded) pause();
  }

  function rain(n) {
    if (calm) return;
    for (let i = 0; i < n; i++) bits.push({ x: Math.random() * W, y: -20 - Math.random() * 160, vx: (Math.random() - 0.5) * 70, vy: 190 + Math.random() * 190, a: Math.random() * 6, w: (Math.random() - 0.5) * 9, s: 5 + Math.random() * 6, c: [theme.accent, '#ffd23f', '#4cc9f0', '#ff5fa2', '#59d98e', '#ffffff'][i % 6] });
    if (bits.length > 220) bits.splice(0, bits.length - 220);
  }
  // A number that counts up. The last value is always the right one.
  function countUp(el, to, time = 650) {
    if (calm || to < 2) return;
    const from = performance.now(); let was = 0;
    el.textContent = 0;
    const step = () => {
      const u = Math.min(1, (performance.now() - from) / time), v = Math.round(to * (1 - (1 - u) ** 3));
      if (gone || state !== 'over') { el.textContent = to; return; }
      if (v !== was) { el.textContent = v; was = v; }
      if (u < 1) requestAnimationFrame(step); else sfx.note(8);
    };
    requestAnimationFrame(step);
  }
  const coin = () => text('coin', '', 'i');

  const button = (label, run, alt) => {
    const b = document.createElement('button');
    b.className = alt === 'go' ? 'btn go' : alt ? 'btn alt' : 'btn';
    b.textContent = label;
    b.onclick = () => { wakeAudio(); sfx.tick(); native.haptic('light'); run(b); };
    return b;
  };
  const text = (cls, t, tag = 'p') => Object.assign(document.createElement(tag), { className: cls, textContent: t });
  const gap = () => text('gap', '', 'div');
  const best = (m = mode) => number(k.store.get(`best.${m}`, 0)), played = () => number(k.store.get('games', 0));
  const today = (name, day = dayNumber()) => { const t = k.store.get(name, null); return t && t.day === day ? { ...t, score: number(t.score) } : null; };
  const streak = () => streakOf(k.store.get('streak', null), dayNumber()); // for the first screen, too: { days, played, missed, saved }
  // Today counts for the streak from the first points on, also in a round that waits. `gift` is the day of the last daily gift: it comes with the first result of a day.
  function markDay(paid = false) {
    const was = k.store.get('streak', null), t = dayNumber(), gift = Number.isFinite(was?.gift) ? was.gift : was?.last, next = { ...nextStreak(was, t), gift: paid ? t : gift ?? 0 };
    if (JSON.stringify(next) !== JSON.stringify(was)) k.store.set('streak', next);
    lightUp(t);
    return gift !== t;
  }
  // A round that was left in the middle and can go on, or null. For the first screen: { score, stageNo, boosts, weekend, … }, so "Continue from day 7" is `${game.unit} ${waiting().stageNo}`.
  const left = () => kept(k.store.get('saved', null), game), waiting = () => { const o = g.load && left(); return o?.game ? o : null; };
  // A label too long for one line of its button gets smaller letters, down to 70%. Only then may it break. Gum Panic's wide letters need this.
  const snug = (b) => {
    const st = b.style, wide = () => b.scrollWidth > b.clientWidth; st.fontSize = ''; st.whiteSpace = 'nowrap';
    for (let full = parseFloat(getComputedStyle(b).fontSize), s = full; wide() && s > full * 0.7;) st.fontSize = `${--s}px`;
    if (wide()) st.fontSize = st.whiteSpace = '';
  };
  function show(name) {
    const page = name && $(`.${name}`), fresh = page?.hidden;
    for (const p of ['home', 'over', 'paused', 'page', 'choose']) $(`.${p}`).hidden = p !== name;
    root.classList.toggle('toned', !!toned && !name);
    $('.halt').hidden = state !== 'play' || !!name;
    if (!name || name === 'paused') $('.mute').hidden = !name; // the sound can be switched off in the pause, too
    if (!page) return;
    page.querySelectorAll('.btn,.known h1').forEach(snug);
    if (fresh) page.scrollTop = 0;
    page.classList.remove('tight'); if (name === 'over' && page.scrollHeight > page.clientHeight + 1) page.classList.add('tight'); // too little room for everything: only the goals that are done
  }

  // The ways into a round, the best one first: a round that waits, today's run, a new game. Whoever is still learning plays normal rounds first, and a run that is over moves to the end.
  function ways(fest) {
    const saved = waiting(), [normal, special] = modes, from = headStart();
    const icon = (x) => text('icon', x.icon, 'i'), names = (list) => list.flatMap((x, i) => [i ? ' and ' : '', icon(x), ` ${x.name}`]);
    const say = (b, ...lines) => { for (const l of lines) if (l) { const t = text('', ' ', 'small'); t.append(...[l].flat()); b.append(t); } return b; }; // the space is for those who have it read to them
    const done = special.daily && today('daily'), mine = special.seeded && today('today'), left = triesLeft(), over = !!done || (!!special.seeded && !left), on = special.daily && g.halfway?.(), two = brings(game, dayNumber());
    const first = !k.newbie && !over && !saved;
    const tries = !special.seeded ? 'one try' : `${left} ${left === 1 ? 'try' : 'tries'}${left < TRIES ? ' left' : ''}`, about = mine?.score ? `Best today ${mine.score}, ${tries}` : on ? '' : `The same for everyone, ${tries}`;
    const result = done || (mine?.score ? mine : null), send = (b) => share(resultLine(game, done ? { ...done, of: special.of } : mine), b);
    const daily = over ? (result ? say(button(`Today: ${result.score}`, send, true), 'Share it') : button(`${special.label}: back tomorrow`, () => toast('All three tries are used. A new run comes tomorrow'), true))
      : say(button(on ? `${special.label}: ${on}` : special.label, () => play(special.id), !first), saved ? [...two.flatMap((x) => [icon(x), ' ']), on ? '' : tries] : names(two), first && about);
    const fresh = saved ? say(button('New game', () => play(normal.id), true), fest ? fest.name : `From ${game.unit} ${from}`)
      : say(button(from > 1 ? `Play from ${game.unit} ${from}` : normal.label, () => play(normal.id), first), fest && fest.name);
    const list = !saved ? (first ? [daily, fresh] : [fresh, daily]) : [say(button('Continue', () => play(normal.id, true)), `From ${game.unit} ${saved.stageNo}, with ${saved.score} point${saved.score === 1 ? '' : 's'}`), text('two', '', 'div')];
    if (saved) list[1].append(...(over ? [fresh, daily] : [daily, fresh]));
    if (over && two.length) { const soon = text('soon', 'Tomorrow: '); soon.append(...names(brings(game, dayNumber() + 1))); list.push(soon); }
    return list;
  }

  let shownDay = 0, ranking = null;
  function home() {
    if (!waiting() && left()) toast(settled(settle())); // lost in the last moment, or the game can't open it any more
    state = 'home'; weekend = null;
    score = 0;
    run = {};
    mode = modes[0].id;
    k.rand = Math.random;
    slot = null;
    parts = []; pops = [];
    shownDay = dayNumber(); ranking = null;
    $('.hud').hidden = true;
    $('.back').hidden = !onExit;
    $('.mute').hidden = false;
    const p = $('.home');
    const knows = played() > 0 || !!waiting(), fest = knows && game.weekend?.(dayNumber()), { days, missed } = streak(), late = missed && days > 1, lights = knows && fest?.until && !owned().includes(game.feast?.look) ? feast() : null;
    p.classList.toggle('known', knows); p.classList.toggle('full', !!fest || late); p.classList.toggle('packed', !!fest && late); // more to say than usual: a small screen shows fewer goals, so that the picture keeps its place
    p.replaceChildren(text('', game.name, 'h1'));
    if (!knows) p.append(text('tag', game.tag), gap(), button(modes[0].label, () => play(modes[0].id))); // somebody new sees only the game and one big button
    else {
      if (fest) { const line = text('tag fest', ''); line.append(text('', `${fest.name}${fest.until ? `, ${fest.until}` : new Date().getDay() ? ', until Sunday' : ''}`, 'b'), lights && lights.days < lights.of ? `${lights.days}/${lights.of} lanterns. Play on ${lights.of} days to keep the ${lights.look} meadow` : fest.how); p.append(line); }
      p.append(gap());
      const card = goalCard(goalsNow(prog, game.goals)), top = text('goal top', '', 'div');
      top.append(text('', `Best ${best()}`, 'b'), text('', '', 'span'), text('', days > 1 ? `${days} day streak` : '', 'b'));
      if (days > 1) { const week = text('week', '', 'span'); week.append(...weekOf(k.store.get('streak', null), dayNumber()).map((how) => text(how, '', 'i'))); top.append(week); }
      if (late) card.prepend(text('keep', `You missed yesterday. Play today and your ${days} days go on`, 'div'));
      card.prepend(top);
      p.append(card, ...ways(fest));
    }
    const row = text('small', '', 'div');
    const link = (label, go) => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { wakeAudio(); sfx.tick(); go(b); }; row.append(b); return b; };
    const tiles = text('tiles', '', 'div');
    const tile = (icon, label, go, dot) => { const b = document.createElement('button'); b.append(text('pic', icon, 'i'), ...[label].flat()); if (dot) b.className = 'dot'; b.onclick = () => { wakeAudio(); sfx.tick(); native.haptic('light'); go(b); }; tiles.append(b); };
    if (played()) { // nothing to buy or dress up before the first round
      const purse = text('purse', '', 'span'); purse.append(coin(), String(coins)); // the coin stays with its number
      tile('🛠️', coins ? ['Upgrades ', purse] : 'Upgrades', () => upgradesPage(), canBuy());
      tile('🎨', 'Looks', looksPage, newLooks().length > 0);
      if (game.album) tile('🐑', `Flock ${known()}/${flock.length}`, flockPage, caught() > k.store.get('seenFlock', -1)); // a dot also before the first visit
      ranking = () => { tile('🏆', 'Ranking', () => (native.hasBoards() ? native.showBoards() : toast('Game Center isn’t ready yet'))); ranking = null; }; // Apple says only after a moment who is signed in
      if (native.hasBoards() || store.get('boards', false)) ranking(); // whoever was signed in last time: at once, or the tiles would move under the finger
      p.append(tiles);
    }
    if (headStart() > 1) link(`From ${game.unit} 1`, () => play('main', null, true));
    bell = native.isNative && knows ? link('', () => remindMe(!reminding())) : null; paintBell();
    if (web?.store) link('iPhone app', () => { location.href = web.store; });
    link('Privacy', privacyPage);
    p.append(row);
    show('home');
    g.reset(mode);
    plan();
  }

  // The daily reminder. The next seven messages are planned anew whenever something in them may have changed; src/remind.js says when they come and what they say.
  let bell = null, allowed = true; // the small link on the first screen, and whether the phone lets us
  const reminding = () => !!k.store.get('remind', false) && allowed, paintBell = () => { if (bell) bell.textContent = reminding() ? 'Reminder on' : 'Remind me'; };
  const clock = () => { const t = new Date(); return { day: dayNumber(t), minute: t.getHours() * 60 + t.getMinutes(), now: t.getTime() }; };
  const begun = () => triesLeft() < TRIES || !!today('today') || !!today('daily') || !!g.halfway?.(); // today's run is no news any more
  function letters() {
    const t = clock(), told = came(k.store.get('told', []), t);
    const list = messages(game, { ...t, times: k.store.get('times', []), played: begun(), told: told.length > 0, preview: (day) => game.preview(diceOf(game, day)), row: (day) => { const was = k.store.get('streak', null); return was?.last === day ? 0 : nextStreak(was, day).count; } });
    return { list, told: [...told, ...list.map((m) => [m.day, m.at.getHours() * 60 + m.at.getMinutes(), m.at.getTime()])] };
  }
  async function plan() {
    if (!native.isNative || !k.store.get('remind', false)) return;
    const { list, told } = letters(); k.store.set('told', told);
    allowed = await native.remind(list); paintBell();
  }
  const hourOf = (m) => `${m.day === dayNumber() ? 'today' : 'tomorrow'} at ${m.at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  async function remindMe(on) { // somebody's own decision, here or on the first screen: from then on the game never asks by itself
    k.store.set('reminded', true);
    const { list, told } = letters(), ok = await native.remind(on ? list : null, on);
    k.store.set('remind', on && ok); k.store.set('told', on && ok ? told : came(k.store.get('told', []), clock())); allowed = true; paintBell();
    toast(!on ? 'Reminder off' : ok ? `Reminder on: ${hourOf(list[0])}` : 'Allow notifications in Settings');
  }
  // Asked by itself once, on the result of somebody's second finished today's run (in total) or later. With what it would really say tomorrow, and two answers that are equally easy.
  function askReminder(o) {
    asking = true; k.store.set('reminded', true);
    const p = $('.over'), m = letters().list.find((x) => x.day > dayNumber()), big = text('big', o.score, 'div'), note = text('letter', '', 'div'), words = text('', '', 'div'), top = text('', m.title, 'b');
    big.style.setProperty('--n', Math.max(3, String(o.score).length)); top.append(text('', hourOf(m).replace('t', 'T').replace(' at', ','), 'small')); words.append(top, text('', m.body, 'span')); note.append(text('', game.icon, 'i'), words);
    const answer = (label, yes) => button(label, async () => {
      results(o); if (!yes) return;
      root.classList.add('busy'); try { await remindMe(true); } finally { root.classList.remove('busy'); } // Apple's question lies over the result, and nothing under it reacts
    }, true);
    p.classList.remove('best');
    p.replaceChildren(big, text('cause', o.cause), gap(), text('tag', 'Shall we tell you what tomorrow brings?'), note, text('fine', 'One message a day at most, and none after a week away. You can switch them off on the first screen.'), gap(), answer('Yes, remind me', true), answer('No thanks', false));
    reveal(p);
  }

  function goalCard(now, xp) {
    const card = text('card', '', 'div');
    for (const o of now) {
      const row = text(o.done ? 'goal done' : 'goal', '', 'div');
      row.append(text('', o.text, 'span'), text('', o.done ? 'Done' : `${o.have}/${o.n}`, 'b'));
      card.append(row);
    }
    const level = text('level', '', 'div'), bar = text('bar', '', 'div'), fill = document.createElement('i');
    bar.append(fill);
    level.append(text('', `Rank ${prog.level}`, 'b'), bar);
    if (xp) level.append(text('', `+${xp}`, 'b'));
    card.append(level);
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = `${(prog.xp / needed(prog.level)) * 100}%`; }));
    return card;
  }

  const canBuy = () => game.upgrades.some((u) => PRICES[upgrades[u.id] || 0] <= coins);
  // A feast that lasts longer than a weekend (`feast` in the game: { on(day), days, look }): every day on which somebody plays counts, and after `days` of them a look is theirs for good.
  const owned = () => { const list = k.store.get('own', null); return Array.isArray(list) ? list : []; }, mine = (l) => (l.gift ? owned().includes(l.name) : l.at <= prog.level);
  function feast(day = dayNumber()) {
    const now = game.feast?.on(day); if (!now) return null;
    const was = k.store.get('feast', null), same = was?.from === now.from; return { days: same ? Math.min(number(was.days), game.feast.days) : 0, last: same ? number(was.last) : 0, of: game.feast.days, look: game.feast.look, from: now.from };
  }
  function lightUp(day) {
    const f = feast(day); if (!f || f.last === day || f.days >= f.of) return;
    k.store.set('feast', { from: f.from, days: f.days + 1, last: day }); if (f.days + 1 >= f.of && !owned().includes(f.look)) k.store.set('own', [...owned(), f.look]);
  }
  const newLooks = () => looks.filter((l) => l.at > 1 && l.at <= prog.level && l.at > number(k.store.get('seenLooks', 1)));
  // What the next ranks bring: something to look forward to.
  function ahead() {
    const next = [...game.boosts.filter((b) => (b.at || 1) > prog.level).map((b) => [b.at, `${b.icon} ${b.name}`]), ...looks.filter((l) => l.at > prog.level).map((l) => [l.at, `🎨 ${l.name}`])].sort((a, b) => a[0] - b[0])[0];
    return next && `Rank ${next[0]} brings ${next[1]}`;
  }

  function upgradesPage(back = home) {
    const list = text('looks', '', 'div');
    for (const u of game.upgrades) {
      const n = upgrades[u.id] || 0, price = PRICES[n], b = document.createElement('button'), name = text('', u.name, 'span');
      name.append(text('', u.text, 'em'), text('pips', '●'.repeat(n) + '○'.repeat(PRICES.length - n), 'span'));
      const cost = text('', price ? String(price) : 'Full', 'small'); if (price) cost.prepend(coin());
      b.append(text('pic', u.icon, 'i'), name, cost);
      b.disabled = !price || coins < price;
      b.onclick = () => {
        coins -= price; upgrades[u.id] = n + 1;
        k.store.set('coins', coins); k.store.set('upgrades', upgrades);
        sfx.win(); native.haptic('success'); rain(24); upgradesPage(back);
      };
      list.append(b);
    }
    const saved = !!waiting(); // buying something must not cost the round that waits
    $('.page').replaceChildren(text('', 'Upgrades', 'h1'), purseLine(), list, gap(), button(saved ? 'Continue' : 'Play', async (b) => { if (state === 'over') { b.disabled = true; await maybeAd(); } if (!gone && state !== 'play') play(modes[0].id, saved); }), button('Back', () => back(), true));
    $('.back').hidden = true; $('.mute').hidden = true; $('.hud').hidden = true;
    show('page');
  }

  function looksPage() {
    k.store.set('seenLooks', prog.level);
    const list = text('looks', '', 'div');
    for (const l of looks) {
      if (l.gift && !mine(l) && !feast()) continue; // nobody has to look at what can't be had
      const b = document.createElement('button'), dot = document.createElement('i'), open = mine(l);
      dot.style.background = l.dot;
      b.disabled = !open;
      b.setAttribute('aria-pressed', k.look === l);
      b.append(dot, text('', l.name, 'span'), text('', open ? (k.look === l ? 'On' : '') : l.hint || `Rank ${l.at}`, 'small'));
      b.onclick = () => { chosen = l.name; k.store.set('look', chosen); wear(); sfx.note(4); looksPage(); };
      list.append(b);
    }
    $('.page').replaceChildren(text('', 'Looks', 'h1'), text('tag', 'Every rank brings something new.'), list, gap(), button('Done', home));
    $('.back').hidden = true; $('.mute').hidden = true;
    show('page');
  }

  // Who has been caught so far. The others are only shadows, with a hint where to look. Who only comes at certain times (when) has a part of the page for itself:
  // a flock that was full before stays full.
  const flock = (game.album || []).filter((a) => !a.when), guests = (game.album || []).filter((a) => a.when);
  const known = (list = flock) => list.filter((a) => album[a.id]).length, caught = () => Object.keys(album).length;
  function flockPage() {
    k.store.set('seenFlock', caught());
    const part = (list, words) => { // the line that answers a tap stays next to its sheep
      const line = text('tag two-lines', words), box = text('flock', '', 'div');
      for (const who of list) {
        const b = document.createElement('button'), pic = document.createElement('canvas'), c = pic.getContext('2d'), n = album[who.id] || 0, when = who.when?.(dayNumber()), hint = when?.line || who.hint;
        pic.width = 192; pic.height = 156; c.translate(97, 96); c.scale(3, 3); game.portrait(c, who.id);
        b.append(pic, text('', n ? who.name : when?.tag || '?', 'span')); b.className = n ? '' : 'no'; b.setAttribute('aria-label', n ? who.name : `Not found yet. ${hint}`);
        b.onclick = () => { wakeAudio(); sfx.note(n ? 6 : 2); line.textContent = n ? `${who.name}: ${hint[0].toLowerCase()}${hint.slice(1)}. Caught ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}` : hint; };
        box.append(b);
      }
      return [line, box];
    };
    const near = guests.filter((a) => album[a.id] || a.when(dayNumber()).soon); // nobody has to look at a gap for a year
    const foot = text('foot', '', 'div'); foot.append(button('Done', home)); // the way out stays in sight
    $('.page').replaceChildren(text('', `Flock ${known()}/${flock.length}`, 'h1'), ...part(flock, known() ? 'Tap one to see where it lives' : 'Rare sheep look in now and then. Who will be your first?'),
      ...(near.length ? [text('', `Weekend sheep ${known(near)}/${near.length}`, 'h2'), ...part(near, 'Each one looks in from Friday to Sunday, on its own weekend')] : []), gap(), foot);
    $('.back').hidden = true; $('.mute').hidden = true;
    show('page');
  }

  function privacyPage() {
    const parts = [text('', 'Privacy', 'h1'), ...(web || site ? (web || site).privacy.map((x) => text('long', x)) : [text('long', 'Your scores, goals and settings stay on this phone. There is no account and we collect nothing ourselves.'), text('long', 'Ads come from Unity LevelPlay and its ad networks, which use device data such as your IP address to show and count them. If you use Game Center, Apple receives your scores for the rankings.')])];
    parts.push(gap()); if (!site) parts.push(button('Read the full policy', () => native.openLink('https://github.com/ronikriger/pocket-arcade/blob/HEAD/PRIVACY.md'), true));
    if (native.privacyChoices()) parts.push(button('Ad choices', () => askAboutAds((yes) => { native.changeChoice(yes); privacyPage(); }), true));
    $('.page').replaceChildren(...parts, button('Done', home));
    $('.back').hidden = true; $('.mute').hidden = true;
    show('page');
  }

  // In Europe people say before the first ad whether it may be picked for them. Both answers are equally easy, and the game stays the same.
  function askAboutAds(then) {
    const from = state, answer = (yes) => (then ? then(yes) : from === 'over' ? ($('.back').hidden = false, show('over')) : home());
    return new Promise((done) => {
      const choice = (label, yes) => button(label, () => { answer(yes); done(yes); }, true);
      $('.page').replaceChildren(text('', 'Ads keep this game free', 'h1'), text('long', 'May our ad partners use data from this phone to pick ads that fit you?'), text('long', 'If not, you see the same ads as everybody else. The game doesn’t change, and you can switch any time under Privacy.'),
        gap(), choice('Yes, pick ads for me', true), choice('No, the same as everybody', false));
      $('.back').hidden = true; $('.mute').hidden = true;
      show('page');
      if (then) return;
      $('.page').style.pointerEvents = 'none'; // it comes by itself: a finger on its way to another button must not answer
      setTimeout(() => { $('.page').style.pointerEvents = ''; }, 800);
    });
  }

  function play(m, go, first = false, of = dayNumber()) { // go: on with the round that waits. of: another day's run
    guest = of !== dayNumber() && !!modes.find((x) => x.id === m)?.seeded;
    if (!guest && modes.find((x) => x.id === m)?.seeded) { if (!triesLeft()) { m = modes[0].id; go = true; } else useTry(1); }
    $('.toast')?.remove();
    mode = m; picking = null;
    const saved = go && !fixed() ? waiting() : null, old = saved || fixed() ? null : settle();
    revived = !!saved?.revived; stars = null; asking = false; day = guest ? of : dayNumber(); seen = []; returned = !!saved; unsaved = 0;
    parts = []; pops = []; bits = []; topped = false; run = saved?.run || {}; told = 0; lasted = 0; blamed = null; freeze = 0; ready = false; found = saved?.found || []; boosts = saved?.boosts || {}; paid = saved?.paid || 0; stageNo = saved?.stageNo || 1;
    goalsNow(prog, game.goals, run).forEach((o, i) => { if (o.done) told |= 1 << i; });
    k.rand = k.dice('rest'); weekend = fixed() ? null : saved ? saved.weekend : game.weekend?.(dayNumber()) || null;
    state = 'play'; // before reset: games set up a demo scene when nobody is playing
    k.setScore(0);
    k.sub(k.newbie ? game.hint : '');
    g.reset(mode);
    before = guest ? 0 : now().seeded ? today('today')?.score || 0 : Math.min(best(m), saved?.before ?? Infinity);
    if (saved) {
      k.setScore(saved.score); loading = true;
      let fits = false; try { g.load(plain(saved.game)); g.draw(ctx); fits = !!plain(g.save()); } catch { /* from another version, or broken */ }
      loading = false; seen = saved.seen; k.setScore(saved.score); parts = []; pops = []; shake = freeze = 0;
      if (!fits) { toast(settled(settle())); return home(); }
    }
    topped = score > before; // a continued round that already has the record
    $('.hud').hidden = false;
    $('.back').hidden = false;
    $('.mute').hidden = true;
    show(null);
    if (saved) return saved.pick ? choose(...saved.pick) || steady() : steady(); // left while choosing: the boost is still theirs
    const from = m === 'main' && !first ? headStart() : 1;
    if (from > 1) { stageNo = from - 1; said = null; g.jump(from, true); if (state === 'play') { stageNo = from - 1; pops = []; k.stage(said?.[0] || `Head start: ${game.unit} ${from}`, said?.[1] || 'Because you know the beginning', true); } } // a head start begins with a boost, and says what is waiting there
    if (now().seeded) pops.push({ x: W / 2, y: k.H * 0.4, text: guest ? "A friend's run" : "Today's run", color: theme.ink, size: 30, life: 1.6 });
    if (old) toast(settled(old));
  }
  // The round that waited, when nobody goes on with it: it counts as if it had ended there. Taken away first, so that it can never count twice.
  function settle() {
    const o = left(); if (k.store.get('saved', null) !== null) k.store.set('saved', null);
    if (!o) return null;
    const id = modes[0].id; k.store.set(`best.${id}`, Math.max(best(id), o.score)); native.submitScore('best', o.score);
    credit(o); return o;
  }
  const settled = (o) => (o ? `The round that waited counts: ${o.score} point${o.score === 1 ? '' : 's'}` : '');

  // Good players don't have to sit through the easy beginning again: they start at a third of their deepest stage.
  const headStart = () => { const d = number(k.store.get('deepest', 0)), at = Math.min(Math.ceil(d / 3), 8); return d < 5 ? 1 : game.startAt?.(at) ?? at; };
  const TRIES = 3; // for the daily run, so that it can't be learned by heart
  const useTry = (n) => k.store.set('tries', { day: dayNumber(), used: TRIES - triesLeft() + n });
  const triesLeft = () => { const t = k.store.get('tries', null); return t?.day === dayNumber() ? Math.max(0, TRIES - number(t.used)) : TRIES; };

  // From here on the score counts, whatever happens to the app.
  function bank() {
    if (now().seeded) { if (!guest && !(score < today('today', day)?.score)) k.store.set('today', { day, score, stage: stageNo, seen: [...seen] }); } // the best try, with what it met
    else if (!now().daily) k.store.set(`best.${mode}`, Math.max(best(), score));
  }
  let paid = 0; // the part of the score that has been paid out in coins, when a round goes on after a second chance
  // What a round is worth: experience, goals, coins, the count of rounds. A second chance is still the same round.
  function credit(o, { deep = true, bonus = 0, gift = 0 } = {}) {
    if (!o.revived) { const a = adBook(); k.store.set('games', played() + 1); store.set('ads', { ...a, games: a.games + 1 }); } // every round counts, wherever the player goes from here
    if (deep) k.store.set('deepest', Math.max(number(k.store.get('deepest', 0)), o.stageNo));
    const r = finish(prog, game.goals, { ...o.run, score: Math.max(o.run.score || 0, o.score) }, o.score, game.par, bonus);
    r.coins = Math.max(3, coinsFor(o.score - o.paid, game.par, o.stageNo)); r.gift = gift;
    prog = r.state; coins += r.coins + r.gift;
    k.store.set('progress', prog); k.store.set('coins', coins);
    return r;
  }
  const aired = () => { const a = adBook(), t = Math.round(lasted); lasted -= t; if (t) store.set('ads', { ...a, played: a.played + t }); }; // how long somebody has played, for the ads
  function end({ note = '', cause = '', canRevive = true, marks, quick = false } = {}) {
    state = 'over'; $('.halt').hidden = true;
    const { daily: isDaily, seeded } = now(), old = before, record = !isDaily && score > old;
    if (!fixed()) k.store.set('saved', null); // a round that waits is another one than today's run
    bank(); aired();
    if (isDaily) k.store.set('daily', { day, score, marks });
    k.peak('score', score);
    // Paid out at once: whoever leaves before the result screen has earned it too.
    const firstToday = !guest && markDay(true), row = streak(), r = credit({ score, run, revived, stageNo, paid }, { deep: !isDaily, bonus: firstToday ? 20 * Math.min(row.days, 5) : 0, gift: firstToday ? streakCoins(row.days) : 0 });
    r.row = row; paid = score; r.lamp = firstToday && feast()?.last === dayNumber(); // today's lantern, told with the first result of the day
    if (guest) r.guest = true;
    else if (fixed() && day !== dayNumber()) r.late = true; // begun before midnight: it counts for yesterday, and yesterday's ranking is closed
    else native.submitScore(isDaily || seeded ? 'daily' : 'best', score);
    const c = clock(); k.store.set('times', noted(k.store.get('times', []), c.day, c.minute));
    if (fixed() && !guest && !quick && !revived) k.store.set('runs', number(k.store.get('runs', 0)) + 1); // finished, not left
    plan();
    setTimeout(() => { if (state === 'over' && !gone) results({ r, note, cause, canRevive, isDaily, seeded, record, old, marks, score, quick }); }, quick ? 250 : blamed || g.linger ? 1500 : 800);
  }

  function results(o) {
    if (native.isNative && fixed() && !guest && !o.quick && number(k.store.get('runs', 0)) > 1 && !k.store.get('reminded', false) && !k.store.get('remind', false)) return askReminder(o);
    const { r, note, cause, canRevive, isDaily, seeded, record, old, marks } = o;
    const p = $('.over'), offer = canRevive && g.revive && !revived && !isDaily && score > 0 && canEarn('again');
    const unlocked = looks.filter((l) => l.at > prog.level - r.levels && l.at <= prog.level && l.at > 1);
    if (r.levels || (record && old)) setTimeout(() => { if (!gone && state === 'over') { sfx.win(); native.haptic('success'); rain(record && old ? 110 : 50); } }, 600);
    p.classList.toggle('best', !!(record && old));
    const card = goalCard(r.now, r.gained), purse = text('coins', '', 'div'), opened = game.boosts.filter((b) => (b.at || 1) > prog.level - r.levels && (b.at || 1) <= prog.level && (b.at || 1) > 1);
    const sum = text('', '', 'span'), total = () => `You have ${coins}`;
    sum.append(coin(), `+${r.coins + r.gift}`, text('', r.gift ? r.row.saved ? `Streak saved: ${r.row.days} days` : `${r.gift} ${r.row.days > 1 ? `for day ${r.row.days} in a row` : 'as a daily gift'}` : total(), 'small'));
    purse.append(sum);
    setTimeout(() => { if (!gone && state === 'over') sfx.coin(); }, 420);
    if (r.coins > 9 && canEarn('double')) {
      const b = document.createElement('button');
      b.textContent = 'Double (ad)';
      b.onclick = async () => {
        if (await watched()) { coins += r.coins; k.store.set('coins', coins); sum.replaceChildren(coin(), `+${r.coins * 2 + r.gift}`, text('', total(), 'small')); b.remove(); sfx.win(); rain(30); }
      };
      purse.append(b);
    }
    card.append(purse);
    const lights = r.lamp && feast(), soon = ahead(), news = [...opened.map((b) => `${b.icon} ${b.name}`), ...unlocked.map((l) => `🎨 ${l.name}`)];
    if (lights) card.append(text('next up', lights.days < lights.of ? `🏮 Lantern ${lights.days} of ${lights.of} lit. The next one tomorrow` : `🏮 All ${lights.of} lit! The ${lights.look} meadow is yours, under Looks`, 'div'));
    if (r.levels) card.append(text('next up', `Rank ${prog.level}!${news.length ? ` New: ${news.join(', ')}` : ''}`, 'div')); // stays there to be read, and covers nothing
    else if (found.length) card.append(text('next up', `New in your flock: ${found.join(', ')}`, 'div'));
    else if (soon && !lights) card.append(text('next', soon, 'div'));
    if (!asking && record && old && played() >= 8 && !store.get('asked', false)) setTimeout(() => { if (state === 'over' && !gone && !root.classList.contains('busy')) { store.set('asked', true); stars = native.askForReview(); } }, 1500); // never into the next round
    const line = isDaily || r.guest ? '' : r.late ? 'That was yesterday’s run. A new one is ready' : record ? (old ? `${seeded ? "Best run today" : 'New best'}! You beat ${old}` : seeded ? 'Your first run today' : 'Your first best score') : score > 0 && old - score <= Math.max(3, old * 0.15) ? `So close! ${old - score + 1} more for ${seeded ? "today's best" : 'a new best'}` : `${seeded ? "Today's best" : 'Best'} ${old}`;
    const big = text('big', score, 'div'); big.style.setProperty('--n', Math.max(3, String(score).length)); countUp(big, score);
    p.replaceChildren(big, text('cause', cause), text('note', [web?.verdict({ score, old, record, seeded, day }) || line, note].filter(Boolean).join('\n')), gap(), card);
    if (offer) {
      p.append(button(native.free() ? 'Keep going' : 'Keep going (ad)', async (b) => {
        if (!(native.free() || await watched()) || state !== 'over' || gone) return;
        revived = true;
        run = Object.fromEntries(game.goals.filter((o) => !o.total && run[o.stat]).map((o) => [o.stat, run[o.stat]])); // records of this round stay, amounts are paid out
        told = 0; blamed = null; unsaved = 99;
        goalsNow(prog, game.goals, run).forEach((o, i) => { if (o.done) told |= 1 << i; });
        state = 'play'; last = 0;
        show(null);
        $('.hud').hidden = false;
        g.revive(); // last: the game may want to show something of its own
        freeze = 0.5;
      }, 'go'));
    }
    // Of today's run people send the best try, and the button says so when that isn't the one on the screen.
    const mine = seeded && { ...(guest ? { score, day, stage: stageNo, seen } : today('today', day)), found: record ? found : [] }, sent = mine || { score, stage: stageNo, seen, best: record && old > 0, found };
    if (web) web.ending(p, { score, seeded, day, sent: sent.score, left: guest ? Infinity : triesLeft(), again: () => play(mode, false, false, guest ? day : undefined), button, send: (b) => share(resultLine(game, sent), b) });
    else if (isDaily) p.append(button('Share', (b) => share(resultLine(game, { score, day, marks, of: now().of }), b)), button('Done', home, true));
    else {
      p.append(button(seeded && !guest ? (triesLeft() ? `Again (${triesLeft()} left today)` : waiting() ? 'Continue' : 'Play') : 'Again', async (b) => { b.disabled = true; await maybeAd(); if (!gone && state === 'over') play(mode, false, false, guest ? day : undefined); }));
      const two = text('two', '', 'div'), can = canBuy();
      const word = guest ? 'Share' : seeded ? (!triesLeft() ? 'Share today' : record ? 'Share' : `Share ${mine.score}`) : record && old ? 'Share best' : found.length ? 'Share my find' : 'Share'; // short: Gum Panic's letters are wide
      two.append(button(can ? 'Upgrade!' : 'Upgrades', () => upgradesPage(() => { sum.replaceChildren(coin(), total()); $('.back').hidden = false; show('over'); }), true)); if (!site) two.append(button(word, (b) => share(resultLine(game, sent), b), true));
      p.append(two);
    }
    reveal(p);
  }
  function reveal(p) {
    $('.back').hidden = false;
    $('.hud').hidden = true;
    show('over');
    p.style.pointerEvents = 'none'; // the finger may still be playing: no accidental button, above all no ad
    setTimeout(() => { p.style.pointerEvents = ''; }, 1000);
  }

  const canEarn = (what) => !web && native.offers(what, played(), due());
  // While an ad is on its way or on the screen, nothing else reacts.
  async function during(ad) { root.classList.add('busy'); try { await stars; return await ad(toast); } finally { root.classList.remove('busy'); } }
  // An ad by choice. Afterwards there's peace for a while, too.
  async function watched() {
    const how = await during((say) => native.rewarded(say, () => noteAd()));
    if (how === 'failed') toast('No ad right now');
    else noteAd({ took: Math.max(adBook().took, native.adTook()) });
    if (how === 'closed') toast('Only an ad you finish counts');
    return how === 'earned';
  }
  const adBook = () => { const a = store.get('ads', null); return { games: number(a?.games), at: number(a?.at), played: number(a?.played), took: number(a?.took) }; }; // what has been played since the last ad, and how long that was
  const noteAd = (what) => store.set('ads', { ...adBook(), at: Date.now(), ...what }); // already when it comes up: whoever quits the game out of a long one isn't met by the next
  const due = () => { const a = adBook(); return adDue({ gamesEver: played(), gamesSinceAd: a.games, secondsSinceAd: (Date.now() - a.at) / 1000, playedSinceAd: a.played, lastAd: a.took }); };
  async function maybeAd() {
    if (stars || asking || web) return; // whoever was just asked something gets the ad after the next round
    const begin = { games: 0, played: 0 };
    if (due() && (await during((say) => native.interstitial(say, () => noteAd({ ...begin, took: 0 }))))) noteAd({ ...begin, took: native.adTook() });
  }

  async function share(message, b) {
    const how = await native.share(message);
    if (how === 'copied') { const was = b.textContent; b.textContent = 'Copied'; setTimeout(() => { b.textContent = was; }, 1200); }
    if (how === 'failed') toast(message);
  }
  function toast(message, time = 1900) {
    $('.toast')?.remove();
    const t = text(state === 'play' ? 'toast low' : 'toast', message, 'div');
    stage.append(t);
    setTimeout(() => t.remove(), time);
  }

  const plain = (v) => JSON.parse(JSON.stringify(v ?? null));
  const keeps = () => { if (!g.save || !g.load || fixed()) return null; try { return plain(g.save()); } catch { return null; } }; // today's run is played in one go
  // From the first points on a round is worth something. Says whether it can be taken up again.
  function save() {
    if (!['play', 'paused', 'choose'].includes(state) || !(score > 0)) return false;
    unsaved = 0; aired(); if (!guest && !streak().played) { markDay(); plan(); }
    if (fixed() || !g.save || !g.load) { bank(); return false; } // iOS closes apps in the background without asking
    const data = keeps(); // null: already lost. It still counts, at the next start at the latest
    k.store.set('saved', { game: data, score, before, paid, revived, run, boosts, stageNo, seen, weekend, found, pick: state === 'choose' ? picking : null });
    return !!data;
  }
  function pause() {
    if (state !== 'play') return;
    g.up?.(0, 0, true);
    if (state !== 'play') return; // letting go can end the round
    state = 'paused'; ready = false;
    const p = $('.paused'), two = text('two', '', 'div'), { seeded, daily } = now(), stays = !(score > 0) || daily || keeps(), ask = score > 0 ? sure : (label, run) => button(label, run, true);
    if (!daily && (!seeded || guest || triesLeft())) two.append(ask(seeded && !guest ? `Again (${triesLeft()} left)` : 'Start over', startOver));
    two.append(stays ? button('Home', leave, true) : sure('End round', leave));
    p.replaceChildren(gap(), text('', 'Paused', 'h1'), text('tag', score > 0 ? `${score} so far` : game.hint || game.tag), gap());
    if (played()) p.append(goalCard(goalsNow(prog, game.goals, run)));
    p.append(button('Continue', resume), two, gap());
    show('paused');
    p.style.pointerEvents = 'none'; setTimeout(() => { p.style.pointerEvents = ''; }, 300); // the finger may still be playing
  }
  // Time stands still for a moment to find one's place again, or until the finger is back.
  function resume() {
    if (state !== 'paused') return;
    state = 'play'; show(null);
    steady();
  }
  function steady() {
    returned = false; last = 0; freeze = 0.5;
    if (g.resumed) return g.resumed(); // waits for the finger by itself
    freeze = 1.2; ready = true;
    pops = pops.filter((p) => !p.line); pops.push({ x: W / 2, y: k.H * 0.4, text: 'Ready?', color: toned || theme.ink, size: 40, life: 1.3, line: true, halo: theme.halo });
  }
  // A new round from the pause. The old one counts, as it does for whoever leaves.
  function startOver() {
    if (state !== 'paused') return;
    const again = mode, of = guest ? day : undefined;
    if (score > 0) end({ cause: 'You stopped here', canRevive: false, quick: true }); else giveBack();
    play(again, false, false, of);
  }
  // What can't be taken back asks once more, on the button itself.
  const sure = (label, run) => {
    let asked = -1e9;
    return button(label, (b) => {
      const since = performance.now() - asked; if (since > 250 && since < 2600) return run(b);
      if (since > 250) asked = performance.now(); b.textContent = 'Really?'; setTimeout(() => { if (performance.now() - asked > 2550) b.textContent = label; }, 2600);
    }, true);
  };
  const hide = () => {
    restAudio(document.hidden);
    if (document.hidden) away(); else if (state === 'home' && !$('.home').hidden && shownDay !== dayNumber()) home(); /* the next morning there is a new run */ else plan();
  };
  const away = () => { pause(); save(); }; // in this order: letting go can still change something, or end the round
  const giveBack = () => { if (now().seeded && !guest && !score && day === dayNumber()) useTry(-1); }; // opened by mistake: that costs nothing
  // Leaving in the middle keeps the round where the game can save it, and counts it where it can't. Also from the pause and while choosing a boost.
  const leave = () => {
    if (state === 'home') return onExit?.();
    if (state === 'play' && score > 0) { g.up?.(0, 0, true); if (state === 'over') return; }
    if (state !== 'over') {
      const waits = save();
      if (score > 0 && !waits && !now().daily) { show(null); $('.hud').hidden = false; end({ cause: 'You stopped here', canRevive: false, quick: true }); return; }
      giveBack();
    }
    home();
  };
  $('.back').onclick = leave;
  $('.halt').onclick = () => { wakeAudio(); sfx.tick(); native.haptic('light'); pause(); };
  const paintMute = () => { $('.mute').innerHTML = store.get('muted', false) ? ICON.muted : ICON.sound; };
  $('.mute').onclick = () => { store.set('muted', !store.get('muted', false)); paintMute(); wakeAudio(); sfx.tick(); };
  paintMute();

  // iOS drops the click of a tap when the next touch follows quickly, and somebody in a hurry stands before a dead button.
  // So a button answers as soon as the finger lifts, and the phone's own click, if it still comes, is ignored.
  const tappable = (el) => el?.closest?.('button,a[href]');
  let pressed = null, answered = -1e9;
  root.addEventListener('pointerdown', (e) => { pressed = e.pointerType === 'mouse' ? null : tappable(e.target); });
  root.addEventListener('pointercancel', () => { pressed = null; });
  root.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') return;
    const b = pressed; pressed = null; answered = performance.now();
    if (b && !b.disabled && tappable(document.elementFromPoint(e.clientX, e.clientY)) === b) b.click();
  });
  root.addEventListener('click', (e) => { if (e.isTrusted && performance.now() - answered < 900) { e.stopPropagation(); e.preventDefault(); } }, true);

  let finger = null;
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / zoom / scale, (e.clientY - r.top) / zoom / scale]; };
  canvas.addEventListener('pointerdown', (e) => {
    wakeAudio();
    if (state !== 'play') return;
    if (finger !== null) { if (!e.isPrimary) return; g.up?.(...at(e), true); } // the phone swallowed the last lift: this touch counts
    if (ready) { ready = false; freeze = 0; pops = pops.filter((p) => p.text !== 'Ready?'); } // back already: time runs again, or a pause would be a free move
    finger = e.pointerId;
    try { canvas.setPointerCapture(finger); } catch { /* synthetic pointer */ }
    g.down?.(...at(e));
  });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId === finger && state === 'play') g.move?.(...at(e)); });
  const lift = (cancelled) => (e) => { if (e.pointerId !== finger) return; finger = null; if (state === 'play') g.up?.(...at(e), cancelled); };
  canvas.addEventListener('pointerup', lift(false));
  canvas.addEventListener('pointercancel', lift(true));
  const lifted = lift(false), lost = lift(true);
  addEventListener('pointerup', lifted); // also when the finger ends up on a button that has just appeared
  addEventListener('pointercancel', lost);
  canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // no magnifier, no double-tap zoom
  const keys = (e) => { // Space plays the one-touch games on a computer, Esc pauses
    if (e.code === 'Escape' && e.type === 'keydown' && !e.repeat) return state === 'paused' ? resume() : pause();
    if (e.code !== 'Space' || e.repeat || e.target.closest?.('button')) return;
    e.preventDefault();
    wakeAudio();
    if (finger === null || finger === 'key') finger = e.type === 'keydown' ? 'key' : null;
    if (state === 'play' && game.oneTouch) g[e.type === 'keydown' ? 'down' : 'up']?.(W / 2, k.H / 2);
  };
  const noMenu = (e) => e.preventDefault();
  root.addEventListener('contextmenu', noMenu);
  addEventListener('keydown', keys);
  addEventListener('keyup', keys);
  addEventListener('resize', resize);
  addEventListener('pagehide', away);
  document.addEventListener('visibilitychange', hide);

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (last || now)) / 1000, 0.034);
    last = now;
    if (state === 'play') lasted += dt;
    if ((state === 'play') !== held) native.playing(held = state === 'play');
    if (freeze > 0) { freeze -= dt; if (freeze <= 0) ready = false; }
    else if (state !== 'paused' && state !== 'choose' && dt > 0) g.update(dt, state);
    // The battery may die at any moment: at most a few seconds are lost. Not under a finger, that would be a moment nobody can come back to.
    if (state === 'play') unsaved += dt;
    if (unsaved > 8 && finger === null && freeze <= 0 && (state === 'play' || state === 'choose')) save();
    if (state !== 'paused') { // whoever pauses at the start of a day can still read afterwards what is new
      for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.vx *= 0.985; p.life -= dt * 1.5; }
      for (const p of pops) { if (!p.line) p.y -= 46 * dt; p.life -= dt * 1.1; }
    }
    parts = parts.filter((p) => p.life > 0);
    pops = pops.filter((p) => p.life > 0);
    shake = Math.max(0, shake - dt * 40);
    const s = canvas.width / W;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.save();
    if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    g.draw(ctx);
    for (const p of parts) { ctx.globalAlpha = clamp(p.life * 1.6, 0, 1); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + p.life * 0.6), 0, TAU); ctx.fill(); }
    if (blamed && (blamed.t += dt) < 1.3) { const r = 22 + Math.max(0, 0.35 - blamed.t) * 260; ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(blamed.x, blamed.y, r, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#e0123c'; ctx.lineWidth = 5; ctx.stroke(); }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of pops) {
      const grow = 1 + Math.min(0.4, Math.max(0, p.life - 0.85) * 3);
      ctx.globalAlpha = clamp(p.life * 2, 0, 1);
      ctx.lineJoin = 'round';
      ctx.fillStyle = p.color;
      ctx.font = `${p.size * grow}px "${game.font.name}", system-ui`;
      const wide = ctx.measureText(p.text).width, fit = Math.min(1, (W - 28) / wide), half = (wide * fit) / 2; // long words shrink and stay on the screen
      if (fit < 1) ctx.font = `${p.size * grow * fit}px "${game.font.name}", system-ui`;
      const px = clamp(p.x, half + 8, W - half - 8), py = Math.max(p.y, state === 'play' ? k.top + 14 : 0); // never over the score
      if (p.halo) { ctx.strokeStyle = p.halo; ctx.lineWidth = 3 + p.size * 0.14; ctx.strokeText(p.text, px, py); } // a title has to be readable by day and by night
      ctx.fillText(p.text, px, py);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (bits.length || fx.used) {
      fxc.setTransform(1, 0, 0, 1, 0, 0); fxc.clearRect(0, 0, fx.width, fx.height);
      for (const b of bits) {
        b.x += (b.vx + Math.sin(b.a) * 30) * dt; b.y += b.vy * dt; b.a += b.w * dt;
        const turn = Math.cos(b.a * 1.7);
        fxc.setTransform(s * Math.cos(b.a), s * Math.sin(b.a), -s * Math.sin(b.a) * turn, s * Math.cos(b.a) * turn, b.x * s, b.y * s);
        fxc.fillStyle = b.c; fxc.fillRect(-b.s / 2, -b.s * 0.32, b.s, b.s * 0.64);
      }
      bits = bits.filter((b) => b.y < k.H + 20);
      fx.used = bits.length > 0;
    }
  }

  wear();
  resize();
  home();
  // iOS reports the space around the camera only after the page has started: measure again as soon as it does.
  const watch = globalThis.ResizeObserver && new ResizeObserver(() => { if (Math.abs(k.top - 100 - $('.notch').offsetHeight / scale) > 0.5) resize(); });
  watch?.observe($('.notch'));
  raf = requestAnimationFrame(frame);
  native.onPad().then((pad) => { if (!pad || gone) return; root.classList.add('pad'); $('.back').innerHTML = ICON.close; resize(); }); // the way out moves to the right, where nothing covers it
  native.init({
    signedIn: () => { store.set('boards', true); if (state === 'home') ranking?.(); native.submitScore('best', best(modes[0].id)); },
    cover: away, // something of Apple's or an ad lies over the game
    quiet: () => (state === 'home' && !$('.home').hidden) || (state === 'over' && !$('.over').hidden && !asking),
    ask: () => askAboutAds(),
  });
  return {
    k, g, get state() { return state; }, play, home, pause, leave, today: () => ({ score: today('today')?.score || 0, left: triesLeft(), waits: !!waiting() }),
    destroy() {
      away();
      gone = true;
      cancelAnimationFrame(raf);
      watch?.disconnect();
      removeEventListener('keydown', keys);
      removeEventListener('keyup', keys);
      removeEventListener('pointerup', lifted);
      removeEventListener('pointercancel', lost);
      removeEventListener('resize', resize);
      removeEventListener('pagehide', away);
      document.removeEventListener('visibilitychange', hide);
      root.remove();
    },
  };
}
