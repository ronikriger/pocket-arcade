// Which surprise comes when. Every round is dealt anew, so that no two are alike. What a player hasn't met yet comes early, one at a time;
// once everything has been there, two come together. r: a random function, all: every surprise in the order somebody new meets them, met: what this player knows.
export const mix = (r, list) => list.map((x) => [r(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
// What a run brings, one entry for each surprise and in order: for the first screen, the reminder and the line people send. `first`: the number of the first stage.
export const listed = (stages, table, first = 0) => stages.slice(0, 40).flatMap((has, i) => has.map((id) => ({ stage: i + first, id, name: table[id].name.replace('!', ''), icon: table[id].icon })));
export function deck(r, all, met = all, fits = () => true) {
  const fresh = all.filter((x) => !met.includes(x)), old = mix(r, all.filter((x) => met.includes(x))), alone = [];
  while (fresh.length || old.length) alone.push(!old.length || (fresh.length && alone.length % 3 === 1) ? fresh.shift() : old.shift());
  let pile = [], last = [];
  return () => {
    if (alone.length) return (last = [alone.shift()]);
    if (pile.length < 7) pile.push(...mix(r, all.filter((x) => !pile.includes(x) && !last.includes(x))));
    const a = pile.shift(), b = pile.splice(Math.max(0, pile.findIndex((x) => fits(a, x))), 1)[0];
    return (last = [a, b]);
  };
}
