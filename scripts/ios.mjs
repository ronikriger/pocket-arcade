// Makes the Xcode project of one game in build/<game>/ios: node scripts/ios.mjs halve
// Nothing in build/ is edited by hand or committed. What has to change, changes here. Needs Node 24.
import { lock } from './csp.mjs';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const id = process.argv[2], apps = JSON.parse(readFileSync('apps.json', 'utf8')), app = apps.games[id];
if (!app) throw new Error(`Which game? ${Object.keys(apps.games).join(', ')}`);
const europe = process.env.PA_EEA; // the simulator pretends to be in Europe, where people are asked about ads first
const trial = process.env.PA_TESTADS; // pretended ads (scripts/ad-bot/StandIn.swift), to watch some in the simulator. The app takes the name of Unity's demo app, so it never gets real ones
if (trial) delete app.ads;
const root = `build/${id}`, bundle = trial ? 'com.unity3d.levelPlayDemo' : `${apps.bundlePrefix}.${id}`;
for (const own of ['game-center', 'ads']) { rmSync(`node_modules/pa-${own}`, { recursive: true, force: true }); cpSync(`native/${own}`, `node_modules/pa-${own}`, { recursive: true }); } // npm keeps a copy: an old one once hid a repair
if (trial) standIn('node_modules/pa-ads/ios/Sources/AdsPlugin');
// Test builds get ads of our own in the copy of our plugin. native/ads itself, which every real build takes, never knows about them.
function standIn(folder) {
  const file = `${folder}/AdsPlugin.swift`, names = { LPMInterstitialAdDelegate: 'StandInDelegate', ', LPMRewardedAdDelegate': '', LPMInterstitialAd: 'StandInAd', LPMRewardedAd: 'StandInRewardedAd', LPMAdInfo: 'StandInInfo', 'LPMReward)': 'StandInReward)' };
  let code = readFileSync(file, 'utf8');
  for (const [theirs, ours] of Object.entries(names)) { if (!code.includes(theirs)) throw new Error(`The stand-in ads don't fit the plugin any more: ${theirs}`); code = code.replaceAll(theirs, ours); }
  writeFileSync(file, code);
  cpSync('scripts/ad-bot/StandIn.swift', `${folder}/StandIn.swift`);
}
rmSync(root, { recursive: true, force: true });
mkdirSync(`${root}/www`, { recursive: true });
let html = readFileSync(`dist/${id}/index.html`, 'utf8');
if (app.ads) html = html.replace('<body>', () => `<body><script>globalThis.PA_ADS=${JSON.stringify({ key: app.ads.key, interstitial: app.ads.interstitial, rewarded: app.ads.rewarded, test: false })}</script>`);
if (app.appleId) html = html.replace('<body>', () => `<body><script>globalThis.PA_STORE=${JSON.stringify(app.appleId)}</script>`);
if (app.web) html = html.replace('<body>', () => `<body><script>globalThis.PA_WEB=${JSON.stringify(app.web)}</script>`); // where friends play what somebody shares
if (europe) html = html.replace('<body>', () => '<body><script>globalThis.PA_EEA=1</script>');
if (process.env.PA_DEBUG) html = html.replace('<body>', () => '<body><script>globalThis.PA_DEBUG=1</script>'); // shows on the screen what the ads are doing
if (process.env.PA_SEED) html = html.replace('<body>', () => `<body><script>if (!sessionStorage.seeded) { sessionStorage.seeded = 1; for (const [k, v] of Object.entries(${process.env.PA_SEED})) localStorage.setItem(k, JSON.stringify(v)); }</script>`); // starts as somebody who has played before
if (process.env.PA_WHEN) { // PA_WHEN=2027-02-13: the game believes it is that day, to look at a festival before it comes. Only ever in test builds
  const ms = new Date(`${process.env.PA_WHEN}T12:00`) - Date.now(); if (!trial || !Number.isFinite(ms)) throw new Error('PA_WHEN needs PA_TESTADS=1 and a day like 2027-02-13');
  html = html.replace('<body>', () => `<body><script>{ const D = Date; globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + ${ms}); } static now() { return D.now() + ${ms}; } }; }</script>`);
}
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
  at(14, function plays() { const b = [...document.querySelectorAll('.home .btn')].find((x) => /^(Continue|Play|New game)/.test(x.textContent)); if (!b) throw new Error('no normal round'); b.click(); setInterval(finger, 1100); });
  at(24, function further() { globalThis.app.g.jump(6); }); // something of the later stages, too
  at(34, function loses() { if (globalThis.app.state === 'choose') tap('.picks button'); globalThis.app.k.add(40); globalThis.app.k.over({ cause: 'The demo ends here', canRevive: true }); });
  at(48, function upgrades() { tap('.over .two .btn'); });
  at(58, function home() { tap('.page .btn.alt'); tap('.back'); });
  at(68, function looks() { tap('.tiles button:nth-child(2)'); });
};
if (process.env.PA_DEMO) html = html.replace('<body>', () => `<body><script>globalThis.PA_DEMO=${+process.env.PA_DEMO || 1};(${demo})()</script>`);
// The bot of ad-bot.sh plays round after round and watches ads. Only ever Unity's test ads: bots on real ads are fraud.
if (process.env.PA_BOT) {
  if (!trial) throw new Error('The bot only plays with test ads: PA_TESTADS=1');
  const { bot } = await import('./ad-bot/page.mjs'), { pilots } = await import('./pilots.mjs');
  html = html.replace('<body>', () => `<body><script>(${bot})(${pilots}, '${id}')</script>`);
}
writeFileSync(`${root}/www/index.html`, lock(html));
cpSync('package.json', `${root}/package.json`);
writeFileSync(`${root}/capacitor.config.json`, JSON.stringify({ appId: bundle, appName: app.label || app.name, webDir: 'www', backgroundColor: app.bg, ios: { contentInset: 'never', scrollEnabled: false } }, null, 1));
execFileSync(process.execPath, ['../../node_modules/.bin/cap', 'add', 'ios'], { cwd: root, stdio: 'inherit' });

// The ad buyers behind LevelPlay. Without them advertisers can't measure, and pay less. The first is Unity's own exchange, the next 76 are
// https://skan.mz.unity3d.com/v3/partner/skadnetworks.plist.json (December 28, 2026), the last 12 come from Google's list. They work with many networks.
const BUYERS = `su67r6k2v3 22mmun2rn5 238da6jt44 294l99pt4k 2fnua5tdw4 2u9pt9hc89 32z4fx6l9h 3qy4746246 3rd42ekr43 3sh42y64q3
  424m5254lk 4468km3ulz 44jx6755aq 488r3q3dtq 4dzt52r2t5 4fzdc2evr5 4pfyvq9l8r 4w7y6s5ca2 578prtvx9j 5a6flpkh64
  5f5u5tfb26 5l3tpt7t6e 5lm9lj6jb7 5tjdwbrq8w 6yxyv74ff7 77y3x8wds4 7ug5zh24hu 8s468mfl3y 97r2b46745 9nlqeag3gk
  9rd848q2bz 9t245vhmpl a2p9lx4jpn a8cz6cu7e5 av6w8kgt66 c6k4g5qg8m cstr6suwn9 e5fvkxwrpn f38h382jlk f73kdq92p3
  f7s53z58qe feyaarzu9v g6gcrrvk4p glqzh8vgby hs6bdukanm k674qkevps k6y4y55b64 kbd757ywx3 klf5c3l5u5 lr83yxwka7
  m8dbw4sv7c mj797d8u6f mlmmfzh3r3 mp6xlyr22a mqn7fxpca7 n9x2a789qt p78axxw29g ppxm28t8ap prcb7njmu6 pwa73g5rt2
  s39g8k73mm t38b2kh725 tl55sbb4fm uw77j35x4d v72qych5uu v79kvwwj4g v9wttpbfk9 vhf287vqwu w9q455wk68 wg4vff78zm
  wzmmz9fp6w x44k69ngh6 xga6mpmplv yclnxrl5pm ydx93a7ass zmvfpc5aq8 zq492l623r ludvb6z3bs cp8zw746q7 v4nxqhlyqp
  gta9lk7p23 vutu7akeur y5ghdn5j9k n38lu8286q 47vhws6wlr kbmxgpxpgc c3frkrj4fj 8c4e2ghe7u 3qcr597p9d`.split(/\s+/);
const [red, green, blue] = [1, 3, 5].map((i) => parseInt(app.bg.slice(i, i + 2), 16)), bright = red * 0.3 + green * 0.59 + blue * 0.11; // the clock has to be readable, whatever the phone's own mode
const edit = (file, change) => { const path = `${root}/ios/App/${file}`, was = readFileSync(path, 'utf8'), now = change(was); if (was === now) throw new Error(`${file}: nothing changed, Capacitor's template is different now`); writeFileSync(path, now); };
// loopsheep:// opens the game: an event card in the App Store needs such an address.
edit('App/Info.plist', (s) => s
  .replace(/\s*<string>UIInterfaceOrientation(Landscape\w+|PortraitUpsideDown)<\/string>/g, '')
  .replace('<string>armv7</string>', '<string>arm64</string>')
  .replace('<key>LSRequiresIPhoneOS</key>', `<key>SKAdNetworkItems</key>
	<array>${BUYERS.map((b) => `<dict><key>SKAdNetworkIdentifier</key><string>${b}.skadnetwork</string></dict>`).join('')}</array>
	<key>CFBundleURLTypes</key>
	<array><dict><key>CFBundleURLName</key><string>${bundle}</string><key>CFBundleURLSchemes</key><array><string>${id}</string></array></dict></array>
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
  .replaceAll('PRODUCT_NAME = "$(TARGET_NAME)";', 'OTHER_LDFLAGS = "$(inherited) -ObjC";\n\t\t\t\tPRODUCT_NAME = "$(TARGET_NAME)";') // LevelPlay finds its ad networks only with this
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
