// What a player builds up over days: experience, levels, goals. Pure rules, no screen and no saving.

export const needed = (level) => 90 + 45 * level; // experience from this level to the next
export const roundXp = (score, par) => Math.min(160, Math.round(12 + 48 * Math.sqrt(score / par)));
export const GOAL_XP = 45;

// Whatever was saved, by whichever version: something the game can go on with.
const whole = (v, least = 0) => (Number.isFinite(v) && v >= least ? Math.floor(v) : least);
export function repair(saved, goals) {
  const s = saved && typeof saved === 'object' ? saved : {}, base = fresh();
  const active = Array.isArray(s.active) && s.active.length === 3 && new Set(s.active).size === 3 && s.active.every((i) => Number.isInteger(i) && i >= 0 && i < goals.length) ? s.active : base.active;
  const level = whole(s.level, 1);
  return {
    level, active,
    xp: Math.min(whole(s.xp), needed(level) - 1),
    next: whole(s.next) % goals.length,
    tiers: Object.fromEntries(goals.map((_, i) => [i, whole(s.tiers?.[i])])),
    have: [0, 1, 2].map((i) => (active === s.active ? whole(s.have?.[i]) : 0)),
  };
}
export const amounts = (saved, items, most) => Object.fromEntries(items.map(({ id, max }) => [id, Math.min(whole(saved?.[id]), max ?? most)]).filter(([, n]) => n));
export const number = (v) => whole(v);
// A round that was left in the middle, as whichever version has saved it. null: nothing there that is worth a point.
export function kept(saved, { boosts, album = [] }) {
  if (!saved || typeof saved !== 'object' || !(whole(saved.score) > 0)) return null;
  const score = whole(saved.score), list = (v) => (Array.isArray(v) ? v : []), pick = list(saved.pick);
  return {
    game: saved.game && typeof saved.game === 'object' ? saved.game : null, score, before: Number.isFinite(saved.before) ? whole(saved.before) : null, paid: Math.min(whole(saved.paid), score),
    revived: !!saved.revived, stageNo: whole(saved.stageNo, 1), boosts: amounts(saved.boosts, boosts),
    run: Object.fromEntries(Object.entries(saved.run && typeof saved.run === 'object' ? saved.run : {}).map(([stat, n]) => [stat, whole(n)])),
    weekend: saved.weekend && typeof saved.weekend.id === 'string' ? saved.weekend : null,
    seen: list(saved.seen).filter((id) => typeof id === 'string'),
    found: list(saved.found).filter((name) => album.some((x) => x.name === name)),
    pick: pick.length > 1 ? [String(pick[0]), String(pick[1]), list(pick[2])] : null,
  };
}

export const fresh = () => ({ xp: 0, level: 1, tiers: {}, active: [0, 1, 2], next: 3, have: [0, 0, 0] });

// A goal is { stat, text: 'Skip {n} lanterns', steps: [3, 8, 20], total? }. Beyond its steps it keeps growing.
export function target(goal, tier) {
  if (tier < goal.steps.length) return goal.steps[tier];
  const n = goal.steps.at(-1) * 1.4 ** (tier - goal.steps.length + 1), unit = n >= 200 ? 50 : n >= 50 ? 10 : 1;
  return Math.ceil(n / unit) * unit;
}

// The three goals of now, with how far along they are. `run` holds this round's counts.
export const goalsNow = (p, goals, run = {}) => p.active.map((which, slot) => {
  const goal = goals[which], n = target(goal, p.tiers[which] || 0), have = (goal.total ? p.have[slot] : 0) + (run[goal.stat] || 0);
  return { text: goal.text.replace('{n}', n), n, have: Math.min(n, have), done: have >= n };
});

// The state after a round. Finished goals make room for the next ones.
export function finish(p, goals, run, score, par, bonus = 0) {
  const now = goalsNow(p, goals, run), done = now.filter((g) => g.done).length;
  const q = { ...p, tiers: { ...p.tiers }, active: [...p.active], have: [...p.have] };
  now.forEach((g, slot) => {
    const which = q.active[slot], goal = goals[which];
    if (!g.done) { if (goal.total) q.have[slot] = g.have; return; }
    q.tiers[which] = (q.tiers[which] || 0) + 1;
    do q.next = (q.next + 1) % goals.length; while (q.active.includes(q.next));
    q.active[slot] = q.next;
    q.have[slot] = 0;
  });
  const gained = (score > 0 ? roundXp(score, par) : 8) + done * GOAL_XP + bonus;
  q.xp += gained;
  while (q.xp >= needed(q.level)) { q.xp -= needed(q.level); q.level++; }
  return { state: q, gained, done, now, levels: q.level - p.level };
}

// Boosts: after a stage the player picks one of three for the rest of the round. { id, name, text, max, at? }
// `at` is the level that unlocks it. Today's run offers all of them, so that it is the same for everyone.
export function offer(boosts, have, level, rand, all = false) {
  const open = boosts.filter((b) => (all || (b.at || 1) <= level) && (have[b.id] || 0) < b.max), out = [];
  while (out.length < 3 && open.length) out.push(open.splice(Math.floor(rand() * open.length), 1)[0]);
  return out;
}

// Upgrades stay for good. Every game has three, with seven steps each.
export const PRICES = [25, 50, 90, 160, 280, 500, 850];
// A little extra for the first round of a day, growing over a week of days in a row.
export const streakCoins = (days) => 5 * Math.min(Math.max(days, 0), 7);
export const coinsFor = (score, par, stage) => (score > 0 ? Math.round(5 + 9 * Math.sqrt(Math.min(score / par, 9)) + 2 * Math.min(stage, 12)) : 0);
