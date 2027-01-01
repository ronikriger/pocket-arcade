// Loop the Sheep on a website for games: CrazyGames. The same game as in the app, with the site's ads and its storage instead of the iPhone's.
// Their rules (docs/portals.md): ads only through their kit, never a break ad and an offer on the same result, no offer after every loss, silence while an ad runs, no links that lead away.
// scripts/portals.mjs builds two of them: for the test weeks, in which the site shows no ads and a second chance is free, and for the time after that.
import { hush, mount } from './kit.js';
import { join, restore, within } from './native.js';

const INDEX = 'pocket.keys'; // the site's storage can't say what is in it
export const OURS = /^(loopsheep\..*|ads|asked|boards|muted)$/; // everything the engine keeps
const minutes = (n) => n * 60000;

// `sdk` is CrazyGames.SDK, or nothing when it didn't come: then everything works but the ads and the account.
export function bridge(sdk, { ads = true, shelf = globalThis.localStorage, now = Date.now, patience = 90000 } = {}) {
  let blocked = !sdk || !ads, missed = -Infinity, known = new Set(), store = sdk?.data, silent = false, running = false, playing = false;
  const tell = (what) => { try { sdk?.game?.[what]?.()?.catch?.(() => {}); } catch { /* only for their numbers */ } };
  const quiet = () => hush(running || silent);
  try { // the site's own sound switch
    silent = !!sdk?.game?.settings?.muteAudio; if (silent) quiet();
    sdk?.game?.addSettingsChangeListener?.((s) => { silent = !!s?.muteAudio; quiet(); });
  } catch { /* an older kit */ }

  const site = {
    free: !ads, took: 0,
    // One kind of ad per result, and taking turns, so that no offer comes after every loss.
    offers(what, round, due) {
      if (!ads) return what === 'again' && round % 2 === 0;
      if (blocked || sdk.ad.offers === false || now() - missed < minutes(3) || due) return false;
      return what === (round % 2 ? 'double' : 'again');
    },
    // 'seen' to the end, or 'failed'. Their kit calls back exactly once, but if it never does, nobody may be stuck.
    show(kind, up) {
      if (blocked) return Promise.resolve('failed');
      return new Promise((done) => {
        let from = 0, over = false, timer;
        const end = (how) => { if (over) return; over = true; clearTimeout(timer); running = false; quiet(); site.took = from ? Math.min(120, Math.round((now() - from) / 1000)) : 0; done(how); };
        timer = setTimeout(() => end('failed'), patience); // until it starts
        try {
          sdk.ad.requestAd(kind, {
            adStarted() { if (over) return; clearTimeout(timer); timer = setTimeout(() => end('failed'), 4 * patience); from = now(); running = true; quiet(); up?.(); },
            adFinished: () => end('seen'),
            adError(e) { missed = now(); if (['adsDisabled', 'adblock'].includes(e?.code)) blocked = true; end('failed'); },
          });
        } catch { missed = now(); end('failed'); }
      });
    },
    midgame: async (up) => (await site.show('midgame', up)) === 'seen',
    rewarded: async (up) => ((await site.show('rewarded', up)) === 'seen' ? 'earned' : 'failed'),
    playing(on) { if (on !== playing) tell((playing = on) ? 'gameplayStart' : 'gameplayStop'); }, // no stop before the first start
    loading: (on) => tell(on ? 'loadingStart' : 'loadingStop'),
    keep(key, value) {
      try {
        store?.setItem(key, JSON.stringify(value));
        if (!known.has(key)) { known.add(key); store?.setItem(INDEX, JSON.stringify([...known])); }
      } catch { store = null; } // switched off for this game: the browser keeps it
    },
    // Whoever is signed in there goes on with what they have, also on another computer. Then what an earlier visitor left here must not get mixed in.
    async restore() {
      try {
        const list = JSON.parse(store?.getItem(INDEX) ?? 'null'); if (!Array.isArray(list)) return;
        const saved = list.map((key) => [String(key), store.getItem(String(key))]).filter(([, v]) => typeof v === 'string');
        for (let i = shelf.length - 1; i >= 0; i--) { const key = shelf.key(i); if (OURS.test(key)) shelf.removeItem(key); }
        for (const [key, v] of saved) { shelf.setItem(key, v); known.add(key); }
      } catch { /* then with what this browser has */ }
    },
  };
  return site;
}

export async function open(game, { ads }) {
  let sdk = globalThis.CrazyGames?.SDK;
  try { await within(6000, sdk.init(), 'site'); } catch { sdk = null; } // blocked, offline, or opened from a folder
  const site = bridge(sdk, { ads });
  join(site); site.loading(true);
  await restore();
  const app = mount(game, { site: { privacy: ['Your scores and settings stay in this browser, or in your CrazyGames account if you are signed in. We collect nothing ourselves.', 'This page and its ads come from CrazyGames, whose privacy policy applies here.'] } });
  site.loading(false);
  addEventListener('keydown', (e) => { if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault(); }, { passive: false }); // the page around it must not scroll
  return app;
}
