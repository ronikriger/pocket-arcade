// What a player builds up over days: experience, levels, goals. Pure rules, no screen and no saving.

export const needed = (level) => 90 + 45 * level; // experience from this level to the next
export const roundXp = (score, par) => Math.min(160, Math.round(12 + 48 * Math.sqrt(score / par)));
export const GOAL_XP = 45;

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
  const gained = (score > 0 ? roundXp(score, par) : 0) + done * GOAL_XP + bonus;
  q.xp += gained;
  while (q.xp >= needed(q.level)) { q.xp -= needed(q.level); q.level++; }
  return { state: q, gained, done, now, levels: q.level - p.level };
}
