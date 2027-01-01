// The daily reminder: when it comes and what it says. Pure: no screen, no phone, no clock of its own.
// A message belongs to one date in the player's own calendar and says only what is true on that date. `day` is the engine's dayNumber().
const EARLY = 10 * 60, LATE = 20 * 60 + 30, WEEK = 7; // minutes after midnight: nobody is woken up
const rows = (v) => (Array.isArray(v) ? v : []).filter((x) => Array.isArray(x) && x.every(Number.isFinite));

// When somebody plays: the first round of each of the last seven days on which there was one, as [day, minute].
export const noted = (times, day, minute) => { const old = rows(times); return old.some(([d]) => d === day) ? old : [...old, [day, minute]].slice(-WEEK); };
// The usual minute of the day. A round after midnight belongs to the evening before.
export function usual(times) {
  const all = rows(times).map(([, m]) => (m < 240 ? m + 1440 : m)).sort((a, b) => a - b);
  return all.length ? Math.min(LATE, Math.max(EARLY, Math.round(all[(all.length - 1) >> 1] / 5) * 5)) : 18 * 60 + 20;
}

const dot = (s) => (/[.!?]$/.test(s) ? s : `${s}.`);
// What one day brings. preview: what its run deals, weekend: the one that begins on this day, row: how many days in a row it would be.
export function words(game, { day, preview, weekend, row = 0 }) {
  const run = ((game.modes || []).find((m) => m.id === 'daily')?.label || "Today's run").replace("'", '’'), ours = run[0].toLowerCase() + run.slice(1);
  const news = game.news || 'a new run is ready', [a, b, c] = preview.map((x) => `${x.icon}\u00a0${x.name}`), first = game.surprises[preview[0].id];
  const text = weekend ? `${weekend.name}, ${weekend.until || 'until Sunday'}: ${dot(weekend.how)} ${weekend.sheep} is visiting, too.` : [
    `${run}: ${a}, then ${b}.`,
    `Waiting in ${ours}: ${a}. ${dot(first.how || first.line)}`,
    `On the menu in ${ours}: ${a}, ${b} and ${c}.`,
    `${news[0].toUpperCase()}${news.slice(1)}: ${a}, then ${b}.`,
  ][day % 4];
  return row > 2 ? `${text} Play today and it’s ${row} days in a row.` : text;
}

// Whether today's message has come already. By the clock on the wall or by the time that has gone by: whoever has crossed a time zone gets no second one.
export const came = (told, { day, minute, now }) => rows(told).filter(([d, m, ms]) => d === day && (m <= minute || ms <= now));

// The next seven, one a day. None for today when its run has been played, when one has come already, or when it would come in less than an hour.
export function messages(game, { day, minute, times, played, told, preview, row }) {
  const at = usual(times), from = played || told || at < minute + 60 ? day + 1 : day;
  return Array.from({ length: WEEK }, (_, i) => {
    const d = from + i, special = game.weekend?.(d), weekend = special && special.id !== game.weekend(d - 1)?.id && special; // also when one feast follows another
    return { day: d, at: new Date(2026, 11, 19 + d, 0, at), title: game.name, body: words(game, { day: d, preview: preview(d), weekend, row: i ? 0 : row(d) }) }; // later days don't know yet what the streak will be
  });
}
