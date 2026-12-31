// The whole engine without a browser: just enough of a page for mount() in src/kit.js, and a clock that only runs when a test says so.
// const p = open('dangle', { store, day: 12 }); p.tap('Play'); p.run(3); p.away(); p.kill(); then open again with the same store.
import { games, kit } from './harness.mjs';

const fits = (e, q) => q.split(',').some((s) => s.trim() === e.tag || (s.trim()[0] === '.' && s.trim().slice(1).split('.').every((c) => e.classes.has(c))));
class Box {
  constructor(tag = 'div', cls = '') { Object.assign(this, { tag, kids: [], style: { setProperty() {} }, on: {}, hidden: false, words: '', classes: new Set(cls.split(' ').filter(Boolean)), clientWidth: 390, clientHeight: 844, offsetHeight: 0, scrollHeight: 0, scrollWidth: 0, width: 390, height: 844 }); }
  get className() { return [...this.classes].join(' '); } set className(v) { this.classes = new Set(String(v).split(' ').filter(Boolean)); }
  get classList() { const c = this.classes; return { add: (x) => c.add(x), remove: (x) => c.delete(x), contains: (x) => c.has(x), toggle: (x, on = !c.has(x)) => (on ? c.add(x) : c.delete(x)) }; }
  get textContent() { return this.words + this.kids.map((x) => x.textContent ?? String(x)).join(''); } set textContent(v) { this.words = String(v ?? ''); this.kids = []; }
  set innerHTML(html) { this.kids = [...html.matchAll(/<(div|canvas|button|i)(?: class="([^"]*)")?/g)].map((m) => new Box(m[1], m[2])); this.kids.forEach((x) => { x.up = this; }); } // the engine's page is flat enough for a flat list
  append(...list) { for (const x of list) { if (x instanceof Box) x.up = this; this.kids.push(x); } } prepend(...list) { for (const x of list) if (x instanceof Box) x.up = this; this.kids.unshift(...list); }
  replaceChildren(...list) { this.kids = []; this.words = ''; this.append(...list); } remove() { if (this.up) this.up.kids = this.up.kids.filter((x) => x !== this); }
  all(q, out = []) { for (const x of this.kids) if (x instanceof Box) { if (fits(x, q)) out.push(x); x.all(q, out); } return out; }
  querySelector(q) { const [a, b] = q.split(' '); return b ? this.all(a)[0]?.all(b)[0] ?? null : this.all(q)[0] ?? null; } querySelectorAll(q) { return this.all(q); }
  addEventListener(what, run) { (this.on[what] ||= []).push(run); } removeEventListener() {} setAttribute() {} setPointerCapture() {} closest() { return null; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 390, bottom: 844, width: 390, height: 844 }; }
  getContext() { return (this.pen ||= new Proxy({ canvas: this, measureText: () => ({ width: 50 }) }, { get: (o, n) => (n in o ? o[n] : /Gradient$/.test(String(n)) ? () => ({ addColorStop() {} }) : () => {}), set: (o, n, v) => { if (n !== 'canvas') o[n] = v; return true; } })); }
}

const written = new Set();
// Everything that counts, as the phone remembers it.
export const has = (store, id, name) => { const v = store.get(`${id}.${name}`); return v === undefined ? null : JSON.parse(v); };
// save and load for a game that has none yet: enough for the engine's side. `broken` can't open anything.
export const keeping = (game, { broken = false } = {}) => ({ ...game, create(k) {
  const g = game.create(k); if (g.save && g.load && !broken) return g;
  return Object.assign(Object.defineProperties({}, Object.getOwnPropertyDescriptors(g)), { save: () => ({ any: 1 }), load() { if (broken) throw new Error('from another version'); } });
} });

export function open(which, { store = new Map(), day = 20, hour = 12, game = games.find((x) => x.id === which), prefs = {} } = {}) {
  const real = {}, put = (name, value) => { if (!(name in real)) real[name] = Object.getOwnPropertyDescriptor(globalThis, name); Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }); };
  for (const [name, value] of Object.entries(prefs)) if (!store.has(`${game.id}.${name}`)) store.set(`${game.id}.${name}`, JSON.stringify(value));
  const window = {}, page = {}, listen = (o) => (what, run) => (o[what] ||= []).push(run), D = Date;
  let now = 0, start = new D(2026, 11, 19 + day, hour).getTime(), due = [], frames = [], dead = false;
  class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(start + now); } static now() { return start + now; } }
  const world = {
    document: { getElementById: () => null, head: new Box(), body: new Box(), fonts: { add() {} }, hidden: false, createElement: (t) => new Box(t), addEventListener: listen(page), removeEventListener() {}, elementFromPoint: () => null },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { written.add(k); if (!dead) store.set(k, String(v)); } }, matchMedia: () => ({ matches: false }), devicePixelRatio: 1, getComputedStyle: () => ({ fontSize: '20px' }),
    FontFace: class { load() { return new Promise(() => {}); } }, performance: { now: () => now }, Date: Clock, addEventListener: listen(window), removeEventListener() {},
    requestAnimationFrame: (f) => frames.push(f), cancelAnimationFrame() { frames = []; }, setTimeout: (f, ms = 0) => { due.push([now + ms, f]); return due.length; }, clearTimeout() {}, window: {},
  };
  // The engine also remembers for itself what it can't write down: another phone has another memory, so that is wiped.
  // The page only stands while the engine runs, so that the test runner keeps its own clock.
  const enter = () => { for (const [n, v] of Object.entries(world)) put(n, v); const was = dead; dead = true; written.forEach((key) => kit.store.set(key, null)); dead = was; }, exit = () => { for (const [n, d] of Object.entries(real)) { if (d) Object.defineProperty(globalThis, n, d); else delete globalThis[n]; delete real[n]; } };
  const inside = (f) => (...a) => { enter(); try { return f(...a); } finally { exit(); } };
  const app = inside(() => kit.mount(game))(), root = world.document.body.kids[0], shown = () => root.all('.panel').find((x) => !x.hidden);
  const fire = (list, e = {}) => (list || []).forEach((f) => f({ preventDefault() {}, pointerId: 1, isPrimary: true, clientX: 195, clientY: 600, target: root, ...e }));
  const frame = (dt) => { now += dt * 1000; const ready = due.filter(([t]) => t <= now); due = due.filter(([t]) => t > now); ready.forEach(([, f]) => f()); const list = frames; frames = []; list.forEach((f) => f(now)); };
  const buttons = () => (shown()?.all('button') || []).map((b) => b.textContent), canvas = root.all('canvas')[0];
  const press = (label) => { const b = shown()?.all('button').find((x) => x.textContent.startsWith(label)); if (!b) throw new Error(`no button "${label}": ${buttons()}`); b.onclick(); };
  const p = {
    app, store, buttons, get state() { return app.state; }, get score() { return app.k.score; }, get: (name) => has(store, game.id, name), text: () => shown()?.textContent || '', toast: () => root.all('.toast')[0]?.textContent || '',
    run: inside((s) => { for (let i = 0; i < Math.round(s * 60); i++) frame(1 / 60); }),
    tap: inside((label) => press(label)),
    async ad(label) { enter(); try { press(label); for (let i = 0; i < 90; i++) { await null; if (i > 10 && i < 70) frame(1 / 50); } } finally { exit(); } }, // a button with an ad behind it: in a browser that takes a second
    corner: inside((name) => root.all(`.${name}`)[0].onclick()),
    finger: inside((what, x = 195, y = 600) => fire(canvas.on[`pointer${what}`], { clientX: x, clientY: y })),
    do: inside((f) => f(app)),
    away: inside(() => { world.document.hidden = true; fire(page.visibilitychange); }), back: inside(() => { world.document.hidden = false; fire(page.visibilitychange); }),
    sleep(days) { start += days * 864e5; }, // only the calendar goes on
    kill() { dead = true; }, // the battery is empty: nothing is written any more
  };
  return p;
}
