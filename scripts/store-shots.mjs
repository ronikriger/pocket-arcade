// Store pictures, 1320 x 2868, from the running games: node scripts/store-shots.mjs [game] [language]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright');
const ring = (n, r, x, y, a0 = 0, turn = 5.6) => Array.from({ length: n }, (_, i) => [x + Math.cos(a0 + (i / n) * turn) * r, y + Math.sin(a0 + (i / n) * turn) * r * 0.86]);
// Each scene: words, then what to do in the game (runs in the page), then how long to wait.
const herd = (r, count) => `const s = a.g.info; let i = 0, n = 0; for (const o of s.herd) { if (s.wanted(o) && n < ${count}) { const q = n * 2.4, e = 22 + n * 9; o.x = 195 + Math.cos(q) * Math.min(e, ${r} - 32); o.y = 480 + Math.sin(q) * Math.min(e, ${r} - 34) * 0.8; n++; } else { const q = i++ * 1.9; o.x = 195 + Math.cos(q) * 160; o.y = 480 + Math.sin(q) * 270; } } const p = ${JSON.stringify(ring(44, r, 195, 480, -1.2))}; a.g.down(...p[0]); p.forEach((q) => a.g.move(...q)); }`;
const what = (...x) => JSON.stringify(x); // which kind of day, place, night, flavour or shape
const loop = (n, r, count, ...how) => [`(a) => { a.g.jump(${n}, ${what(...how)}); ${herd(r, count)}`, 60];
const later = (n, wait, r, count, ...how) => [`(a) => a.g.jump(${n}, ${what(...how)})`, wait, `(a) => { ${herd(r, count)}`]; // it gets dark first, then the sheep are put in place
// The saucer has just taken hold of a sheep, and the rope is almost around it.
const saucer = [`(a) => a.g.jump(6, ['ufo'])`, 2400, `(a) => { const s = a.g.info, o = s.herd.find(s.wanted); let i = 0; for (const x of s.herd) if (x !== o) { const q = i++ * 1.37 + 0.4, r = i % 2 ? 165 : 128; x.lift = 0; x.x = 195 + Math.cos(q) * r; x.y = 505 + Math.sin(q) * r * 1.35; } Object.assign(o, { x: 195, y: 520, lift: 0.42 }); Object.assign(s.saucer, { to: o, x: 195, y: 392, down: 128, beam: 1 }); const p = ${JSON.stringify(ring(44, 84, 195, 508, -1.2, 5.3))}; a.g.down(...p[0]); p.forEach((q) => a.g.move(...q)); }`];
const album = [`(a) => { localStorage.setItem('loopsheep.album', JSON.stringify({ plain: 4, flash: 2, night: 1, ufo: 2, hedge: 1, run: 1, pay: 1, bull: 1, gold: 1, exact: 2, storm: 1 })); location.reload(); }`, 900, `() => [...document.querySelectorAll('.tiles button')].find((b) => b.textContent.includes('Flock')).click()`];
const upright = '(a) => a.g.balls.forEach((b) => { b.a = Math.sin(b.x * 0.05) * 0.28; b.w = 0; })'; // they roll about; for a picture they may look at us
const pile = (n, list, extra = '', ...how) => [`(a) => { a.g.jump(${n}, ${what(...how)}); a.g.balls.length = 0; ${JSON.stringify(list)}.forEach(([t, x, y, ice]) => a.g.balls.push({ t, x, y, vx: 0, vy: 0, a: x * 0.01, w: 0, age: 0, squash: 0, out: 0, ice: !!ice })); ${extra} }`, 1900, upright];
const gum = (n, list, grow, ...how) => [`(a) => { a.g.jump(${n}, ${what(...how)}); const s = a.g.info, c = a.k.look.gum; if (${how.includes('jar')}) { s.spikes.length = 0; s.bugs.splice(2); } ${JSON.stringify(list)}.forEach(([x, y, r], i) => s.bubbles.push({ x: s.box.x + x * s.box.w, y: s.box.y + y * s.box.h, r, c: c[i % c.length], squash: 0 })); s.bugs.forEach((b, i) => { b.x = s.box.x + s.box.w * (0.2 + i * 0.17 % 0.8); b.y = s.box.y + s.box.h * (0.86 - (i % 3) * 0.07); b.vx *= 0.05; b.vy *= 0.05; b.angry = b.angry; }); a.g.down(s.box.x + ${grow[0]} * s.box.w, s.box.y + ${grow[1]} * s.box.h); }`, grow[2]];
// A straight cut through the middle: half of the points inside the shape lie on each side.
const half = `(a) => { const p = a.g.polygon, inside = (x, y) => { let h = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) h = !h; return h; }, t = -1.0, nx = -Math.sin(t), ny = Math.cos(t), d = []; for (let x = 0; x < 390; x += 2) for (let y = 150; y < 700; y += 2) if (inside(x, y)) d.push(x * nx + y * ny); d.sort((m, n) => m - n); const v = d[d.length >> 1], cx = nx * v, cy = ny * v, q = (195 - cx) / Math.cos(t); const at = (e) => [cx + Math.cos(t) * (q + e), cy + Math.sin(t) * (q + e)]; a.g.cutAt(at(-230), at(230)); }`;
const boost = (name, line) => [`(a, stage) => stage(${JSON.stringify(name)}, ${JSON.stringify(line)}, true)`, 900];
const swing = (n, wait, ...how) => [`(a) => { if (${n} > 1) { a.g.jump(${n}, ${what(...how)}); a.g.revive(); setTimeout(() => a.g.down(), 1800); } else a.g.down(); }`, wait + (n > 1 ? 1800 : 0)]; // the new sky needs a moment
const cut = (stage, then, ...how) => [`(a) => { a.g.jump(${stage}, ${what(...how)}); setTimeout(() => { const y = a.g.polygon.reduce((s, p) => s + p[1], 0) / a.g.polygon.length; (${then})(a, y); }, 420); }`, 900];
const aim = '(a, y) => { a.g.down(70, y + 150); a.g.move(325, y - 130); }';
const best = '(a) => { const [p, q] = a.g.aim(0.6), l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, at = (195 - p[0]) * ux + (a.k.H * 0.54 - p[1]) * uy, on = (e) => [p[0] + ux * (at + e), p[1] + uy * (at + e)]; a.g.cutAt(on(-190), on(190)); }';
const BALOO = join(dirname(createRequire(import.meta.url).resolve('@fontsource/baloo-2/package.json')), 'files');
const SCENES = {
  loopsheep: [['Loop them all', loop(1, 118, 7)], ['Beat the UFO', saucer], ['Lightning round!', loop(4, 125, 9, 'flash')], ['16 rare sheep to find', album], ['The rope is on fire', loop(8, 100, 5, 'fire')], ['Only lightning shows the way', later(12, 2450, 96, 5, 'storm')], ['Payback for the wolves', loop(10, 100, 3, 'pay')]],
  cuddlepile: [['Everyone to the fire', pile(1, [[4, 0, 10], [3, -70, -10], [5, 62, 48], [2, 40, -52], [1, -20, -60], [0, -52, 52], [3, 0, 85]])], ['Two make a bigger one', pile(2, [[6, 0, 20], [5, -88, -20], [4, 60, -58], [2, -20, -70], [1, 88, 20], [-1, 60, 80], [0, -70, 60]])], ['Cuddle under northern lights', pile(4, [[5, 6, 10], [4, -78, 20], [3, 62, -48], [2, 0, -70], [3, 66, 56], [1, -40, 80], [0, 50, -90]], '', 'aurora')], ['Mind the penguin!', pile(5, [[6, 30, 30], [4, -80, -46], [3, 78, -70], [2, -40, 90], [1, 92, 60]], 'const p = a.g.balls.find((b) => b.t === -2) || { t: -2, vx: 0, vy: 0, a: 0, w: 0, age: 9, squash: 0, out: 0 }; Object.assign(p, { x: -62, y: 36, to: [-60, 36] }); a.g.balls.push(p);', 'penguin')], ['Help for cold nights', boost('Night 4', 'Snowballs are coming')]],
  gumpanic: [['Blow it big', gum(1, [[0.22, 0.2, 58], [0.2, 0.62, 48]], [0.62, 0.42, 1250])], ['Two at once', gum(3, [[0.24, 0.22, 60], [0.76, 0.22, 60]], [0.27, 0.62, 760], 'twin')], ['Hornets hunt you', gum(7, [[0.25, 0.22, 70], [0.74, 0.3, 62], [0.3, 0.6, 50]], [0.7, 0.6, 420])], ['No corners in a jar', gum(9, [[0.31, 0.33, 66], [0.7, 0.26, 48]], [0.7, 0.6, 640], 'jar')], ['Breathe in', boost('Balloon gum', 'Bubbles float up')]],
  dangle: [['Hold on, let go', swing(1, 560)], ['Fly to the moon', swing(4, 760, 'moon')], ['Hold on, it takes off', swing(3, 430, 'rise')], ['The water is rising', swing(5, 1900, 'tide')], ['Mind the bats', swing(3, 620, 'bats')]],
  cleancut: [['One swipe, two halves', cut(1, aim)], ['How good is your eye?', [cut(1, half)[0], 640]], ['One cut for both', [cut(3, best, 'pair')[0], 640]], ['There’s a hole in it', cut(3, aim, 'hole')], ['Sharpen your eye', boost('Two at once', 'One cut for both')]],
};
// The words above the pictures for other countries. The game itself speaks English, and the pictures show that.
const WORDS = {
  ja: { loopsheep: ['ぐるっと囲もう', 'UFOより先に!', 'ボーナスタイム!', 'レアひつじは16匹', 'ロープが燃える!', '稲妻だけが頼り', 'オオカミに仕返し!'] },
  'pt-BR': { loopsheep: ["Laçou, levou!", "Corre, senão o óvni leva", "Rodada relâmpago!", "16 ovelhas raras à solta", "O laço tá pegando fogo", "Só dá pra ver quando cai raio", "Dê o troco nos lobos"] },
  'es-MX': { loopsheep: ["¡Todas al lazo!", "Gánale al ovni", "¡Ronda relámpago!", "Llena el álbum: 16 ovejas raras", "El lazo está en llamas", "Tu única luz: los rayos", "Hoy les toca a los lobos"] },
  'ko': { loopsheep: ["빙 둘러 그리면 다 내 양", "UFO보다 한발 먼저!", "보너스 타임, 쓸어 담자!", "희귀한 양 16마리를 찾아라", "밧줄에 불이 붙었다!", "번개가 쳐야 보인다", "늑대야, 이번엔 네 차례!"] },
  'zh-Hant': { loopsheep: ["把羊通通圈起來！", "別讓 UFO 順手牽羊", "限時雙倍！", "收集 16 隻稀有羊", "繩子著火了！", "全靠閃電照路", "大野狼，換你了！"] },
  'vi': { loopsheep: ["Vẽ một vòng, tóm gọn cả đàn", "Cứu cừu khỏi UFO!", "Vòng thưởng: bắt thả ga!", "Săn 16 chú cừu hiếm", "Cháy dây rồi, nhanh tay lên!", "Có chớp mới thấy cừu", "Tới lượt sói bị tóm"] },
  'he': { loopsheep: ["ציירו לולאה סביב הכבשים", "הקדימו את העב״ם", "סיבוב בזק", "אלבום של 16 כבשים נדירות", "החבל עולה באש", "רואים רק כשיש ברק", "הזאבים, תורכם"] },
};
const STYLE = { ko: 'word-break:keep-all;font-family:"Apple SD Gothic Neo";font-weight:800', he: 'direction:rtl;font-family:"Arial Hebrew","Arial";font-weight:800', 'zh-Hant': 'font-family:"PingFang TC";font-weight:600', vi: 'font-family:V;font-weight:800;line-height:1.12;font-size:46px' }; // where the game's own font lacks the letters
const viet = (part) => readFileSync(`${BALOO}/baloo-2-${part}-800-normal.woff2`).toString('base64');
const language = process.argv[3], browser = await chromium.launch();
const ids = process.argv[2] ? [process.argv[2]] : Object.keys(SCENES);
await Promise.all(ids.map(async (id) => {
  const dir = `store/${id}/screenshots/${language || 'en-US'}`;
  await mkdir(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 3 }), out = await browser.newPage({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3 });
  await page.addInitScript(() => { let s = 77; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }); // the same picture every time
  for (const [i, [words, [act, wait, last]]] of SCENES[id].entries()) {
    await page.goto(pathToFileURL(`dist/${id}/index.html`).href);
    await page.evaluate((g) => { localStorage.clear(); localStorage.setItem(`${g}.games`, '9'); }, id);
    await page.reload(); await page.waitForTimeout(350);
    await page.evaluate(() => globalThis.app.play('main'));
    await page.addStyleTag({ content: '.toast{display:none!important}' });
    await page.evaluate(`{ const a = globalThis.app; const stage = a.k.stage; a.k.stage = () => {}; a.k.peak = () => {}; (${act})(a, stage); a.k.setScore(${(/dangle|cleancut/.test(id) ? [9, 47, 96, 158, 71] : [84, 460, 342, 1785, 612, 1240, 2055])[i]}); }`).catch(() => {}); // the album starts the page again
    await page.waitForTimeout(wait);
    if (last) { await page.evaluate(`(${last})(globalThis.app)`); await page.waitForTimeout(words.includes('rare') ? 450 : 50); }
    const shot = (await page.screenshot({ type: 'png' })).toString('base64');
    const look = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('.pa')); return { bg: c.getPropertyValue('--bg'), ink: c.getPropertyValue('--ink'), accent: c.getPropertyValue('--accent'), accentInk: c.getPropertyValue('--accentInk') }; });
    const font = await page.evaluate(() => [...document.fonts][0]?.family);
    const css = await page.evaluate(async () => { const m = document.scripts[0].textContent.match(/data:font\/woff2;base64,[A-Za-z0-9+/=]+/); return m[0]; });
    await out.setContent(`<style>@font-face{font-family:G;src:url(${css})}${language === 'vi' ? ['vietnamese', 'latin'].map((x) => `@font-face{font-family:V;src:url(data:font/woff2;base64,${viet(x)});unicode-range:${x === 'latin' ? 'U+0000-00FF' : 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0309,U+1EA0-1EF9,U+20AB'}}`).join('') : ''}*{margin:0;box-sizing:border-box}body{height:956px;overflow:hidden;background:${look.accent};color:${look.accentInk};font-family:G,"Hiragino Maru Gothic ProN",sans-serif;text-align:center${language ? ';-webkit-text-stroke:1.6px' : ''}}
      h1{height:172px;display:grid;place-items:center;font-size:50px;line-height:1;font-weight:400;padding:14px 24px 0;text-wrap:balance;${STYLE[language] || ''}}img{display:block;width:392px;margin:0 auto;border-radius:44px;border:7px solid ${look.ink}}</style><h1>${language ? WORDS[language][id][i] : words}</h1><img src="data:image/png;base64,${shot}">`);
    await out.waitForTimeout(150);
    await out.screenshot({ path: `${dir}/${i + 1}.jpg`, type: 'jpeg', quality: 88 });
  }
}));
await browser.close();
