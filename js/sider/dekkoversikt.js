// Oversikt over dekk, slanger og ventiler på tvers av alle aktive sykler. Bare visning.
import { h } from '../util.js';
import { ventiltyper } from '../../konfig/innstillinger.js';
import {
  aktiveSykler, monterteDekk, dekkTittel, dekkVentil, ventilNavn, oppfrisk,
} from '../data.js';

let sortering = 'ventil';

function rader() {
  const ut = [];
  for (const s of aktiveSykler()) {
    const dekk = monterteDekk(s.id);
    if (!dekk.length) ut.push({ s, d: null, ventil: '', lengde: '', dimensjon: '' });
    for (const d of dekk) {
      const v = dekkVentil(d);
      ut.push({ s, d, ventil: v.type, lengde: v.lengde, dimensjon: d.dimensjon || '' });
    }
  }
  return ut;
}

export function dekkoversiktSide() {
  const alle = rader();
  // Oppsummering: antall sykler per ventiltype (en sykkel med to ulike ventiler telles under begge).
  const perVentil = new Map();
  for (const r of alle) {
    const nokkel = r.ventil || '';
    if (!perVentil.has(nokkel)) perVentil.set(nokkel, new Set());
    perVentil.get(nokkel).add(r.s.id);
  }
  const rekkefolge = [...ventiltyper.map((v) => v.id), ...[...perVentil.keys()].filter((k) => k && !ventiltyper.some((v) => v.id === k)), ''];
  const oppsummering = rekkefolge.filter((k) => perVentil.has(k))
    .map((k) => `${k ? ventilNavn(k) : 'Ukjent/ikke registrert'}: ${perVentil.get(k).size} ${perVentil.get(k).size === 1 ? 'sykkel' : 'sykler'}`);

  const nokkelFor = (r) => (sortering === 'ventil' ? (r.ventil ? ventilNavn(r.ventil) : 'Ventil ikke registrert')
    : sortering === 'dimensjon' ? (r.dimensjon || 'Dimensjon ikke registrert') : (r.s.eier || 'Uten eier'));
  const sortert = [...alle].sort((a, b) => nokkelFor(a).localeCompare(nokkelFor(b), 'nb')
    || (a.s.navn || '').localeCompare(b.s.navn || '', 'nb'));
  const grupper = [];
  for (const r of sortert) {
    const n = nokkelFor(r);
    if (!grupper.length || grupper[grupper.length - 1].navn !== n) grupper.push({ navn: n, rader: [] });
    grupper[grupper.length - 1].rader.push(r);
  }

  return h('section', { class: 'side' },
    h('a', { class: 'tilbake', href: '#/sykler' }, '‹ Sykler'),
    h('h1', {}, 'Dekk og ventiler'),
    h('p', { class: 'oppsummering' }, oppsummering.join(' · ') || 'Ingen aktive sykler.'),
    h('label', { class: 'felt' }, h('span', { class: 'etikett' }, 'Grupper etter'),
      h('select', { onchange: (e) => { sortering = e.target.value; oppfrisk(); e.target.blur(); } },
        [['ventil', 'Ventiltype'], ['dimensjon', 'Dimensjon'], ['eier', 'Eier']]
          .map(([id, t]) => h('option', { value: id, selected: sortering === id }, t)))),
    grupper.map((g) => h('div', {},
      h('h2', { class: 'seksjon' }, `${g.navn} (${g.rader.length})`),
      h('div', { class: 'tabell-ramme' }, h('table', { class: 'tabell' },
        h('thead', {}, h('tr', {}, ['Sykkel', 'Dekk', 'Oppsett', 'Ventil', 'Slange'].map((t) => h('th', {}, t)))),
        h('tbody', {}, g.rader.map((r) => h('tr', {},
          h('td', {}, h('a', { href: `#/sykkel/${r.s.id}/dekk` }, r.s.navn), r.s.eier ? h('div', { class: 'liten' }, r.s.eier) : null),
          h('td', {}, r.d ? [h('div', {}, r.d.dimensjon || '–'), h('div', { class: 'liten' }, [dekkTittel(r.d), r.d.sesong, r.d.posisjon !== 'par' ? r.d.posisjon : ''].filter(Boolean).join(' · '))] : h('span', { class: 'liten' }, 'Ingen montert')),
          h('td', {}, r.d ? (r.d.oppsett === 'tubeless' ? 'Tubeless' : 'Slange') : ''),
          h('td', {}, r.d ? [h('div', {}, ventilNavn(r.ventil) || '–'), r.lengde ? h('div', { class: 'liten' }, r.lengde) : null] : ''),
          h('td', {}, r.d?.oppsett === 'slange' ? (r.d.slange?.dimensjon || '–') : '')))))))),
    h('p', { class: 'hjelp' }, 'Bare visning. Endringer gjøres under Dekk på hver sykkel.'));
}
