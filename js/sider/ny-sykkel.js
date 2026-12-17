import { h, melding } from '../util.js';
import { lesSykkelJson, normaliserSykkel, skrivSykkel } from '../import.js';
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
    resultat.append(
      h('h2', { class: 'seksjon' }, 'Forhåndsvisning'),
      h('p', { class: 'hjelp' }, 'Alle deler merkes som uverifiserte til du bekrefter dem på sykkelsiden.'),
      ...normalisert.map((n) => forhandsvisning(n, { finnes: !!hentSykkel(n.id) })),
      nye.length
        ? h('button', { class: 'knapp bred', onclick: () => {
          nye.forEach(skrivSykkel);
          melding(nye.length === 1 ? 'Sykkelen er importert' : `${nye.length} sykler importert`);
          location.hash = nye.length === 1 ? `#/sykkel/${nye[0].id}` : '#/sykler';
        } }, nye.length === 1 ? `Importer ${nye[0].sykkel.navn}` : `Importer ${nye.length} sykler`)
        : h('p', { class: 'feiltekst' }, 'Sykkelen finnes allerede (samme navn eller id). Endre «navn» eller «id» i JSON-en for å importere den som en ny sykkel.'),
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
      h('p', { class: 'hjelp' }, 'Samme format som seed/sykler.json – én sykkel, en liste eller { "sykler": [ … ] }.'),
      jsonInndata(vis),
      resultat));
}
