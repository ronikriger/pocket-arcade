// Lets a page run only the scripts it was built with, and talk to nobody. The ads run outside the page, in LevelPlay's own part of the app.
import { createHash } from 'node:crypto';
export function lock(html) {
  const clean = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
  const hashes = [...clean.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  return clean.replace('<meta charset="utf-8">', () => `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${hashes.join(' ')}; style-src 'unsafe-inline'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'">`);
}
