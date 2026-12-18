import { h, melding } from '../util.js';
import {
  lesSykkelJson, normaliserSykkel, skrivSykkel, oppdateringsplan, skrivOppdatering,
} from '../import.js';
import { sykkel as hentSykkel, kategoriNavn } from '../data.js';
import { sykkelSkjema } from '../skjema.js';
import { typeNavn } from './sykler.js';

// Felt for å lime inn eller laste opp JSON. vedTekst(tekst) kalles når innholdet endres.
export function jsonInndata(vedTekst) {
  const omrade = h('textarea', { rows: 8, class: 'mono', placeholder: '{ "navn": "…", "type": "sti", … }', spellcheck: 'false',
    oninput: () => vedTekst(omrade.value) });
  const fil = h('input', { type: 'file', accept: '.json,application/json,text/plain', onchange: async () => {
    const f = fil.files[0];
    if (!f) return;
    omrade.value = await f.text();
    vedTekst(omrade.value);
  } });
  return h('div', {},
    h('label', { class: 'felt' }, h('span', { class: 'etikett' }, 'Last opp fil'), fil),
    h('label', { class: 'felt' }, h('span', { class: 'etikett' }, 'eller lim inn JSON'), omrade));
}

// Forhåndsvisning av én normalisert sykkel.
export function forhandsvisning(n, { finnes = false } = {}) {
  const s = n.sykkel;
  return h('article', { class: `kort${finnes ? ' arkivert' : ''}` },
    h('div', { class: 'kort-topp' }, h('h3', {}, s.navn), finnes ? h('span', { class: 'merke noytral' }, 'Finnes allerede') : null),
    h('p', { class: 'undertekst' }, [s.eier, typeNavn(s.type), [s.merke, s.modell, s.aarsmodell].filter(Boolean).join(' ')].filter(Boolean).join(' · ')),
    s.bremsesystem.type ? h('p', {}, `Bremser: ${s.bremsesystem.type}${s.bremsesystem.vaeske ? `, ${s.bremsesystem.vaeske}` : ''}`) : null,
    h('p', {}, `${n.komponenter.length} deler, ${n.dekk.length} dekksett, ${n.ekstrautstyr.length} ekstrautstyr, ${n.verktoy.length} verktøy`),
    n.komponenter.length ? h('details', {}, h('summary', {}, 'Vis deler'),
      h('ul', { class: 'kompakt-liste' }, n.komponenter.map((k) => h('li', {},
        h('strong', {}, kategoriNavn(k.data.kategori)), ': ',
        [k.data.merke, k.data.modell, k.data.storrelse, k.data.delenummer].filter(Boolean).join(' · '))))) : null,
    n.advarsler.length ? h('ul', { class: 'advarsler' }, n.advarsler.map((a) => h('li', {}, a))) : null);
}

const visVerdi = (v) => (v === '' || v === null || v === undefined ? '(tomt)' : String(v));

// Forhåndsvisning av en oppdatering av en sykkel som finnes fra før.
export function oppdateringsvisning(p) {
  return h('article', { class: 'kort' },
    h('div', { class: 'kort-topp' }, h('h3', {}, p.navn), h('span', { class: 'merke noytral' }, 'Oppdateres')),
    !p.ops.length ? h('p', {}, 'Ingen endringer – alt i JSON-en finnes allerede.') : null,
    p.nye.length ? [h('h4', {}, `Nye (${p.nye.length})`), h('ul', { class: 'kompakt-liste' }, p.nye.map((t) => h('li', {}, t)))] : null,
    p.endret.length ? [h('h4', {}, `Endret (${p.endret.length})`), h('ul', { class: 'kompakt-liste' }, p.endret.map((e) => h('li', {},
      h('strong', {}, `${e.omrade}, ${e.felt}: `), h('span', { class: 'gammel' }, visVerdi(e.fra)), ' → ', visVerdi(e.til))))] : null,
    p.uendret.length ? h('p', { class: 'liten' }, `Uendret: ${p.uendret.join(', ')}`) : null,
    h('p', { class: 'hjelp' }, 'Loggen, kjedemålinger, «bør byttes», bekreftede deler og montert/lager-status røres ikke. Tomme felt i JSON-en endrer ingenting. Endret spesifikasjon lagres som ny, og den gamle tas vare på i historikken.'),
    p.advarsler.length ? h('ul', { class: 'advarsler' }, p.advarsler.map((a) => h('li', {}, a))) : null);
}

export function nySykkelSide() {
  const resultat = h('div', {});
  let normalisert = [];

  const vis = (tekst) => {
    resultat.replaceChildren();
    normalisert = [];
    if (!tekst.trim()) return;
    try {
      normalisert = lesSykkelJson(tekst).map((r) => normaliserSykkel(r, { tvingUverifisert: true }));
    } catch (e) {
      resultat.append(h('p', { class: 'feiltekst' }, e.message));
      return;
    }
    const nye = normalisert.filter((n) => !hentSykkel(n.id));
    const planer = normalisert.filter((n) => hentSykkel(n.id)).map(oppdateringsplan).filter(Boolean);
    const medEndring = planer.filter((p) => p.ops.length);
    const oppsummert = [nye.length ? `${nye.length} ny${nye.length === 1 ? '' : 'e'}` : '', medEndring.length ? `${medEndring.length} oppdateres` : ''].filter(Boolean).join(', ');
    resultat.append(
      h('h2', { class: 'seksjon' }, 'Forhåndsvisning'),
      nye.length ? h('p', { class: 'hjelp' }, 'Nye sykler: alle deler merkes som uverifiserte til du bekrefter dem på sykkelsiden.') : null,
      ...nye.map((n) => forhandsvisning(n)),
      ...planer.map(oppdateringsvisning),
      nye.length || medEndring.length
        ? h('button', { class: 'knapp bred', onclick: (e) => {
          e.target.disabled = true;
          nye.forEach(skrivSykkel);
          medEndring.forEach(skrivOppdatering);
          melding(`Ferdig: ${oppsummert}`);
          const alle = [...nye.map((n) => n.id), ...medEndring.map((p) => p.id)];
          location.hash = alle.length === 1 ? `#/sykkel/${alle[0]}` : '#/sykler';
        } }, `Importer (${oppsummert})`)
        : h('p', { class: 'bekreftelse' }, 'Ingenting å endre.'),
    );
  };

  return h('section', { class: 'side' },
    h('a', { class: 'tilbake', href: '#/sykler' }, '‹ Sykler'),
    h('h1', {}, 'Ny sykkel'),
    h('div', { class: 'blokk' },
      h('h2', {}, 'Fyll ut selv'),
      h('button', { class: 'knapp sekundaer bred', onclick: () => sykkelSkjema(null, (id) => { location.hash = `#/sykkel/${id}/info`; }) }, 'Åpne skjema')),
    h('div', { class: 'blokk' },
      h('h2', {}, 'Importer fra JSON'),
      h('p', { class: 'hjelp' }, 'Samme format som seed/sykler.json – én sykkel, en liste eller { "sykler": [ … ] }. Har en sykkel samme «id» som en som finnes, blir den oppdatert i stedet for lagt inn på nytt.'),
      jsonInndata(vis),
      resultat));
}
