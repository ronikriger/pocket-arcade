// dist/<game>/index.html: one self-contained page per game, which the iPhone app wraps.
// dist/arcade.html: all games behind one menu, for trying them out.
import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';

const bundle = async (code) => (await build({ stdin: { contents: code, resolveDir: 'src' }, bundle: true, minify: true, format: 'iife', target: 'safari15', loader: { '.woff2': 'dataurl' }, write: false })).outputFiles[0].text;
const page = (title, bg, js, meta = '') => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>${meta}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><style>html,body{margin:0;height:100%;background:${bg}}</style></head><body><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`;

export const GAMES = ['halve', 'silk', 'huddle', 'puff', 'rockfall'];
for (const id of GAMES) {
  await mkdir(`dist/${id}`, { recursive: true });
  await writeFile(`dist/${id}/index.html`, page(id[0].toUpperCase() + id.slice(1), '#000', await bundle(`import {mount} from './kit.js';import game from './games/${id}.js';document.body.style.background=game.theme.bg;globalThis.app=mount(game);`)));
}
await writeFile('dist/arcade.html', page('Pocket Arcade', '#17151f', await bundle(`import './arcade.js';`), '<meta name="claude:search" content="Five small touch games behind one menu: Halve (cut shapes into equal halves), Silk (swing a spider between lanterns), Huddle (merge animals around a fire), Puff (blow bubbles, avoid wasps) and Rockfall (block puzzle with falling rocks). Pick a game and play with one finger.">'));
console.log('built', GAMES.join(', '), 'and arcade');
