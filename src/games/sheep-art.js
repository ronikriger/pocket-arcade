// Everybody who walks over the meadow of Loop the Sheep, and what flies above it. Only pictures, no rules.
import { TAU } from '../kit.js';

const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const oval = (c, x, y, w, h, col, turn = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, w, h, turn, 0, TAU); c.fill(); };
const line = (c, col, width, ...points) => { c.strokeStyle = col; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.beginPath(); points.forEach((p, i) => (i ? (p.length > 2 ? c.quadraticCurveTo(...p) : c.lineTo(...p)) : c.moveTo(...p))); c.stroke(); };
const form = (c, col, ...points) => { c.fillStyle = col; c.beginPath(); points.forEach((p, i) => (i ? (p.length > 2 ? c.quadraticCurveTo(...p) : c.lineTo(...p)) : c.moveTo(...p))); c.fill(); };

const bow = (c, x, y, col, knot) => { oval(c, x - 4, y - 1, 4.4, 3, col, 0.3); oval(c, x + 4, y - 1, 4.4, 3, col, -0.3); dot(c, x, y, 2, knot); };
const face = (c, wool, skin) => { oval(c, 14, -5, 6.5, 8, skin, 0.3); oval(c, 9, -9, 5, 2.6, skin, 0.5); dot(c, 11, -12, 4.5, wool); };
const twin = (c, col, knot) => { dot(c, 14, -5, 7.5, '#fff'); c.translate(7, -7); face(c, '#fff', '#3a3548'); eye(c, 2.1); bow(c, 10, -16, col, knot); }; // on a neck of its own, or the two on one body look like a panda
const eye = (c, r, col = '#fff') => { dot(c, 16, -6, r, col); dot(c, 16 + r * 0.29, -5.8, r * 0.52, '#111'); };

const WOOL = [[-10, 1, 8], [-5, -7, 8], [5, -7, 8], [10, 1, 8], [1, 5, 9], [-6, 5, 8], [0, -1, 11]];
const HILL = [[-15, 2, 5.5], [-13.5, -6, 5.5], [-8, -12, 5.5], [0, -14.5, 5.5], [8, -12, 5.5], [13.5, -6, 5.5], [15, 2, 5.5], [-11, 7.5, 5], [-4, 8.5, 5], [4, 8.5, 5], [11, 7.5, 5], [-5, -2, 11], [5, -2, 11]]; // many small curls make the giant look big

// One rare sheep for every kind of day. wool and skin: its colours, body and head: what it wears (the head turns round, the body doesn't), back: what hangs behind it, rear: what sits at its other end, bare: without the usual head, puffs: another shape of wool, with colours, shut: asleep on its feet, big: like o.big, and frame is its size in the album.
// Everything it wears gets the time and may move a little.
export const RARE = {
  plain: { head(c) { for (const [x, y, col] of [[5, -14, '#ff7eb6'], [11, -17, '#fff'], [17, -14, '#ffb347']]) { for (let i = 0; i < 5; i++) dot(c, x + Math.cos(i * 1.257) * 2.5, y + Math.sin(i * 1.257) * 2.5, 2.1, col); dot(c, x, y, 1.6, '#ffd23f'); } } },
  black: { body(c) { for (const x of [-11, -4, 3]) line(c, '#2b2633', 3.6, [x, -11], [x - 5, 0, x + 1, 10]); }, head(c) { line(c, '#fff', 2, [11, -4], [16, -1]); } },
  night: { wool: '#2c3160', skin: '#1a1c33', head(c) { line(c, '#e0123c', 3.4, [7, -10], [14, -13, 21, -8]); line(c, '#e0123c', 2.6, [7, -10], [0, -14, -4, -9]); line(c, '#e0123c', 2.6, [7, -10], [1, -8, -2, -3]); oval(c, 17, -6, 3.4, 1.9, '#fff'); dot(c, 17.8, -5.9, 1.2, '#111'); } },
  ufo: { wool: '#eef2ff', body(c) { c.fillStyle = '#ff6b1a'; c.beginPath(); c.roundRect(-9, -2, 9, 7, 2); c.fill(); dot(c, -6.5, 1.5, 1.3, '#fff'); dot(c, -2.7, 1.5, 1.3, '#8df0a8'); }, head(c) { c.fillStyle = 'rgba(190,232,255,.4)'; c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.beginPath(); c.arc(14, -7, 12.5, 0, TAU); c.fill(); c.stroke(); line(c, '#fff', 2, [14, -19.5], [15, -25]); dot(c, 15, -26, 2.2, '#ff3d5a'); line(c, 'rgba(255,255,255,.9)', 2, [7, -13], [9, -16, 13, -16.5]); } },
  hedge: { wool: '#4d9a2f', skin: '#5b3a1e', body(c) { for (const [x, y] of [[-10, -3], [-3, -10], [6, -8], [2, 0], [-6, 5], [8, 4]]) dot(c, x, y, 3.2, '#6cba45'); for (const [x, y] of [[-6, -5], [5, 3], [-1, 8]]) dot(c, x, y, 1.9, '#e0123c'); }, head(c) { line(c, '#5b3a1e', 2.2, [11, -13], [12, -21]); oval(c, 16, -22, 5, 2.4, '#6cba45', -0.5); oval(c, 8, -20, 4, 2.1, '#4d9a2f', 0.6); } },
  run: { back(c) { for (const [y, l] of [[-9, 13], [-1, 18], [7, 11]]) line(c, 'rgba(255,255,255,.8)', 2.4, [-20, y], [-20 - l, y]); }, body(c) { dot(c, -4, 0, 6.6, '#e0123c'); line(c, '#fff', 2.4, [-6, -1.6], [-3.6, -3.8], [-3.6, 3.8]); }, head(c) { form(c, '#e0123c', [5, -7], [5, -20, 15, -19], [24, -17, 23, -8], [16, -9]); line(c, '#fff', 2.6, [10, -17], [12, -13, 12, -9]); form(c, '#22304f', [14, -11], [23, -11], [23, -5, 16, -5]); } },
  rain: { boots: '#ffcf1f', body(c) { form(c, '#ffcf1f', [-14, 3], [-16, -13, -2, -13], [10, -13, 9, 3], [-3, 8, -14, 3]); for (const x of [-7, 1]) dot(c, x, -2, 1.5, '#b87a00'); }, head(c) { form(c, '#ffcf1f', [4, -11], [6, -22, 14, -21], [21, -20, 21, -12]); line(c, '#ffcf1f', 4, [1, -9], [12, -13, 25, -11]); } },
  pay: { back(c) { form(c, '#c9102e', [9, -12], [-14, -16, -22, 11], [-6, 15, 9, 8]); }, head(c) { c.strokeStyle = '#e0123c'; c.lineWidth = 5; c.beginPath(); c.arc(13, -6, 9.5, 0.9, TAU - 0.75); c.stroke(); form(c, '#e0123c', [4, -10], [3, -20, 8, -24], [10, -15, 17, -15]); } },
  ice: { wool: '#e3f3ff', body(c) { line(c, '#e0123c', 4.6, [4, -7], [8, 4, 17, 5]); line(c, '#e0123c', 4.4, [7, 1], [3, 7, 4, 12]); line(c, '#fff', 1.8, [5.4, 6], [2.4, 6.6]); line(c, '#fff', 1.8, [11, 3], [10, 6]); }, head(c) { form(c, '#2f6fd6', [5, -11], [5, -23, 13, -22], [21, -21, 20, -12]); line(c, '#fff', 3.6, [4.5, -11.5], [12, -14.5, 21, -12]); dot(c, 12, -23.5, 3.6, '#fff'); } },
  bull: { back(c) { form(c, '#e0123c', [6, -10], [-16, -14, -21, 12], [-12, 8, -8, 14], [-2, 9, 6, 9]); }, head(c) { form(c, '#15121f', [6, -12], [6, -19], [11, -18, 17, -20], [18, -12]); dot(c, 4.5, -14.5, 3.6, '#15121f'); dot(c, 19.5, -14.5, 3.4, '#15121f'); line(c, '#ffd23f', 1.6, [7, -13], [12, -15, 17, -13.4]); } },
  fake: { head(c) { form(c, '#a8692f', [4, -10], [5, -22, 13, -21], [21, -20, 21, -11]); line(c, '#7d4a1c', 3.6, [18, -11], [25, -9]); line(c, '#7d4a1c', 3.6, [6, -11], [1, -8]); line(c, '#7d4a1c', 1.5, [9, -19], [10, -12]); line(c, '#7d4a1c', 1.5, [15.5, -19.6], [16, -12]); c.strokeStyle = '#ffd23f'; c.lineWidth = 2.4; c.fillStyle = 'rgba(200,235,255,.55)'; c.beginPath(); c.arc(25, 2, 5, 0, TAU); c.fill(); c.stroke(); line(c, '#7d4a1c', 2.6, [22, 6], [18, 11]); } },
  storm: { body(c) { for (const [x, y] of [[-9, -5], [2, -7], [-3, 3]]) line(c, 'rgba(120,80,40,.55)', 2, [x, y], [x + 3, y + 2, x + 6, y]); }, head(c) { form(c, '#d9731f', [11, 1], [15, 13], [21, 1]); form(c, '#9aa3b5', [4, -10], [5, -22, 13, -21], [21, -20, 21, -10]); line(c, '#5f687c', 2.6, [4, -10], [21, -10]); form(c, '#fff3d6', [5, -14], [-5, -15, -3, -26], [2, -18, 7, -18]); form(c, '#fff3d6', [20, -14], [30, -15, 28, -26], [23, -18, 18, -18]); } },
  fire: { head(c) { form(c, '#e0123c', [4, -10], [5, -23, 13, -22], [21, -21, 21, -10]); line(c, '#b10a26', 4, [0, -9], [12, -12, 26, -8]); line(c, '#ff8a9b', 2, [12.5, -21], [12.5, -14]); form(c, '#ffd23f', [14, -19], [20, -19], [20, -14], [17, -11, 14, -14]); } },
  exact: { skin: '#cfc6e6', back(c) { form(c, '#15121f', [10, -13], [-14, -14, -20, 13], [-13, 9, -9, 14], [-4, 9, 8, 12]); }, head(c) { form(c, '#c9102e', [4, 2], [1, -12], [8, -7], [9, 2]); form(c, '#15121f', [6, -9], [7, -18, 14, -16], [20, -15, 20, -10], [16, -12], [14.5, -8], [12, -12]); form(c, '#fff', [15.2, 1.4], [16.4, 5.2], [17.4, 1.4]); form(c, '#fff', [18, 0.8], [19.2, 4.6], [20.2, 0.2]); } },
  flash: { back(c) { for (const [x, y, a] of [[-24, -13, 0.2], [-27, 2, -0.2]]) { c.save(); c.translate(x, y); c.rotate(a); dot(c, -1.5, 4, 2.4, '#ff3d8b'); line(c, '#ff3d8b', 1.8, [0.6, 4], [0.6, -4], [4, -3]); c.restore(); } }, head(c) { line(c, '#ff3d8b', 3.4, [8, -8], [8, -22, 17, -18]); oval(c, 8, -7, 4, 5.4, '#ff3d8b'); oval(c, 8, -7, 1.9, 3, '#ffb3d1'); c.fillStyle = '#15121f'; c.beginPath(); c.roundRect(12.5, -9.6, 11, 5.6, 2.4); c.fill(); line(c, '#8fd3ff', 1.5, [15, -8], [17, -6.4]); } },
  gold: { wool: '#ffd23f', body(c) { for (const [x, y] of [[-9, -6], [3, -8], [-2, 4], [9, 4]]) { form(c, '#fff', [x, y - 3], [x + 1, y - 1], [x + 3, y], [x + 1, y + 1], [x, y + 3], [x - 1, y + 1], [x - 3, y], [x - 1, y - 1]); } }, head(c) { form(c, '#ffb000', [4, -11], [2, -23], [8, -17], [12, -26], [16, -17], [23, -22], [20, -11]); for (const [x, y, col] of [[8, -13.6, '#e0123c'], [12.4, -14.2, '#2f6fd6'], [17, -13.6, '#1b9e55']]) dot(c, x, y, 1.7, col); } },
  // From here on the ones that only come on a certain weekend (src/weekend.js).
  party: { body(c) { for (const [x, y, a, col] of [[-12, -4, 0.5, '#ff3d8b'], [-5, -10, -0.6, '#2f86f0'], [-6, 0, 1, '#1fb58f'], [2, -5, 0.2, '#ffb000'], [-13, 4, -0.4, '#7a5cff'], [3, 5, 0.8, '#ff3d8b']]) line(c, col, 2.3, [x, y], [x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6]); }, head(c, t) {
    form(c, '#7a3ff0', [4, -10], [11, -29], [21, -12], [12, -8.6, 4, -10]); line(c, '#ffd23f', 2.8, [6.9, -16], [13, -14.6, 17.6, -17.4]); line(c, '#ffd23f', 2.4, [9.2, -22.2], [12, -21.6, 14.4, -22.6]); dot(c, 11, -28, 3.2, '#ff3d8b');
    form(c, '#fff', [21, -5], [30.8, -5], [29.2, 9], [22.6, 9]); form(c, '#ffc928', [22.2, -1.4], [29.6, -1.4], [28.4, 7.8], [23.4, 7.8]); line(c, '#ff3d8b', 2, [25.4, 5], [27, -8], [29.6, -10]); for (const q of [0, 0.5]) { const u = (t * 0.7 + q) % 1; dot(c, 24.4 + q * 5, 6.4 - u * 6.4, 1, '#fff'); }
  } },
  twins: { bare: true, rear(c) { c.scale(-1, 1); twin(c, '#2f86f0', '#1b57a8'); }, head(c) { twin(c, '#ff3d8b', '#b3125a'); } },
  tiny: { size: 0.6, head(c) {
    line(c, '#7d4a1c', 7, [27, 6], [38, 19]); dot(c, 17, -8, 20, '#2f6fd6'); dot(c, 17, -8, 16, '#e4f6ff'); // the glass, and behind it the same face, but three times as big
    c.save(); c.beginPath(); c.arc(17, -8, 16, 0, TAU); c.clip(); dot(c, 3, -14, 12, '#fff'); oval(c, 18, -4, 13, 16, '#3a3548', 0.3); dot(c, 13, -21, 9, '#fff'); dot(c, 22, -6, 6, '#fff'); dot(c, 23.6, -5.4, 3.3, '#111'); dot(c, 25, -7.2, 1.2, '#fff'); c.restore();
    line(c, 'rgba(255,255,255,.95)', 2.6, [5, -12], [7, -18, 12, -20]);
  } },
  cloud: { bare: true, puffs: [...[-16, -8, 0, 8, 16].map((x) => [x, 2, 5.4, '#8fb8ea']), ...[-15, -5, 5, 15].map((x) => [x, -2, 6.4, '#cfe4ff']), [-9, -9, 9, '#cfe4ff'], [4, -12, 11, '#cfe4ff'], [15, -6, 7.5, '#cfe4ff'], [-9, -10, 7.4], [4, -13.4, 9], [14, -6.6, 6.4], [-15, -3.6, 4.6], [3, -6, 7]],
    back(c, t) { const y = 3 + ((t * 0.55 + 0.45) % 1) * 4.6; form(c, '#1f7fe0', [0, y], [4, y + 6, 0, 6.6 + y], [-4, y + 6, 0, y]); },
    head(c) { for (const x of [8.4, 16.4]) { dot(c, x, -8, 2.3, '#2b2f55'); dot(c, x + 0.8, -8.8, 0.8, '#fff'); } line(c, '#2b2f55', 1.6, [10.6, -5], [12.4, -3.2, 14.2, -5]); oval(c, 5.2, -4.4, 2.3, 1.5, '#ff9ec4'); oval(c, 18.8, -4.4, 2, 1.5, '#ff9ec4'); } },
  sleep: { shut: true, head(c, t) {
    c.fillStyle = '#ff8dbb'; for (const x of [8.4, 28.4]) for (const y of [1.6, 13]) { c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); } c.beginPath(); c.roundRect(7.8, 1, 21.2, 12.6, 5); c.fill(); for (const x of [13.4, 18.4, 23.4]) line(c, '#ffd9e8', 1.6, [x, 3.6], [x + 1, 7.4, x, 11]); // the pillow under its chin
    const s = Math.sin(t * 1.6) * 1.2; form(c, '#2f6fd6', [21, -10.6], [22, -23, 11, -25], [-6, -26, -15 + s, -10], [-10.6 + s, -9], [-4, -18, 3.6, -10.6]); // the cap hangs down behind
    line(c, '#fff', 3.8, [4.2, -10.6], [12, -14, 21, -11.2]); for (const [x, y] of [[9.6, -17], [16, -17], [10.4, -22.6], [3.4, -19.4], [-3.4, -19.8]]) dot(c, x, y, 1.2, '#ffd23f'); dot(c, -13 + s, -8.6, 4, '#ffd23f');
  } },
  lucky: { body(c) { form(c, '#d90f2f', [2, -3], [8, 1], [2.6, 12], [-5.4, 9]); line(c, '#ffc21f', 2.2, [-5.4, 9], [2.6, 12]); line(c, '#ffc21f', 7, [3.4, -5], [6, 6, 17, 5.6]); line(c, '#d90f2f', 4.8, [4, -6], [7, 4.4, 17, 4.2]); }, head(c, t) {
    form(c, '#fff3d6', [4.6, -9], [4, -21, 14, -23], [21, -23.6, 27, -19.4], [19, -20, 14.6, -18], [10.4, -16, 11, -9]); for (const [x, y, u, v] of [[5, -13.6, 10.4, -13], [8, -19, 12, -16.4], [14.4, -22.6, 15.6, -18.6]]) line(c, '#d9ad66', 1.4, [x, y], [u, v]); lantern(c, 25.4, -20, 12, t); // hangs from the horn
  } },
  love: { back(c, t) { const s = Math.sin(t * 1.7) * 1.4; line(c, '#ff2f7e', 2.4, [-14, 3], [-28, 9, -23, 0 + s], [-20, -7, -28, -8 + s]); }, body(c) { // tied up like a present, and the same twine makes the heart
    for (const q of [-1.7, 1.7]) { line(c, '#ff2f7e', 1.6, [-3 + q, -14.4], [-5 + q, 0, -3 + q, 13]); line(c, '#ff2f7e', 1.6, [-17.4, -1 + q], [-4, 4 + q, 14, q]); }
    c.beginPath(); c.moveTo(-3.5, 8.4); c.bezierCurveTo(-17, -1, -11, -12, -3.5, -5); c.bezierCurveTo(4, -12, 10, -1, -3.5, 8.4); c.closePath(); c.fillStyle = '#ffd0e2'; c.strokeStyle = '#ff2f7e'; c.lineWidth = 3; c.lineJoin = 'round'; c.fill(); c.stroke();
  }, head(c) { bow(c, 11, -16, '#ff2f7e', '#b3125a'); } },
  rainbow: { wool: '#f5304d', puffs: ['#f5304d', '#ff9a2e', '#ffe14a', '#4cc764', '#3f9bff', '#9a6bff'].flatMap((col, i) => WOOL.map(([x, y, r]) => { const q = 1 - i * 0.155; return [x * q, 13 + (y - 13) * q, r * q, col]; })) }, // the same wool six times, always a little smaller
  giant: { big: true, frame: 0.98, puffs: HILL.map(([x, y, r]) => [x, y < 0 ? y * 0.75 : y, r]), back(c) { // a mountain on its back, and the trees up there are tiny
    form(c, '#8c7a94', [4, -8], [10.6, -21], [17, -6]); form(c, '#a08ca6', [-15, -6], [-4, -30.4], [8, -6]); form(c, '#7d6b86', [-4, -30.4], [8, -6], [-1, -6], [-3.4, -18]);
    form(c, '#fff', [-8.8, -20], [-4, -31.4], [1.4, -20], [-1, -21.6], [-3, -18.4], [-5.6, -21.4]); form(c, '#fff', [8.2, -16.6], [10.6, -21.6], [13.4, -15.8], [11, -17]);
  }, body(c) { for (const [x, y] of [[-12, -9.4], [-8.6, -11.6], [7.4, -11.4]]) { line(c, '#5b3a1e', 1, [x, y], [x, y + 2]); form(c, '#2f8a3c', [x - 2.4, y + 0.6], [x, y - 5.4], [x + 2.4, y + 0.6]); } } },
  spring: { head(c, t) {
    line(c, '#8a4f1d', 2.8, [27.6, 14], [27.6, -16], [27.6, -23.6, 23.4, -23.6], [19.6, -23.6, 19.8, -19.4]); // the crook
    form(c, '#ff8dbb', [10, 2.6], [-3, -2, 0, -13], [4, -23, 14, -20], [17, -18, 18, -14], [9.6, -12, 10, 2.6]); line(c, '#ff4f95', 3.8, [21, -15], [8.4, -14, 9.6, 2]); line(c, '#e0407f', 1.8, [9.6, 2.6], [12, 5.4, 15, 4]); const s = Math.sin(t * 1.8) * 0.8; line(c, '#e0407f', 1.8, [9.8, 3], [8, 7, 9 + s, 10.6]);
    for (const [x, y, col, mid] of [[2.4, -14.4, '#fff', '#ffb000'], [8, -18.6, '#ffe14a', '#e0702a'], [14, -19, '#fff', '#ffb000']]) { for (let i = 0; i < 5; i++) dot(c, x + Math.cos(i * 1.257) * 2.1, y + Math.sin(i * 1.257) * 2.1, 1.7, col); dot(c, x, y, 1.4, mid); }
  } },
};

const legs = (c, col, w, y = 14, width = 3.4) => { c.strokeStyle = col; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, 7); c.lineTo(-7 + w, y); c.moveTo(6, 7); c.lineTo(7 - w, y); c.stroke(); };
// The wool of the rainbow weekend. The yellow is a lemon, so that nobody takes it for gold, and the red is deeper than the ground on Mars.
export const TINTS = { red: '#e8274f', yellow: '#fbf57a', blue: '#2f86f0' };
// Each colour has a mark of its own, for whoever can't tell them apart: stripes, spots, a zigzag.
const MARKS = { [TINTS.red]: (c) => { for (const x of [-9, -2, 5]) line(c, '#fff', 2.6, [x, -10], [x - 2, 0, x, 9]); }, [TINTS.yellow]: (c) => { for (const [x, y] of [[-9, -5], [0, -9], [-3, 1], [6, 0], [-9, 6], [2, 8]]) dot(c, x, y, 2.3, '#8a5a00'); }, [TINTS.blue]: (c) => line(c, '#fff', 2.6, [-14, 3], [-9, -4], [-4, 3], [1, -4], [6, 3], [11, -4]) };

// Draws one animal around 0,0. The body stays round; the head (and the tail) wander over to the other side when it turns (o.look).
// o: { kind, hop, look, face, id, bold }, mood: { time, afraid (wolves on payback day), slides (nobody moves a leg on the ice), framed (a picture for the album: whoever is too big for it gets smaller) }
// Any sheep may also be o.asleep, a o.lamb or o.big (twice as wide, the feet stay where they are), wear a o.bow (its colour), and a white one can have a o.tint for its wool.
export function animal(c, o, { time = 0, afraid = false, slides = false, framed = false } = {}) {
  const look = o.look ?? 1, side = o.face || 1, step = slides ? 0 : Math.sin(o.hop);
  const part = (x, draw) => { c.save(); c.translate(x * look, 0); c.scale(side * Math.max(0.6, Math.abs(look)), 1); c.translate(-x, 0); draw(); c.restore(); };
  const wolfHead = (col) => {
    dot(c, 15, -6, 9, col); form(c, col, [8, -10], [10, -22], [15, -13], [19, -21], [22, -8]); form(c, col, [19, -9], [30, -3], [18, 1]);
    if (afraid) { dot(c, 18, -9, 4, '#fff'); dot(c, 19.4, -9, 1.7, '#21212e'); const s = (time * 1.6 + o.hop) % 1; const was = c.globalAlpha; c.globalAlpha = was * (1 - s); dot(c, 6, -16 + s * 12, 2.2, '#8fd8ff'); c.globalAlpha = was; } else dot(c, 18, -8, 2.4, '#ffe14a');
    dot(c, 30, -3, 2, '#21212e');
  };
  if (o.kind === 'wolf' || o.kind === 'bull') {
    const wolf = o.kind === 'wolf', col = wolf ? '#4b5068' : '#7b3f2a', w = step * 4;
    c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(-9, 6); c.lineTo(-10 + w, 15); c.moveTo(8, 6); c.lineTo(9 - w, 15); c.stroke();
    if (wolf) part(-15, () => line(c, col, 5, [-13, 0], afraid ? [-22, 4, -20, 12] : [-24, 0, -25, -9]));
    oval(c, 0, 0, wolf ? 17 : 20, wolf ? 9 : 13, col);
    part(15, () => {
      if (wolf) { wolfHead(col); return; }
      dot(c, 15, -6, 10, col); c.strokeStyle = '#fff3d6'; c.lineWidth = 4; c.beginPath(); c.arc(14, -17, 8, 0.4, Math.PI - 0.4); c.stroke(); dot(c, 22, -3, 5, '#e8b08c'); dot(c, 17, -8, 2, '#1a0d08');
    });
    return;
  }
  if (o.kind === 'dog') {
    const w = step * 5; part(-14, () => { line(c, '#2b2633', 5, [-12, -1], [-20, -4, -22, -12]); line(c, '#fff', 4, [-21.6, -10], [-22, -13]); }); c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-8, 6); c.lineTo(-9 + w, 14); c.moveTo(8, 6); c.lineTo(9 - w, 14); c.stroke();
    oval(c, 0, 0, 16, 9, '#2b2633'); part(10, () => { oval(c, 9, 3, 6, 6, '#fff'); dot(c, 14, -8, 8, '#2b2633'); oval(c, 19, -5, 5.5, 4, '#fff'); line(c, '#fff', 3, [15, -14], [17, -7]); oval(c, 9, -9, 3.4, 6.5, '#15121f', 0.4); dot(c, 16, -10, 1.8, '#111'); dot(c, 23.6, -6.4, 2, '#111'); oval(c, 20, 0.6, 2, 3.4, '#ff6f7d', 0.2); line(c, '#e0123c', 3, [8, -1], [13, 1.4, 17, 0]); });
    return;
  }
  const rare = o.kind === 'rare' ? RARE[o.id] || RARE.plain : null, fake = o.kind === 'fake', slip = fake && (time * 0.42 + (o.bold || 0)) % 1 < 0.24; // every now and then the wolf looks out
  const wool = rare?.wool || (o.kind === 'black' ? '#3a3548' : o.kind === 'gold' ? '#ffd23f' : o.tint || '#ffffff'), skin = rare?.skin || (o.kind === 'black' ? '#d9cfe0' : '#3a3548'), w = step * 3;
  const { asleep, lamb } = o, big = o.big || rare?.big, size = (framed && rare?.frame) || (lamb ? 0.68 : big ? 1.9 : rare?.size || 1);
  c.save(); if (size !== 1) { c.translate(0, 14); c.scale(size, size); c.translate(0, -14); }
  if (asleep) { const deep = Math.sin(time * 1.9 + (o.bold || 0)) * 0.025; c.translate(0, 15); c.scale(1.06 - deep, 0.84 + deep); c.translate(0, -15); } // lies flat and breathes
  if (rare?.back) part(0, () => rare.back(c, time));
  if (fake) part(-15, () => { line(c, '#4b5068', 7, [-13, 2], [-24, 3, -26, -9]); line(c, '#8b90a8', 3, [-24.6, -4], [-26, -9]); }); // the tail that gives it away
  if (asleep) part(0, () => { oval(c, 15, 13, 5, 2.4, skin); oval(c, -11, 13.4, 4, 2, skin); }); else if (big) { c.strokeStyle = skin; c.lineWidth = 4.4; c.lineCap = 'round'; c.beginPath(); for (const [x, q] of [[-10, w], [-4, -w], [4, w], [10, -w]]) { c.moveTo(x, 10); c.lineTo(x + q * 0.4, 13); } c.stroke(); }
  else if (slides) { legs(c, skin, 0, 12); line(c, skin, 3.4, [-9, 7], [-16, 10]); line(c, skin, 3.4, [9, 7], [16, 10]); } else legs(c, fake ? '#4b5068' : skin, w);
  if (rare?.boots) for (const x of [-7 + w, 7 - w]) { c.fillStyle = rare.boots; c.beginPath(); c.roundRect(x - 2.6, 10, 6.4, 5, 1.8); c.fill(); }
  for (const [x, y, r, col] of rare?.puffs || (big ? HILL : WOOL)) dot(c, x, y, r, col || wool);
  if (!rare?.puffs || big) oval(c, 0, 8.5, 13, 4.6, o.kind === 'black' || o.id === 'night' ? 'rgba(0,0,0,.2)' : wool === '#ffd23f' ? 'rgba(190,100,0,.22)' : wool === '#ffffff' || rare ? 'rgba(70,90,150,.15)' : 'rgba(110,40,0,.14)');
  if (o.kind === 'white' || fake) MARKS[o.tint]?.(c);
  if (rare?.rear) part(-14, () => rare.rear(c, time));
  if (rare?.body) part(0, () => rare.body(c, time));
  part(14, () => {
    if (asleep) { c.translate(16, 5); c.rotate(0.3); c.translate(-14, 5); } // the chin on its feet
    if (lamb || big) { const q = lamb ? 1.36 : 0.66; c.translate(big ? 17 : 13, big ? -3 : -6); c.scale(q, q); c.translate(-14, 5); }
    if (slip) { wolfHead('#4b5068'); for (const [x, y] of [[6, -11], [9, -2], [5, -6]]) dot(c, x, y, 5, wool); line(c, '#ff6f7d', 2.6, [24, -1], [25, 3]); return; }
    if (rare?.bare) { rare.head(c, time); return; }
    if (fake) { oval(c, 14, -5, 6.5, 8, skin, 0.3); form(c, '#4b5068', [7, -11], [7, -21], [13, -14]); dot(c, 11, -12, 4.5, wool); } else face(c, wool, skin);
    if (asleep || rare?.shut) line(c, o.kind === 'black' ? '#3a3548' : fake ? '#ffe14a' : '#fff', 1.7, [13.4, -5.6], [16, -2.6, 18.6, -5.4]);
    else if (lamb) { dot(c, 16, -5.6, 2.9, fake ? '#ffe14a' : '#fff'); dot(c, 16.7, -5.3, 1.8, '#111'); dot(c, 17.3, -6.1, 0.7, '#fff'); }
    else if (o.id !== 'night') eye(c, 2.1, fake ? '#ffe14a' : '#fff');
    rare?.head?.(c, time); if (o.bow) bow(c, 10, -16, o.bow, 'rgba(0,0,0,.3)');
  });
  if (o.kind === 'gold' || o.id === 'gold') { const was = c.globalAlpha; c.globalAlpha = was * (0.5 + Math.sin(time * 10) * 0.4); dot(c, -8, -10, 2.4, '#fff'); dot(c, 4, 2, 1.8, '#fff'); c.globalAlpha = was; }
  c.restore();
  const z = (time * 0.3 + (o.bold || 0)) % 1; if ((asleep || rare?.shut) && z < 0.6) { // a small z rises now and then
    const was = c.globalAlpha, q = 2 + z * 3.4, x = look * 20 + Math.sin(z * 9) * 2, y = (big ? -20 : rare ? -13 : -6) - z * 26, Z = [[x - q, y - q], [x + q, y - q], [x - q, y + q], [x + q, y + q]];
    c.globalAlpha = was * Math.min(1, z * 9, (0.6 - z) * 5); line(c, '#fff', 4.4, ...Z); line(c, '#4a2f7d', 2, ...Z); c.globalAlpha = was;
  }
}

// The one who takes sheep home. x,y: the saucer, down: how far it is to the ground, beam: 0 to 1.
export function ufo(c, x, y, down, beam, time) {
  if (beam > 0.02) {
    const g = c.createLinearGradient(0, y, 0, y + down + 12); g.addColorStop(0, `rgba(214,255,150,${0.75 * beam})`); g.addColorStop(1, `rgba(214,255,150,${0.22 * beam})`);
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 15, y + 6); c.lineTo(x + 15, y + 6); c.lineTo(x + 38, y + down + 10); c.quadraticCurveTo(x, y + down + 24, x - 38, y + down + 10); c.fill();
  }
  const tilt = Math.sin(time * 2.1) * 0.07; c.save(); c.translate(x, y + Math.sin(time * 3) * 3); c.rotate(tilt);
  c.fillStyle = 'rgba(178,240,255,.85)'; c.beginPath(); c.arc(0, -6, 19, Math.PI, 0); c.fill();
  oval(c, 0, -11, 8.5, 9.5, '#7ed957'); for (const s of [-1, 1]) oval(c, s * 3.6, -13, 2.5, 3.6, '#15121f', s * 0.35);
  line(c, 'rgba(255,255,255,.9)', 2.4, [-13, -11], [-11, -18, -5, -20]);
  oval(c, 0, 0, 46, 13, '#6b7196'); oval(c, 0, -3, 40, 8.5, '#a6acd0'); oval(c, 0, -5, 21, 4.4, '#6b7196');
  for (let i = -3; i <= 3; i++) dot(c, i * 12, 5 - Math.abs(i) * 1.5, 2.7, ['#ffd23f', '#ff5fa2', '#4cc9f0'][(i + 9 + Math.floor(time * 6)) % 3]);
  c.restore();
}

// What a falling sheep hangs on to.
export function umbrella(c, col) {
  line(c, '#5b3a1e', 2, [0, -12], [0, -46]);
  c.fillStyle = col; c.beginPath(); c.arc(0, -40, 25, Math.PI, 0); c.quadraticCurveTo(20.8, -46, 16.6, -40); c.quadraticCurveTo(12.5, -46, 8.3, -40); c.quadraticCurveTo(4, -46, 0, -40); c.quadraticCurveTo(-4, -46, -8.3, -40); c.quadraticCurveTo(-12.5, -46, -16.6, -40); c.quadraticCurveTo(-20.8, -46, -25, -40); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(0, -65); c.quadraticCurveTo(-12, -56, -8.3, -40); c.quadraticCurveTo(-4, -46, 0, -40); c.fill();
}

// A paper lantern. x,y: where it hangs, size: how wide it is. Without light its paper is pale.
export function lantern(c, x, y, size, time, lit = true) {
  const [dark, red, bright, gold, brown] = lit ? ['#d90f2f', '#f0293f', '#ff5a4d', '#ffc21f', '#b86a00'] : ['#b58d8d', '#c9a5a3', '#dabfbb', '#cdbb8f', '#8f7d5a'];
  const sway = Math.sin(time * 1.3 + x) * 0.09; c.save(); c.translate(x, y); c.scale(size / 20, size / 20); c.rotate(sway);
  line(c, '#8a4b08', 1.4, [0, 0], [0, 5]);
  c.save(); c.translate(0, 22); c.rotate(Math.sin(time * 1.3 + x - 0.7) * 0.16); for (const [u, col] of [[-3.6, brown], [3.6, brown], [-1.8, gold], [1.8, gold], [0, brown]]) line(c, col, 1.7, [u, 0], [u * 1.2, 11 - Math.abs(u) * 0.5]); c.restore(); // the fringe follows a little later
  if (lit) for (const [r, a] of [[19, 0.16], [14.5, 0.24]]) oval(c, 0, 13, r, r, `rgba(255,214,90,${a})`); // its glow
  oval(c, 0, 14, 10, 8.6, dark); oval(c, 0, 14, 6.4, 8.6, red); oval(c, 0, 14, 2.6, 8.6, bright); // lit from inside
  for (const y of [4, 20.6]) for (const [h, col] of [[3.8, brown], [2.6, gold]]) { c.fillStyle = col; c.beginPath(); c.roundRect(-5, y, 10, h, 1.2); c.fill(); }
  c.restore();
}
