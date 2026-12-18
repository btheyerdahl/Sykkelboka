import { h, visDato, siden, gjeldendeSesong, sesongNavn } from '../util.js';
import { sykkeltyper } from '../../konfig/innstillinger.js';
import {
  alleSykler, monterteDekk, sisteLogg, handlingNavn, sesongStatus, oppfrisk, dekkKort,
} from '../data.js';

const filter = { eier: '', type: '', arkiverte: false };
export const typeNavn = (id) => sykkeltyper.find((t) => t.id === id)?.navn || id || '';

export function sesongMerke(status) {
  if (status === 'ferdig') return h('span', { class: 'merke ok' }, 'Ferdig');
  if (status === 'påbegynt') return h('span', { class: 'merke' }, 'Påbegynt');
  return h('span', { class: 'merke noytral' }, 'Ikke tatt');
}

export function syklerSide() {
  const sesong = gjeldendeSesong();
  const alle = alleSykler();
  const eiere = [...new Set(alle.map((s) => s.eier).filter(Boolean))].sort();
  const sykler = alle.filter((s) => (filter.arkiverte || s.status !== 'arkivert')
    && (!filter.eier || s.eier === filter.eier) && (!filter.type || s.type === filter.type));

  const velg = (navn, valg, tom) => h('select', { onchange: (e) => { filter[navn] = e.target.value; oppfrisk(); e.target.blur(); } },
    h('option', { value: '' }, tom), valg.map(([id, t]) => h('option', { value: id, selected: filter[navn] === id }, t)));

  return h('section', { class: 'side' },
    h('div', { class: 'tittelrad' }, h('h1', {}, 'Sykler'), h('a', { class: 'knapp liten-knapp', href: '#/ny-sykkel' }, '+ Ny sykkel')),
    h('a', { class: 'handlelenke', href: '#/dekkoversikt' }, h('span', {}, 'Dekk og ventiler – oversikt'), h('span', { class: 'liten' }, '›')),
    h('div', { class: 'filtre' },
      velg('eier', eiere.map((e) => [e, e]), 'Alle eiere'),
      velg('type', sykkeltyper.map((t) => [t.id, t.navn]), 'Alle typer'),
      h('label', { class: 'avkrysning' }, h('input', { type: 'checkbox', checked: filter.arkiverte,
        onchange: (e) => { filter.arkiverte = e.target.checked; oppfrisk(); } }), 'Vis arkiverte')),
    sykler.length ? null : h('p', { class: 'tom' }, alle.length ? 'Ingen sykler passer filteret.' : 'Ingen sykler ennå. Trykk «+ Ny sykkel».'),
    h('div', { class: 'kortliste' }, sykler.map((s) => {
      const dekk = monterteDekk(s.id);
      const sist = sisteLogg(s.id);
      return h('a', { class: `kort sykkelkort${s.status === 'arkivert' ? ' arkivert' : ''}`, href: `#/sykkel/${s.id}` },
        h('div', { class: 'kort-topp' },
          h('h2', {}, s.navn),
          s.status === 'arkivert' ? h('span', { class: 'merke noytral' }, 'Arkivert') : null),
        h('p', { class: 'undertekst' }, [s.eier, typeNavn(s.type), [s.merke, s.modell].filter(Boolean).join(' ')].filter(Boolean).join(' · ')),
        h('div', { class: 'dekklinje' }, dekk.length
          ? dekk.map((d) => h('div', {}, h('strong', {}, d.posisjon === 'par' ? 'Dekk: ' : `Dekk ${d.posisjon}: `), dekkKort(d), d.sesong ? ` (${d.sesong})` : ''))
          : h('span', { class: 'liten' }, 'Ingen dekk registrert som montert')),
        h('p', { class: 'liten' }, sist
          ? `Sist: ${handlingNavn(sist.handling)} ${visDato(sist.dato)} (${siden(sist.dato)})`
          : 'Ingen loggføringer ennå'),
        s.status === 'arkivert' ? null : h('p', { class: 'liten' }, `${sesongNavn(sesong)}: `, sesongMerke(sesongStatus(s.id, sesong))));
    })));
}
