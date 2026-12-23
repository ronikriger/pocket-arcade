// Makes the Xcode project of one game in build/<game>/ios: node scripts/ios.mjs halve
// Nothing in build/ is edited by hand or committed. What has to change, changes here. Needs Node 24.
import { lock } from './csp.mjs';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const id = process.argv[2], apps = JSON.parse(readFileSync('apps.json', 'utf8')), app = apps.games[id];
if (!app) throw new Error(`Which game? ${Object.keys(apps.games).join(', ')}`);
const root = `build/${id}`, bundle = `${apps.bundlePrefix}.${id}`;
rmSync(root, { recursive: true, force: true });
mkdirSync(`${root}/www`, { recursive: true });
let html = readFileSync(`dist/${id}/index.html`, 'utf8');
if (app.ads) html = html.replace('<body>', () => `<body><script>globalThis.PA_ADS=${JSON.stringify({ interstitial: app.ads.interstitial, rewarded: app.ads.rewarded, test: false })}</script>`);
if (process.env.PA_DEBUG) html = html.replace('<body>', () => '<body><script>globalThis.PA_DEBUG=1</script>'); // shows on the screen what the ads are doing
writeFileSync(`${root}/www/index.html`, lock(html));
cpSync('package.json', `${root}/package.json`);
writeFileSync(`${root}/capacitor.config.json`, JSON.stringify({ appId: bundle, appName: app.name, webDir: 'www', backgroundColor: app.bg, ios: { contentInset: 'never', scrollEnabled: false } }, null, 1));
execFileSync(process.execPath, ['../../node_modules/.bin/cap', 'add', 'ios'], { cwd: root, stdio: 'inherit' });

const edit = (file, change) => { const path = `${root}/ios/App/${file}`, was = readFileSync(path, 'utf8'), now = change(was); if (was === now) throw new Error(`${file}: nothing changed, Capacitor's template is different now`); writeFileSync(path, now); };
edit('App/Info.plist', (s) => s
  .replace(/\s*<string>UIInterfaceOrientation(Landscape\w+|PortraitUpsideDown)<\/string>/g, '')
  .replace('<string>armv7</string>', '<string>arm64</string>')
  .replace('<key>LSRequiresIPhoneOS</key>', `<key>GADApplicationIdentifier</key>
	<string>${app.ads?.app || 'ca-app-pub-3940256099942544~1458002511'}</string>
	<key>SKAdNetworkItems</key>
	<array><dict><key>SKAdNetworkIdentifier</key><string>cstr6suwn9.skadnetwork</string></dict></array>
	<key>ITSAppUsesNonExemptEncryption</key>
	<false/>
	<key>LSRequiresIPhoneOS</key>`));
edit('App.xcodeproj/project.pbxproj', (s) => s
  .replaceAll('TARGETED_DEVICE_FAMILY = "1,2"', 'TARGETED_DEVICE_FAMILY = 1')
  .replaceAll('MARKETING_VERSION = 1.0;', `MARKETING_VERSION = ${app.version || '1.0'};`)
  .replaceAll('CURRENT_PROJECT_VERSION = 1;', `CURRENT_PROJECT_VERSION = ${app.build || 1};`));
cpSync(`icons/${id}.png`, `${root}/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`);
writeFileSync(`${root}/ios/App/App/App.entitlements`, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>com.apple.developer.game-center</key><true/></dict></plist>
`); // ship.yml signs with these
console.log(`${root}/ios/App/App.xcodeproj is ready (${bundle})`);
