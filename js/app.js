// Ramme for appen: innlogging, navigasjon og oppdatering av skjermen.
import { auth, onAuthStateChanged, signOut } from './firebase.js';
import { h, modalApen, lukkAlleModaler } from './util.js';
import { state, vedEndring, startLytting, stoppLytting, alleLastet, handlelisteLinjer } from './data.js';
import { innloggingSide } from './sider/innlogging.js';
import { dashboardSide } from './sider/dashboard.js';
import { syklerSide } from './sider/sykler.js';
import { sykkelSide } from './sider/sykkel.js';
import { nySykkelSide } from './sider/ny-sykkel.js';
import { loggSide } from './sider/logg.js';
import { handlelisteSide } from './sider/handleliste.js';
import { sjekklisteSide } from './sider/sjekkliste.js';
import { dataSide } from './sider/data.js';
import { adminSeedSide } from './sider/admin-seed.js';
import { turerSide, turSide } from './sider/turer.js';
import { dekkoversiktSide } from './sider/dekkoversikt.js';

const ruter = [
  [/^$/, dashboardSide],
  [/^sykler$/, syklerSide],
  [/^ny-sykkel$/, nySykkelSide],
  [/^sykkel\/([^/]+)(?:\/([a-z]+))?$/, sykkelSide],
  [/^sjekkliste\/([^/]+)$/, sjekklisteSide],
  [/^logg$/, loggSide],
  [/^handleliste$/, handlelisteSide],
  [/^data$/, dataSide],
  [/^admin-seed$/, adminSeedSide],
  [/^turer$/, turerSide],
  [/^tur\/([^/]+)$/, turSide],
  [/^dekkoversikt$/, dekkoversiktSide],
];

const meny = [
  ['', 'Hjem', '⌂'],
  ['sykler', 'Sykler', '🚲'],
  ['handleliste', 'Handle', '☰'],
  ['logg', 'Logg', '✎'],
  ['data', 'Mer', '⋯'],
];

const rot = document.getElementById('app');
let innlogget = false;
let venterPaaRender = false;

export const sti = () => decodeURIComponent(location.hash.replace(/^#\/?/, '').split('?')[0]);

function render() {
  if (!innlogget) return;
  // Ikke tegn siden på nytt mens du skriver i et felt på siden.
  const aktiv = document.activeElement;
  if (aktiv && rot.contains(aktiv) && /INPUT|TEXTAREA|SELECT/.test(aktiv.tagName) && aktiv.type !== 'checkbox') {
    venterPaaRender = true; return;
  }
  venterPaaRender = false;
  const s = sti();
  let innhold;
  if (state.feil?.code === 'permission-denied') {
    innhold = h('section', { class: 'side' }, h('h1', {}, 'Ingen tilgang'),
      h('p', {}, 'Denne brukeren har ikke tilgang til Sykkelboka. Bruker-ID-en må legges inn i security rules.'),
      h('p', { class: 'liten' }, `Bruker-ID: ${auth.currentUser?.uid}`),
      h('button', { class: 'knapp', onclick: () => signOut(auth) }, 'Logg ut'));
  } else if (!alleLastet()) {
    innhold = h('section', { class: 'side' }, h('p', { class: 'laster' }, 'Laster …'));
  } else {
    innhold = h('section', { class: 'side' }, h('h1', {}, 'Fant ikke siden'), h('a', { href: '#/' }, 'Til forsiden'));
    for (const [re, side] of ruter) {
      const m = re.exec(s);
      if (m) { innhold = side(...m.slice(1)); break; }
    }
    gjengitt = s;
  }
  const antall = alleLastet() ? handlelisteLinjer().length : 0;
  const scroll = window.scrollY;
  rot.replaceChildren(
    h('main', { id: 'innhold' }, innhold),
    h('nav', { class: 'bunnmeny' }, meny.map(([m, navn, ikon]) => {
      const aktivFane = m === '' ? s === '' : s === m || (m === 'sykler' && /^(sykkel|ny-sykkel|sjekkliste|dekkoversikt)/.test(s)) || (m === 'data' && /^(turer|tur\/|admin-seed)/.test(s));
      return h('a', { href: `#/${m}`, class: aktivFane ? 'aktiv' : '' },
        h('span', { class: 'ikon', 'aria-hidden': 'true' }, ikon), navn,
        m === 'handleliste' && antall ? h('span', { class: 'merke-tall' }, antall) : null);
    })),
  );
  window.scrollTo(0, scroll);
}

// Tegn på nytt når data endres. Import-sidene tegnes ikke på nytt (da forsvinner forhåndsvisningen).
const ikkeAutoOppdater = /^(ny-sykkel|admin-seed)$/;
let gjengitt = '';
vedEndring(() => {
  if (ikkeAutoOppdater.test(sti()) && gjengitt === sti()) return;
  render();
});
document.addEventListener('focusout', () => setTimeout(() => { if (venterPaaRender) render(); }, 0));
document.addEventListener('modal-lukket', () => { if (!modalApen()) render(); });
window.addEventListener('hashchange', () => {
  gjengitt = '';
  lukkAlleModaler();
  render();
  window.scrollTo(0, 0);
});
export const tegnPaaNytt = render;

onAuthStateChanged(auth, (bruker) => {
  if (bruker) {
    innlogget = true;
    startLytting();
    render();
  } else {
    innlogget = false;
    stoppLytting();
    lukkAlleModaler();
    rot.replaceChildren(innloggingSide());
  }
});

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
