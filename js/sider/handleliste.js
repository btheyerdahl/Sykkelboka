import { h, kopier, kopierbar, visDato, iDag, tekstAv } from '../util.js';
import {
  handlelisteLinjer, sykkel as hentSykkel, kategoriNavn, bremseInfo, oppdater, dekkFlagg, dekkTittel, alleSykler, ventilTekst,
} from '../data.js';
import { loggSkjema, bremseBoks } from '../skjema.js';
import { tubelessPafyll } from './sykkel.js';

const visBremse = (l) => l.type === 'komponent' && /^bremseklosser|^bremsevaeske/.test(l.obj.kategori);

// Tekstene for én linje: tittel og detaljer.
function beskriv(l) {
  const o = l.obj;
  if (l.type === 'komponent') {
    return { tittel: kategoriNavn(o.kategori), navn: tekstAv(o.merke, o.modell), delenummer: o.delenummer, standard: o.storrelse };
  }
  const pos = o.posisjon === 'par' ? 'par' : o.posisjon;
  if (l.element === 'slange') {
    return { tittel: `Slange (${pos})`, navn: tekstAv(o.slange?.type, 'slange'), standard: tekstAv(o.slange?.dimensjon || o.dimensjon, ventilTekst(o)) };
  }
  if (l.element === 'vaeske') {
    return { tittel: 'Tubeless-væske', navn: o.tubeless?.vaeske || '', standard: '' };
  }
  return { tittel: `Dekk (${pos}, ${o.sesong || ''})`, navn: tekstAv(o.merke, o.modell), standard: [o.dimensjon, o.dekktype, ventilTekst(o)].filter(Boolean).join(' · ') };
}

function settStatus(l, status) {
  const flagg = { ...l.flagg, status };
  if (l.type === 'komponent') oppdater('komponenter', l.obj.id, { borByttes: flagg });
  else oppdater('dekk', l.obj.id, dekkFlagg(l.obj, l.element, flagg));
}
function fjern(l) {
  if (l.type === 'komponent') oppdater('komponenter', l.obj.id, { borByttes: null });
  else oppdater('dekk', l.obj.id, dekkFlagg(l.obj, l.element, null));
}
function montert(l) {
  if (l.type === 'dekk' && l.element === 'vaeske') return tubelessPafyll(l.obj);
  loggSkjema({ sykkelId: l.sykkelId, objektType: l.type, objektId: l.obj.id, handling: 'bytte', element: l.element });
}

function gruppert() {
  const linjer = handlelisteLinjer();
  return alleSykler().map((s) => ({ s, linjer: linjer.filter((l) => l.sykkelId === s.id) })).filter((g) => g.linjer.length);
}

function somTekst() {
  const ut = [`Handleliste – Sykkelboka (${visDato(iDag())})`];
  for (const { s, linjer } of gruppert()) {
    ut.push('', `${s.navn}${tekstAv(s.merke, s.modell) ? ` (${tekstAv(s.merke, s.modell, s.aarsmodell)})` : ''}`);
    for (const l of linjer) {
      const b = beskriv(l);
      const deler = [b.navn, b.delenummer && `delenr. ${b.delenummer}`, b.standard].filter(Boolean);
      if (visBremse(l)) {
        const bi = bremseInfo(s);
        deler.push(`bremser: ${[bi.type, bi.vaeske].filter(Boolean).join(', ')}`);
      }
      if (l.flagg.kommentar) deler.push(`(${l.flagg.kommentar})`);
      ut.push(`- ${b.tittel}: ${deler.join(' · ')}${l.flagg.status === 'bestilt' ? ' [bestilt]' : ''}`);
    }
  }
  return ut.join('\n');
}

export function handlelisteSide() {
  const grupper = gruppert();
  return h('section', { class: 'side' },
    h('div', { class: 'tittelrad' }, h('h1', {}, 'Handleliste'),
      grupper.length ? h('button', { class: 'knapp liten-knapp', onclick: () => kopier(somTekst()) }, 'Kopier som tekst') : null),
    grupper.length ? null : h('p', { class: 'tom' }, 'Handlelisten er tom. Marker deler som «bør byttes» for å legge dem her.'),
    grupper.map(({ s, linjer }) => h('div', { class: 'gruppe-sykkel' },
      h('h2', { class: 'seksjon' }, h('a', { href: `#/sykkel/${s.id}` }, s.navn)),
      h('div', { class: 'kortliste' }, linjer.map((l) => {
        const b = beskriv(l);
        return h('article', { class: `kort handlelinje${l.flagg.status === 'bestilt' ? ' bestilt' : ' flagget'}` },
          h('div', { class: 'kort-topp' }, h('h3', {}, b.tittel),
            h('span', { class: `merke ${l.flagg.status === 'bestilt' ? 'noytral' : 'varsel'}` }, l.flagg.status === 'bestilt' ? 'Bestilt' : 'Bør byttes')),
          b.navn ? h('p', { class: 'spek' }, b.navn) : null,
          b.standard ? h('p', {}, b.standard) : null,
          b.delenummer ? kopierbar(b.delenummer, 'Delenr.') : null,
          visBremse(l) ? bremseBoks(s) : null,
          l.flagg.kommentar ? h('p', { class: 'kommentar' }, `«${l.flagg.kommentar}»`) : null,
          h('div', { class: 'knapper' },
            l.flagg.status !== 'bestilt'
              ? h('button', { class: 'knapp liten-knapp sekundaer', onclick: () => settStatus(l, 'bestilt') }, 'Bestilt')
              : h('button', { class: 'knapp liten-knapp sekundaer', onclick: () => settStatus(l, 'bør byttes') }, 'Angre bestilt'),
            h('button', { class: 'knapp liten-knapp', onclick: () => montert(l) }, 'Montert')),
          h('div', { class: 'tekstknapper' }, h('button', { onclick: () => fjern(l) }, 'Fjern fra listen')));
      })))));
}

export { dekkTittel, hentSykkel };
