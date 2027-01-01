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

// Playgama (src/playgama.js): its own kit, the covers it wants, and nothing kept in the browser itself: there `localStorage` is a shelf that forgets.
{
  const out = 'dist/portals/playgama', kit = 'https://bridge.playgama.com/v2/stable/playgama-bridge.js';
  const noPhone = { name: 'no iPhone', setup(b) { b.onResolve({ filter: /^@capacitor\/core$/ }, () => ({ path: 'none', namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export const Capacitor = { isNativePlatform: () => false, getPlatform: () => "web" }; export const registerPlugin = () => ({});' })); } }; // what makes an app of it has cookies of its own
  const js = (await build({ stdin: { contents: `import { open, shelf } from './playgama.js'; import game from './games/loopsheep.js'; globalThis.PA_SHELF = shelf(); document.body.style.background = game.theme.bg; open(game).then((app) => { globalThis.app = app; });`, resolveDir: 'src' }, bundle: true, minify: true, format: 'iife', target: 'safari15', loader: { '.woff2': 'dataurl' }, plugins: [noPhone], define: { localStorage: 'PA_SHELF', 'globalThis.localStorage': 'PA_SHELF' }, write: false })).outputFiles[0].text.trim();
  if (/localStorage|sessionStorage|indexedDB|document\.cookie/.test(js)) throw new Error('Playgama: something is still kept in the browser itself');
  await rm(`${out}/game`, { recursive: true, force: true }); await rm(`${out}/game.zip`, { force: true }); await mkdir(`${out}/game`, { recursive: true });
  await writeFile(`${out}/game/playgama-bridge-config.json`, JSON.stringify({ advertisement: { minimumDelayBetweenInterstitial: 60, interstitial: { placements: [{ id: 'result' }] }, rewarded: { placements: [{ id: 'result' }] } } }, null, 2));
  await writeFile(`${out}/game/index.html`, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Loop the Sheep</title><script src="${kit}"></script><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><style>html,body{margin:0;height:100%;overflow:hidden;background:#a5d84c;-webkit-user-select:none;user-select:none}</style></head><body><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`);
  execFileSync('zip', ['-q', '-X', '-j', resolve(`${out}/game.zip`), resolve(`${out}/game/index.html`), resolve(`${out}/game/playgama-bridge-config.json`)]);
  console.log(`${out}/game.zip: ${Math.round((await stat(`${out}/game.zip`)).size / 1024)} KB, with their ads`);
}
