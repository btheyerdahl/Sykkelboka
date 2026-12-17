// Skjult admin-side: #/admin-seed
// Leser inn seed-filen (alle sykler) én gang. Sykler som allerede finnes på serveren hoppes over,
// så siden kan trygt kjøres flere ganger uten å lage duplikater.
import { h, melding } from '../util.js';
import { db, doc, getDocFromServer } from '../firebase.js';
import { lesSykkelJson, normaliserSykkel, skrivSykkel } from '../import.js';
import { synkronisert } from '../data.js';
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
    resultat);
}
