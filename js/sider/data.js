import { auth, signOut } from '../firebase.js';
import { h, lastNed, iDag, bekreft } from '../util.js';
import { eksportJson } from '../import.js';
import { synkronisert, brukerNavn, state } from '../data.js';

export function dataSide() {
  const u = auth.currentUser;
  const antall = (s) => state.data[s].size;
  return h('section', { class: 'side' },
    h('h1', {}, 'Mer'),
    h('div', { class: 'blokk' },
      h('a', { class: 'handlelenke', href: '#/turer' }, h('span', {}, 'Turer og pakkelister'), h('span', { class: 'liten' }, '›')),
      h('a', { class: 'handlelenke', href: '#/dekkoversikt' }, h('span', {}, 'Dekk og ventiler'), h('span', { class: 'liten' }, '›'))),
    h('div', { class: 'blokk' },
      h('h2', {}, 'Sikkerhetskopi'),
      h('p', {}, 'Laster ned alle data som én JSON-fil. Lagre den et trygt sted, f.eks. i Filer eller iCloud.'),
      h('button', { class: 'knapp bred', onclick: () => lastNed(`sykkelboka-${iDag()}.json`, eksportJson()) }, 'Eksporter alle data'),
      h('p', { class: 'liten' }, `${antall('sykler')} sykler · ${antall('komponenter')} deler · ${antall('dekk')} dekksett · ${antall('logg')} loggføringer`)),
    h('div', { class: 'blokk' },
      h('h2', {}, 'Ny sykkel'),
      h('a', { class: 'knapp sekundaer bred', href: '#/ny-sykkel' }, 'Ny sykkel / importer JSON')),
    h('div', { class: 'blokk' },
      h('h2', {}, 'Konto'),
      h('p', {}, `Innlogget som ${brukerNavn({ uid: u?.uid, epost: u?.email })} (${u?.email || ''})`),
      h('p', { class: 'liten' }, synkronisert() ? '✓ Synkronisert med serveren' : 'Ikke kontakt med serveren nå – endringer lagres på telefonen og sendes senere.'),
      h('button', { class: 'knapp sekundaer bred', onclick: async () => {
        if (await bekreft('Logge ut? Endringer som ikke er sendt til serveren ennå, kan gå tapt.', 'Logg ut')) signOut(auth);
      } }, 'Logg ut')));
}
