// The website, ready to be put online, in dist/site: node scripts/site.mjs, then from dist/: npx firebase-tools deploy --only hosting
// site/public as it is, and site/pages with what has to be filled in: /sheep/ is the game itself in one file. Its pictures come from scripts/site-pictures.mjs.
import { build } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { lock } from './csp.mjs';

const HOME = 'https://pocket-arcade-games.web.app/', sheep = JSON.parse(await readFile('apps.json', 'utf8')).games.loopsheep, app = `https://apps.apple.com/app/id${sheep.appleId}`;
const js = (await build({ stdin: { contents: `import { open } from './web.js'; import game from './games/loopsheep.js'; globalThis.app = open(game);`, resolveDir: 'src' }, bundle: true, minify: true, format: 'iife', target: 'safari15', loader: { '.woff2': 'dataurl' }, write: false })).outputFiles[0].text.trim();
const author = { '@type': 'Person', name: 'Roni Kriger' }, free = { '@type': 'Offer', price: '0', priceCurrency: 'USD' };
// Facts for search engines. No ratings: there are none to speak of, and invented ones are against the rules.
const play = { '@context': 'https://schema.org', '@type': 'VideoGame', name: sheep.name, url: `${HOME}sheep/`, image: `${HOME}sheep/share.jpg`, description: 'Draw a loop around the sheep and never around the wolf. Today’s run is the same for everybody.', genre: ['Casual', 'Arcade'], playMode: 'SinglePlayer', gamePlatform: ['Web browser', 'iPhone'], applicationCategory: 'GameApplication', operatingSystem: 'Any', inLanguage: 'en', author, offers: free };
const store = { '@context': 'https://schema.org', '@type': 'MobileApplication', name: sheep.name, url: app, installUrl: app, image: `${HOME}loopsheep.png`, operatingSystem: 'iOS', applicationCategory: 'GameApplication', author, offers: free };
const FILL = { script: `<script>${js.replaceAll('</script', '<\\/script')}</script>`, data: JSON.stringify([play, store]), store: JSON.stringify(store) };
const page = async (name) => (await readFile(`site/pages/${name}.html`, 'utf8')).replace(/\{\{(\w+)\}\}/g, (_, what) => FILL[what]);

await rm('dist/site', { recursive: true, force: true });
await cp('site/public', 'dist/site', { recursive: true });
await mkdir('dist/site/sheep', { recursive: true }); await mkdir('dist/site/press', { recursive: true });
const game = lock(await page('sheep')).replace('img-src data:', "img-src 'self' data:"); // its own icon in the browser's tab
await writeFile('dist/site/sheep/index.html', game);
await writeFile('dist/site/index.html', await page('index'));
await writeFile('dist/site/press/index.html', await page('press'));
for (const file of ['firebase.json', '.firebaserc']) await cp(`site/${file}`, `dist/${file}`); // Firebase only takes a folder below its own settings
const day = new Date().toISOString().slice(0, 10);
await writeFile('dist/site/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'sheep/', 'press/'].map((x) => `  <url><loc>${HOME}${x}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`);
console.log(`dist/site is ready. The game's page: ${Math.round(game.length / 1024)} KB, ${Math.round(gzipSync(game).length / 1024)} KB on the way`);
