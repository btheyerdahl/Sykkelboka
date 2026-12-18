// Data: lytter på Firestore, holder alt i minnet og har funksjoner for å lese og skrive.
//
// Samlinger i Firestore (alle på toppnivå, koblet med sykkelId):
//   sykler, komponenter, dekk, ekstrautstyr, verktoy, logg, sjekklister
//
// Skriving ventes ikke på: Firestore lagrer lokalt med en gang og sender til
// serveren når det er dekning. Derfor virker appen i kjelleren.
import {
  auth, db, collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch,
} from './firebase.js';
import { katalog, bremsekategorier } from '../konfig/komponentkatalog.js';
import { brukere, handlinger, nullstillerIntervall, ventiltyper } from '../konfig/innstillinger.js';
import {
  melding, nyId, iDag, leggTilMnd, mndMellom, varighet, tekstAv,
} from './util.js';

export const SAMLINGER = ['sykler', 'komponenter', 'dekk', 'ekstrautstyr', 'verktoy', 'logg', 'sjekklister', 'turer'];

export const state = {
  data: Object.fromEntries(SAMLINGER.map((s) => [s, new Map()])),
  lastet: new Set(),      // samlinger som har levert data (fra lokal lagring eller server)
  fraServer: new Set(),   // samlinger som har vært i kontakt med serveren
  feil: null,
};

const lyttere = new Set();
export function vedEndring(fn) { lyttere.add(fn); return () => lyttere.delete(fn); }
let planlagt = false;
function varsle() {
  if (planlagt) return;
  planlagt = true;
  requestAnimationFrame(() => { planlagt = false; lyttere.forEach((fn) => fn()); });
}

// Tegn skjermen på nytt (f.eks. etter at et filter er endret).
export const oppfrisk = () => varsle();

let avmeldinger = [];
export function startLytting() {
  stoppLytting();
  for (const navn of SAMLINGER) {
    avmeldinger.push(onSnapshot(collection(db, navn), { includeMetadataChanges: true }, (snap) => {
      const m = new Map();
      snap.forEach((d) => m.set(d.id, { id: d.id, ...d.data() }));
      state.data[navn] = m;
      state.lastet.add(navn);
      if (!snap.metadata.fromCache) state.fraServer.add(navn);
      varsle();
    }, (err) => {
      console.error(navn, err);
      state.feil = err;
      varsle();
    }));
  }
}
export function stoppLytting() {
  avmeldinger.forEach((f) => f());
  avmeldinger = [];
  for (const s of SAMLINGER) state.data[s] = new Map();
  state.lastet.clear(); state.fraServer.clear(); state.feil = null;
}
export const alleLastet = () => SAMLINGER.every((s) => state.lastet.has(s));
export const synkronisert = () => SAMLINGER.every((s) => state.fraServer.has(s));

// ── Skriving ────────────────────────────────────────────────
function skriv(p) {
  p.catch((e) => {
    console.error(e);
    melding(e.code === 'permission-denied' ? 'Ingen tilgang til å lagre.' : `Kunne ikke lagre: ${e.message}`, true);
  });
}
export function lagreNy(samling, id, data) { skriv(setDoc(doc(db, samling, id), data)); return id; }
export function oppdater(samling, id, endringer) { skriv(updateDoc(doc(db, samling, id), endringer)); }
export function slett(samling, id) { skriv(deleteDoc(doc(db, samling, id))); }
export function nyBatch() { return writeBatch(db); }
export function batchSett(batch, samling, id, data) { batch.set(doc(db, samling, id), data); }
export function batchOppdater(batch, samling, id, data) { batch.update(doc(db, samling, id), data); }
export function batchSlett(batch, samling, id) { batch.delete(doc(db, samling, id)); }
export function sendBatch(batch) { skriv(batch.commit()); }

// ── Oppslag ─────────────────────────────────────────────────
const liste = (samling) => [...state.data[samling].values()];
export const hent = (samling, id) => state.data[samling].get(id);
export const sykkel = (id) => hent('sykler', id);
export const alleSykler = () => liste('sykler').sort((a, b) => (a.navn || '').localeCompare(b.navn || '', 'nb'));
export const aktiveSykler = () => alleSykler().filter((s) => s.status !== 'arkivert');

const katalogRekkefolge = Object.fromEntries(katalog.map((k, i) => [k.id, i]));
export const katalogKategori = (id) => katalog.find((k) => k.id === id);
export const kategoriNavn = (id) => katalogKategori(id)?.navn || id || '';

export function komponenter(sykkelId) {
  return liste('komponenter').filter((k) => k.sykkelId === sykkelId)
    .sort((a, b) => (katalogRekkefolge[a.kategori] ?? 999) - (katalogRekkefolge[b.kategori] ?? 999)
      || (a.opprettet || '').localeCompare(b.opprettet || ''));
}
export const synlighet = (k) => k.synlighet || katalogKategori(k.kategori)?.synlighet || 'sekundær';

export function dekksett(sykkelId) {
  return liste('dekk').filter((d) => d.sykkelId === sykkelId)
    .sort((a, b) => (a.status === 'montert' ? 0 : 1) - (b.status === 'montert' ? 0 : 1));
}
export const monterteDekk = (sykkelId) => dekksett(sykkelId).filter((d) => d.status === 'montert');
export const ekstrautstyr = (sykkelId) => liste('ekstrautstyr').filter((e) => e.sykkelId === sykkelId)
  .sort((a, b) => (a.navn || '').localeCompare(b.navn || '', 'nb'));
export const egneVerktoy = (sykkelId) => liste('verktoy').filter((v) => v.sykkelId === sykkelId)
  .sort((a, b) => (a.navn || '').localeCompare(b.navn || '', 'nb'));

export function logg(filter = {}) {
  return liste('logg')
    .filter((l) => (!filter.sykkelId || l.sykkelId === filter.sykkelId)
      && (!filter.objektId || l.objekt?.id === filter.objektId))
    .sort((a, b) => (b.dato || '').localeCompare(a.dato || '') || (b.opprettet || '').localeCompare(a.opprettet || ''));
}
export function sisteLogg(sykkelId) { return logg({ sykkelId })[0] || null; }

export const handlingNavn = (id) => handlinger.find((x) => x.id === id)?.navn || id;
export function brukerNavn(r) {
  if (!r) return '';
  return brukere[r.uid] || (r.epost ? r.epost.split('@')[0] : '');
}

// Kort beskrivelse av et dekksett: «Schwalbe G-One · 40-622 · tubeless»
export function dekkTittel(d) {
  return tekstAv(d.merke, d.modell) || 'Dekk';
}
// Ventiltype: id → navn, og tolking av fritekst fra import.
export const ventilNavn = (id) => ventiltyper.find((v) => v.id === id)?.navn || id || '';
export function tolkVentil(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  if (/schrader|bil/i.test(s)) return 'schrader';
  if (/dunlop|vanlig|wood|blitz/i.test(s)) return 'dunlop';
  if (/presta|racer|sclaverand|fransk/i.test(s)) return 'presta';
  return s;
}
// Ventilen på et dekksett (fra tubeless- eller slangeoppsettet).
export function dekkVentil(d) {
  const o = d?.oppsett === 'tubeless' ? d.tubeless : d?.slange;
  return { type: o?.ventil || '', lengde: o?.ventillengde || '' };
}
export function ventilTekst(d) {
  const v = dekkVentil(d);
  return [ventilNavn(v.type), v.lengde].filter(Boolean).join(' ');
}
// «Maxxis Rekon · 60-622 · tubeless · presta 44 mm» – ventilen vises alltid sammen med dimensjonen.
export function dekkKort(d) {
  return [dekkTittel(d), d.dimensjon, d.oppsett, ventilTekst(d)].filter(Boolean).join(' · ');
}
export function objektNavn(l) {
  if (!l.objekt) return '';
  return l.objekt.navn || kategoriNavn(l.objekt.kategori);
}

// ── Bremser ─────────────────────────────────────────────────
export function bremseInfo(s) {
  const type = s?.bremsesystem?.type || '';
  const vaeske = s?.bremsesystem?.vaeske || '';
  return {
    type, vaeske,
    hydraulisk: /hydraulisk/i.test(type),
    mekanisk: /mekanisk/i.test(type),
    skive: /skive/i.test(type),
    felg: /felg/i.test(type),
  };
}
export const erBremsekategori = (kat) => bremsekategorier.includes(kat);

// Kategorier i katalogen som passer for sykkelen.
export function katalogFor(s) {
  const b = bremseInfo(s);
  const harBrems = !!b.type;
  return katalog.filter((k) => {
    if (k.typer && !k.typer.includes(s.type)) return false;
    if (!k.krever || !harBrems) return true;
    return ({ skivebrems: b.skive, felgbrems: b.felg, hydraulisk: b.hydraulisk, mekanisk: b.mekanisk })[k.krever] ?? true;
  });
}

// ── Egenskaper ved sykkelen (til sjekklister) ──────────────
export function egenskaper(sykkelId) {
  const s = sykkel(sykkelId);
  const b = bremseInfo(s);
  const komp = komponenter(sykkelId);
  return {
    tubeless: monterteDekk(sykkelId).some((d) => d.oppsett === 'tubeless'),
    demper: komp.some((k) => k.kategori === 'gaffel' || k.kategori === 'bakdemper'),
    hydraulisk: b.hydraulisk,
    skivebrems: b.skive,
    lys: ekstrautstyr(sykkelId).some((e) => /lys|lykt/i.test(e.navn || '')),
  };
}

// ── Intervaller, holdbarhet, kjedemåling ───────────────────
// Intervallet regnes fra siste bytte/vedlikehold/service/lufting, ellers fra monteringsdato.
export function intervallStatus(k) {
  if (!k.intervallMnd) return null;
  const datoer = [k.montert, ...logg({ objektId: k.id })
    .filter((l) => nullstillerIntervall.includes(l.handling)).map((l) => l.dato)].filter(Boolean).sort();
  const fra = datoer[datoer.length - 1];
  if (!fra) return null;
  const forfall = leggTilMnd(fra, Number(k.intervallMnd));
  return { fra, forfall, forfalt: forfall <= iDag() };
}
export function forfalteKomponenter() {
  const ut = [];
  for (const s of aktiveSykler()) {
    for (const k of komponenter(s.id)) {
      const st = intervallStatus(k);
      if (st?.forfalt) ut.push({ sykkel: s, komponent: k, ...st });
    }
  }
  return ut.sort((a, b) => a.forfall.localeCompare(b.forfall));
}
// Hvor lenge tidligere eksemplarer holdt, nyest først. [{varighet:'18 mnd', fra, til}]
export function holdbarhet(objektId) {
  return logg({ objektId }).filter((l) => l.handling === 'bytte' && l.forrige?.montert && l.dato)
    .map((l) => ({ fra: l.forrige.montert, til: l.dato, varighet: varighet(l.forrige.montert, l.dato), mnd: mndMellom(l.forrige.montert, l.dato) }));
}
// Kjedemålinger siden kjeden sist ble byttet, eldst først.
export function kjedemalinger(k) {
  const alle = logg({ objektId: k.id });
  const fra = k.montert || '';
  return alle.filter((l) => l.handling === 'kjedemaling' && l.kjedemaling !== null && l.kjedemaling !== undefined
    && (l.dato || '') >= fra).reverse();
}

// ── Sesongsjekk ─────────────────────────────────────────────
export const sjekklisteId = (sykkelId, sesong) => `${sykkelId}_${sesong.aar}_${sesong.periode === 'vår' ? 'var' : 'host'}`;
export function sesongStatus(sykkelId, sesong) {
  const ferdig = logg({ sykkelId }).some((l) => l.handling === 'sesongsjekk'
    && l.sesong?.periode === sesong.periode && l.sesong?.aar === sesong.aar);
  if (ferdig) return 'ferdig';
  const sl = hent('sjekklister', sjekklisteId(sykkelId, sesong));
  if (sl?.status === 'ferdig') return 'ferdig';
  return sl ? 'påbegynt' : 'ikke startet';
}

// ── Handleliste ─────────────────────────────────────────────
// Én linje per ting som er markert «bør byttes».
export function handlelisteLinjer() {
  const ut = [];
  for (const k of liste('komponenter')) {
    if (k.borByttes) ut.push({ type: 'komponent', element: null, obj: k, sykkelId: k.sykkelId, flagg: k.borByttes });
  }
  for (const d of liste('dekk')) {
    for (const el of ['dekk', 'slange', 'vaeske']) {
      if (d.borByttes?.[el]) ut.push({ type: 'dekk', element: el, obj: d, sykkelId: d.sykkelId, flagg: d.borByttes[el] });
    }
  }
  return ut;
}

// ── Loggføring med virkninger ──────────────────────────────
function registrertAv() {
  const u = auth.currentUser;
  return { uid: u?.uid || '', epost: u?.email || '' };
}
export function objektRef(type, obj) {
  if (!obj) return null;
  if (type === 'komponent') return { type, id: obj.id, kategori: obj.kategori, navn: kategoriNavn(obj.kategori) };
  if (type === 'dekk') return { type, id: obj.id, kategori: 'dekk', navn: `Dekk: ${dekkTittel(obj)}` };
  if (type === 'ekstrautstyr') return { type, id: obj.id, kategori: 'ekstrautstyr', navn: obj.navn || 'Ekstrautstyr' };
  return null;
}

// Lagrer en loggføring og gjør endringene som følger av den.
// Felter: sykkelId, objektType, objekt, dato, handling, utfortAv, tekst, kjedemaling, sesong, nySpek, element
export function loggfor(f) {
  const data = {
    sykkelId: f.sykkelId,
    objekt: objektRef(f.objektType, f.objekt),
    dato: f.dato || iDag(),
    handling: f.handling,
    utfortAv: f.utfortAv || 'selv',
    tekst: f.tekst || '',
    kjedemaling: f.kjedemaling ?? null,
    sesong: f.sesong || null,
    forrige: null,
    registrertAv: registrertAv(),
    opprettet: new Date().toISOString(),
  };
  const o = f.objekt;

  if (f.handling === 'bytte' && f.objektType === 'komponent' && o) {
    data.forrige = { merke: o.merke || '', modell: o.modell || '', delenummer: o.delenummer || '', storrelse: o.storrelse || '', montert: o.montert || '' };
    const endr = { montert: data.dato, borByttes: null };
    if (f.nySpek) Object.assign(endr, f.nySpek, { kilde: 'manuell', verifisert: true });
    oppdater('komponenter', o.id, endr);
  }
  if (f.handling === 'bytte' && f.objektType === 'dekk' && o && f.element !== 'sesong') {
    const el = f.element || 'dekk';
    const endr = dekkFlagg(o, el, null);
    if (el === 'dekk') {
      data.forrige = { merke: o.merke || '', modell: o.modell || '', delenummer: '', storrelse: o.dimensjon || '', montert: o.forsteMontering || '' };
      endr.forsteMontering = data.dato;
      if (f.nySpek) Object.assign(endr, f.nySpek);
    }
    if (!data.tekst) data.tekst = el === 'slange' ? 'Ny slange' : el === 'vaeske' ? 'Ny tubeless-væske' : 'Nytt dekk';
    oppdater('dekk', o.id, endr);
  }
  if (f.handling === 'tubeless' && f.objektType === 'dekk' && o) {
    const endr = { ...dekkFlagg(o, 'vaeske', null) };
    if (o.tubeless && typeof o.tubeless === 'object') endr['tubeless.sistPafylt'] = data.dato;
    else endr.tubeless = { sistPafylt: data.dato };
    oppdater('dekk', o.id, endr);
  }
  if (f.handling === 'bytte' && f.objektType === 'ekstrautstyr' && o) {
    data.forrige = { merke: o.merke || '', modell: o.modell || '', delenummer: o.spesifikasjon || '', storrelse: '', montert: o.montert || '' };
    oppdater('ekstrautstyr', o.id, { montert: data.dato, ...(f.nySpek || {}) });
  }
  return lagreNy('logg', nyId(), data);
}

// Endring av ett «bør byttes»-flagg på et dekksett (dekk, slange eller vaeske).
export function dekkFlagg(d, element, verdi) {
  if (d.borByttes && typeof d.borByttes === 'object') return { [`borByttes.${element}`]: verdi };
  return { borByttes: { [element]: verdi } };
}

// Bytt mellom dekksett (f.eks. sommer → vinter) i én handling.
export function monterDekksett(d, dato = iDag(), utfortAv = 'selv') {
  const overlapper = (p, q) => p === 'par' || q === 'par' || p === q;
  const ned = monterteDekk(d.sykkelId).filter((x) => x.id !== d.id && overlapper(x.posisjon, d.posisjon));
  ned.forEach((x) => oppdater('dekk', x.id, { status: 'lager' }));
  const endr = { status: 'montert' };
  if (!d.forsteMontering) endr.forsteMontering = dato;
  oppdater('dekk', d.id, endr);
  const tekst = ned.length
    ? `Byttet fra ${ned.map(dekkKort).join(' og ')} til ${dekkKort(d)} (${d.sesong || ''})`
    : `Monterte ${dekkKort(d)} (${d.sesong || ''})`;
  loggfor({ sykkelId: d.sykkelId, objektType: 'dekk', objekt: d, dato, handling: 'bytte', utfortAv, tekst, element: 'sesong' });
}
