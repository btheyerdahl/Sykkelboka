import { h, visDato, siden, gjeldendeSesong, sesongNavn } from '../util.js';
import {
  aktiveSykler, sesongStatus, forfalteKomponenter, sisteLogg, handlingNavn, handlelisteLinjer, kategoriNavn,
} from '../data.js';
import { loggSkjema } from '../skjema.js';
import { kommendeTurer, gjenstaar as turGjenstaar, dagerTil } from '../tur.js';
import { turSkjema } from './turer.js';
import { state } from '../data.js';
import { sesongMerke } from './sykler.js';

export function dashboardSide() {
  const sesong = gjeldendeSesong();
  const sykler = aktiveSykler();
  const gjenstaar = sykler.map((s) => ({ s, status: sesongStatus(s.id, sesong) })).filter((x) => x.status !== 'ferdig');
  const forfalt = forfalteKomponenter();
  const lengst = sykler.map((s) => ({ s, sist: sisteLogg(s.id) }))
    .sort((a, b) => (a.sist?.dato || '').localeCompare(b.sist?.dato || '')).slice(0, 5);
  const handle = handlelisteLinjer().length;
  const turer = kommendeTurer([...state.data.turer.values()]);

  return h('section', { class: 'side' },
    h('h1', {}, 'Sykkelboka'),
    h('div', { class: 'knapper' },
      h('button', { class: 'knapp stor', onclick: () => loggSkjema() }, '+ Logg vedlikehold'),
      h('button', { class: 'knapp stor sekundaer', onclick: () => turSkjema() }, '+ Ny tur')),

    turer.length ? h('div', { class: 'blokk' },
      h('h2', {}, 'Kommende tur'),
      h('ul', { class: 'lenkeliste' }, turer.map((t) => {
        const rest = turGjenstaar(t);
        return h('li', {}, h('a', { href: `#/tur/${t.id}` },
          h('span', {}, h('strong', {}, t.navn), ` – tur ${dagerTil(t)}`),
          rest ? h('span', { class: 'merke varsel' }, `${rest} punkter gjenstår`) : h('span', { class: 'merke ok' }, 'Klar')));
      }))) : null,

    h('div', { class: 'blokk' },
      h('h2', {}, sesongNavn(sesong)),
      !sykler.length ? h('p', { class: 'tom' }, 'Ingen aktive sykler.')
        : gjenstaar.length
          ? h('ul', { class: 'lenkeliste' }, gjenstaar.map(({ s, status }) => h('li', {},
            h('a', { href: `#/sjekkliste/${s.id}` }, h('span', {}, s.navn), sesongMerke(status)))))
          : h('p', { class: 'bekreftelse' }, `✓ Alle sykler er ferdige med ${sesong.periode === 'vår' ? 'vårsjekken' : 'høstsjekken'}.`)),

    forfalt.length ? h('div', { class: 'blokk' },
      h('h2', {}, 'Forfalte intervaller'),
      h('ul', { class: 'lenkeliste' }, forfalt.map(({ sykkel, komponent, forfall }) => h('li', {},
        h('a', { href: `#/sykkel/${sykkel.id}/deler` },
          h('span', {}, h('strong', {}, kategoriNavn(komponent.kategori)), ` – ${sykkel.navn}`),
          h('span', { class: 'merke fare' }, `Forfalt ${visDato(forfall)}`)))))) : null,

    h('div', { class: 'blokk' },
      h('a', { class: 'handlelenke', href: '#/handleliste' },
        h('span', {}, 'Handleliste'),
        h('span', { class: handle ? 'merke varsel' : 'merke noytral' }, handle === 1 ? '1 linje' : `${handle} linjer`))),

    sykler.length ? h('div', { class: 'blokk' },
      h('h2', {}, 'Lengst siden'),
      h('ul', { class: 'lenkeliste' }, lengst.map(({ s, sist }) => h('li', {},
        h('a', { href: `#/sykkel/${s.id}/logg` },
          h('span', {}, s.navn),
          h('span', { class: 'liten' }, sist ? `${handlingNavn(sist.handling)}, ${siden(sist.dato)}` : 'aldri')))))) : null);
}
