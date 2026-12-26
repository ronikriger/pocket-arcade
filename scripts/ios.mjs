// Makes the Xcode project of one game in build/<game>/ios: node scripts/ios.mjs halve
// Nothing in build/ is edited by hand or committed. What has to change, changes here. Needs Node 24.
import { lock } from './csp.mjs';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const id = process.argv[2], apps = JSON.parse(readFileSync('apps.json', 'utf8')), app = apps.games[id];
if (!app) throw new Error(`Which game? ${Object.keys(apps.games).join(', ')}`);
const europe = process.env.PA_EEA, ours = europe === 'own' ? app.ads?.app : null; // the simulator pretends to be in Europe: PA_EEA=1 shows Google's demo consent form, PA_EEA=own our real one
if (process.env.PA_TESTADS) delete app.ads; // Google's public test ads, to watch some in the simulator
const root = `build/${id}`, bundle = `${apps.bundlePrefix}.${id}`;
rmSync('node_modules/pa-game-center', { recursive: true, force: true }); cpSync('native/game-center', 'node_modules/pa-game-center', { recursive: true }); // npm keeps a copy: an old one once hid a repair
rmSync(root, { recursive: true, force: true });
mkdirSync(`${root}/www`, { recursive: true });
let html = readFileSync(`dist/${id}/index.html`, 'utf8');
if (app.ads) html = html.replace('<body>', () => `<body><script>globalThis.PA_ADS=${JSON.stringify({ interstitial: app.ads.interstitial, rewarded: app.ads.rewarded, test: false })}</script>`);
if (app.appleId) html = html.replace('<body>', () => `<body><script>globalThis.PA_STORE=${JSON.stringify(app.appleId)}</script>`);
if (europe) html = html.replace('<body>', () => '<body><script>globalThis.PA_EEA=1</script>');
if (process.env.PA_DEBUG) html = html.replace('<body>', () => '<body><script>globalThis.PA_DEBUG=1</script>'); // shows on the screen what the ads are doing
if (process.env.PA_SEED) html = html.replace('<body>', () => `<body><script>if (!sessionStorage.seeded) { sessionStorage.seeded = 1; for (const [k, v] of Object.entries(${process.env.PA_SEED})) localStorage.setItem(k, JSON.stringify(v)); }</script>`); // starts as somebody who has played before
if (process.env.PA_TOUCHES) html = html.replace('<body>', () => `<body><script>for (const t of ['pointerdown','pointerup','pointercancel','click','blur','focus','visibilitychange']) addEventListener(t, (e) => console.log('touch', t, e.target?.className ?? 'window', document.hidden, globalThis.app?.state), true)</script>`); // writes every touch into the log
// Plays by itself and walks through the screens, so that pictures can be taken where nobody can tap: on GitHub's Macs.
const demo = () => {
  const at = (s, f) => setTimeout(() => { try { console.log(`demo: ${f.name}`); f(); } catch (e) { console.log(`demo: failed, ${e.message}`); } }, s * 1000 * globalThis.PA_DEMO), tap = (q) => { const b = document.querySelector(q); if (!b) throw new Error(`no ${q}`); b.click(); }, line = document.title === 'Clean Cut';
  const send = (t, x, y) => document.querySelector('.pa canvas').dispatchEvent(new PointerEvent(t, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
  const finger = () => {
    if (globalThis.app?.state === 'choose' && Math.random() < 0.25) return document.querySelector('.picks button')?.click();
    if (globalThis.app?.state !== 'play') return;
    const x = innerWidth * (0.35 + Math.random() * 0.3), y = innerHeight * (0.45 + Math.random() * 0.25), r = 50 + Math.random() * 30; let i = 0;
    const p = () => (line ? [x + (i / 8 - 1) * 110, y + (i / 8 - 1) * 80] : [x + Math.cos(i * 0.4) * r, y + Math.sin(i * 0.4) * r]);
    send('pointerdown', ...p()); const t = setInterval(() => { i++; if (i <= 16) send('pointermove', ...p()); else { clearInterval(t); send('pointerup', ...p()); } }, 40);
  };
  at(14, function plays() { tap('.home .btn'); setInterval(finger, 1100); });
  at(24, function further() { globalThis.app.g.jump(6); }); // something of the later stages, too
  at(34, function loses() { if (globalThis.app.state === 'choose') tap('.picks button'); globalThis.app.k.add(40); globalThis.app.k.over({ cause: 'The demo ends here', canRevive: true }); });
  at(48, function upgrades() { tap('.over .two .btn'); });
  at(58, function home() { tap('.page .btn.alt'); tap('.back'); });
  at(68, function looks() { tap('.tiles button:nth-child(2)'); });
};
if (process.env.PA_DEMO) html = html.replace('<body>', () => `<body><script>globalThis.PA_DEMO=${+process.env.PA_DEMO || 1};(${demo})()</script>`);
writeFileSync(`${root}/www/index.html`, lock(html));
cpSync('package.json', `${root}/package.json`);
writeFileSync(`${root}/capacitor.config.json`, JSON.stringify({ appId: bundle, appName: app.label || app.name, webDir: 'www', backgroundColor: app.bg, ios: { contentInset: 'never', scrollEnabled: false } }, null, 1));
execFileSync(process.execPath, ['../../node_modules/.bin/cap', 'add', 'ios'], { cwd: root, stdio: 'inherit' });

// Google and the ad buyers it works with. Without them advertisers can't measure, and pay less.
// From https://developers.google.com/admob/ios/3p-skadnetworks, last compared on December 23, 2026.
const BUYERS = `cstr6suwn9 4fzdc2evr5 2fnua5tdw4 ydx93a7ass p78axxw29g v72qych5uu ludvb6z3bs cp8zw746q7 3sh42y64q3 c6k4g5qg8m
  s39g8k73mm wg4vff78zm 3qy4746246 f38h382jlk hs6bdukanm mlmmfzh3r3 v4nxqhlyqp wzmmz9fp6w su67r6k2v3 yclnxrl5pm
  t38b2kh725 7ug5zh24hu gta9lk7p23 vutu7akeur y5ghdn5j9k v9wttpbfk9 n38lu8286q 47vhws6wlr kbd757ywx3 9t245vhmpl
  a2p9lx4jpn 22mmun2rn5 44jx6755aq k674qkevps 4468km3ulz 2u9pt9hc89 8s468mfl3y klf5c3l5u5 ppxm28t8ap kbmxgpxpgc
  uw77j35x4d 578prtvx9j 4dzt52r2t5 tl55sbb4fm c3frkrj4fj e5fvkxwrpn 8c4e2ghe7u 3rd42ekr43 97r2b46745 3qcr597p9d`.split(/\s+/);
const [red, green, blue] = [1, 3, 5].map((i) => parseInt(app.bg.slice(i, i + 2), 16)), bright = red * 0.3 + green * 0.59 + blue * 0.11; // the clock has to be readable, whatever the phone's own mode
const edit = (file, change) => { const path = `${root}/ios/App/${file}`, was = readFileSync(path, 'utf8'), now = change(was); if (was === now) throw new Error(`${file}: nothing changed, Capacitor's template is different now`); writeFileSync(path, now); };
edit('App/Info.plist', (s) => s
  .replace(/\s*<string>UIInterfaceOrientation(Landscape\w+|PortraitUpsideDown)<\/string>/g, '')
  .replace('<string>armv7</string>', '<string>arm64</string>')
  .replace('<key>LSRequiresIPhoneOS</key>', `<key>GADApplicationIdentifier</key>
	<string>${app.ads?.app || ours || 'ca-app-pub-3940256099942544~1458002511'}</string>
	<key>SKAdNetworkItems</key>
	<array>${BUYERS.map((b) => `<dict><key>SKAdNetworkIdentifier</key><string>${b}.skadnetwork</string></dict>`).join('')}</array>
	<key>ITSAppUsesNonExemptEncryption</key>
	<false/>
	<key>UIStatusBarStyle</key>
	<string>UIStatusBarStyle${bright < 128 ? 'LightContent' : 'DarkContent'}</string>
	<key>LSRequiresIPhoneOS</key>`));
// A loop or a cut may start at the very bottom of the screen. Without this the phone takes it for "go home" and throws the player out of the round.
edit('App/App.swift', (s) => s
  .replace('var body: some Scene {', '@State private var playing = false\n\n    var body: some Scene {')
  .replace('.ignoresSafeArea()', `.ignoresSafeArea()
                .defersSystemGestures(on: playing ? .all : [])
                .onReceive(NotificationCenter.default.publisher(for: Notification.Name("PocketArcadePlaying"))) { playing = $0.object as? Bool ?? false }`));
edit('App.xcodeproj/project.pbxproj', (s) => s
  .replaceAll('TARGETED_DEVICE_FAMILY = "1,2"', 'TARGETED_DEVICE_FAMILY = 1')
  .replaceAll('MARKETING_VERSION = 1.0;', `MARKETING_VERSION = ${app.version || '1.0'};`)
  .replaceAll('CURRENT_PROJECT_VERSION = 1;', `CURRENT_PROJECT_VERSION = ${app.build || 1};`));
cpSync(`icons/${id}.png`, `${root}/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`);
for (const n of ['', '-1', '-2']) cpSync(`icons/splash/${id}.png`, `${root}/ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732${n}.png`); // or the phone shows Capacitor's logo
writeFileSync(`${root}/ios/App/App/App.entitlements`, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>com.apple.developer.game-center</key><true/></dict></plist>
`); // ship.yml signs with these
console.log(`${root}/ios/App/App.xcodeproj is ready (${bundle})`);
