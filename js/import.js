// Import av sykler fra JSON (samme format som seed/sykler.json) og eksport av alle data.
// Brukes både av «Ny sykkel → Importer» og av admin-siden for seed.
import { katalog } from '../konfig/komponentkatalog.js';
import { sykkeltyper } from '../konfig/innstillinger.js';
import { slug, tolkDato, tolkTall } from './util.js';
import { nyBatch, batchSett, sendBatch, state, SAMLINGER } from './data.js';

const tekst = (v) => (v === null || v === undefined ? '' : String(v).trim());

// Leser JSON-tekst. Godtar { "sykler": [...] }, en liste med sykler eller én sykkel.
export function lesSykkelJson(jsonTekst) {
  let d;
  try { d = JSON.parse(jsonTekst); } catch (e) { throw new Error(`Ugyldig JSON: ${e.message}`); }
  const sykler = Array.isArray(d) ? d : Array.isArray(d?.sykler) ? d.sykler : d && typeof d === 'object' ? [d] : [];
  if (!sykler.length) throw new Error('Fant ingen sykler i JSON-en.');
  return sykler;
}

function finnKategori(k) {
  const s = slug(k);
  return katalog.find((x) => x.id === k || x.id === s || slug(x.navn) === s
    || x.navn.toLowerCase().split('/').map((n) => slug(n)).includes(s));
}

function dato(v, felt, advarsler) {
  if (!v) return '';
  const d = tolkDato(v);
  if (!d) advarsler.push(`Forstod ikke datoen «${v}» (${felt}). Feltet blir tomt.`);
  return d;
}

const demper = (r = {}) => ({
  lufttrykk: tekst(r.lufttrykk), sag: tekst(r.sag), rebound: tekst(r.rebound), kompresjon: tekst(r.kompresjon),
});

// Gjør én sykkel fra JSON om til dokumenter. tvingUverifisert: alle deler merkes uverifisert.
export function normaliserSykkel(r, { tvingUverifisert = false } = {}) {
  const advarsler = [];
  const navn = tekst(r.navn);
  if (!navn) throw new Error('En sykkel mangler «navn».');
  const id = slug(r.id || navn);
  const na = new Date().toISOString();

  const type = tekst(r.type).toLowerCase();
  if (!sykkeltyper.some((t) => t.id === type)) advarsler.push(`Ukjent type «${r.type}». Bruk el, landevei, grus, sti eller barn.`);

  const sykkel = {
    navn, eier: tekst(r.eier), type,
    merke: tekst(r.merke), modell: tekst(r.modell), aarsmodell: tekst(r.aarsmodell),
    rammestorrelse: tekst(r.rammestorrelse), rammenummer: tekst(r.rammenummer),
    kjopsdato: dato(r.kjopsdato, 'kjøpsdato', advarsler), notat: tekst(r.notat),
    status: r.status === 'arkivert' ? 'arkivert' : 'aktiv',
    bremsesystem: { type: tekst(r.bremsesystem?.type), vaeske: tekst(r.bremsesystem?.vaeske) },
    referanse: { demperForan: demper(r.referanse?.demperForan), demperBak: demper(r.referanse?.demperBak) },
    opprettet: na,
  };

  const komponenter = (r.komponenter || []).map((k, i) => {
    const kat = finnKategori(tekst(k.kategori));
    if (!kat) advarsler.push(`Ukjent kategori «${k.kategori}» – lagres som «Annet».`);
    const kategori = kat ? kat.id : 'annet';
    const syn = tekst(k.synlighet).replace('primaer', 'primær').replace('sekundaer', 'sekundær');
    return {
      id: `${id}-k${i + 1}`,
      data: {
        sykkelId: id, kategori,
        merke: tekst(k.merke), modell: tekst(k.modell), delenummer: tekst(k.delenummer),
        storrelse: tekst(k.storrelse),
        notat: tekst(k.notat) || (!kat && k.kategori ? `Kategori i importen: ${k.kategori}` : ''),
        montert: dato(k.montert, `${kategori}: montert`, advarsler),
        intervallMnd: tolkTall(k.intervallMnd),
        // Lagres bare hvis den avviker fra katalogen, så endringer i katalogen slår igjennom.
        synlighet: syn && kat && syn !== kat.synlighet ? syn : null,
        kilde: k.kilde === 'manuell' ? 'manuell' : 'produsentspesifikasjon',
        verifisert: tvingUverifisert ? false : k.verifisert === true,
        borByttes: null,
        opprettet: na,
      },
    };
  });

  const dekk = (r.dekk || []).map((d, i) => {
    const oppsett = tekst(d.oppsett).toLowerCase() === 'tubeless' ? 'tubeless' : 'slange';
    return {
      id: `${id}-d${i + 1}`,
      data: {
        sykkelId: id,
        posisjon: ['foran', 'bak', 'par'].includes(d.posisjon) ? d.posisjon : 'par',
        merke: tekst(d.merke), modell: tekst(d.modell), dekktype: tekst(d.dekktype),
        dimensjon: tekst(d.dimensjon), sesong: tekst(d.sesong) || 'sommer',
        trykk: { foran: tekst(d.trykk?.foran), bak: tekst(d.trykk?.bak) },
        oppsett,
        tubeless: oppsett === 'tubeless' ? {
          ventil: tekst(d.tubeless?.ventil), ventillengde: tekst(d.tubeless?.ventillengde),
          vaeske: tekst(d.tubeless?.vaeske), sistPafylt: dato(d.tubeless?.sistPafylt, 'tubeless sist påfylt', advarsler),
        } : null,
        slange: oppsett === 'slange' ? {
          type: tekst(d.slange?.type), dimensjon: tekst(d.slange?.dimensjon),
          ventil: tekst(d.slange?.ventil), ventillengde: tekst(d.slange?.ventillengde),
        } : null,
        forsteMontering: dato(d.forsteMontering, 'dekk: første montering', advarsler),
        status: d.status === 'montert' ? 'montert' : 'lager',
        notat: tekst(d.notat),
        borByttes: {},
        opprettet: na,
      },
    };
  });

  const ekstrautstyr = (r.ekstrautstyr || []).filter((e) => tekst(e.navn)).map((e, i) => ({
    id: `${id}-e${i + 1}`,
    data: {
      sykkelId: id, navn: tekst(e.navn), merke: tekst(e.merke), modell: tekst(e.modell),
      spesifikasjon: tekst(e.spesifikasjon || e.delenummer),
      montert: dato(e.montert, `${e.navn}: montert`, advarsler), notat: tekst(e.notat), opprettet: na,
    },
  }));

  const verktoy = (r.verktoy || []).map((v) => (typeof v === 'string' ? { navn: v } : v))
    .filter((v) => tekst(v.navn)).map((v, i) => ({
      id: `${id}-v${i + 1}`,
      data: { sykkelId: id, navn: tekst(v.navn), notat: tekst(v.notat), opprettet: na },
    }));

  return { id, sykkel, komponenter, dekk, ekstrautstyr, verktoy, advarsler };
}

// Skriver én normalisert sykkel med alt innhold i én operasjon.
export function skrivSykkel(n) {
  const b = nyBatch();
  batchSett(b, 'sykler', n.id, n.sykkel);
  n.komponenter.forEach((x) => batchSett(b, 'komponenter', x.id, x.data));
  n.dekk.forEach((x) => batchSett(b, 'dekk', x.id, x.data));
  n.ekstrautstyr.forEach((x) => batchSett(b, 'ekstrautstyr', x.id, x.data));
  n.verktoy.forEach((x) => batchSett(b, 'verktoy', x.id, x.data));
  sendBatch(b);
}

// Alle data som én JSON (sikkerhetskopi).
export function eksportJson() {
  const ut = { format: 'sykkelboka-sikkerhetskopi', versjon: 1, eksportert: new Date().toISOString() };
  for (const s of SAMLINGER) ut[s] = [...state.data[s].values()];
  return JSON.stringify(ut, null, 2);
}
