// Import av sykler fra JSON (samme format som seed/sykler.json) og eksport av alle data.
// Brukes både av «Ny sykkel → Importer» og av admin-siden for seed.
import { katalog } from '../konfig/komponentkatalog.js';
import { sykkeltyper } from '../konfig/innstillinger.js';
import { slug, tolkDato, tolkTall, iDag } from './util.js';
import {
  nyBatch, batchSett, batchOppdater, batchSlett, sendBatch, state, SAMLINGER, tolkVentil, kategoriNavn,
  komponenter as hentKomponenter, dekksett as hentDekk, ekstrautstyr as hentUtstyr, egneVerktoy,
} from './data.js';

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
  // «navn» kan stå tomt når «id» er oppgitt (ved oppdatering betyr tomt felt «ikke endre»).
  if (!tekst(r.navn) && !tekst(r.id)) throw new Error('En sykkel mangler både «navn» og «id».');
  const navn = tekst(r.navn) || tekst(r.id);
  const id = slug(r.id || navn);
  const na = new Date().toISOString();

  const type = tekst(r.type).toLowerCase();
  if (type && !sykkeltyper.some((t) => t.id === type)) advarsler.push(`Ukjent type «${r.type}». Bruk el, landevei, grus, sti eller barn.`);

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
          ventil: tolkVentil(d.tubeless?.ventil), ventillengde: tekst(d.tubeless?.ventillengde),
          vaeske: tekst(d.tubeless?.vaeske), sistPafylt: dato(d.tubeless?.sistPafylt, 'tubeless sist påfylt', advarsler),
        } : null,
        slange: oppsett === 'slange' ? {
          type: tekst(d.slange?.type), dimensjon: tekst(d.slange?.dimensjon),
          ventil: tolkVentil(d.slange?.ventil), ventillengde: tekst(d.slange?.ventillengde),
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

  return { id, sykkel, komponenter, dekk, ekstrautstyr, verktoy, advarsler, raa: r };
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

// ── Oppdater en eksisterende sykkel fra JSON ─────────────────
// Regler: tomme felt i importen betyr «ikke endre». Logg, kjedemålinger, «bør byttes»,
// bekreftet verifisert-status, montert/lager-status og datoer som loggen styrer, røres ikke.
// Endret spesifikasjon på en del lagres som ny spesifikasjon (den gamle i «spekHistorikk»),
// ikke som et bytte i loggen.
const harVerdi = (v) => v !== null && v !== undefined && String(v).trim() !== '';

export function oppdateringsplan(n) {
  const r = n.raa || {};
  const ops = [];            // { type: 'set'|'update', samling, id, data }
  const endret = [];         // { omrade, felt, fra, til }
  const nye = [];            // tekster
  const uendret = [];        // navn på deler uten endringer
  const sykkel = state.data.sykler.get(n.id);

  // Sammenlign felt for felt. Returnerer endringer i { felt: nyVerdi }.
  const sammenlign = (omrade, gammel, ny, felter, rå, kunHvisTomt = []) => {
    const endr = {};
    for (const [felt, navn] of felter) {
      if (!harVerdi(rå?.[felt])) continue;
      const fra = gammel?.[felt] ?? '';
      const til = ny[felt];
      if (String(fra) === String(til ?? '')) continue;
      if (kunHvisTomt.includes(felt) && harVerdi(fra)) continue;
      endr[felt] = til;
      endret.push({ omrade, felt: navn, fra, til });
    }
    return endr;
  };

  // Sykkelen
  const sEndr = sammenlign('Sykkel', sykkel, n.sykkel, [
    ['navn', 'Navn'], ['eier', 'Eier'], ['type', 'Type'], ['merke', 'Merke'], ['modell', 'Modell'],
    ['aarsmodell', 'Årsmodell'], ['rammestorrelse', 'Rammestørrelse'], ['rammenummer', 'Rammenummer'],
    ['kjopsdato', 'Kjøpsdato'], ['notat', 'Notat'],
  ], r);
  const bEndr = sammenlign('Bremser', sykkel.bremsesystem, n.sykkel.bremsesystem, [['type', 'Bremsesystem'], ['vaeske', 'Bremsevæske']], r.bremsesystem);
  if (Object.keys(bEndr).length) sEndr.bremsesystem = { ...(sykkel.bremsesystem || {}), ...bEndr };
  const ref = { ...(sykkel.referanse || {}) };
  let refEndret = false;
  for (const [hv, navn] of [['demperForan', 'Demper foran'], ['demperBak', 'Demper bak']]) {
    const e = sammenlign(navn, sykkel.referanse?.[hv], n.sykkel.referanse[hv],
      [['lufttrykk', 'lufttrykk'], ['sag', 'sag'], ['rebound', 'rebound'], ['kompresjon', 'kompresjon']], r.referanse?.[hv]);
    if (Object.keys(e).length) { ref[hv] = { ...(sykkel.referanse?.[hv] || {}), ...e }; refEndret = true; }
  }
  if (refEndret) sEndr.referanse = ref;
  if (Object.keys(sEndr).length) ops.push({ type: 'update', samling: 'sykler', id: n.id, data: sEndr });

  // Deler: matches på kategori (i rekkefølge når det er flere i samme kategori).
  const eksisterende = hentKomponenter(n.id);
  const brukt = new Set();
  n.komponenter.forEach((x, i) => {
    const kat = x.data.kategori;
    const gammel = eksisterende.find((k) => k.kategori === kat && !brukt.has(k.id));
    const rå = r.komponenter?.[i] || {};
    const navn = kategoriNavn(kat);
    if (!gammel) {
      ops.push({ type: 'set', samling: 'komponenter', id: ledigId('komponenter', `${n.id}-k`), data: { ...x.data, verifisert: false } });
      nye.push(`Del: ${navn}${x.data.merke ? ` (${[x.data.merke, x.data.modell].filter(Boolean).join(' ')})` : ''}`);
      return;
    }
    brukt.add(gammel.id);
    const spek = sammenlign(navn, gammel, x.data, [['merke', 'merke'], ['modell', 'modell'], ['delenummer', 'delenummer'], ['storrelse', 'størrelse/standard']], rå);
    const annet = sammenlign(navn, gammel, x.data, [['notat', 'notat'], ['montert', 'montert'], ['intervallMnd', 'intervall (mnd)']], rå, ['montert']);
    const endr = { ...spek, ...annet };
    if (Object.keys(spek).length) {
      endr.spekHistorikk = [...(gammel.spekHistorikk || []), {
        dato: iDag(), kilde: 'import', merke: gammel.merke || '', modell: gammel.modell || '',
        delenummer: gammel.delenummer || '', storrelse: gammel.storrelse || '',
      }];
    }
    if (Object.keys(endr).length) ops.push({ type: 'update', samling: 'komponenter', id: gammel.id, data: endr });
    else uendret.push(navn);
  });

  // Dekksett: matches på posisjon og sesong.
  const gamleDekk = hentDekk(n.id);
  const bruktDekk = new Set();
  n.dekk.forEach((x, i) => {
    const d = x.data;
    const rå = r.dekk?.[i] || {};
    const gammel = gamleDekk.find((g) => !bruktDekk.has(g.id) && g.posisjon === d.posisjon && g.sesong === d.sesong);
    const navn = `Dekk ${d.posisjon} (${d.sesong})`;
    if (!gammel) {
      ops.push({ type: 'set', samling: 'dekk', id: ledigId('dekk', `${n.id}-d`), data: d });
      nye.push(`${navn}: ${[d.merke, d.modell, d.dimensjon].filter(Boolean).join(' ')}`);
      return;
    }
    bruktDekk.add(gammel.id);
    const endr = sammenlign(navn, gammel, d, [['merke', 'merke'], ['modell', 'modell'], ['dekktype', 'dekktype'],
      ['dimensjon', 'dimensjon'], ['oppsett', 'oppsett'], ['notat', 'notat'], ['forsteMontering', 'første montering']], rå, ['forsteMontering']);
    const t = sammenlign(navn, gammel.trykk, d.trykk, [['foran', 'trykk foran'], ['bak', 'trykk bak']], rå.trykk);
    if (Object.keys(t).length) endr.trykk = { ...(gammel.trykk || {}), ...t };
    const oppsett = endr.oppsett || gammel.oppsett;
    if (oppsett === 'tubeless' && d.tubeless) {
      const e = sammenlign(`${navn}, tubeless`, gammel.tubeless, d.tubeless,
        [['ventil', 'ventil'], ['ventillengde', 'ventillengde'], ['vaeske', 'væske'], ['sistPafylt', 'sist påfylt']], rå.tubeless, ['sistPafylt']);
      if (Object.keys(e).length) endr.tubeless = { ...(gammel.tubeless || {}), ...e };
    }
    if (oppsett === 'slange' && d.slange) {
      const e = sammenlign(`${navn}, slange`, gammel.slange, d.slange,
        [['type', 'slangetype'], ['dimensjon', 'slangedimensjon'], ['ventil', 'ventil'], ['ventillengde', 'ventillengde']], rå.slange);
      if (Object.keys(e).length) endr.slange = { ...(gammel.slange || {}), ...e };
    }
    if (endr.oppsett === 'tubeless' && !endr.tubeless) endr.tubeless = d.tubeless || {};
    if (endr.oppsett === 'slange' && !endr.slange) endr.slange = d.slange || {};
    if (Object.keys(endr).length) ops.push({ type: 'update', samling: 'dekk', id: gammel.id, data: endr });
    else uendret.push(navn);
  });

  // Ekstrautstyr: matches på navn.
  const gammeltUtstyr = hentUtstyr(n.id);
  n.ekstrautstyr.forEach((x, i) => {
    const e = x.data;
    const rå = (r.ekstrautstyr || []).filter((y) => harVerdi(y.navn))[i] || {};
    const gammel = gammeltUtstyr.find((g) => (g.navn || '').toLowerCase() === e.navn.toLowerCase());
    if (!gammel) {
      ops.push({ type: 'set', samling: 'ekstrautstyr', id: ledigId('ekstrautstyr', `${n.id}-e`), data: e });
      nye.push(`Ekstrautstyr: ${e.navn}`);
      return;
    }
    const endr = sammenlign(e.navn, gammel, e, [['merke', 'merke'], ['modell', 'modell'], ['spesifikasjon', 'spesifikasjon'],
      ['montert', 'montert'], ['notat', 'notat']], { ...rå, spesifikasjon: rå.spesifikasjon || rå.delenummer }, ['montert']);
    if (Object.keys(endr).length) ops.push({ type: 'update', samling: 'ekstrautstyr', id: gammel.id, data: endr });
    else uendret.push(e.navn);
  });

  // Verktøy: legges til hvis navnet ikke finnes.
  const gamleVerktoy = egneVerktoy(n.id).map((v) => (v.navn || '').toLowerCase());
  for (const x of n.verktoy) {
    if (gamleVerktoy.includes(x.data.navn.toLowerCase())) continue;
    ops.push({ type: 'set', samling: 'verktoy', id: ledigId('verktoy', `${n.id}-v`), data: x.data });
    nye.push(`Verktøy: ${x.data.navn}`);
  }
  return { id: n.id, navn: sykkel.navn, ops, endret, nye, uendret, advarsler: n.advarsler };
}

const reserverte = new Set();
function ledigId(samling, prefiks) {
  for (let i = 1; ; i++) {
    const id = `${prefiks}${i}`;
    if (!state.data[samling].has(id) && !reserverte.has(id)) { reserverte.add(id); return id; }
  }
}

export function skrivOppdatering(plan) {
  if (!plan.ops.length) return;
  const b = nyBatch();
  for (const op of plan.ops) {
    if (op.type === 'set') batchSett(b, op.samling, op.id, op.data);
    else batchOppdater(b, op.samling, op.id, op.data);
  }
  sendBatch(b);
  reserverte.clear();
}

// Tøm alle data (admin). Sletter alle dokumenter i alle samlinger, 400 om gangen.
export function slettAlt() {
  let b = nyBatch(); let n = 0; let totalt = 0;
  for (const samling of SAMLINGER) {
    for (const id of state.data[samling].keys()) {
      batchSlett(b, samling, id); n++; totalt++;
      if (n >= 400) { sendBatch(b); b = nyBatch(); n = 0; }
    }
  }
  if (n) sendBatch(b);
  return totalt;
}
