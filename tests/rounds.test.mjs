// Rounds that wait, and the streak: what is kept, what counts, and that nothing ever counts twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { kit } from './harness.mjs';

const { nextStreak, streakOf } = kit;
const after = (days, was = null) => days.reduce((s, d) => nextStreak(s, d), was);

test('streak: one missed day is forgiven, two are not', () => {
  assert.deepEqual(after([5, 6, 7]), { last: 7, count: 3 });
  assert.deepEqual(after([5, 6, 7, 9]), { last: 9, count: 4, saved: 9 });
  assert.equal(after([5, 6, 7, 10]).count, 1);
  assert.equal(after([9, 9], { last: 7, count: 3 }).count, 4, 'a second round on the same day changes nothing');
});
test('streak: that happens at most once in seven days', () => {
  assert.equal(after([5, 6, 8, 9, 10, 12]).count, 1, 'four days later');
  assert.equal(after([5, 6, 8, 9, 10, 11, 12, 14]).count, 1, 'six days later');
  assert.deepEqual(after([5, 6, 8, 9, 10, 11, 12, 13, 15]), { last: 15, count: 9, saved: 15 }, 'seven days later');
  assert.equal(after([5, 6, 8, 9, 10, 12]).saved, 8, 'and a broken streak doesn’t bring it back sooner');
});
test('streak: what people have saved so far still opens, and nonsense starts again at one', () => {
  assert.deepEqual(nextStreak({ last: 4, count: 12 }, 5), { last: 5, count: 13 });
  assert.deepEqual(nextStreak({ last: 3, count: 12 }, 5), { last: 5, count: 13, saved: 5 });
  for (const was of [null, undefined, 7, 'x', [], {}, { last: 'a', count: null }, { last: 3 }, { last: NaN, count: 3 }, { last: 99, count: 3 }]) assert.equal(nextStreak(was, 5).count, 1, JSON.stringify(was));
  assert.equal(nextStreak({ last: 3, count: 4, saved: 'x' }, 5).count, 5);
  assert.equal(nextStreak({ last: 3, count: 4, saved: 900 }, 5).count, 5, 'the clock was once wrong');
});
test('streak: what the first screen can say about it', () => {
  const was = { last: 7, count: 3 };
  assert.deepEqual(streakOf(was, 7), { days: 3, played: true, missed: false, saved: false });
  assert.deepEqual(streakOf(was, 8), { days: 3, played: false, missed: false, saved: false });
  assert.deepEqual(streakOf(was, 9), { days: 3, played: false, missed: true, saved: false });
  assert.deepEqual(streakOf(nextStreak(was, 9), 9), { days: 4, played: true, missed: false, saved: true });
  assert.deepEqual(streakOf(nextStreak(was, 9), 10), { days: 4, played: false, missed: false, saved: false });
  assert.deepEqual(streakOf({ ...was, saved: 4 }, 9), { days: 0, played: false, missed: false, saved: false });
  assert.deepEqual(streakOf(null, 9), { days: 0, played: false, missed: false, saved: false });
});
