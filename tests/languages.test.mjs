// Every store page in every language: Apple's limits, all seven pictures, and nothing in it that this version can't do yet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const json = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const MOST = { name: 30, subtitle: 30, keywords: 100, promotionalText: 170, whatsNew: 4000, description: 4000 };
const size = (jpg) => { // width and height from the file itself
  for (let i = 2; i < jpg.length;) { const kind = jpg[i + 1]; if (kind >= 0xc0 && kind <= 0xc3) return [jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)]; i += 2 + jpg.readUInt16BE(i + 2); }
  return null;
};

for (const game of Object.keys(json('apps.json').games)) {
  const { locales, version } = json(`store/${game}/listing.json`), pictures = (l) => new URL(`../store/${game}/screenshots/${l}/`, import.meta.url);
  test(`${game}: every store page fits`, () => {
    for (const [l, page] of Object.entries(locales)) {
      for (const [field, most] of Object.entries(MOST)) if (page[field] !== undefined) assert.ok(page[field].trim() && [...page[field]].length <= most, `${l}: ${field} has ${[...page[field]].length} of ${most}`);
      assert.deepEqual(Object.keys(page).filter((k) => MOST[k]).sort(), Object.keys(locales['en-US']).filter((k) => MOST[k]).sort(), `${l}: the same fields as in English`);
      const words = page.keywords.split(',');
      assert.equal(new Set(words).size, words.length, `${l}: a search word twice`);
      assert.ok(words.every((w) => w && w === w.trim()), `${l}: a space or an empty search word costs room`);
      const dir = pictures(page.screenshots || l), files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.jpg')) : [];
      assert.equal(files.length, readdirSync(pictures('en-US')).filter((f) => f.endsWith('.jpg')).length, `${l}: pictures`);
      for (const f of files) assert.deepEqual(size(readFileSync(new URL(f, dir))), [1320, 2868], `${l}: ${f}`);
    }
  });
  if (existsSync(new URL(`../store/${game}/v21.json`, import.meta.url)) && version.startsWith('2.0.')) test(`${game}: nothing of 2.1 on the pages of ${version}`, () => {
    for (const [l, later] of Object.entries(json(`store/${game}/v21.json`))) for (const text of Object.values(later).flat()) for (const field of ['description', 'whatsNew', 'promotionalText']) assert.ok(!locales[l][field].includes(text), `${l}: ${field}`);
  });
}
