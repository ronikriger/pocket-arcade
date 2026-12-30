// Loop the Sheep in the browser: /sheep/ opens today's run, /sheep/?d=11&s=1240 the run a friend had on day 11, with the score to beat.
// The same game as in the app, without ads, reminders and rankings. Nothing is sent anywhere. scripts/site.mjs builds the page.
import { dayNumber, mount, rng, seedOf, wakeAudio } from './kit.js';

export const PAGE = 'https://pocket-arcade-games.web.app/sheep/', STORE = 'https://apps.apple.com/app/id6851389749';

// What the address says. Only plain numbers get through; anything else means today's run. A friend further east may already be in tomorrow.
export function invited(search, today) {
  const q = new URLSearchParams(search), whole = (name, most) => { const v = q.get(name); return /^[1-9]\d{0,6}$/.test(v || '') && +v <= most ? +v : 0; };
  const day = whole('d', today + 1);
  return { day: day || today, score: day ? whole('s', 999999) : 0 };
}
export const dateOf = (day) => new Date(Date.UTC(2026, 11, 19 + day)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
const n = (x) => x.toLocaleString('en-US');

// What people send: the score, the surprises this run got to, and the link to the very same run.
export function line(game, { score, day, stage = 0 }) {
  if (!day) return `${game.name}\n🐑 ${n(score)}. Can you beat that?\n${PAGE}`;
  const met = game.preview((what) => rng(seedOf(`${game.id} ${day} ${what}`))).filter((x) => x.stage <= stage).map((x) => x.icon);
  return `${game.name}, ${dateOf(day)}\n🐑 ${n(score)}${met.length ? `  ${met.slice(0, 12).join('')}${met.length > 12 ? '…' : ''}` : ''}\nSame run for you. Can you beat it?\n${PAGE}?d=${day}&s=${score}`;
}
// Against the friend's score. Nothing to say in rounds of one's own.
export function verdict(friend, { score, day, seeded }) {
  if (!friend.score || !seeded || day !== friend.day) return '';
  const gap = friend.score - score;
  return gap < 0 ? `You beat your friend’s ${n(friend.score)}!` : gap ? `Your friend has ${n(friend.score)}. ${n(gap + 1)} more to win` : `${n(score)} each. A draw!`;
}

// Where the app can be had. In the EU and in mainland China it isn't in the App Store, and nobody should be sent to a page that isn't there.
const NOT_THERE = /^(Europe\/(Amsterdam|Athens|Berlin|Bratislava|Brussels|Bucharest|Budapest|Busingen|Copenhagen|Dublin|Helsinki|Lisbon|Ljubljana|Luxembourg|Madrid|Malta|Mariehamn|Paris|Prague|Riga|Rome|Sofia|Stockholm|Tallinn|Vienna|Vilnius|Warsaw|Zagreb)|Asia\/(Nicosia|Famagusta|Shanghai|Urumqi|Chongqing|Harbin)|Atlantic\/(Canary|Madeira|Azores)|Africa\/Ceuta)$/;
export const place = ({ agent = '', fingers = 0, zone = '' }) => (NOT_THERE.test(zone) ? 'nowhere' : /iPhone|iPod|iPad/.test(agent) || (/Macintosh/.test(agent) && fingers > 1) ? 'apple' : 'other');

export function open(game) {
  const $ = (id) => document.getElementById(id), here = place({ agent: navigator.userAgent, fingers: navigator.maxTouchPoints, zone: Intl.DateTimeFormat().resolvedOptions().timeZone });
  let friend = invited(location.search, dayNumber()), landing = true;
  const el = (tag, cls, words) => Object.assign(document.createElement(tag), { className: cls, textContent: words });
  const app = mount(game, {
    onExit: () => (history.state?.playing ? history.back() : front()),
    web: {
      store: here === 'apple' ? STORE : '',
      hole: () => { const h = $('hole'); return h.offsetHeight ? { y: h.offsetTop, h: h.offsetHeight } : null; }, // where the page leaves room for the sheep
      privacy: ['Your scores, goals and settings stay in this browser. There is no account, there are no ads, and we collect nothing.', 'The page comes from Google’s Firebase Hosting. Like every web host, it sees your IP address.'],
      line: (what) => line(game, what),
      verdict: (what) => verdict(friend, what),
      ending(p, { score, seeded, day, left, again, button, send }) {
        const won = seeded && friend.score && day === friend.day && score > friend.score;
        const more = button(!seeded ? 'Again' : !left ? 'Play a new round' : left < 9 ? `Again (${left} left today)` : 'Again', again, !!won), share = button(won ? 'Send it back' : 'Challenge a friend', send, !won);
        p.append(...(won ? [share, more] : [more, share]));
        if (here === 'apple') { const get = el('a', 'btn alt', 'Get the free iPhone app'); get.href = STORE; p.append(get); }
        else p.append(el('p', 'web', here === 'other' ? 'Also a free app for iPhone. Here in the browser it stays free, too.' : 'Free to play here, every day a new run.'));
      },
    },
  });

  // The page in front of the game: who sent you, one big button, and below it what this is.
  function front() {
    landing = true;
    document.body.classList.add('front'); $('front').hidden = false; $('front').scrollTop = 0; words(); app.home();
  }
  function words() {
    const today = dayNumber(), old = friend.day !== today, { score, left } = app.today();
    $('hello').textContent = friend.score ? `A friend got ${n(friend.score)} ${old ? `in the run of ${dateOf(friend.day)}` : 'in this run'}. Can you beat it?` : old ? `This is the run of ${dateOf(friend.day)}.` : left ? 'Everybody gets the same sheep today. How many can you catch?' : `Your best today: ${n(score)}. The next run comes tomorrow.`;
    $('go').textContent = old || left ? 'Play' : 'Play a new round';
    $('small').textContent = !old && left && left < 3 ? `Your best today: ${n(score)}. ${left === 1 ? 'One try' : 'Two tries'} left.` : 'Free. No sign-up, no ads.';
  }
  $('go').addEventListener('click', () => {
    wakeAudio(); landing = false;
    document.body.classList.remove('front'); $('front').hidden = true;
    if (!history.state?.playing) history.pushState({ playing: true }, '');
    app.play('daily', null, false, friend.day);
  });
  // The way back of an Android phone is a swipe from the edge, and that happens while drawing. So it only stops the time, the next one ends the round, and then it leads out.
  addEventListener('popstate', () => {
    if (landing) return;
    if (app.state === 'home' || app.state === 'over') return front();
    history.pushState({ playing: true }, '');
    if (app.state === 'play') app.pause(); else if (app.state === 'paused') app.leave();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden || !landing) return; if (!location.search) friend = invited('', dayNumber()); words(); }); // the next morning
  if (history.state?.playing) history.replaceState(null, ''); // loaded again in the middle of a game
  front();
  return app;
}
