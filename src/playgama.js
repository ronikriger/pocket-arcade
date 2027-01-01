// Loop the Sheep on Playgama (docs/portals.md): the same bridge as for CrazyGames (src/portal.js), only that their kit speaks another language. This file translates.
// Their rules that CrazyGames doesn't have: nothing may be kept in the browser itself, only in their storage, and they say when the game has to pause.
import { mount } from './kit.js';
import { join, within } from './native.js';
import { bridge } from './portal.js';

const SAVE = 'loopsheep'; // everything a player has, as one piece: it is either there or not, never half
// What the engine takes for the browser's storage in this version (scripts/portals.mjs puts it in that place). It forgets with the page; `data` below remembers.
export const shelf = (m = new Map()) => ({ get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } });

export function translate(their, { settle = 400 } = {}) {
  const E = their.EVENT_NAME, { advertisement: ads, platform, storage } = their;
  let have = {}, writing = null, again = false, heard = null;
  const write = () => { // one after another, and always the newest
    if (writing) { again = true; return; }
    writing = Promise.resolve().then(() => { again = false; return storage.set([SAVE], [JSON.stringify(have)]); }).catch(() => {}).then(() => { writing = null; if (again) write(); });
  };
  const tell = (what) => { try { platform.sendMessage(what)?.catch?.(() => {}); } catch { /* only for their numbers */ } };
  const states = { midgame: E.INTERSTITIAL_STATE_CHANGED, rewarded: E.REWARDED_STATE_CHANGED };
  for (const [kind, event] of Object.entries(states)) ads.on(event, (state) => { if (heard?.kind === kind) heard.hear(state); });
  return {
    async load() { const [v] = await storage.get([SAVE]); const o = typeof v === 'string' ? JSON.parse(v) : v; if (o && typeof o === 'object' && !Array.isArray(o)) have = o; },
    data: { getItem: (k) => have[k] ?? null, setItem: (k, v) => { have[k] = v; write(); } },
    game: {
      settings: { muteAudio: platform.isAudioEnabled === false },
      addSettingsChangeListener: (f) => platform.on(E.AUDIO_STATE_CHANGED, (on) => f({ muteAudio: on === false })),
      gameplayStart: () => tell('level_started'), gameplayStop: () => tell('level_paused'), loadingStart() {}, loadingStop: () => tell('game_ready'),
    },
    ad: {
      get offers() { return !!ads.isRewardedSupported; }, // a place without such ads gets no button for them, not even once
      requestAd(kind, calls) {
        if (!(kind === 'rewarded' ? ads.isRewardedSupported : ads.isInterstitialSupported)) return calls.adError({ code: 'adsDisabled' });
        let up = false, earned = false; const end = (good) => { if (heard !== me) return; heard = null; if (good) calls.adFinished(); else calls.adError({ code: 'unfilled' }); };
        const me = heard = { kind, hear(state) {
          if (state === 'opened' && !up) { up = true; calls.adStarted(); }
          if (state === 'rewarded') earned = true;
          if (state === 'failed') end(false);
          if (state === 'closed') { if (kind === 'midgame' || earned) end(up || earned); else setTimeout(() => end(earned), settle); } // the reward may come a moment after the ad is gone, never without it
        } };
        if (kind === 'rewarded') ads.showRewarded('result'); else ads.showInterstitial('result');
      },
    },
  };
}

export async function open(game) {
  let their = globalThis.bridge, sdk = null;
  try { await within(8000, their.initialize(), 'site'); sdk = translate(their); await within(4000, sdk.load(), 'storage'); } catch { /* then without ads, or with an empty meadow */ }
  const site = bridge(sdk, { shelf: globalThis.PA_SHELF });
  join(site); await site.restore();
  const app = mount(game, { site: { privacy: ['Your scores and settings are kept by Playgama, the site you are playing on. We collect nothing ourselves.', 'This page and its ads come from Playgama, whose privacy policy applies here.'] } });
  try { their.platform.on(their.EVENT_NAME.PAUSE_STATE_CHANGED, (on) => { if (on) app.pause(); }); } catch { /* an older kit */ }
  site.loading(false);
  addEventListener('keydown', (e) => { if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault(); }, { passive: false }); // the page around it must not scroll
  return app;
}
