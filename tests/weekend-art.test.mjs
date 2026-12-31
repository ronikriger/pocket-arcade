// The sheep of the weekends and the looks that come with them: does every one get drawn, and does it look like nobody else?
import test from 'node:test';
import assert from 'node:assert/strict';
import { art } from './harness.mjs';

// A canvas that only writes down what it is asked to do. A number that isn't one would silently leave a hole in the picture.
function drawn(o, mood = { time: 0.45 }) {
  const list = [], put = (name, v) => { for (const n of v.flat()) assert.ok(typeof n !== 'number' || Number.isFinite(n), `${name}(${v})`); list.push(`${name} ${v}`); };
  let deep = 0; const c = new Proxy({ globalAlpha: 1 }, { get: (t, name) => (name in t ? t[name] : (...v) => { if (name === 'save') deep++; if (name === 'restore') deep--; put(name, v); }), set: (t, name, v) => { t[name] = v; put(name, [v]); return true; } });
  art.animal(c, { hop: 0.6, look: 1, face: 1, ...o }, mood); assert.equal(deep, 0, 'as many restore as save'); assert.equal(c.globalAlpha, 1); return list.join('\n');
}
const LOOKS = { asleep: { asleep: true }, lamb: { lamb: true }, big: { big: true }, ...Object.fromEntries(Object.entries(art.TINTS).map(([name, tint]) => [name, { tint }])) };

test('loop the sheep: every sheep of a weekend is drawn, and each looks different from all others', () => {
  const all = Object.keys(art.RARE); for (const id of ['party', 'twins', 'tiny', 'cloud', 'sleep']) assert.ok(all.includes(id), id);
  const seen = new Set([drawn({ kind: 'white' }), ...all.map((id) => drawn({ kind: 'rare', id }))]); assert.equal(seen.size, all.length + 1);
  for (const id of all) for (const look of [1, 0.4, 0, -0.4, -1]) for (const time of [0, 1.3, 7.7]) for (const slides of [false, true]) drawn({ kind: 'rare', id, look, face: look < 0 ? -1 : 1, hop: time * 3 }, { time, slides });
});

test('loop the sheep: asleep, tinted, a lamb or a giant: every kind of sheep can be it, and it shows', () => {
  for (const kind of ['white', 'black', 'gold', 'fake']) {
    const seen = new Set([drawn({ kind })]), looks = Object.entries(LOOKS).filter(([, o]) => kind === 'white' || !o.tint);
    for (const [name, o] of looks) { const before = seen.size; seen.add(drawn({ kind, ...o })); assert.equal(seen.size, before + 1, `${kind} ${name}`); for (const time of [0, 0.4, 2.1, 5]) for (const look of [1, 0, -1]) drawn({ kind, ...o, look, face: look < 0 ? -1 : 1, bold: 3.3 }, { time }); }
  }
  for (const kind of ['black', 'gold']) assert.equal(drawn({ kind, tint: art.TINTS.red }), drawn({ kind }), `a ${kind} sheep keeps its colour`);
});
