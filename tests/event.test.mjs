// The event card for the lantern festival: Apple's limits, every language of the store page, and dates that fit the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { festival } from '../src/weekend.js';

const file = (path) => readFileSync(new URL(`../store/loopsheep/${path}`, import.meta.url)), json = (path) => JSON.parse(file(path)), event = json('event.json');
test('event card: every text fits, in every language of the store page', () => {
  assert.deepEqual(Object.keys(event.pages).sort(), Object.keys(json('listing.json').locales).sort());
  for (const [l, page] of Object.entries(event.pages)) for (const [field, most] of Object.entries({ name: 30, shortDescription: 50, longDescription: 120 })) assert.ok(page[field]?.trim() && [...page[field]].length <= most, `${l}: ${field}`);
});
test('event card: the festival is on from its first to its last day, and the store shows it at most 14 days before', () => {
  const [shown, from, to] = ['publishStart', 'eventStart', 'eventEnd'].map((k) => new Date(event[k])), day = (d) => Math.floor((d - Date.UTC(2026, 11, 19)) / 864e5);
  assert.ok(festival(day(from)) && festival(day(to))); assert.ok(from - shown > 0 && from - shown <= 14 * 864e5); assert.ok(to - from <= 31 * 864e5);
});
