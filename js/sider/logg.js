import { h, visDato, visTall } from '../util.js';
import { handlinger } from '../../konfig/innstillinger.js';
import { katalog } from '../../konfig/komponentkatalog.js';
import {
  logg, alleSykler, sykkel as hentSykkel, handlingNavn, brukerNavn, objektNavn, oppfrisk,
} from '../data.js';
import { loggSkjema, redigerLogg } from '../skjema.js';

const filter = { sykkelId: '', kategori: '', handling: '', utfortAv: '' };

export function loggListe(liste, { visSykkel = true } = {}) {
  if (!liste.length) return h('p', { class: 'tom' }, 'Ingen loggføringer.');
  return h('ul', { class: 'loggliste' }, liste.map((l) => {
    const s = hentSykkel(l.sykkelId);
    const forrige = l.forrige && [l.forrige.merke, l.forrige.modell, l.forrige.delenummer, l.forrige.storrelse].filter(Boolean).join(' ');
    return h('li', { onclick: () => redigerLogg(l), tabindex: 0 },
      h('div', { class: 'logg-topp' },
        h('span', { class: 'dato' }, visDato(l.dato)),
        h('span', { class: `merke ${l.handling === 'sesongsjekk' ? 'ok' : 'noytral'}` }, handlingNavn(l.handling)),
        l.utfortAv === 'verksted' ? h('span', { class: 'merke noytral' }, 'Verksted') : null),
      h('div', { class: 'logg-tittel' },
        visSykkel ? h('strong', {}, s?.navn || 'Ukjent sykkel') : null,
        visSykkel && l.objekt ? ' – ' : '',
        l.objekt ? objektNavn(l) : (visSykkel ? '' : 'Hele sykkelen'),
        l.sesong ? ` (${l.sesong.periode} ${l.sesong.aar})` : ''),
      l.kjedemaling !== null && l.kjedemaling !== undefined ? h('div', {}, `Måling: ${visTall(l.kjedemaling)} %`) : null,
      l.tekst ? h('div', { class: 'logg-tekst' }, l.tekst) : null,
      forrige ? h('div', { class: 'liten' }, `Forrige: ${forrige}${l.forrige.montert ? ` (montert ${visDato(l.forrige.montert)})` : ''}`) : null,
      h('div', { class: 'liten' }, `Registrert av ${brukerNavn(l.registrertAv) || 'ukjent'}`));
  }));
}

export function loggSide() {
  const velg = (navn, valg, tom) => h('select', { onchange: (e) => { filter[navn] = e.target.value; oppfrisk(); e.target.blur(); } },
    h('option', { value: '' }, tom), valg.map(([id, t]) => h('option', { value: id, selected: filter[navn] === id }, t)));
  const liste = logg().filter((l) => (!filter.sykkelId || l.sykkelId === filter.sykkelId)
    && (!filter.handling || l.handling === filter.handling)
    && (!filter.utfortAv || (l.utfortAv || 'selv') === filter.utfortAv)
    && (!filter.kategori || (filter.kategori === '-' ? !l.objekt : l.objekt?.kategori === filter.kategori)));
  return h('section', { class: 'side' },
    h('div', { class: 'tittelrad' }, h('h1', {}, 'Logg'),
      h('button', { class: 'knapp liten-knapp', onclick: () => loggSkjema() }, '+ Logg')),
    h('div', { class: 'filtre' },
      velg('sykkelId', alleSykler().map((s) => [s.id, s.navn]), 'Alle sykler'),
      velg('kategori', [['-', 'Hele sykkelen'], ['dekk', 'Dekk'], ['ekstrautstyr', 'Ekstrautstyr'], ...katalog.map((k) => [k.id, k.navn])], 'Alle kategorier'),
      velg('handling', handlinger.map((x) => [x.id, x.navn]), 'Alle handlinger'),
      velg('utfortAv', [['selv', 'Selv'], ['verksted', 'Verksted']], 'Selv og verksted')),
    h('p', { class: 'liten' }, `${liste.length} loggføringer. Trykk på en for å endre eller slette.`),
    loggListe(liste));
}
