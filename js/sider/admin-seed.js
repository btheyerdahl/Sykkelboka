// Skjult admin-side: #/admin-seed
// Leser inn seed-filen (alle sykler) én gang. Sykler som allerede finnes på serveren hoppes over,
// så siden kan trygt kjøres flere ganger uten å lage duplikater.
import { h, melding, lastNed, iDag } from '../util.js';
import { db, doc, getDocFromServer } from '../firebase.js';
import {
  lesSykkelJson, normaliserSykkel, skrivSykkel, eksportJson, slettAlt,
} from '../import.js';
import { synkronisert, state, SAMLINGER } from '../data.js';
import { jsonInndata, forhandsvisning } from './ny-sykkel.js';

export function adminSeedSide() {
  const resultat = h('div', {});
  const vis = async (tekst) => {
    resultat.replaceChildren();
    if (!tekst.trim()) return;
    let liste;
    try {
      liste = lesSykkelJson(tekst).map((r) => normaliserSykkel(r));
    } catch (e) { resultat.append(h('p', { class: 'feiltekst' }, e.message)); return; }
    const ider = liste.map((n) => n.id);
    const dubletter = ider.filter((id, i) => ider.indexOf(id) !== i);
    if (dubletter.length) {
      resultat.append(h('p', { class: 'feiltekst' }, `To sykler har samme navn/id: ${[...new Set(dubletter)].join(', ')}. Gi dem ulik «id».`));
      return;
    }
    resultat.append(h('p', {}, 'Sjekker mot serveren …'));
    let finnes;
    try {
      finnes = await Promise.all(liste.map(async (n) => (await getDocFromServer(doc(db, 'sykler', n.id))).exists()));
    } catch (e) {
      resultat.replaceChildren(h('p', { class: 'feiltekst' }, `Får ikke kontakt med serveren (${e.code || e.message}). Seed krever dekning.`));
      return;
    }
    const nye = liste.filter((_, i) => !finnes[i]);
    resultat.replaceChildren(
      h('p', {}, `${liste.length} sykler i filen. ${nye.length} er nye, ${liste.length - nye.length} finnes allerede og hoppes over.`),
      ...liste.map((n, i) => forhandsvisning(n, { finnes: finnes[i] })),
      nye.length ? h('button', { class: 'knapp bred', onclick: (e) => {
        e.target.disabled = true;
        nye.forEach(skrivSykkel);
        melding(`${nye.length} sykler importert`);
        location.hash = '#/sykler';
      } }, `Importer ${nye.length} sykler`) : h('p', { class: 'bekreftelse' }, 'Alt er allerede importert.'));
  };
  return h('section', { class: 'side' },
    h('h1', {}, 'Admin: importer seed'),
    h('p', {}, 'Last opp eller lim inn seed/sykler.json. Sykler som allerede finnes (samme id eller navn), hoppes over.'),
    synkronisert() ? null : h('p', { class: 'feiltekst' }, 'Venter på kontakt med serveren …'),
    jsonInndata(vis),
    resultat,
    tomAltBlokk());
}

// Tøm alle data: krever at «SLETT» skrives inn, og tilbyr sikkerhetskopi først.
function tomAltBlokk() {
  const antall = SAMLINGER.reduce((n, s) => n + state.data[s].size, 0);
  const knapp = h('button', { class: 'knapp fare', disabled: true, onclick: () => {
    if (felt.value.trim() !== 'SLETT') return;
    const n = slettAlt();
    melding(`Slettet ${n} oppføringer`);
    location.hash = '#/';
  } }, 'Slett alle data');
  const felt = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', placeholder: 'Skriv SLETT',
    oninput: () => { knapp.disabled = felt.value.trim() !== 'SLETT'; } });
  return h('div', { class: 'blokk fareblokk' },
    h('h2', {}, 'Tøm alle data'),
    h('p', {}, `Sletter alle sykler, deler, dekk, ekstrautstyr, verktøy, logger, sjekklister og turer (${antall} oppføringer). Handlelisten forsvinner med delene. Dette kan ikke angres.`),
    h('button', { class: 'knapp sekundaer bred', onclick: () => lastNed(`sykkelboka-${iDag()}-for-sletting.json`, eksportJson()) }, '1. Last ned sikkerhetskopi først'),
    h('label', { class: 'felt' }, h('span', { class: 'etikett' }, '2. Skriv SLETT for å bekrefte'), felt),
    knapp);
}
