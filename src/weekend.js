// What is special in Loop the Sheep from Friday to Sunday, planned ahead for years, so that it comes without an update. Pure, no screen and no clock.
// `day` is always the engine's dayNumber(): the player's own calendar. January 1, 2027 is 13, a Friday, and begins weekend 0.
export const WEEKENDS = [ // sheep: the one that people can only catch then (its looks are in src/games/sheep-art.js)
  { id: 'party', name: 'New Year’s weekend', how: 'Loops of 5 set off fireworks', sheep: 'Fizzy' },
  { id: 'twins', name: 'Twin weekend', how: 'Everybody brings a twin', sheep: 'Ewe Two' },
  { id: 'tiny', name: 'Tiny weekend', how: 'Small sheep, and lots of them', sheep: 'Micro Baa' },
  { id: 'cloud', name: 'Cloud weekend', how: 'They float, and never run away', sheep: 'Cloudia' },
  { id: 'sleep', name: 'Sleepover', how: 'Half of the flock is asleep', sheep: 'Snooza' },
  { id: 'lucky', name: 'Lunar New Year', how: 'Loops of 4 light a lantern', sheep: 'Lucky' },
  { id: 'love', name: 'Valentine’s weekend', how: 'A loop of two gives a heart back', sheep: 'Valentwine' },
  { id: 'rainbow', name: 'Rainbow weekend', how: 'Three of one color count double', sheep: 'Roy G. Baa' },
  { id: 'giant', name: 'Giant weekend', how: 'One big one counts as three', sheep: 'Baahemoth' },
  { id: 'spring', name: 'Spring weekend', how: 'Every sheep has a lamb', sheep: 'Little Bo Bleat' },
];
const FIRST = 13, dayOf = (y, m, d) => (Date.UTC(y, m, d) - Date.UTC(2026, 11, 19)) / 864e5;
const nearest = (...date) => Math.round((dayOf(...date) - FIRST - 1) / 7); // the weekend a feast falls on, or the one closest to it

// Which weekend brings what: a feast at its time, then the first ten in their order, then those that fit any season in turns. Whoever has no rule yet is passed over.
const FEASTS = [], OPENING = ['party', 'twins', 'tiny', 'cloud', 'sleep', 'lucky', 'love', 'rainbow', 'giant', 'spring'], TURNS = ['twins', 'tiny', 'cloud', 'sleep', 'rainbow', 'giant', 'spring'];
// Lunar New Year isn't over after a weekend: it goes on to the Lantern Festival two weeks later. So its weekend begins a festival: { from, to }, both days included.
const FESTIVALS = [];
for (const [y, m, d] of [[2027, 1, 6], [2028, 0, 26], [2029, 1, 13]]) { FESTIVALS.push({ from: FIRST + nearest(y, m, d) * 7, to: dayOf(y, m, d) + 14 }); FEASTS[nearest(y, 0, 1)] = 'party'; FEASTS[nearest(y, 1, 14)] = 'love'; FEASTS[nearest(y, m, d)] = 'lucky'; } // Lunar New Year has another date every year
const known = (id) => WEEKENDS.find((w) => w.id === id), turns = TURNS.filter(known), PLAN = [];
for (let n = 0, turn = 0; n < 160; n++) PLAN[n] = known(FEASTS[n]) || known(OPENING[n]) || known(turns[turn++ % turns.length]);

export const weekendOf = (day) => (day >= FIRST && (day - FIRST) % 7 < 3 && PLAN[Math.floor((day - FIRST) / 7)] ? Math.floor((day - FIRST) / 7) : -1);
// Every day of the festival has lanterns and Lucky. A weekend that falls into it keeps its own rule and gets them on top.
export const festival = (day) => FESTIVALS.find((x) => day >= x.from && day <= x.to) || null;
const date = (day, month = 'long') => new Date(Date.UTC(2026, 11, 19 + day)).toLocaleDateString('en-US', { month, day: 'numeric', timeZone: 'UTC' }), lit = new Map();
export function weekend(day) {
  const own = PLAN[weekendOf(day)] || null, fest = festival(day); if (!fest) return own;
  const what = own && own.id !== 'lucky' ? own : { ...known('lucky'), until: `until ${date(fest.to)}` }, key = `${what.id} ${fest.from}`;
  if (!lit.has(key)) lit.set(key, { ...what, lanterns: true }); return lit.get(key);
}

// When the sheep of a weekend can be met: now, or the next time. soon: within ten weeks, tag: short enough for its picture in the album, line: the whole sentence.
export function visit(id, day) {
  const fest = id === 'lucky' && festival(day); if (fest) return { soon: true, tag: `Until ${date(fest.to, 'short')}`, line: `Here until ${date(fest.to)}` };
  const next = Math.max(0, Math.floor((day - FIRST + 4) / 7)), n = PLAN.findIndex((w, i) => i >= next && w.id === id);
  if (n < 0) return { soon: false, tag: 'One day', line: 'Comes back one day' };
  if (n === weekendOf(day)) return { soon: true, tag: 'This weekend', line: 'Here this weekend' };
  const from = FIRST + n * 7, [a, b] = [from, id === 'lucky' ? festival(from).to : from + 2].map((d) => new Date(Date.UTC(2026, 11, 19 + d))), now = new Date(Date.UTC(2026, 11, 19 + day));
  const span = (style) => { const [from, to] = [a, b].map((d) => d.toLocaleDateString('en-US', { month: style, timeZone: 'UTC' })); return `${from} ${a.getUTCDate()}${from !== to && style === 'short' ? ' – ' : style === 'short' ? '–' : ' to '}${from === to ? '' : `${to} `}${b.getUTCDate()}`; };
  const far = b.getUTCFullYear() > now.getUTCFullYear() && n > next + 4 ? `, ${b.getUTCFullYear()}` : ''; // the year only where it could be mistaken
  return { soon: n - next <= 10, tag: span('short'), line: `Comes ${n > PLAN.findIndex((w) => w.id === id) ? 'again ' : ''}${span('long')}${far}` };
}
