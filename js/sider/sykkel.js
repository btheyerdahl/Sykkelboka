import {
  h, visDato, siden, varighet, kopierbar, visTall, apneModal, felt, tekstfelt, tekstomrade, skjemaVerdier,
  melding, bekreft, nyId, iDag, datofelt, tekstAv,
} from '../util.js';
import { kjedeTerskel } from '../../konfig/innstillinger.js';
import { regler } from '../../konfig/verktoy.js';
import {
  sykkel as hentSykkel, komponenter, synlighet, katalogKategori, kategoriNavn, dekksett, ekstrautstyr,
  egneVerktoy, logg, intervallStatus, holdbarhet, kjedemalinger, erBremsekategori, bremseInfo, oppdater,
  lagreNy, slett, loggfor, monterDekksett, dekkTittel, dekkFlagg, oppfrisk, ventilTekst,
} from '../data.js';
import {
  komponentSkjema, dekkSkjema, ekstrautstyrSkjema, borByttesSkjema, loggSkjema, sykkelSkjema, bremseBoks,
} from '../skjema.js';
import { typeNavn } from './sykler.js';
import { loggListe } from './logg.js';

const faner = [
  ['deler', 'Deler'], ['dekk', 'Dekk'], ['utstyr', 'Utstyr'], ['logg', 'Logg'], ['info', 'Info'], ['verktoy', 'Verktøy'],
];
const apneSeksjoner = new Set();

export function sykkelSide(id, fane = 'deler') {
  const s = hentSykkel(id);
  if (!s) return h('section', { class: 'side' }, h('h1', {}, 'Fant ikke sykkelen'), h('a', { href: '#/sykler' }, 'Til sykkeloversikten'));
  const innhold = { deler: delerFane, dekk: dekkFane, utstyr: utstyrFane, logg: loggFane, info: infoFane, verktoy: verktoyFane }[fane] || delerFane;
  return h('section', { class: 'side' },
    h('a', { class: 'tilbake', href: '#/sykler' }, '‹ Sykler'),
    h('h1', {}, s.navn, s.status === 'arkivert' ? h('span', { class: 'merke noytral' }, 'Arkivert') : null),
    h('p', { class: 'undertekst' }, [s.eier, typeNavn(s.type), tekstAv(s.merke, s.modell, s.aarsmodell)].filter(Boolean).join(' · ')),
    h('div', { class: 'knapper' },
      h('button', { class: 'knapp', onclick: () => loggSkjema({ sykkelId: id }) }, 'Logg vedlikehold'),
      h('a', { class: 'knapp sekundaer', href: `#/sjekkliste/${id}` }, 'Sjekkliste')),
    h('nav', { class: 'faner' }, faner.map(([f, navn]) => h('a', { href: `#/sykkel/${id}/${f}`, class: f === fane ? 'aktiv' : '' }, navn))),
    innhold(s));
}

// ── Deler ───────────────────────────────────────────────────
function delerFane(s) {
  const alle = komponenter(s.id);
  const primaer = alle.filter((k) => synlighet(k) === 'primær');
  const sekundaer = alle.filter((k) => synlighet(k) !== 'primær');
  const nokkel = `alle-${s.id}`;
  return h('div', {},
    primaer.length ? h('div', { class: 'kortliste' }, primaer.map((k) => komponentKort(s, k)))
      : h('p', { class: 'tom' }, 'Ingen primære deler registrert.'),
    h('details', { class: 'alle-deler', open: apneSeksjoner.has(nokkel),
      ontoggle: (e) => { if (e.target.open) apneSeksjoner.add(nokkel); else apneSeksjoner.delete(nokkel); } },
    h('summary', {}, `Alle deler (${sekundaer.length})`),
    h('div', { class: 'kortliste' }, sekundaer.map((k) => komponentKort(s, k)))),
    h('button', { class: 'knapp sekundaer bred', onclick: () => komponentSkjema(s.id) }, '+ Ny del'));
}

function linje(etikett, ...verdi) {
  const v = verdi.filter((x) => x !== null && x !== undefined && x !== '');
  return v.length ? h('div', { class: 'linje' }, h('span', { class: 'etikett-liten' }, etikett), h('span', {}, ...v)) : null;
}

export function referanseDemper(s, hvilken) {
  const r = s.referanse?.[hvilken];
  if (!r) return null;
  const deler = [
    r.lufttrykk && `Lufttrykk ${r.lufttrykk}`, r.sag && `Sag ${r.sag}${/%/.test(r.sag) ? '' : ' %'}`,
    r.rebound && `Rebound ${r.rebound}`, r.kompresjon && `Kompresjon ${r.kompresjon}`,
  ].filter(Boolean);
  return deler.length ? h('div', { class: 'referanse' }, deler.join(' · ')) : null;
}

function komponentKort(s, k) {
  const kat = katalogKategori(k.kategori);
  const st = intervallStatus(k);
  const hold = holdbarhet(k.id);
  const erKjede = k.kategori === 'kjede';
  const malinger = erKjede ? kjedemalinger(k) : [];
  const siste = malinger[malinger.length - 1];
  const syn = synlighet(k);
  return h('article', { class: `kort komponent${k.borByttes ? ' flagget' : ''}${st?.forfalt ? ' forfalt' : ''}` },
    h('div', { class: 'kort-topp' },
      h('h3', {}, kategoriNavn(k.kategori)),
      h('div', { class: 'merker' },
        k.verifisert === false ? h('button', { class: 'merke uverifisert', title: 'Fra produsentspesifikasjon – trykk for å bekrefte',
          onclick: () => { oppdater('komponenter', k.id, { verifisert: true }); melding('Bekreftet'); } }, 'Uverifisert ✓?') : null,
        k.borByttes ? h('span', { class: 'merke varsel' }, k.borByttes.status === 'bestilt' ? 'Bestilt' : 'Bør byttes') : null,
        st?.forfalt ? h('span', { class: 'merke fare' }, 'Forfalt') : null)),
    h('p', { class: 'spek' }, tekstAv(k.merke, k.modell) || h('span', { class: 'liten' }, 'Merke/modell ikke registrert')),
    linje('Standard', k.storrelse),
    k.delenummer ? h('div', { class: 'linje' }, h('span', { class: 'etikett-liten' }, 'Delenr.'), kopierbar(k.delenummer)) : null,
    linje('Montert', k.montert ? `${visDato(k.montert)} – montert for ${varighet(k.montert)} siden` : ''),
    st ? linje('Intervall', `${k.intervallMnd} mnd · ${st.forfalt ? 'forfalt' : 'neste'} ${visDato(st.forfall)}`) : null,
    hold.length ? linje('Holdt', hold.map((x, i) => (i === 0 ? `forrige: ${x.varighet}` : x.varighet)).join(', ')) : null,
    k.spekHistorikk?.length ? h('details', { class: 'historikk' }, h('summary', {}, `Tidligere spesifikasjon (${k.spekHistorikk.length})`),
      h('ul', { class: 'kompakt-liste' }, [...k.spekHistorikk].reverse().map((x) => h('li', {}, `${visDato(x.dato)}: `,
        [x.merke, x.modell, x.delenummer, x.storrelse].filter(Boolean).join(' · ') || '(tom)')))) : null,
    erKjede && siste ? linje('Kjedemåling', h('span', { class: siste.kjedemaling > kjedeTerskel ? 'tekst-varsel' : '' },
      `${visTall(siste.kjedemaling)} % (${visDato(siste.dato)})`),
    malinger.length > 1 ? h('span', { class: 'liten' }, ` · utvikling: ${malinger.map((m) => visTall(m.kjedemaling)).join(' → ')}`) : null) : null,
    k.kategori === 'gaffel' ? referanseDemper(s, 'demperForan') : null,
    k.kategori === 'bakdemper' ? referanseDemper(s, 'demperBak') : null,
    erBremsekategori(k.kategori) ? bremseBoks(s) : null,
    k.borByttes?.kommentar ? h('p', { class: 'kommentar' }, `«${k.borByttes.kommentar}»`) : null,
    k.notat ? h('p', { class: 'notat' }, k.notat) : null,
    h('div', { class: 'knapper' },
      h('button', { class: 'knapp liten-knapp', onclick: () => loggSkjema({ sykkelId: s.id, objektType: 'komponent', objektId: k.id, handling: 'bytte' }) }, 'Logg bytte'),
      erKjede ? h('button', { class: 'knapp liten-knapp sekundaer', onclick: () => loggSkjema({ sykkelId: s.id, objektType: 'komponent', objektId: k.id, handling: 'kjedemaling' }) }, 'Kjedemåling') : null,
      h('button', { class: 'knapp liten-knapp sekundaer', onclick: () => loggSkjema({ sykkelId: s.id, objektType: 'komponent', objektId: k.id, handling: 'vedlikehold' }) }, 'Logg vedlikehold'),
      k.borByttes
        ? h('button', { class: 'knapp liten-knapp sekundaer', onclick: () => { oppdater('komponenter', k.id, { borByttes: null }); melding('Fjernet fra handlelisten'); } }, 'Fjern «bør byttes»')
        : h('button', { class: 'knapp liten-knapp sekundaer', onclick: () => borByttesSkjema('komponent', k) }, 'Marker bør byttes')),
    h('div', { class: 'tekstknapper' },
      h('button', { onclick: () => komponentSkjema(s.id, k) }, 'Rediger'),
      h('button', { onclick: () => {
        const ny = syn === 'primær' ? 'sekundær' : 'primær';
        oppdater('komponenter', k.id, { synlighet: ny === kat?.synlighet ? null : ny });
      } }, syn === 'primær' ? 'Flytt til «Alle deler»' : 'Fest øverst'),
      h('span', { class: 'liten' }, k.kilde === 'manuell' ? 'Manuell' : 'Produsentspesifikasjon')));
}

// ── Dekk ────────────────────────────────────────────────────
function dekkFane(s) {
  const alle = dekksett(s.id);
  const montert = alle.filter((d) => d.status === 'montert');
  const lager = alle.filter((d) => d.status !== 'montert');
  return h('div', {},
    h('h2', { class: 'seksjon' }, 'Montert'),
    montert.length ? h('div', { class: 'kortliste' }, montert.map((d) => dekkKortVisning(s, d))) : h('p', { class: 'tom' }, 'Ingen dekk registrert som montert.'),
    h('h2', { class: 'seksjon' }, 'På lager'),
    lager.length ? h('div', { class: 'kortliste' }, lager.map((d) => dekkKortVisning(s, d))) : h('p', { class: 'tom' }, 'Ingen dekk på lager.'),
    h('button', { class: 'knapp sekundaer bred', onclick: () => dekkSkjema(s.id) }, '+ Nytt dekksett'));
}

const elementNavn = { dekk: 'Dekket', slange: 'Slange', vaeske: 'Tubeless-væske' };
function dekkKortVisning(s, d) {
  const flagg = Object.entries(d.borByttes || {}).filter(([, v]) => v);
  const hold = holdbarhet(d.id);
  const tl = d.tubeless, sl = d.slange;
  return h('article', { class: `kort dekk${flagg.length ? ' flagget' : ''}${d.status === 'montert' ? ' montert' : ''}` },
    h('div', { class: 'kort-topp' },
      h('h3', {}, dekkTittel(d)),
      h('div', { class: 'merker' },
        h('span', { class: 'merke noytral' }, d.posisjon === 'par' ? 'Foran og bak' : d.posisjon === 'foran' ? 'Foran' : 'Bak'),
        h('span', { class: 'merke noytral' }, d.sesong || ''))),
    h('p', { class: 'spek' }, [d.dimensjon, d.oppsett === 'tubeless' ? 'Tubeless' : 'Slange', ventilTekst(d)].filter(Boolean).join(' · ')),
    linje('Dekktype', d.dekktype),
    d.trykk?.foran || d.trykk?.bak ? linje('Trykk', [d.trykk.foran && `foran ${d.trykk.foran}`, d.trykk.bak && `bak ${d.trykk.bak}`].filter(Boolean).join(' · ')) : null,
    d.oppsett === 'tubeless' && tl ? [
      linje('Ventil', ventilTekst(d)),
      linje('Væske', tl.vaeske),
      linje('Sist påfylt', tl.sistPafylt ? `${visDato(tl.sistPafylt)} (${siden(tl.sistPafylt)})` : 'ikke registrert'),
    ] : null,
    d.oppsett === 'slange' && sl ? [
      linje('Slange', tekstAv(sl.type, sl.dimensjon)),
      linje('Ventil', ventilTekst(d)),
    ] : null,
    linje('Første montering', d.forsteMontering ? `${visDato(d.forsteMontering)} (${siden(d.forsteMontering)})` : ''),
    hold.length ? linje('Holdt', hold.map((x) => x.varighet).join(', ')) : null,
    flagg.map(([el, f]) => h('p', { class: 'kommentar' }, h('span', { class: 'merke varsel' }, `${elementNavn[el] || el}: ${f.status}`), f.kommentar ? ` «${f.kommentar}»` : '',
      h('button', { class: 'tekstknapp', onclick: () => oppdater('dekk', d.id, dekkFlagg(d, el, null)) }, 'Fjern'))),
    d.notat ? h('p', { class: 'notat' }, d.notat) : null,
    h('div', { class: 'knapper' },
      d.status === 'montert'
        ? h('button', { class: 'knapp liten-knapp sekundaer', onclick: () => loggSkjema({ sykkelId: s.id, objektType: 'dekk', objektId: d.id, handling: 'trykk' }) }, 'Logg')
        : h('button', { class: 'knapp liten-knapp', onclick: () => monterSkjema(d) }, 'Monter dette settet'),
      d.oppsett === 'tubeless' ? h('button', { class: 'knapp liten-knapp sekundaer', onclick: () => tubelessPafyll(d) }, 'Påfyll tubeless-væske') : null,
      h('button', { class: 'knapp liten-knapp sekundaer', onclick: () => borByttesSkjema('dekk', d) }, 'Marker bør byttes')),
    h('div', { class: 'tekstknapper' }, h('button', { onclick: () => dekkSkjema(s.id, d) }, 'Rediger')));
}

function monterSkjema(d) {
  apneModal('Monter dekksett', (lukk) => {
    const f = h('form', { class: 'skjema', onsubmit: (e) => {
      e.preventDefault();
      monterDekksett(d, f.dato.value || iDag());
      lukk(); melding('Dekk byttet og loggført');
    } },
    h('p', {}, `${dekkTittel(d)} (${d.sesong}) monteres. Dekk som er montert på samme plass flyttes til lager. Byttet loggføres.`),
    felt('Dato', datofelt('dato', iDag())),
    h('div', { class: 'knapper' }, h('button', { class: 'knapp', type: 'submit' }, 'Monter'),
      h('button', { class: 'knapp sekundaer', type: 'button', onclick: () => lukk() }, 'Avbryt')));
    return f;
  });
}

export function tubelessPafyll(d, etter) {
  apneModal('Påfyll tubeless-væske', (lukk) => {
    const f = h('form', { class: 'skjema', onsubmit: (e) => {
      e.preventDefault();
      loggfor({ sykkelId: d.sykkelId, objektType: 'dekk', objekt: d, dato: f.dato.value || iDag(), handling: 'tubeless', tekst: f.tekst.value });
      lukk(); melding('Påfyll registrert'); etter?.();
    } },
    h('p', {}, `${dekkTittel(d)}${d.tubeless?.vaeske ? ` – væske: ${d.tubeless.vaeske}` : ''}`),
    felt('Dato', datofelt('dato', iDag())),
    felt('Notat', tekstomrade('tekst', '', { rows: 2, placeholder: 'f.eks. 60 ml per dekk' })),
    h('div', { class: 'knapper' }, h('button', { class: 'knapp', type: 'submit' }, 'Registrer'),
      h('button', { class: 'knapp sekundaer', type: 'button', onclick: () => lukk() }, 'Avbryt')));
    return f;
  });
}

// ── Ekstrautstyr ────────────────────────────────────────────
function utstyrFane(s) {
  const liste = ekstrautstyr(s.id);
  return h('div', {},
    liste.length ? h('div', { class: 'kortliste' }, liste.map((e) => h('article', { class: 'kort' },
      h('h3', {}, e.navn),
      h('p', { class: 'spek' }, tekstAv(e.merke, e.modell)),
      e.spesifikasjon ? h('div', { class: 'linje' }, h('span', { class: 'etikett-liten' }, 'Spes.'), kopierbar(e.spesifikasjon)) : null,
      linje('Montert', e.montert ? `${visDato(e.montert)} (${siden(e.montert)})` : ''),
      e.notat ? h('p', { class: 'notat' }, e.notat) : null,
      h('div', { class: 'tekstknapper' },
        h('button', { onclick: () => ekstrautstyrSkjema(s.id, e) }, 'Rediger'),
        h('button', { onclick: () => loggSkjema({ sykkelId: s.id, objektType: 'ekstrautstyr', objektId: e.id, handling: 'kontroll' }) }, 'Logg')))))
      : h('p', { class: 'tom' }, 'Ikke noe ekstrautstyr registrert.'),
    h('button', { class: 'knapp sekundaer bred', onclick: () => ekstrautstyrSkjema(s.id) }, '+ Nytt ekstrautstyr'));
}

// ── Logg ────────────────────────────────────────────────────
function loggFane(s) {
  return h('div', {}, loggListe(logg({ sykkelId: s.id }), { visSykkel: false }));
}

// ── Info ────────────────────────────────────────────────────
export function referanseBoks(s) {
  const foran = referanseDemper(s, 'demperForan');
  const bak = referanseDemper(s, 'demperBak');
  const dekk = dekksett(s.id).filter((d) => d.status === 'montert' && (d.trykk?.foran || d.trykk?.bak));
  if (!foran && !bak && !dekk.length) return null;
  return h('div', { class: 'referanseboks' },
    h('h3', {}, 'Referanseverdier'),
    dekk.map((d) => linje(`Dekktrykk (${dekkTittel(d)})`, [d.trykk.foran && `foran ${d.trykk.foran}`, d.trykk.bak && `bak ${d.trykk.bak}`].filter(Boolean).join(' · '))),
    foran ? linje('Demper foran', foran) : null,
    bak ? linje('Demper bak', bak) : null);
}

function infoFane(s) {
  const b = bremseInfo(s);
  return h('div', {},
    h('article', { class: 'kort' },
      linje('Eier', s.eier), linje('Type', typeNavn(s.type)), linje('Merke', s.merke), linje('Modell', s.modell),
      linje('Årsmodell', s.aarsmodell), linje('Rammestørrelse', s.rammestorrelse),
      s.rammenummer ? h('div', { class: 'linje' }, h('span', { class: 'etikett-liten' }, 'Rammenr.'), kopierbar(s.rammenummer)) : null,
      linje('Kjøpsdato', visDato(s.kjopsdato)),
      s.notat ? h('p', { class: 'notat' }, s.notat) : null),
    h('h2', { class: 'seksjon' }, 'Bremser'),
    bremseBoks(s),
    b.vaeske && b.vaeske !== 'ikke relevant' ? h('p', { class: 'hjelp' }, `Bruk bare ${b.vaeske}. Feil væske ødelegger pakningene.`) : null,
    referanseBoks(s) || h('p', { class: 'tom' }, 'Ingen referanseverdier registrert.'),
    h('div', { class: 'knapper' },
      h('button', { class: 'knapp sekundaer', onclick: () => sykkelSkjema(s) }, 'Rediger sykkel'),
      s.status === 'arkivert'
        ? h('button', { class: 'knapp sekundaer', onclick: () => { oppdater('sykler', s.id, { status: 'aktiv' }); melding('Sykkelen er aktiv igjen'); } }, 'Gjenopprett')
        : h('button', { class: 'knapp sekundaer', onclick: async () => {
          if (await bekreft(`Arkivere ${s.navn}? Den skjules fra oversikten, men all historikk beholdes.`, 'Arkiver')) {
            oppdater('sykler', s.id, { status: 'arkivert' }); melding('Arkivert');
          }
        } }, 'Arkiver sykkel')));
}

// ── Verktøy ─────────────────────────────────────────────────
// Reglene i verktoy.js som slår til for sykkelen: [{ regel, grunn }]
export function regelTreff(s) {
  const komp = komponenter(s.id);
  const dekk = dekksett(s.id).filter((d) => d.status === 'montert');
  const b = bremseInfo(s);
  const treff = [];
  const legg = (r, grunn) => treff.push({ regel: r, grunn });
  for (const r of regler) {
    if (r.bremser) { if (r.bremser.test(`${b.type} ${b.vaeske}`)) legg(r, r.navn); continue; }
    if (r.dekk) { if (dekk.some((d) => r.dekk.test(`${d.oppsett} ${d.tubeless?.ventil || d.slange?.ventil || ''}`))) legg(r, r.navn); continue; }
    for (const k of komp) {
      if (r.kategorier && !r.kategorier.includes(k.kategori)) continue;
      const tekst = [k.merke, k.modell, k.delenummer, k.storrelse, k.notat].join(' ');
      if (r.sok ? r.sok.test(tekst) : r.kategorier) legg(r, `${r.navn} (${kategoriNavn(k.kategori)})`);
    }
  }
  return treff;
}

export function verktoyForslag(s) {
  const ut = new Map(); // verktøy → begrunnelser
  for (const { regel, grunn } of regelTreff(s)) {
    regel.verktoy.forEach((v) => { if (!ut.has(v)) ut.set(v, new Set()); ut.get(v).add(grunn); });
  }
  return [...ut.entries()].map(([verktoy, grunner]) => ({ verktoy, grunner: [...grunner] }));
}

function verktoyFane(s) {
  const forslag = verktoyForslag(s);
  const egne = egneVerktoy(s.id);
  const nokkel = `verktoy-${s.id}`;
  return h('div', {},
    h('h2', { class: 'seksjon' }, 'Egne verktøy'),
    egne.length ? h('div', { class: 'kortliste' }, egne.map((v) => h('article', { class: 'kort kompakt' },
      h('div', { class: 'kort-topp' }, h('h3', {}, v.navn),
        h('button', { class: 'tekstknapp', onclick: async () => { if (await bekreft(`Fjerne «${v.navn}»?`, 'Fjern')) slett('verktoy', v.id); } }, 'Fjern')),
      v.notat ? h('p', { class: 'notat' }, v.notat) : null)))
      : h('p', { class: 'tom' }, 'Ingen egne verktøy lagt inn.'),
    h('button', { class: 'knapp sekundaer bred', onclick: () => nyttVerktoy(s.id) }, '+ Legg til verktøy'),
    h('details', { class: 'alle-deler', open: apneSeksjoner.has(nokkel),
      ontoggle: (e) => { if (e.target.open) apneSeksjoner.add(nokkel); else apneSeksjoner.delete(nokkel); } },
    h('summary', {}, `Forslag ut fra standardene (${forslag.length})`),
    forslag.length ? h('ul', { class: 'forslag' }, forslag.map((f) => h('li', {},
      h('strong', {}, f.verktoy), h('div', { class: 'liten' }, `Fordi: ${f.grunner.join(', ')}`),
      h('button', { class: 'tekstknapp', onclick: () => {
        lagreNy('verktoy', nyId(), { sykkelId: s.id, navn: f.verktoy, notat: '', opprettet: new Date().toISOString() });
        melding('Lagt til');
      } }, '+ Legg til i egne'))))
      : h('p', { class: 'tom' }, 'Ingen forslag. Registrer standarder på delene (f.eks. «BSA 68 mm», «Centerlock»).')));
}

function nyttVerktoy(sykkelId) {
  apneModal('Nytt verktøy', (lukk) => {
    const f = h('form', { class: 'skjema', onsubmit: (e) => {
      e.preventDefault();
      const v = skjemaVerdier(f);
      if (!v.navn) return;
      lagreNy('verktoy', nyId(), { sykkelId, navn: v.navn, notat: v.notat, opprettet: new Date().toISOString() });
      lukk(); melding('Lagt til');
    } },
    felt('Navn', tekstfelt('navn', '', { required: true })),
    felt('Notat', tekstomrade('notat', '', { rows: 2 })),
    h('div', { class: 'knapper' }, h('button', { class: 'knapp', type: 'submit' }, 'Lagre'),
      h('button', { class: 'knapp sekundaer', type: 'button', onclick: () => lukk() }, 'Avbryt')));
    return f;
  });
}

export { oppfrisk };
