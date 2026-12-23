// The menu for trying all games. Not part of any app.
import games from './games/index.js';
import { mount } from './kit.js';

const css = `body{background:#17151f;color:#fff;font:400 16px/1.4 system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
.menu{max-width:480px;margin:0 auto;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px 32px;display:grid;gap:10px}
.menu h1{font-size:20px;margin:4px 2px}.menu button{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;padding:18px 20px 20px;border-radius:16px}
.menu button:focus-visible{outline:3px solid #fff;outline-offset:2px}.menu b{display:block;font-size:40px;line-height:1.1;font-weight:400}.menu span{font-size:16px}`;
document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
const menu = document.createElement('div');
menu.className = 'menu';
menu.append(Object.assign(document.createElement('h1'), { textContent: 'Pick a game' }));
for (const g of games) {
  new FontFace(g.font.name, `url(${g.font.url})`).load().then((f) => document.fonts.add(f)).catch(() => {});
  const b = document.createElement('button');
  b.style.cssText = `background:${g.theme.bg};color:${g.theme.ink}`;
  const n = Object.assign(document.createElement('b'), { textContent: g.name });
  n.style.fontFamily = `"${g.font.name}",system-ui`;
  b.append(n, Object.assign(document.createElement('span'), { textContent: g.tag }));
  b.onclick = () => { menu.hidden = true; menu.style.display = 'none'; const app = globalThis.app = mount(g, { onExit: () => { app.destroy(); menu.style.display = ''; } }); };
  menu.append(b);
}
document.body.append(menu);
