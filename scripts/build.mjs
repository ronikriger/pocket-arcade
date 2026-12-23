// dist/<game>/index.html: one self-contained page per game, which the iPhone app wraps.
// dist/arcade.html: all games behind one menu, for trying them out.
import { build } from 'esbuild';
import { lock } from './csp.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const bundle = async (code) => (await build({ stdin: { contents: code, resolveDir: 'src' }, bundle: true, minify: true, format: 'iife', target: 'safari15', loader: { '.woff2': 'dataurl' }, write: false })).outputFiles[0].text;
const page = (title, bg, js, meta = '') => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>${meta}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><style>html,body{margin:0;height:100%;background:${bg}}</style></head><body><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`;

const GAMES = JSON.parse(await readFile('apps.json', 'utf8')).games;
for (const [id, { name, bg }] of Object.entries(GAMES)) {
  await mkdir(`dist/${id}`, { recursive: true });
  await writeFile(`dist/${id}/index.html`, lock(page(name, bg, await bundle(`import {mount} from './kit.js';import {restore} from './native.js';import game from './games/${id}.js';document.body.style.background=game.theme.bg;restore().then(()=>{globalThis.app=mount(game)});`))));
}
await writeFile('dist/arcade.html', page('Pocket Arcade', '#17151f', await bundle(`import './arcade.js';`), '<meta name="claude:search" content="Five small touch games behind one menu: Loop the Sheep (draw a lasso around sheep), Cuddle Pile (merge animals around a fire), Gum Panic (blow bubbles, avoid wasps), Dangle (swing a spider between lanterns) and Clean Cut (slice shapes into equal parts). Pick a game and play with one finger.">'));
console.log('built', Object.keys(GAMES).join(', '), 'and arcade');
