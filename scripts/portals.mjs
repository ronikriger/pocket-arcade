// Loop the Sheep for websites with games, ready to upload: node scripts/portals.mjs  ->  dist/portals/crazygames/test.zip (the first weeks there, without ads) and full.zip (after that, with their ads)
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const KIT = 'https://sdk.crazygames.com/crazygames-sdk-v3.js', OUT = 'dist/portals/crazygames';
for (const [name, ads] of [['test', false], ['full', true]]) {
  const js = (await build({ stdin: { contents: `import { open } from './portal.js'; import game from './games/loopsheep.js'; document.body.style.background = game.theme.bg; open(game, { ads: ${ads} }).then((app) => { globalThis.app = app; });`, resolveDir: 'src' }, bundle: true, minify: true, format: 'iife', target: 'safari15', loader: { '.woff2': 'dataurl' }, write: false })).outputFiles[0].text.trim();
  for (const old of [name, `${name}.zip`]) await rm(`${OUT}/${old}`, { recursive: true, force: true }); // the pictures next to them stay
  await mkdir(`${OUT}/${name}`, { recursive: true });
  await writeFile(`${OUT}/${name}/index.html`, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Loop the Sheep</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><style>html,body{margin:0;height:100%;overflow:hidden;background:#a5d84c;-webkit-user-select:none;user-select:none}</style><script src="${KIT}"></script></head><body><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`);
  execFileSync('zip', ['-q', '-X', '-j', resolve(`${OUT}/${name}.zip`), resolve(`${OUT}/${name}/index.html`)]);
  console.log(`${OUT}/${name}.zip: ${Math.round((await stat(`${OUT}/${name}.zip`)).size / 1024)} KB, ${ads ? 'with their ads' : 'no ads, a second chance is free every other round'}`);
}
