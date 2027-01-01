// Loop the Sheep: draw a loop around as many sheep as you dare. Never around a wolf.
import font from '@fontsource/chewy/files/chewy-latin-400-normal.woff2';
import { TAU, W, backdrop, clamp, dayNumber, fine, lookScale, must, rng, turnRound } from '../kit.js';
import { deck, listed, mix } from '../deck.js';
import { WEEKENDS, festival, visit, weekend } from '../weekend.js';
import { TINTS, animal as paint, ufo as paintUfo, lantern, umbrella } from './sheep-art.js';

export const DAY = 30; // seconds, on the first days
// What a day can bring. how: the one line that explains it, label: what counts, when it isn't simply sheep, less: so many fewer to catch, time: so much more of it.
export const TWISTS = {
  black: { name: 'Black sheep', icon: '⚫', how: 'Only the black ones count', label: 'Black sheep only', less: 4, time: 1.4 },
  night: { name: 'Lights out', icon: '🌙', how: 'You only see what’s near your finger', less: 3 },
  ufo: { name: 'UFO!', icon: '🛸', how: 'Loop them before it takes them', less: 3 },
  hedge: { name: 'Hedges', icon: '🌿', how: 'They tear your rope', less: 3 },
  run: { name: 'Stampede!', icon: '💨', how: 'Everybody runs the same way', less: 6, time: 1.35 },
  ice: { name: 'Frozen over', icon: '🧊', how: 'Nobody can stop', less: 2 },
  bull: { name: 'Bulls', icon: '🐂', how: 'They snap your rope', less: 2 },
  fake: { name: 'Wolf in disguise', icon: '🐺', how: 'One sheep has a wolf’s tail', less: 2 },
  storm: { name: 'Thunderstorm', icon: '⛈️', how: 'Remember where they stood', less: 4, time: 1.25 },
  fire: { name: 'Hot rope', icon: '🔥', how: 'It burns away behind you. Be quick', less: 3 },
  exact: { name: 'Counting sheep', icon: '🔢', how: 'Only loops of exactly three count', label: 'Exactly three', less: 6, time: 1.5 },
  pay: { name: 'Payback!', icon: '🥊', how: 'Today you loop the wolves', label: 'Wolves only', time: 1.1 },
  flash: { name: 'Lightning round', icon: '⚡', how: 'Quick! Everything counts double', label: 'Everything counts double' },
  rain: { name: 'Raining sheep', icon: '☔', how: 'Quick! Catch them as they land', label: 'Catch them as they land' },
  gold: { name: 'Gold rush', icon: '🌟', how: 'Quick! They’re all golden', label: 'All of them golden' },
};
export const ORDER = ['black', 'night', 'ufo', 'hedge', 'fire', 'fake', 'ice', 'exact', 'bull', 'run', 'storm']; // as somebody new meets them, the hardest last
export const BONUS = ['flash', 'rain', 'gold']; // ten seconds in which nothing can go wrong
const NOT = { black: ['exact', 'fake', 'run'], storm: ['night', 'black', 'run', 'ice', 'exact'], run: ['ice', 'ufo', 'exact'], exact: ['ufo', 'fake'] }; // two that contradict each other, or that not even an expert can win together
export const fits = (a, b) => a !== b && !NOT[a]?.includes(b) && !NOT[b]?.includes(a);
// The rule of a weekend (src/weekend.js) holds on top of what a day brings. On these days it can't, so it rests.
export const RESTS = { party: ['exact'], twins: ['exact'], tiny: ['exact', 'pay'], cloud: ['run'], sleep: ['run'], lucky: [], love: ['exact', 'pay', ...BONUS], rainbow: ['black', 'gold', 'pay'], giant: ['exact', 'pay'], spring: ['exact'] };
const BUNCH = { party: 5, lucky: 4, twins: 2, love: 2, spring: 2 }; // how many graze together then
const GROW = { party: 0.025, lucky: 0.03, twins: 0.02, tiny: 0.01, rainbow: 0.025, giant: 0.015, spring: 0 }; // where loops are bigger than usual, points grow slower from day to day. Or nobody could beat the best of such a weekend for a long time
export const LANTERNS = 8, LIT = 4, GIFTS = 3; // over the festival meadow: how many hang there, how many a round begins with, how many golden sheep come when all are lit
export const bonusDay = (n) => n % 5 === 4;
export const payday = (n) => n % 10 === 0;

// Which day brings what, anew for every round. `from` is the day the round begins with.
export function deal(r, met = [...ORDER, ...BONUS], from = 3) {
  const next = deck(r, ORDER, met, fits), days = [];
  let bag = [...BONUS.filter((x) => !met.includes(x)), ...mix(r, BONUS.filter((x) => met.includes(x)))];
  for (let n = from; n < 200; n++) {
    if (bonusDay(n)) { if (!bag.length) bag = mix(r, BONUS); days[n] = [bag.shift()]; }
    else if (payday(n)) days[n] = ['pay'];
    else days[n] = next();
  }
  for (let n = 20; n < 199; n += 10) if (n > from) days[n].push(mix(r, ['night', 'hedge', 'bull', 'ice', 'run', 'fire']).find((x) => ![...days[n - 1], ...days[n + 1]].includes(x))); // later the wolves have help
  return days;
}
const usual = deal(() => 0.5, []);
export function day(n, rules = usual[n] || []) {
  const on = (x) => rules.includes(x), gift = BONUS.some(on), need = Math.min(4 + Math.floor(n * 1.7), 15 + Math.floor(Math.max(0, n - 7) * 0.8), 32) - rules.reduce((s, x) => s + (TWISTS[x].less || 0), 0);
  return {
    rules, gift,
    need: gift ? 0 : on('pay') ? 3 + Math.round(n / 9) : on('exact') ? Math.max(6, need - (need % 3)) : Math.max(5, need),
    secs: gift ? 10 : n < 4 ? DAY : (8 + (DAY - 8) * Math.exp((3 - n) / 7)) * rules.reduce((s, x) => s * (TWISTS[x].time || 1), 1), // the higher the day, the faster the clock
    hedges: on('hedge') ? 4 : 0,
    sheep: on('rain') ? 5 : on('gold') ? 14 : gift ? 21 : on('pay') ? 7 : Math.min(8 + n, 17),
    wolves: gift || n < 2 ? 0 : on('pay') ? 4 + (n > 15) : Math.min(1 + Math.floor((n - 2) / 2), 4) - on('fake'),
    fakes: on('fake') ? 1 + (n > 12) : 0,
    bulls: gift || on('pay') ? +on('bull') * 2 : on('bull') ? 2 + (n > 12) : +(n > 12),
    pace: gift ? 40 + Math.min(n, 30) : Math.min(26 + n * 5, 88) + clamp(n - 14, 0, 18) * 1.5,
    shy: n >= 3 && !gift && !on('pay') ? Math.min(20 + n * 5, 80) : 0, // how hard sheep run from the finger
    rope: gift ? 900 : Math.max(780 - n * 18, 540),
    exact: on('exact') ? 3 : 0,
    burn: on('fire') ? clamp(1.35 - n * 0.02, 0.85, 1.2) : 0, // seconds until the rope is gone
    hold: clamp(2.6 - n * 0.05, 1.5, 2.4), // how long the saucer needs for one sheep
  };
}
export const worth = (n) => (n < 3 ? (n * (n + 1)) / 2 : n * n); // waiting for one more has to pay

export function inside(p, x, y) {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
}
const heart = (c, x, y, q = 1) => { c.beginPath(); c.moveTo(x, y + 15 * q); c.bezierCurveTo(x - 14 * q, y + 4 * q, x - 7 * q, y - 4 * q, x, y + 3 * q); c.bezierCurveTo(x + 7 * q, y - 4 * q, x + 14 * q, y + 4 * q, x, y + 15 * q); c.fill(); };
const twice = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(s); }; // twice the area
const TINY = 1800; // smaller than this it's no loop, only a hand that isn't quite steady
export function crossing(a, b, c, d) { // where a-b meets c-d
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], q = rx * sy - ry * sx;
  if (Math.abs(q) < 1e-9) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / q, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / q;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + rx * t, a[1] + ry * t] : null;
}

// An animal in a round that waits (save, load): what it is, its numbers in this order, null for one it doesn't have, and what is simply true.
const WHO = ['white', 'black', 'gold', 'rare', 'fake', 'wolf', 'bull', 'dog'], NUMBERS = ['x', 'y', 'vx', 'vy', 'a', 'turn', 'hop', 'face', 'look', 'mind', 'scare', 'bold', 'life', 'air', 'lift', 'near', 'slot', 'sway', 'calm', 'slid', 'hue', 'q'], TRUE = ['nap', 'asleep', 'big'];
const FOREVER = 1e6, place = (p) => (p ? [fine(p.x), fine(p.y)] : null), spotOf = (p) => (p ? { x: must(p[0]), y: must(p[1]) } : null);
const packed = (o) => [o.kind, o.id || '', o.tint || '', place(o.to), NUMBERS.map((x) => (o[x] === undefined ? null : fine(Math.min(o[x], FOREVER)))), TRUE.map((x) => +!!o[x])];
function unpacked([kind, id, tint, to, numbers, yes]) {
  if (!WHO.includes(kind) || (tint && !TINTS[tint])) throw new Error('no such animal');
  const o = { kind, to: spotOf(to) }; if (id) o.id = String(id); if (tint) o.tint = tint;
  NUMBERS.forEach((x, i) => { if (numbers[i] !== null) o[x] = must(numbers[i]); }); TRUE.forEach((x, i) => { o[x] = !!yes[i]; });
  for (const x of ['x', 'y', 'vx', 'vy', 'a', 'turn', 'hop', 'scare', 'bold', 'life', 'air', 'lift'].slice(0, kind === 'dog' ? 2 : 12)) must(o[x]); return o;
}

export default {
  id: 'loopsheep', name: 'Loop the Sheep', tag: 'Round up the flock with one finger. Mind the wolf.', hint: 'Draw a loop around the sheep',
  font: { name: 'Chewy', url: font },
  theme: { bg: '#a5d64c', ink: '#21340c', accent: '#ff6b1a', accentInk: '#ffffff', edge: '#b84100', soft: 'rgba(33,52,12,.16)', card: 'rgba(255,255,255,.62)', good: '#1b7a2f', r: '22px', veil: 'rgba(165,214,76,.88)', halo: 'rgba(255,255,255,.9)' },
  par: 300,
  unit: 'day',
  weekend,
  feast: { on: festival, days: 5, look: 'Jade' }, // whoever plays on five days of the festival keeps its meadow
  icon: '🐑', surprises: TWISTS,
  preview: (dice) => listed(deal(dice('days')), TWISTS),
  startAt: (n) => (bonusDay(n) ? n - 1 : n), // a head start doesn't begin with a present
  goals: [ // new ones only at the end: what people have saved counts them by their place
    { stat: 'sheep', total: true, text: 'Loop {n} sheep', steps: [20, 60, 150, 300, 600] },
    { stat: 'one', text: 'Loop {n} in a single loop', steps: [3, 4, 5, 6, 7, 8] },
    { stat: 'day', text: 'Reach day {n}', steps: [2, 4, 6, 8, 10, 13, 16] },
    { stat: 'score', text: 'Score {n} in one round', steps: [80, 200, 400, 800, 1300, 2000] },
    { stat: 'gold', total: true, text: 'Catch {n} golden sheep', steps: [1, 3, 8, 15, 30] },
    { stat: 'chain', text: 'Get {n} loops in a row', steps: [3, 5, 7, 10, 14] },
    { stat: 'bonus', text: 'Loop {n} sheep in one bonus round', steps: [15, 25, 35, 45, 60] },
    { stat: 'rare', total: true, text: 'Catch {n} rare sheep', steps: [1, 3, 6, 12, 20] },
    { stat: 'saved', total: true, text: 'Save {n} sheep from the UFO', steps: [2, 6, 15, 30] },
    { stat: 'wolves', total: true, text: 'Loop {n} wolves on payback day', steps: [2, 8, 20, 50] },
  ],
  boosts: [
    { id: "rope", icon: "🪢", name: "Long rope", text: "18% more rope", max: 3 },
    { id: "clock", icon: "⏰", name: "Extra time", text: "A quarter more time every day", max: 3 },
    { id: "heart", icon: "❤️", name: "Extra heart", text: "One more mistake", max: 3 },
    { id: "gold", icon: "⭐", name: "Golden flock", text: "More golden sheep", max: 2 },
    { id: "calm", icon: "😴", name: "Calm sheep", text: "They walk slower and don’t run away", max: 2 },
    { id: "big", icon: "⭕", name: "Big loops pay", text: "Half as much again for 5 or more", max: 2, at: 2 },
    { id: "iron", icon: "⛓️", name: "Iron rope", text: "Nothing can break or burn it", max: 1, at: 3 },
    { id: "lamp", icon: "🔦", name: "Bright lantern", text: "See further in the dark", max: 1, at: 4 },
    { id: "call", icon: "🔔", name: "Dinner bell", text: "Sheep follow while you draw. So do wolves", max: 1, at: 5 },
    { id: "over", icon: "⚡", name: "Overtime", text: "Bonus rounds last 4 seconds longer", max: 2, at: 6 },
    { id: "pass", icon: "🐺", name: "Wolf whisperer", text: "One wolf a day is forgiven", max: 1, at: 8 },
    { id: "dog", icon: "🐕", name: "Sheepdog", text: "Keeps the flock close together", max: 1, at: 11 },
  ],
  upgrades: [
    { id: "rope", icon: "🪢", name: "Rope maker", text: "A longer rope" },
    { id: "clock", icon: "🌅", name: "Early riser", text: "More time every day" },
    { id: "gold", icon: "✨", name: "Gold nose", text: "More golden sheep" },
  ],
  looks: [
    { name: 'Meadow', at: 1, dot: '#a5d64c', bg: '#a5d64c', tuft: '#8abf33', rope: '#8a3b12', bloom: ['#ffffff', '#ffe45c', '#ff9ec4'] },
    { name: 'Heather', at: 3, dot: '#b79be8', bg: '#b79be8', tuft: '#9b7bd6', rope: '#4a1f6b', bloom: ['#f3e8ff', '#ff9ee0', '#d8c2ff'] },
    { name: 'Harvest', at: 6, dot: '#f5b83d', bg: '#f5b83d', tuft: '#dc9a1f', rope: '#7a1f2b', bloom: ['#ff6b4a', '#fff1c2', '#e0452f'] },
    { name: 'Snowfield', at: 10, dot: '#c5e4f2', bg: '#c5e4f2', tuft: '#a3cde2', rope: '#c22f2f', bloom: ['#ffffff', '#e9f6fd', '#8fc3de'] },
    { name: 'Mars', at: 15, dot: '#e8785a', bg: '#e8785a', accent: '#6b2f8f', edge: '#3f1759', tuft: '#cf5c3f', rope: '#35183f', rocks: true },
    { name: 'Moon', at: 20, dot: '#c6c9d6', bg: '#c6c9d6', tuft: '#a9adbf', rope: '#3b2f63', rocks: true },
    { name: 'Jade', gift: true, hint: 'From the lanterns', dot: '#86cfae', bg: '#86cfae', tuft: '#62b28f', rope: '#b3122e', bloom: ['#ffd23f', '#ffffff', '#ff6f61'] },
  ],
  // The rare ones. Each has its own kind of day, and stays only for a moment.
  album: [
    { id: 'plain', name: 'Daisy', hint: 'Likes the first two days' },
    { id: 'black', name: 'Zebaa', hint: 'Hides among the black sheep' },
    { id: 'flash', name: 'DJ Wool', hint: 'Dances in lightning rounds' },
    { id: 'night', name: 'Ninjaa', hint: 'Comes when the lights are out' },
    { id: 'ufo', name: 'Baastronaut', hint: 'Follows the UFO' },
    { id: 'hedge', name: 'Shrubert', hint: 'Looks like a hedge' },
    { id: 'run', name: 'Turbo', hint: 'Leads the stampede' },
    { id: 'rain', name: 'Drizzle', hint: 'Out when it rains sheep' },
    { id: 'pay', name: 'Red Riding Wool', hint: 'Wants payback, too' },
    { id: 'ice', name: 'Slushy', hint: 'Skates on the ice' },
    { id: 'bull', name: 'Baatador', hint: 'Meets the bulls' },
    { id: 'fake', name: 'Shearlock', hint: 'Looks for the wolf in disguise' },
    { id: 'storm', name: 'Ragnaar', hint: 'Loves thunderstorms' },
    { id: 'gold', name: 'King Midaas', hint: 'Rules the gold rush' },
    { id: 'fire', name: 'Chief Blaze', hint: 'Comes when the rope is hot' },
    { id: 'exact', name: 'Count Baacula', hint: 'Counts sheep with you' },
    ...WEEKENDS.map(({ id, sheep }) => ({ id, name: sheep, when: (day) => visit(id, day) })), // only from Friday to Sunday, a part of its own in the album
  ],
  portrait: (c, id) => paint(c, { kind: 'rare', id, hop: 0.6, look: 1, face: 1 }, { time: 0.45, framed: true }),
  create(k) {
    const meadow = backdrop((c, h) => { // no flowers among the numbers: one looked like a heart that had come off
      const L = k.look, r = rng(11); c.fillStyle = L.bg; c.fillRect(0, 0, W, h);
      c.fillStyle = 'rgba(255,255,255,.075)'; for (let i = -6; i < 16; i += 2) { c.beginPath(); c.moveTo(i * 62, 0); c.lineTo(i * 62 + 62, 0); c.lineTo(i * 62 + 62 - h * 0.32, h); c.lineTo(i * 62 - h * 0.32, h); c.fill(); } // mown in stripes
      c.strokeStyle = L.tuft; c.lineWidth = 3; c.lineCap = 'round';
      for (let i = 0; i < 40; i++) { const x = ((i % 5) + 0.15 + r() * 0.7) * (W / 5), y = (Math.floor(i / 5) + 0.15 + r() * 0.7) * (h / 8); c.beginPath(); c.moveTo(x - 5, y - 6); c.lineTo(x, y); c.lineTo(x + 5, y - 7); c.stroke(); }
      for (let i = 0; i < (L.rocks ? 13 : 26); i++) {
        const x = 12 + r() * (W - 24), y = k.top + 48 + r() * (h - k.top - 68);
        if (k.home && Math.abs(y - k.slot.y) > k.slot.h / 2) { r(); continue; } // nor behind the words of the first screen
        if (L.rocks) { const q = 7 + r() * 17; c.fillStyle = 'rgba(80,20,20,.16)'; c.beginPath(); c.ellipse(x, y, q, q * 0.62, 0, 0, TAU); c.fill(); c.fillStyle = L.bg; c.beginPath(); c.ellipse(x + 1.5, y + 2.5, q * 0.82, q * 0.46, 0, 0, TAU); c.fill(); continue; }
        const q = 1.7 + r() * 1.1; c.fillStyle = L.bloom[i % 3]; for (let j = 0; j < 5; j++) { const a = j * 1.2566 + i; c.beginPath(); c.arc(x + Math.cos(a) * q * 1.35, y + Math.sin(a) * q * 1.35, q, 0, TAU); c.fill(); } c.fillStyle = i % 3 === 1 ? '#e08a00' : '#ffc72e'; c.beginPath(); c.arc(x, y, q * 0.8, 0, TAU); c.fill();
      }
      const v = c.createRadialGradient(W / 2, h * 0.5, h * 0.28, W / 2, h * 0.5, h * 0.72); v.addColorStop(0, 'rgba(20,50,10,0)'); v.addColorStop(1, 'rgba(20,50,10,.2)'); c.fillStyle = v; c.fillRect(0, 0, W, h);
    });
    let n, d, herd, path, left, hearts, got, st, t, time, chain, chainT, gone, warned, full, forgiven, hedges = [], wayX = 1, cutOff = false, started = false, moved = -9, fed = false;
    const SCRATCHES = (() => { const r = rng(5); return Array.from({ length: 18 }, () => [r() * W, r(), r() * TAU, 24 + r() * 70]); })(), RAIN = (() => { const r = rng(8); return Array.from({ length: 48 }, () => [r(), r(), 820 + r() * 260]); })(), HUES = ['#ff5fa2', '#ffd23f', '#ff6b1a', '#7a5cff', '#1fb58f'];
    let days = usual, area = null, late = 0, away = [], guest = null, saucer = null, bolt = {}, drip = 0, beat = 0, dog = null, dusk = 0;
    // fest: the weekend's rule, as long as this day lets it hold. called: the day from which on the sheep of the weekend looks in. hello: its title is still to come.
    let fest = null, called = 0, hello = false, rockets = [], drowsy = 0, healed = false, gifts = 0; // gifts: hearts that Valentine's still has to give
    let lit = 0, flown = 9, turns = 0; // the festival: lanterns that are lit, seconds since they flew off, how often a guest of it has come
    const festive = () => !!k.weekend?.lanterns
    const is = (x) => fest === x, special = (o) => o.kind === 'rare' && !!k.weekend && (o.id === k.weekend.id || (festive() && o.id === 'lucky')), woolly = (o) => ['white', 'black', 'gold', 'fake'].includes(o.kind);
    const pairs = () => is('twins') || is('spring'), little = (o) => o.lamb || o.id === 'tiny' || (woolly(o) && (is('tiny') || (is('spring') && o.slot % 2 === 1))), huge = (o) => o.big || o.id === 'giant', heft = (o) => (o.big ? 3 : 1); // of a pair in spring the second one is the lamb
    const met = () => k.met(Object.keys(TWISTS)); // what this player has seen already
    const mood = Object.fromEntries(Object.keys(TWISTS).map((x) => [x, 0])); // how much of a kind of day can be seen, 0 to 1
    const on = (x) => d.rules.includes(x), dark = () => Math.max(mood.night, mood.storm), hurry = () => Math.min(d.gift ? 4 : 6, full * 0.4); // when the clock gets loud
    const field = () => (k.home ? { x0: 50, x1: W - 50, y0: k.slot.y - k.slot.h * 0.36, y1: k.slot.y + k.slot.h * 0.36 } : { x0: 18, x1: W - 18, y0: k.top + 56, y1: Math.min(k.H - 34, k.top + 756) }); // not taller in the tall window of an iPad: it would be another game there
    let die = null, wave = null; // today's run deals everyone the same days
    const luck = () => (die ? die() : k.rand());
    const animal = (kind, edge) => {
      const f = field(), a = luck() * TAU, side = [0, 1, k.H - f.y1 > 60 ? 0 : 3][Math.floor(luck() * 3)]; // never from above: that is where the numbers are. From below only where the screen ends there
      const x = edge ? [f.x0 - 40, f.x1 + 40, f.x0 + luck() * (f.x1 - f.x0), f.x0 + luck() * (f.x1 - f.x0)][side] : f.x0 + 20 + luck() * (f.x1 - f.x0 - 40);
      const y = edge ? [f.y0 + luck() * (f.y1 - f.y0), f.y0 + luck() * (f.y1 - f.y0), f.y0 - 40, f.y1 + 40][side] : f.y0 + 20 + luck() * (f.y1 - f.y0 - 40);
      return { kind, x, y, vx: Math.cos(a) * 20, vy: Math.sin(a) * 20, a, turn: luck() * 2, hop: luck() * 6, face: Math.cos(a) < 0 ? -1 : 1, look: Math.cos(a) < 0 ? -1 : 1, mind: 0, scare: 0, bold: luck() * 7, life: kind === 'rare' || (kind === 'gold' && !on('gold')) ? 9 : 1e9, air: 0, lift: 0 };
    };
    // Somewhere a finger can draw a loop around: well inside the screen and not in a hedge.
    const ROOM = 58;
    function spot() {
      const f = { ...field() }; if (hello) f.y0 = Math.max(f.y0, k.H * 0.3 + 40); // nobody stands behind the weekend's title
      for (let i = 0; i < 12; i++) { const q = { x: f.x0 + ROOM + k.rand() * (f.x1 - f.x0 - 2 * ROOM), y: f.y0 + ROOM + k.rand() * (f.y1 - f.y0 - 2 * ROOM) }; if (i > 9 || hedges.every((h) => Math.hypot(h.x - q.x, h.y - q.y) > 70)) return q; }
    }
    // Sheep graze in small groups of one colour, each group in its own corner of the meadow. The wolf in disguise does as they do.
    let flocks = [];
    const grazes = (o) => o.kind === 'white' || o.kind === 'black' || o.kind === 'fake' || (o.kind === 'gold' && on('gold'));
    function flockOf(o) {
      const kind = (o.kind === 'fake' ? 'white' : o.kind) + (is('sleep') && o.nap ? ' asleep' : '') + (o.big ? ' big' : ''); // who sleeps, sleeps next to the others
      if (o.flock && o.flock.kind === kind) return o.flock;
      const size = (q) => herd.reduce((s, x) => s + (x.flock === q), 0), most = (x) => (o.big ? 1 : x.most || (k.has('dog') ? 5 : 3));
      let q = (pairs() && flocks.find((x) => x.kind === kind && size(x) % 2)) || flocks.find((x) => x.kind === kind && size(x) < most(x));
      if (!q) flocks.push(q = { kind, most: is('party') && k.rand() < 0.6 ? 3 : BUNCH[fest], turn: 0, to: null, lean: pairs() ? k.rand() * TAU : 0, tint: is('rainbow') && k.rand() < 0.5 ? hue() : null });
      if (is('rainbow')) o.tint = q.tint || hue(); // about every second group is of one color
      if (pairs()) { o.slot = 1 - (herd.find((x) => x !== o && x.flock === q)?.slot ?? 1); o.near = q.lean + o.slot * 0.85; } // side by side
      return (o.flock = q);
    }
    const hue = () => Object.keys(TINTS)[Math.floor(k.rand() * 3)];
    const twinOf = (o) => (pairs() && o.flock ? herd.find((x) => x.flock === o.flock && x.slot === (o.slot ^ 1)) : undefined);
    const below = (t) => { const f = field(); return t.y + (t.y > (f.y0 + f.y1) / 2 ? -28 : 28); }; // next to its twin, on the side of the meadow: outside it would add up
    const wide = () => (pairs() ? 20 : k.has('dog') ? 17 : 24); // how far they stand from the middle of their group
    // What the weekend wants from somebody new: to come in next to its twin, to be one of the sleepy half, or a big one.
    function greet(o) {
      if (!grazes(o)) return;
      if (is('giant') && o.kind !== 'fake') { const all = herd.filter((x) => grazes(x) && x.kind === o.kind); o.big ||= all.filter((x) => x.big).length * 7 < all.length && (hello || k.rand() < 0.25); } // a new one doesn't come at once
      if (pairs()) { const f = field(), off = (x) => x.air || x.x < f.x0 || x.x > f.x1 || x.y > f.y1; flockOf(o); const t = twinOf(o); if (t && off(t) && off(o)) Object.assign(o, { x: t.x + (t.air ? 30 : 0), y: t.air ? t.y : below(t), air: t.air }); }
      if (is('sleep') && o.kind !== 'fake' && !o.nap) { const all = herd.filter((x) => grazes(x) && x.kind !== 'fake'); o.nap = all.filter((x) => x.nap).length * 2 < all.length - 1; }
    }
    const join = (o) => { herd.push(o); greet(o); };
    // At the beginning of a round everybody is in place already, so that one look says what is different.
    function settle() {
      if (!fest) return; const all = herd.filter(grazes); all.forEach(flockOf); graze(0);
      for (const o of all) { o.near ??= k.rand() * TAU; o.x = o.flock.to.x + Math.cos(o.near) * wide(); o.y = o.flock.to.y + Math.sin(o.near) * wide(); o.asleep = is('sleep') && !!o.nap; }
    }
    // Those who sleep are caught first. So every now and then some who have found their place nod off, a group at a time, and it stays half of the flock.
    function drowse(dt) {
      if (!is('sleep') || (drowsy -= dt) > 0) return; drowsy = 0.4;
      const all = herd.filter((o) => grazes(o) && o.kind !== 'fake' && !o.air && !o.lift), short = (all.length >> 1) - all.filter((o) => o.asleep).length; if (short < 1) return;
      const tired = (q) => all.filter((o) => o.flock === q && !o.asleep && !o.scare && (on('ice') || o.calm < 1)), next = flocks.map(tired).sort((a, b) => b.length - a.length)[0] || [];
      for (const o of next.slice(0, short)) o.nap = o.asleep = true;
    }
    function graze(dt) {
      flocks = flocks.filter((q) => herd.some((o) => o.flock === q));
      for (const q of flocks) if (!q.to || ((q.turn -= dt) <= 0 && !herd.some((o) => o.asleep && o.flock === q))) { // the emptiest of a few places
        let best = null, room = -1;
        for (let i = 0; i < 7; i++) { const p = spot(), e = Math.min(400, ...flocks.filter((x) => x !== q && x.to).map((x) => Math.hypot(x.to.x - p.x, x.to.y - p.y))); if (e > room) { room = e; best = p; } }
        q.to = best; q.turn = 4 + k.rand() * 5;
      }
    }
    const wool = (r) => (on('gold') ? 'gold' : on('black') ? (r() < 0.55 ? 'black' : 'white') : r() < (0.045 + k.has('gold') * 0.06 + k.up('gold') * 0.012) ? 'gold' : 'white');
    const wanted = (o) => o.kind === 'rare' || (on('pay') ? o.kind === 'wolf' : o.kind === 'gold' || o.kind === (on('black') ? 'black' : 'white'));
    // On a black-sheep day there are always a few to catch: chance alone left the meadow without any, and the day couldn't be won.
    const newcomer = () => { const kind = wool(wave), lone = pairs() && herd.find((o) => (o.kind === 'white' || o.kind === 'black') && !twinOf(o)); return animal(on('pay') ? 'wolf' : on('black') && herd.filter(wanted).length < 4 ? 'black' : lone ? lone.kind : kind, true); };
    const leave = (o) => away.push(Object.assign(o, { vx: (o.x < W / 2 ? -1 : 1) * 270, lift: 0, air: 0, asleep: false })); // off to the nearest edge
    const ink = () => (dark() > 0.5 ? '#fff3c9' : '#21340c');
    const label = () => { const what = d.rules.map((x) => TWISTS[x].label).find(Boolean); k.sub(what ? `Day ${n}: ${what}` : n === 1 && k.newbie ? 'Draw a loop around the sheep' : `Day ${n}`); };
    function tune() { // the day, with the player's boosts
      d = day(n, days[n] || []); d.rope *= 1 + k.has('rope') * 0.18 + k.up('rope') * 0.05; d.pace *= 1 - k.has('calm') * 0.15; if (k.has('calm')) d.shy = 0;
      fest = k.weekend && RESTS[k.weekend.id] && !RESTS[k.weekend.id].some(on) ? k.weekend.id : null;
      if (is('twins')) d.sheep += d.sheep % 2;
      if (is('tiny')) { d.sheep = Math.round(d.sheep * 1.35); d.need = Math.round(d.need * 1.2); }
      if (is('cloud')) d.shy = 0;
      if (is('giant')) d.need = Math.round(d.need * 1.25);
      if (is('spring')) { d.sheep = 2 * Math.round(d.sheep * 0.6); d.need = Math.round(d.need * 1.25); }
      full = d.gift ? d.secs + k.has('over') * 4 : d.secs * (1 + k.has('clock') * 0.25 + k.up('clock') * 0.06);
    }
    function start(m) {
      const rule = fest; n = m; area = field(); late = 0; tune(); if (fest !== rule) { flocks = []; for (const o of herd) Object.assign(o, { flock: null, near: undefined, asleep: false, big: false }); } // other groups
      left = full; t = 0; forgiven = healed = false; got = 0; st = 'play'; path = []; gone = []; warned = 9; die = k.dice(`day ${m}`); wave = k.dice(`newcomers ${m}`); wayX = luck() < 0.5 ? -1 : 1; hedges = []; bolt = { at: 1.2, light: 0, boom: 0 }; drip = 0;
      const f0 = field(); for (let go = 0; go < 200 && hedges.length < d.hedges; go++) { const h = { x: f0.x0 + 45 + luck() * (f0.x1 - f0.x0 - 90), y: f0.y0 + 60 + luck() * (f0.y1 - f0.y0 - 120) }; if (hedges.every((q) => Math.hypot(q.x - h.x, q.y - h.y) > 135)) hedges.push(h); }
      const kinds = Array.from({ length: d.sheep }, () => wool(die)), old = herd.map((o) => Object.assign(o, { lift: 0, air: 0 })), take = (...who) => { const i = old.findIndex((o) => who.includes(o.kind)); return i < 0 ? null : old.splice(i, 1)[0]; };
      if (pairs()) for (let i = 1; i < kinds.length; i += 2) kinds[i] = kinds[i - 1];
      if (on('black')) for (let i = 0; i < kinds.length && kinds.filter((x) => x === 'black').length < 5; i++) kinds[i] = 'black';
      // Whoever is here stays, the rest walk in, and who isn't needed today runs off.
      herd = [...kinds.map((kind) => { const o = (kind !== 'gold' || on('gold')) && take('white', 'black'); return o ? Object.assign(o, { kind }) : animal(kind, n > 1); }),
        ...Array.from({ length: d.wolves }, () => take('wolf') || animal('wolf', true)), ...Array.from({ length: d.fakes }, () => animal('fake', true)), ...Array.from({ length: d.bulls }, () => take('bull') || animal('bull', true))];
      guest = luck() < (k.newbie && k.mode !== 'daily' && n < 4 ? 0.6 : 0.28) ? { in: d.gift ? 1.5 + luck() * 3 : 2 + luck() * 5, id: d.rules[Math.floor(luck() * d.rules.length)] || 'plain' } : null; // one of the rare ones looks in
      die = null; herd.forEach(greet);
      if (k.weekend && n >= called && !on('exact')) guest = { in: 1 + k.rand() * 2, id: festive() && turns > 2 ? 'lucky' : k.weekend.id }; // in the festival: once the sheep of another weekend is caught, or has been here three times, it's Lucky's turn
      if (k.home) { guest = null; return; }
      old.forEach(leave); label(); k.peak('day', n);
      k.meet(...d.rules);
      const [a, b] = d.rules.map((x) => TWISTS[x]);
      if (d.gift) k.sfx.zap(); // the first days bring a boost each, later there's one every other day: whoever is in the flow stays in it
      if (n > 1) k.stage(b || !a ? `Day ${n}` : a.name, b ? `${a.name} + ${b.name}` : a ? `Day ${n}. ${a.how}` : 'Never loop a wolf', !d.gift && (n < 9 || n % 2 === 0));
    }
    function hurt(text, x, y, cause = 'The wolf got you') {
      hearts--; chain = 0; k.sfx.fail(); k.shake(13); k.freeze(0.08); k.buzz('error'); k.pop(x, y, text, '#c9184a', 34);
      if (hearts <= 0) k.over({ cause, note: `Day ${n}: ${got} of ${d.need}` });
    }
    function close(loop) {
      const mx = loop.reduce((s, q) => s + q[0], 0) / loop.length, my = loop.reduce((s, q) => s + q[1], 0) / loop.length;
      // A sheep on the line counts as in. A wolf on the line doesn't. Who is still up in the air can't be caught.
      const all = herd.filter((o) => { if (o.air > 24) return false; if (inside(loop, o.x, o.y)) return true; const e = Math.hypot(mx - o.x, my - o.y) || 1; return wanted(o) && inside(loop, o.x + ((mx - o.x) / e) * 13, o.y + ((my - o.y) / e) * 13); });
      if (!all.length) { // or else blind scribbling wins. Whoever circles on after a catch gets one round for free: the sheep have only just left
        if (twice(loop) <= TINY) return;
        if (fed) { fed = false; return; }
        path = []; k.sfx.thud(); if (d.gift) return;
        chain = 0;
        const cost = n < 2 && k.newbie ? 0.5 : 2; left -= cost; k.pop(mx, my, cost > 1 ? `Empty! -${cost} s` : 'Nobody in there', '#c9184a', 24); return;
      }
      const cx = all.reduce((s, o) => s + o.x, 0) / all.length, cy = all.reduce((s, o) => s + o.y, 0) / all.length, bad = all.filter((o) => !wanted(o)), wolf = bad.find((o) => o.kind === 'wolf' || o.kind === 'fake');
      for (const o of all) o.scare = 0.9;
      if (bad.length) path = []; // one mistake costs once: the rope is gone until the next touch
      if (wolf) {
        const hidden = wolf.kind === 'fake'; if (hidden) { wolf.kind = 'wolf'; k.burst(wolf.x, wolf.y, '#fff', 18, 210, 8); } // the costume comes off
        if (k.has('pass') && !forgiven) { forgiven = true; k.pop(cx, cy, 'Good wolf', ink(), 28); return; }
        k.blame(wolf.x, wolf.y); left -= 2; if (hidden) hurt('That was no sheep!', cx, cy, 'One of them was a wolf'); else hurt('Wolf!', cx, cy); return;
      }
      if (bad.some((o) => o.kind === 'bull')) { chain = 0; k.pop(cx, cy, 'Too strong!', ink(), 28); k.sfx.thud(); return; }
      if (bad.length) { chain = 0; left -= 1; k.pop(cx, cy, on('pay') ? 'Not the sheep! -1 s' : 'Wrong wool! -1 s', ink(), 28); k.sfx.tick(); k.buzz('medium'); return; }
      const m = all.reduce((s, o) => s + heft(o), 0), same = is('rainbow') && Object.keys(TINTS).map((x) => [all.filter((o) => o.kind === 'white' && o.tint === x).length, x]).find(([i]) => i > 2);
      if (d.exact && m !== d.exact) { path = []; chain = 0; k.pop(cx, cy, m > d.exact ? `${m}! Too many` : `Only ${m}!`, ink(), 28); k.sfx.tick(); k.buzz('medium'); return; }
      if (!d.gift) { chain++; chainT = 4; } fed = true; // a present neither feeds the chain nor breaks it
      const gold = all.filter((o) => o.kind === 'gold').length, rare = all.filter((o) => o.kind === 'rare'), saved = all.filter((o) => o.lift > 0).length;
      const times = on('gold') ? 3 : d.gift || d.exact ? 2 : on('pay') ? 8 : 1 + gold, pts = (worth(m) * (d.gift ? 1 : 1 + Math.min(chain - 1, 9) * 0.25) * times * (m >= 5 ? (1 + k.has('big') * 0.5) * (is('party') ? 1.5 : 1) : 1) + saved * 10 + rare.length * 25) * (1 + n * (GROW[k.weekend?.id] ?? 0.05)) * (same ? 2 : 1) | 0; // the further, the more it's worth
      k.add(pts); k.peak('chain', chain); if (gold) k.count('gold', gold); if (saved) k.count('saved', saved);
      if (on('pay')) k.count('wolves', m - rare.length); else { k.count('sheep', m); k.peak('one', m); }
      got += m; if (d.gift) k.peak('bonus', got); else left = Math.min(full, left + gold * 3);
      k.pop(cx, cy - 10, on('pay') ? `Ha! +${pts}` : saved ? `Saved! +${pts}` : is('party') && m >= 5 ? `Fireworks! +${pts}` : same ? `${same[0]} ${same[1]}s! +${pts}` : m >= 5 ? `${m} sheep! +${pts}` : `+${pts}`, ink(), 24 + Math.min(m, 9) * 3);
      if (is('party') && m >= 5) fireworks();
      if (festive() && m >= 4 && !on('pay') && lit < LANTERNS) { lit++; k.burst(...hook(lit - 1), ['#ffd23f', '#ff5a4d'], 8, 120, 5); if (lit < LANTERNS) k.sfx.note(lit); }
      if (is('love') && m === 2 && hearts < 3 && gifts && !healed) { healed = true; gifts--; hearts++; k.pop(cx, cy + 26, 'Heart back!', '#c9184a', 26); } // once a round, or it never ends, and never more than three. Hearts from boosts stay
      if (chain > 2 && !d.gift) k.pop(cx, cy + 24, `${chain} in a row`, (dark() > 0.5 ? '#ffb86b' : '#b84100'), 20);
      for (let i = 0; i < Math.min(m, 6); i++) setTimeout(() => k.sfx.note(i + Math.min(d.gift ? m : chain, 6)), i * 55);
      k.buzz(m > 3 ? 'heavy' : 'medium'); if (m > 3) { k.shake(Math.min(m, 10) * 1.4); k.freeze(0.04); }
      for (const o of all) { gone.push({ ...o, t: 0, lift: 0, air: 0 }); k.burst(o.x, o.y, o.kind === 'gold' ? ['#ffd23f', '#fff'] : ['#fff', '#ffe9d6'], 8, 190, 6); }
      for (const o of rare) { k.count('rare'); k.collect(o.id); if (special(o)) turns = o.id === 'lucky' ? 0 : 3; if (special(o)) called = n + 3 + Math.floor(k.rand() * 4); }
      herd = herd.filter((o) => !all.includes(o));
      if (!d.gift && got >= d.need) {
        st = 'clear'; t = 0; path = []; const bonus = Math.ceil((left / full) * DAY * (1 + n * 0.2)); k.add(bonus);
        k.pop(W / 2, k.H * 0.5, `Day done! +${bonus}`, ink(), 38); k.sfx.win(); k.buzz('success');
      } else if (!on('rain')) for (let i = rare.length; i < all.length; i++) join(newcomer());
    }
    const hook = (i) => [W * (i + 0.5) / LANTERNS, k.top + 27 + Math.sin(((i + 0.5) / LANTERNS) * Math.PI) * 9]; // where a lantern hangs
    function fortune() { // all of them are lit: they fly off, and gold comes running. Not where gold is nothing special or doesn't count
      if (lit < LANTERNS || on('pay') || on('gold')) return;
      lit = 0; flown = 0; for (let i = 0; i < GIFTS; i++) herd.push(animal('gold', true));
      k.pop(W / 2, k.top + 120, 'Good fortune!', dark() > 0.5 ? '#ffd23f' : '#b3122e', 34); k.sfx.win(); k.buzz('success');
    }
    function fireworks() { const from = Math.max(time + 0.15, (rockets.at(-1)?.at ?? 0) + 0.45); if (rockets.length < 3) for (let i = 0; i < 3; i++) rockets.push({ at: from + i * 0.45, x: 70 + k.rand() * (W - 140), y: k.top + 90 + k.rand() * 130 }); }
    function trim() { let len = 0; for (let i = path.length - 1; i > 0; i--) { len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (len > d.rope) { path = path.slice(i); cutOff = true; break; } } }
    function add(p) { // a point of the rope: where, and when (a hot rope burns away behind the finger)
      const last = path[path.length - 1];
      if (!last) { path.push(p); return; }
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 5) return;
      for (let i = path.length - 3; i > 0; i--) {
        const x = crossing(path[path.length - 1], p, path[i - 1], path[i]); if (!x) continue;
        const loop = [x, ...path.slice(i)]; x.push(time);
        if (twice(loop) <= TINY && !herd.some((o) => inside(loop, o.x, o.y))) { path = [...path.slice(0, i), x]; continue; } // a curl in the line: it's cut out, the rope stays whole
        path = [x, p]; close(loop); return;
      }
      path.push(p); trim();
    }
    const high = (o) => Math.min(128, o.y - k.top - 40); // how far above a sheep the saucer hangs
    function abduct(dt, f) { // flies to a sheep, takes it up, flies on
      if (!on('ufo') || st !== 'play') { if (saucer) { if (saucer.to) saucer.to.lift = 0; saucer.to = null; saucer.beam = Math.max(0, saucer.beam - dt * 6); saucer.y -= 520 * dt; if (saucer.y < -90) saucer = null; } return; }
      saucer ||= { x: W / 2, y: -80, down: 128, beam: 0, wait: 1, to: null };
      const s = saucer; if (s.to && !herd.includes(s.to)) { s.to = null; s.wait = 0.8; } // somebody was quicker
      if (!s.to) {
        s.beam = Math.max(0, s.beam - dt * 6); s.y += (k.top + 70 + Math.sin(time * 2) * 8 - s.y) * Math.min(1, dt * 2);
        if ((s.wait -= dt) > 0) return;
        const some = herd.filter((o) => wanted(o) && o.kind !== 'rare' && !o.air && o.y > f.y0 + 88 && o.x > f.x0 + 30 && o.x < f.x1 - 30);
        if (some.length) s.to = some[Math.floor(k.rand() * some.length)]; else s.wait = 0.4;
        return;
      }
      const o = s.to, e = Math.min(1, dt * 5.5); s.down = high(o); s.x += (o.x - s.x) * e; s.y += (o.y - s.down - s.y) * e;
      if (!o.lift && Math.hypot(o.x - s.x, o.y - s.down - s.y) > 26) return;
      if (!o.lift) k.sfx.beam(); s.beam = Math.min(1, s.beam + dt * 5); o.lift += dt / d.hold;
      if (o.lift < 1) return;
      herd = herd.filter((x) => x !== o); s.to = null; s.wait = 0.9; if (got > 0) got--; chain = 0; k.pop(s.x, s.y + 60, 'Gone!', '#c9184a', 28); k.sfx.fail(); k.buzz('medium'); join(newcomer());
    }
    function thunder(dt) {
      if (!on('storm') || st !== 'play') { bolt.light = Math.max(0, (bolt.light || 0) - dt * 2); return; }
      if ((bolt.at -= dt) <= 0) { bolt.at = clamp(1.3 + n * 0.05, 1.6, 2.2) + k.rand() * 1.4; bolt.light = 1; bolt.boom = 0.3; }
      bolt.light = Math.max(0, bolt.light - dt * 1.25);
      if (bolt.boom > 0 && (bolt.boom -= dt) <= 0) { k.sfx.thunder(); k.shake(5); k.buzz('light'); for (const o of herd) if (o.kind !== 'bull' && o.kind !== 'wolf') { o.scare = 0.35; o.a += (k.rand() - 0.5) * 2; } } // everybody jumps
    }
    function aside(o, h, dt) { const e = Math.hypot(o.x - h.x, o.y - h.y) || 1; if (e < 38) { const p = Math.min(38 - e, 200 * dt); o.x += ((o.x - h.x) / e) * p; o.y += ((o.y - h.y) / e) * p; } } // nobody stands in a hedge
    const apart = (a, b) => (a.kind === 'wolf' && b.kind === 'wolf' ? 70 : huge(a) || huge(b) ? 52 : pairs() && a.flock && a.flock === b.flock && a.slot === (b.slot ^ 1) ? 25 : 36); // how close two may stand
    function glide(o, dt, f) { // on the ice: straight on, and back from the edge
      const v = d.pace * (special(o) ? 1 : o.kind === 'wolf' ? 1.3 : o.kind === 'gold' || o.kind === 'rare' ? 1.6 : Math.min(0.9 + n * 0.02, 1.25)) + (o.scare && !is('cloud') ? 110 : 0);
      if (o.slid !== n) { const p = spot(), e = Math.hypot(p.x - o.x, p.y - o.y) || 1; o.slid = n; o.vx = ((p.x - o.x) / e) * v; o.vy = ((p.y - o.y) / e) * v; const t = twinOf(o); if (t?.slid === n && Math.hypot(t.x - o.x, t.y - o.y) < 60) { o.vx = t.vx; o.vy = t.vy; } } // side by side, but whoever comes in from outside finds the way alone
      const q = 1 + (v / (Math.hypot(o.vx, o.vy) || 1) - 1) * Math.min(1, dt * 4); o.vx *= q; o.vy *= q; o.x += o.vx * dt; o.y += o.vy * dt;
      const side = huge(o) ? 48 : 34; if (o.x < f.x0 + side ? o.vx < 0 : o.x > f.x1 - side && o.vx > 0) o.vx = -o.vx;
      if (o.y < f.y0 + side ? o.vy < 0 : o.y > f.y1 - side && o.vy > 0) o.vy = -o.vy;
      turnRound(o, o.vx, dt);
    }
    return {
      reset() {
        started = false; herd = []; flocks = []; away = []; saucer = null; dog = null; hearts = 3; time = 0; chain = chainT = 0; for (const x in mood) mood[x] = 0; dusk = 0; fest = null; rockets = []; drowsy = 0; gifts = 1; lit = festive() ? LIT : 0; flown = 9; turns = 0; hello = !!k.weekend; called = k.weekend ? 2 + (k.rand() < 0.35) : 0;
        days = k.mode === 'daily' ? deal(k.dice('days')) : deal(k.dice('days'), met()); start(1); settle();
        if (k.home) herd = [[120, -0.1], [180, 0.15], [245, -0.05], [205, -0.25], [325, 0.2], [65, 0.3]].map(([x, h], i) => ({ ...animal('white'), x, y: k.slot.y + k.slot.h * h, hop: i }));
        const here = k.home && weekend(dayNumber()); if (here) Object.assign(herd[2], { kind: 'rare', id: here.id }); // the sheep of the weekend is there, too
      },
      // Groups are kept by their number in the list, whoever the saucer is after by the place in the herd. null: the last heart or the last second is gone.
      save() {
        if (hearts <= 0 || (left <= 0 && !d.gift)) return null;
        return {
          lamps: [lit, turns], n, hearts, got, st, area: [fine(area.y0), fine(area.y1)], days: Array.from({ length: 40 }, (_, i) => days[n + i] || null), clock: [left, t, time, chain, chainT, warned, late, beat, drip, dusk, drowsy].map(fine), called, gifts, wayX, yes: [forgiven, healed, started, hello].map(Number),
          herd: herd.map((o) => [...packed(o), flocks.indexOf(o.flock)]), flocks: flocks.map((q) => [q.kind, q.most ?? null, fine(q.turn), place(q.to), fine(q.lean), q.tint || '']), away: away.map(packed), dog: dog && packed(dog),
          hedges: hedges.map(place), guest: guest && [fine(guest.in), guest.id], saucer: saucer && [...[saucer.x, saucer.y, saucer.down, saucer.beam, saucer.wait].map(fine), herd.indexOf(saucer.to)], bolt: [bolt.at, bolt.light, bolt.boom, bolt.seen || 0].map(fine), rockets: rockets.map((q) => [q.at, q.x, q.y].map(fine)),
        };
      },
      load(s) {
        const all = (list, m) => Array.from({ length: m }, (_, i) => must(list[i])), who = (id) => { if (!TWISTS[id] && id !== 'plain' && !WEEKENDS.some((w) => w.id === id)) throw new Error('no such sheep'); return id; };
        n = Math.max(1, Math.floor(must(s.n))); s.days.forEach((x, i) => { if (x) days[n + i] = x.filter((q) => TWISTS[q]); else delete days[n + i]; }); tune(); for (const x in mood) mood[x] = +on(x); // the night is there at once
        [left, t, time, chain, chainT, warned, late, beat, drip, dusk, drowsy] = all(s.clock, 11); hearts = must(s.hearts); got = must(s.got); if (hearts <= 0 || (left <= 0 && !d.gift)) throw new Error('lost already');
        st = s.st === 'clear' ? 'clear' : 'play'; called = must(s.called); gifts = must(s.gifts); [lit, turns] = s.lamps ? all(s.lamps, 2) : [0, 0]; flown = 9; wayX = must(s.wayX) < 0 ? -1 : 1; [forgiven, healed, started, hello] = all(s.yes, 4).map(Boolean); path = []; gone = []; die = null; wave = k.dice(`newcomers ${n}`); cutOff = fed = false; moved = -9;
        flocks = s.flocks.map(([kind, most, turn, to, lean, tint]) => ({ kind: String(kind), most: most === null ? undefined : must(most), turn: must(turn), to: spotOf(to), lean: must(lean), tint: TINTS[tint] ? tint : null }));
        herd = s.herd.map((o) => { const x = unpacked(o); if (x.id) who(x.id); x.flock = flocks[must(o[6])] || null; return x; }); away = s.away.map(unpacked); dog = s.dog && unpacked(s.dog); hedges = s.hedges.map(([x, y]) => ({ x: must(x), y: must(y) }));
        guest = s.guest && { in: must(s.guest[0]), id: who(s.guest[1]) }; const [at, light, boom, seen] = all(s.bolt, 4); bolt = { at, light, boom, seen }; rockets = s.rockets.map((q) => { const [when, x, y] = all(q, 3); return { at: when, x, y }; });
        saucer = null; if (s.saucer) { const [x, y, down, beam, wait, to] = all(s.saucer, 6); saucer = { x, y, down, beam, wait, to: herd[to] || null }; }
        const [y0, y1] = all(s.area, 2); if (y1 - y0 < 100) throw new Error('no room'); area = { ...field(), y0, y1 }; this.resize(); label(); // the screen may have another shape by now
      },
      // A second chance has to be one: the wolves run off, also the one in disguise, and only come back after a while.
      revive() {
        hearts = Math.max(hearts, 1); left = full; warned = 9; path = []; label(); if (on('pay')) return;
        herd.filter((o) => o.kind === 'wolf' || o.kind === 'fake').forEach(leave); herd = herd.filter((o) => o.kind !== 'wolf' && o.kind !== 'fake'); late = 5;
      },
      resize() { // the window of an iPad changes its shape: everybody moves along
        const f = field(), was = area; area = f; if (!was || k.home || (was.y0 === f.y0 && was.y1 === f.y1)) return;
        const y = (v) => f.y0 + ((v - was.y0) * (f.y1 - f.y0)) / (was.y1 - was.y0); path = [];
        for (const o of herd) { o.y = y(o.y); o.to = null; } for (const o of [...hedges, ...away]) o.y = y(o.y); for (const q of flocks) q.to = null;
      },
      boosted(id) { const was = full; tune(); left += full - was; if (id === 'heart') hearts++; },
      down(x, y) { if (st === 'play') { path = [[x, y, time]]; cutOff = fed = false; started = true; } },
      move(x, y) { if (st === 'play' && path.length) { const e = path[path.length - 1]; if (Math.hypot(e[0] - x, e[1] - y) >= 5) moved = time; add([x, y, time]); } },
      up(x, y, cancelled) {
        // A big loop may stay open a little wider.
        const long = path.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0), 0);
        if (!cancelled && path.length > 7 && Math.hypot(path[0][0] - x, path[0][1] - y) < Math.max(64, long * 0.18)) { const loop = path; path = []; close(loop); }
        else if (!cancelled && path.length > 14 && n < 4) k.pop(x, y - 30, cutOff ? 'Rope too short' : 'Close the loop', ink(), 22);
        path = [];
      },
      // how: true for a head start (what comes from there on is dealt anew), or a list of what the day should bring, for pictures and tests.
      jump(m, how) {
        if (how === true) days = deal(k.dice('days'), met(), m); else if (how) { days = [...days]; days[m] = how; }
        herd = []; start(m); const f = field(); for (const o of herd) if (o.kind !== 'bull') { o.x = 60 + k.rand() * 270; o.y = f.y0 + 54 + k.rand() * (f.y1 - f.y0 - 140); } settle(); // on the meadow, which doesn't fill the tall window of an iPad
      },
      get info() { return { hedges, herd, d, n, left, full, hearts, got, st, field: field(), wanted, light: on('storm') ? bolt.light : 1, saucer, fest, special, twinOf, heft, lit, little, healed: healed || !gifts }; },
      invite(id) { guest = { in: 0, id }; }, // for pictures and tests
      update(dt, state) {
        time += dt; t += dt; for (const x in mood) mood[x] += ((!k.home && on(x) ? 1 : 0) - mood[x]) * Math.min(1, dt * 2.5);
        { const lit = k.calm ? 0.6 : 1, to = Math.min(1, (bolt.light || 0) / 0.3) * lit; bolt.seen = (bolt.seen || 0) + (to - (bolt.seen || 0)) * Math.min(1, dt * (k.calm ? 6 : 24)); } // a soft flash, never a flicker
        dusk += ((st === 'play' && !d.gift && !k.home ? clamp(1 - left / full / 0.42, 0, 1) : 0) - dusk) * Math.min(1, dt * 3); // the sun goes down with the clock
        for (const g of gone) g.t += dt; gone = gone.filter((g) => g.t < 0.5);
        for (const o of away) { o.x += o.vx * dt; o.hop += dt * 30; turnRound(o, o.vx, dt); } away = away.filter((o) => o.x > -45 && o.x < W + 45);
        if (state === 'over') return;
        if (hello && state === 'play') { hello = false; k.title(k.weekend.name, k.weekend.how); if (is('party')) fireworks(); }
        for (const q of rockets) if (time >= q.at) { k.burst(q.x, q.y, ['#ff3d8b', '#ffd23f', '#2f86f0', '#fff'], k.calm ? 12 : 34, 270, 7); k.sfx.whoosh(); } rockets = rockets.filter((q) => time < q.at);
        const f = field(), tip = path[path.length - 1];
        if (state === 'play' && st === 'play') {
          if (started && (!d.gift || t > 1.3)) left -= dt; if (!d.gift && (chainT -= dt) <= 0) chain = 0; // a present is unwrapped first
          if (left < warned - 1 && left < hurry()) { warned = Math.ceil(left); k.sfx.tick(); k.buzz('light'); }
          if (left <= 0) {
            left = 0;
            if (!d.gift) { k.sfx.fail(); k.buzz('error'); k.over({ cause: 'Time’s up', note: `Day ${n}: ${got} of ${d.need}` }); return; }
            st = 'clear'; t = 0; path = []; k.pop(W / 2, k.H * 0.5, got ? `${got} sheep!` : 'Over!', ink(), 42); k.sfx.win(); k.buzz('success');
          }
        }
        if (d.gift && st === 'play' && t > 1.3 && (beat -= dt) <= 0) { beat = left < 3 ? 0.2 : 0.4; k.sfx.tick(); } // the heart beats faster
        if (st === 'clear' && t > 1.1) start(n + 1);
        if (d.burn && !k.has('iron')) while (path.length > 1 && time - path[0][2] > d.burn) path.shift();
        flown += dt; if (st === 'play') fortune();
        if (!k.home) { graze(dt); drowse(dt); abduct(dt, f); thunder(dt); }
        if (late > 0 && st === 'play' && (late -= dt) <= 0) { const wolves = herd.filter((o) => o.kind === 'wolf').length; if (wolves < d.wolves) { herd.push(animal('wolf', true)); late = wolves + 1 < d.wolves ? 2 : 0; } } // one after the other they dare to come back
        if (guest && st === 'play' && (guest.in -= dt) <= 0) { const o = { ...animal('rare', true), id: guest.id }; herd.push(o); if (special(o)) { turns = turns > 2 ? 0 : turns + 1; called = n + 1; o.life = 15; } guest = null; k.sfx.zap(); }
        if (on('rain') && st === 'play' && (drip -= dt) <= 0 && herd.length < (is('tiny') ? 32 : 24)) { // not one on top of the other
          const near = (p) => Math.min(...herd.filter((o) => o.air).map((o) => Math.hypot(o.x - p.x, o.y - p.y)), 999), p = [spot(), spot(), spot()].sort((a, b) => near(b) - near(a))[0];
          drip = is('tiny') ? 0.19 : 0.26; const drop = (kind) => join({ ...animal(kind), ...p, air: 420, hue: Math.floor(k.rand() * 5) }), kind = wool(wave); drop(kind); if (pairs()) drop(kind);
        }
        for (const o of herd) {
          o.turn -= dt; o.life -= dt; o.scare = Math.max(0, o.scare - dt);
          if (o.air > 0) { o.air = Math.max(0, o.air - 330 * dt); if (!o.air) { k.burst(o.x, o.y + 12, '#fff', 5, 90, 4); o.asleep = is('sleep') && !!o.nap; } continue; } // still on its way down
          if (o.lift) { o.hop += dt * 16; continue; } // kicks in the beam
          if (o.asleep && !on('ice')) { for (const h of hedges) aside(o, h, dt); continue; }
          if (on('ice') && o.kind !== 'bull' && !k.home) { glide(o, dt, f); continue; }
          if (k.home) { if (o.turn <= 0) { o.turn = 0.7 + k.rand() * 2; o.a += (k.rand() - 0.5) * 2.4; } }
          else if (grazes(o)) { // stays with its group
            const q = flockOf(o); if (!q.to) q.to = spot(); if (o.near === undefined) o.near = k.rand() * TAU;
            const r = wide(), mum = is('spring') && little(o) && twinOf(o), tx = mum ? mum.x - mum.face * 24 : q.to.x + Math.cos(o.near) * r, ty = mum ? mum.y + 3 : q.to.y + Math.sin(o.near) * r, e = Math.hypot(tx - o.x, ty - o.y);
            o.a = Math.atan2(ty - o.y, tx - o.x) + Math.sin(time * 1.3 + o.near) * 0.5; o.calm = Math.min(1, 0.25 + e / 45); if (o.nap && is('sleep') && e < 36) o.asleep = true;
          } else { // goes from place to place
            if (!o.to || o.turn <= 0 || Math.hypot(o.to.x - o.x, o.to.y - o.y) < 16) { o.to = spot(); o.turn = 3 + k.rand() * 4; o.sway = k.rand() * 6; }
            o.a = Math.atan2(o.to.y - o.y, o.to.x - o.x) + Math.sin(time * 1.3 + (o.sway || 0)) * 0.6;
          }
          let v = o.kind === 'wolf' ? d.pace * 1.15 : o.kind === 'bull' ? d.pace * 0.8 : special(o) ? d.pace * 0.9 + 14 : o.kind === 'rare' && !k.home ? d.pace * 1.2 + 24 : o.kind === 'gold' ? d.pace * (on('gold') ? 1.35 : 1.9) : d.pace, ax = Math.cos(o.a), ay = Math.sin(o.a);
          if (o.kind === 'wolf' && on('pay')) { // today it's the wolves who run
            if (tip) { const e = Math.hypot(o.x - tip[0], o.y - tip[1]) || 1; if (e < 105) { ax += ((o.x - tip[0]) / e) * 1.7; ay += ((o.y - tip[1]) / e) * 1.7; v += 40; } }
          } else if (o.kind === 'wolf') { // slinks towards the flock, so it ends up among the sheep
            let near = null, q = 1e9; for (const s of herd) if (s.kind !== 'wolf' && s.kind !== 'bull') { const e = Math.hypot(s.x - o.x, s.y - o.y); if (e < q) { q = e; near = s; } }
            if (k.has('call') && tip && time - moved < 0.3) { const e = Math.hypot(o.x - tip[0], o.y - tip[1]) || 1; if (e < 150) { ax -= ((o.x - tip[0]) / e) * 1.2; ay -= ((o.y - tip[1]) / e) * 1.2; } }
            o.bold += dt; const hunts = o.bold % 7 < 3.5; // prowls, then backs off, so that there are moments to strike
            const shy = near?.asleep ? 34 : is('tiny') || is('cloud') ? 16 : 0; // he doesn't dare to come as close to those who can't step aside or stand close together
            if (near && q < 58 + shy) { ax -= ((near.x - o.x) / q) * 1.3; ay -= ((near.y - o.y) / q) * 1.3; }
            if (near && hunts && q > 70 + shy) { ax += ((near.x - o.x) / q) * 0.9; ay += ((near.y - o.y) / q) * 0.9; }
          } else if (o.kind !== 'bull' && tip && (d.shy || k.has('call'))) { const e = Math.hypot(o.x - tip[0], o.y - tip[1]) || 1; if (k.has('call') && time - moved < 0.3 && e < 125 && e > 24) { ax -= ((o.x - tip[0]) / e) * 1.5; ay -= ((o.y - tip[1]) / e) * 1.5; } else if (e < 62) { ax += ((o.x - tip[0]) / e) * 1.6; ay += ((o.y - tip[1]) / e) * 1.6; v += d.shy; } }
          if (o.calm && !on('run')) v *= o.calm;
          if (o.scare && !(is('cloud') && woolly(o))) v += 130;
          const run = on('run') && o.kind !== 'bull' && !k.home;
          if (run) { ax = wayX + Math.cos(o.a) * 0.25; ay = Math.sin(o.a) * 0.45; v *= Math.min(1.1 + n * 0.02, 1.4); if (wayX > 0 ? o.x > f.x1 + 34 : o.x < f.x0 - 34) { o.x = wayX > 0 ? f.x0 - 34 : f.x1 + 34; const t = twinOf(o); o.y = t && Math.abs(t.x - o.x) < 90 ? below(t) : f.y0 + 20 + k.rand() * (f.y1 - f.y0 - 40); } }
          for (const h of hedges) aside(o, h, dt);
          { // the closer to the edge, the stronger the way back
            const room = huge(o) && !k.home ? ROOM + 18 : ROOM, wall = (gap) => Math.max(0, 1 - gap / room) * 3.2;
            if (!run) ax += wall(o.x - f.x0) - wall(f.x1 - o.x);
            ay += wall(o.y - f.y0) - wall(f.y1 - o.y);
          }
          if (k.home) { const rx = 84, ry = Math.min(95, k.slot.h * 0.42) * 0.62, ex = (o.x - 185) / rx, ey = (o.y - k.slot.y) / ry, q = Math.hypot(ex, ey); if (q > 0.8) { ax -= (ex / q) * (q - 0.8) * 5; ay -= (ey / q) * (q - 0.8) * 5; } } // on the first screen they stay inside the rope
          const m = Math.hypot(ax, ay) || 1, e = Math.min(1, dt * 5); o.vx += ((ax / m) * v - o.vx) * e; o.vy += ((ay / m) * v - o.vy) * e;
          o.x += o.vx * dt; o.y += o.vy * dt; o.hop += dt * (4 + v / 9);
          turnRound(o, o.vx, dt);
        }
        for (let i = 0; i < herd.length; i++) for (let j = i + 1; j < herd.length; j++) { const a = herd[i], b = herd[j]; if (a.air || b.air) continue; const dx = b.x - a.x, dy = b.y - a.y, q = Math.hypot(dx, dy) || 1; const m = apart(a, b); if (q < m) { const p = Math.min((m - q) * Math.min(0.5, dt * 9), 70 * dt); a.x -= (dx / q) * p; a.y -= (dy / q) * p; b.x += (dx / q) * p; b.y += (dy / q) * p; } }
        if (path.length > 2 && !k.has('iron')) for (const o of herd) if (o.kind === 'bull' && path.some((p, i) => i > 0 && i < path.length - 2 && Math.hypot(p[0] - o.x, p[1] - o.y) < 19)) { k.pop(o.x, o.y - 24, 'Snap!', '#c9184a', 30); k.sfx.thud(); k.buzz('heavy'); k.burst(o.x, o.y, k.look.rope, 12); path = []; chain = 0; break; }
        if (path.length > 1 && hedges.length && !k.has('iron')) { const h = hedges.find((q) => path.some((p) => Math.hypot(p[0] - q.x, p[1] - q.y) < 21)); if (h) { k.pop(h.x, h.y - 26, 'Torn!', ink(), 28); k.sfx.thud(); k.buzz('medium'); k.burst(h.x, h.y, ['#2f6b1e', '#4d8f2c'], 10); path = []; chain = 0; } }
        const lost = herd.filter((o) => o.life <= 0); if (lost.length) { herd = herd.filter((o) => o.life > 0); for (const o of lost) { leave(o); if (o.kind !== 'rare') join(newcomer()); } }
        if (k.has('dog') && !k.home) { // trots round the biggest flock
          const size = (q) => herd.reduce((s, o) => s + (o.flock === q), 0), q = flocks.filter((x) => x.to).sort((a, b) => size(b) - size(a))[0]; dog ||= { kind: 'dog', x: -40, y: f.y1 - 80, hop: 0, q: 0 };
          if (q) { dog.q += dt * 1.9; const e = Math.min(1, dt * 3), x = q.to.x + Math.cos(dog.q) * 66, y = q.to.y + Math.sin(dog.q) * 52, vx = (x - dog.x) * 3; dog.x += (x - dog.x) * e; dog.y += (y - dog.y) * e; dog.hop += dt * 15; turnRound(dog, vx, dt); }
        }
      },
      draw(c) {
        const garland = (c) => { // in front of the night: lanterns shine
          const y = (x) => k.top + 27 + Math.sin((x / W) * Math.PI) * 9; c.strokeStyle = 'rgba(122,62,12,.75)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-5, y(0)); for (let x = 0; x <= W + 5; x += 15) c.lineTo(x, y(x)); c.stroke();
          for (let i = 0; i < LANTERNS; i++) {
            const [x, y0] = hook(i), up = clamp(flown / 1.1 - i * 0.05, 0, 1); lantern(c, x, y0, 17, k.calm ? 0 : time, i < lit);
            if (flown < 1.6 && up < 1) { c.globalAlpha = 1 - up; lantern(c, x + Math.sin(up * 5 + i) * 8, y0 - (k.calm ? 0 : up * up * (k.top + 40)), 17, time, true); c.globalAlpha = 1; }
          }
        };
        const L = k.look, f = field(), mid = (f.y0 + f.y1) / 2, wash = (col, a) => { if (a > 0.01) { c.globalAlpha = a; c.fillStyle = col; c.fillRect(-20, -20, W + 40, k.H + 40); c.globalAlpha = 1; } };
        c.fillStyle = L.bg; c.fillRect(-20, -20, W + 40, k.H + 40); meadow(c, `${L.name} ${Math.round(k.top)} ${k.home ? `${Math.round(k.slot.y)} ${Math.round(k.slot.h)}` : ''}`, k.H);
        // Every kind of day has a light of its own, so that one look says what has changed.
        for (const [x, col, a] of [['pay', '#ff4d1f', 0.36], ['fire', '#ff7a1f', 0.24], ['ufo', '#0f3a3a', 0.32], ['fake', '#3a2466', 0.22], ['rain', '#5aa9ff', 0.36], ['flash', '#ffe11f', 0.84], ['gold', '#ffbf1a', 0.5], ['ice', '#e8f6ff', 0.8]]) wash(col, mood[x] * a * (1 - dark())); // at night the night is enough
        wash('#ff4d1a', dusk * 0.3);
        if (mood.flash > 0.01) { c.globalAlpha = mood.flash * 0.3; c.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { const a = i * 0.5236 + (k.calm ? 0 : time * 0.35); c.beginPath(); c.moveTo(W / 2, mid); c.lineTo(W / 2 + Math.cos(a) * 900, mid + Math.sin(a) * 900); c.lineTo(W / 2 + Math.cos(a + 0.26) * 900, mid + Math.sin(a + 0.26) * 900); c.fill(); } c.globalAlpha = 1; }
        if (mood.ice > 0.01) { c.globalAlpha = mood.ice; c.strokeStyle = 'rgba(120,175,215,.45)'; c.lineWidth = 2; c.lineCap = 'round'; for (const [x, y, a, l] of SCRATCHES) { c.beginPath(); c.moveTo(x, f.y0 + y * (f.y1 - f.y0)); c.quadraticCurveTo(x + Math.cos(a + 0.4) * l * 0.5, f.y0 + y * (f.y1 - f.y0) + Math.sin(a + 0.4) * l * 0.5, x + Math.cos(a) * l, f.y0 + y * (f.y1 - f.y0) + Math.sin(a) * l); c.stroke(); } c.globalAlpha = 1; }
        if (mood.run > 0.01) { c.strokeStyle = `rgba(33,52,12,${0.13 * mood.run})`; c.lineWidth = 13; c.lineCap = c.lineJoin = 'round'; for (let i = 0; i < 12; i++) { const wide = W + 120, x = ((((i % 3) * 170 + (i % 2) * 85 + time * 130 * wayX) % wide) + wide) % wide - 60, y = f.y0 + 60 + (Math.floor(i / 3) + 0.5) * ((f.y1 - f.y0 - 120) / 4); c.beginPath(); c.moveTo(x - 15 * wayX, y - 24); c.lineTo(x + 12 * wayX, y); c.lineTo(x - 15 * wayX, y + 24); c.stroke(); } }
        if (mood.exact > 0.01) { c.globalAlpha = 0.16 * mood.exact; c.fillStyle = '#21340c'; c.font = '380px Chewy, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('3', W / 2, mid + 14); c.globalAlpha = 1; }
        for (const h of hedges) { c.fillStyle = 'rgba(30,45,10,.22)'; c.beginPath(); c.ellipse(h.x, h.y + 19, 27, 8, 0, 0, TAU); c.fill(); for (const [x, y, r, col] of [[-13, 5, 13, '#2f6b1e'], [13, 5, 13, '#2f6b1e'], [0, -7, 16, '#37791f'], [-5, -11, 6, '#4d8f2c'], [10, -1, 5, '#4d8f2c']]) { c.fillStyle = col; c.beginPath(); c.arc(h.x + x, h.y + y, r, 0, TAU); c.fill(); } }
        const how = { time, afraid: on('pay'), slides: false }, ice = on('ice') && !k.home;
        const hover = (o) => 9 + Math.sin(time * 1.7 + o.bold) * (k.calm ? 0 : 3);
        const one = (o, grow = 1, fade = 1) => {
          const slides = ice && o.kind !== 'bull' && o.kind !== 'dog', air = o.air || 0, lift = o.lift || 0, size = grow * (1 - lift * 0.4), wool = woolly(o), floats = is('cloud') && wool, small = wool && little(o), ribbon = is('twins') && wool && o.flock && ['#ff3d8b', '#2f86f0'][+(o.flock.lean > Math.PI)], width = huge(o) ? 32 : little(o) ? 12 : floats ? 14 : 17;
          const up = floats ? hover(o) : slides || o.asleep ? 0 : Math.abs(Math.sin(o.hop)) * (is('spring') && small ? 9 : 4), tint = is('rainbow') && wool && TINTS[o.tint], now = floats || small || ribbon || o.asleep || tint ? { ...o, bow: ribbon, tint, lamb: o.lamb || small, hop: floats || o.asleep ? 0 : o.hop } : o; // each pair of twins wears the same bows
          c.save(); c.globalAlpha = fade * (air ? clamp((o.y - air - k.top - 30) / 60, 0, 1) : 1); c.fillStyle = 'rgba(30,45,10,.2)'; c.beginPath(); c.ellipse(o.x, o.y + 13, width * grow * (1 - air / 700), 5, 0, 0, TAU); c.fill(); // whoever falls appears below the numbers
          if (o.kind === 'rare') { c.strokeStyle = '#fff'; c.lineWidth = 3; for (const q of [0, 0.5]) { const s = (time * 0.9 + q) % 1; c.globalAlpha = fade * (1 - s) * 0.8; c.beginPath(); c.ellipse(o.x, o.y + 12, (huge(o) ? 31 : 16) + s * 20, 6 + s * 8, 0, 0, TAU); c.stroke(); } c.globalAlpha = fade; } // look, somebody special
          c.translate(o.x + (air ? Math.sin(time * 3 + o.hop) * Math.min(9, air / 8) : 0), o.y - air - lift * lift * (high(o) - 26) - up); c.scale(size, size);
          if (slides) c.rotate(Math.sin(time * 2.2 + o.bold) * 0.2); if (lift) c.rotate(Math.sin(o.hop) * 0.3); if (air) umbrella(c, HUES[o.hue || 0]);
          how.slides = slides; paint(c, now, how); c.restore();
        };
        [...herd.filter((o) => !o.lift), ...away, ...(dog ? [dog] : [])].sort((a, b) => a.y - b.y).forEach((o) => one(o)); for (const g of gone) one({ ...g, y: g.y - g.t * 60 }, 1 + g.t, 1 - g.t * 2);
        if (is('love') && gifts && !healed) for (const q of flocks) { const [a, b, more] = herd.filter((o) => o.flock === q && !o.lift && !o.air); if (b && !more && wanted(a) && Math.hypot(a.x - b.x, a.y - b.y) < 62) { c.fillStyle = '#ff2f7e'; heart(c, (a.x + b.x) / 2, Math.min(a.y, b.y) - 40, 0.85 + (k.calm ? 0 : Math.sin(time * 2.6 + a.bold) * 0.08)); } } // who belongs together
        const black = Math.max(mood.night, mood.storm * (1 - (bolt.seen || 0)));
        if (black > 0.02) {
          const eyes = (o) => { // where they sit, seen from the middle. Who sleeps has them shut
            if (o.asleep || o.id === 'sleep') return [];
            const y = is('cloud') && woolly(o) ? -hover(o) : 0;
            return { cloud: [[8, -8], [16, -8]], twins: [[23, -13], [-23, -13]], tiny: [[14, 2]] }[o.id] || [huge(o) ? [35, y - 20] : little(o) ? [11, y] : [15, y - 7]];
          };
          const at = path[path.length - 1] || [W / 2, mid], lamp = k.has('lamp') ? 1.45 : 1, storm = mood.storm > mood.night, night = c.createRadialGradient(at[0], at[1], (storm ? 24 : 40) * lamp, at[0], at[1], (storm ? 105 : 175) * lamp);
          night.addColorStop(0, `rgba(12,16,44,${storm ? 0.35 * black : 0})`); night.addColorStop(1, `rgba(12,16,44,${0.93 * black})`); c.fillStyle = night; c.fillRect(-20, k.top + 26, W + 40, k.H);
          for (const o of herd) { const wolf = o.kind === 'wolf' || o.kind === 'fake'; if (storm && !wolf) continue; c.fillStyle = wolf ? '#ffe14a' : 'rgba(255,255,255,.55)'; c.globalAlpha = black; for (const [x, y] of eyes(o)) { c.beginPath(); c.arc(o.x + lookScale(o) * x, o.y + y, wolf ? 2.8 : 1.6, 0, TAU); c.fill(); } } c.globalAlpha = 1; // in the dark its eyes give a wolf away, also the one in disguise
          const top = c.createLinearGradient(0, k.top + 26, 0, k.top + 90); top.addColorStop(0, L.bg); top.addColorStop(1, `${L.bg}00`); c.fillStyle = top; c.fillRect(-20, k.top + 24, W + 40, 68); // dusk instead of a hard edge
        }
        if (mood.storm > 0.02) { c.strokeStyle = `rgba(205,225,255,${0.42 * mood.storm})`; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); const deep = k.H - k.top; for (const [u, v, speed] of RAIN) { const y = k.top + 40 + ((v * deep + time * speed) % deep), x = (((u * 430 - time * speed * 0.2) % 430) + 430) % 430 - 20; c.moveTo(x, y); c.lineTo(x - 4, y + 19); } c.stroke(); }
        if (saucer) { for (const o of herd) if (o.lift) one(o); paintUfo(c, saucer.x, saucer.y, saucer.down, saucer.beam, time); }
        if (festive() && !k.home) garland(c);
        if (k.home && k.feast) { // one for every day somebody has played in the festival
          const { days, of } = k.feast, y = k.slot.y - k.slot.h / 2 - 4, size = clamp(k.slot.h * 0.14, 15, 26); c.strokeStyle = 'rgba(122,62,12,.75)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-5, y); c.quadraticCurveTo(W / 2, y + 26, W + 5, y); c.stroke();
          for (let i = 0; i < of; i++) { const q = (i + 0.5) / of; lantern(c, W * q, y + 52 * q * (1 - q), size, k.calm ? 0 : time, i < days); }
        }
        const rope = k.home ? Array.from({ length: 40 }, (_, i) => { const a = i * 0.152 + time * 0.4; return [185 + Math.cos(a) * (118 + Math.sin(a * 3) * 8), k.slot.y + Math.sin(a) * Math.min(95, k.slot.h * 0.42)]; }) : path;
        if (rope.length > 1) {
          const line = (list = rope) => { c.beginPath(); list.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
          c.lineJoin = c.lineCap = 'round'; c.strokeStyle = dark() > 0.5 ? '#ffb86b' : L.rope; c.lineWidth = 7; line();
          if (d.burn && !k.home && !k.has('iron')) { // glows from its end, where the fire is
            for (const [old, col] of [[0.3, '#e0381a'], [0.52, '#ff7a1a'], [0.74, '#ffd23f']]) { const hot = rope.filter((p) => time - p[2] > d.burn * old); if (hot.length > 1) { c.strokeStyle = col; line(hot); } }
            const [x, y] = rope[0]; for (const [r, col] of [[14, '#ff4d1a'], [9.5, '#ffa01f'], [5, '#fff3a8']]) { const up = r * (1.5 + Math.sin(time * 29 + r) * 0.35), lean = Math.sin(time * 17) * 3; c.fillStyle = col; c.beginPath(); c.moveTo(x - r * 0.8, y); c.quadraticCurveTo(x - r * 0.9, y - r * 0.7, x + lean, y - up); c.quadraticCurveTo(x + r * 0.9, y - r * 0.7, x + r * 0.8, y); c.arc(x, y, r * 0.8, 0, Math.PI); c.fill(); } // a small flame
          }
          c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.setLineDash([5, 8]); line(); c.setLineDash([]);
        }
        if (!k.home && path.length > 2) { // how much rope is left, as a ring around the finger
          let len = 0; for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
          const share = clamp(1 - len / d.rope, 0, 1), e = path[path.length - 1]; c.lineWidth = 6; c.strokeStyle = 'rgba(33,52,12,.25)'; c.beginPath(); c.arc(e[0], e[1], 40, 0, TAU); c.stroke();
          c.strokeStyle = share < 0.25 ? '#c9184a' : '#ff6b1a'; c.beginPath(); c.arc(e[0], e[1], 40, -Math.PI / 2, -Math.PI / 2 + TAU * share); c.stroke();
        }
        if (k.home) return;
        const y = k.top + 6, low = left < hurry(); c.fillStyle = 'rgba(33,52,12,.2)'; c.beginPath(); c.roundRect(16, y, 222, 14, 7); c.fill();
        c.fillStyle = low && Math.sin(time * 14) > 0 ? '#c9184a' : '#ff6b1a'; c.beginPath(); c.roundRect(16, y, Math.max(14, 222 * Math.min(1, left / full)), 14, 7); c.fill();
        c.fillStyle = '#21340c'; c.font = '20px Chewy, system-ui'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(d.gift ? `${got} sheep` : `${Math.min(got, d.need)}/${d.need}`, 248, y + 8);
        if (d.gift) return; // nothing can go wrong now, so there are no hearts
        if (hearts > 3) { c.fillStyle = '#c9184a'; c.fillText(`x${hearts}`, 342, y + 8); }
        for (let i = 0; i < (hearts > 3 ? 1 : 3); i++) { c.fillStyle = i < hearts ? '#c9184a' : 'rgba(33,52,12,.22)'; heart(c, 326 + i * 21, y); }
      },
    };
  },
};
