// «Før tur»: sjekkpunkter per sykkel og pakkeliste generert fra registeret.
import { turpunkter } from '../konfig/sjekklister.js';
import { fasteLinjer } from '../konfig/pakkeliste.js';
import {
  hent, sykkel as hentSykkel, komponenter, monterteDekk, dekkVentil, ventilNavn,
} from './data.js';
import { filtrerPunkter } from './sider/sjekkliste.js';
import { regelTreff } from './sider/sykkel.js';
import { iDag, dagerMellom, tekstAv as tekstAvDeler } from './util.js';

export const turSykler = (tur) => (tur.sykkelIder || []).map(hentSykkel).filter(Boolean);
export const turPunkter = (sykkelId) => filtrerPunkter(turpunkter, sykkelId);

// Kort nøkkel uten punktum (brukes som feltnavn i Firestore).
export function nokkel(tekst) {
  let x = 5381;
  for (const c of String(tekst)) x = ((x * 33) ^ c.codePointAt(0)) >>> 0;
  return `p${x.toString(36)}`;
}

// Antall gir fra kjedens størrelse/modell: «12-speed» → '12-speed', «singlespeed» → 'singlespeed'.
function antallGir(k) {
  const t = [k.storrelse, k.modell, k.notat].join(' ');
  if (/single ?speed|enkeltgir|\b1-speed|\bss\b/i.test(t)) return 'singlespeed';
  const m = /(\d{1,2})\s*-?\s*(speed|sp\b|gir|delt|v\b|s\b|x\b)/i.exec(t);
  return m ? `${m[1]}-speed` : '';
}

// Lager pakkelisten. Like linjer slås sammen på tvers av syklene.
// Returnerer [{ gruppe, linjer: [{ nokkel, tekst, antall, sykler: [navn], visAntall }] }]
export function pakkeliste(tur) {
  const grupper = new Map();
  const legg = (gruppe, tekst, sykkelNavn, visAntall = true) => {
    if (!grupper.has(gruppe)) grupper.set(gruppe, new Map());
    const g = grupper.get(gruppe);
    const n = nokkel(`${gruppe}|${tekst.toLowerCase()}`);
    if (!g.has(n)) g.set(n, { nokkel: n, tekst, antall: 0, sykler: [], visAntall });
    const linje = g.get(n);
    linje.antall += 1;
    if (sykkelNavn && !linje.sykler.includes(sykkelNavn)) linje.sykler.push(sykkelNavn);
  };
  const ventiler = new Set();

  for (const s of turSykler(tur)) {
    const navn = s.navn;
    const dekk = monterteDekk(s.id);
    // Reserveslanger: én per ulik dimensjon/ventil på sykkelen (også for tubeless, som reserve).
    const slanger = new Set();
    for (const d of dekk) {
      const v = dekkVentil(d);
      if (v.type) ventiler.add(v.type);
      const dim = (d.oppsett === 'slange' && d.slange?.dimensjon) || d.dimensjon || 'dimensjon ikke registrert';
      slanger.add(tekstAvDeler('Slange', dim, ventilNavn(v.type), v.lengde));
    }
    if (!dekk.length) slanger.add('Slange (dekk ikke registrert)');
    slanger.forEach((t) => legg('Slanger og dekk', t, navn));
    // Tubeless
    for (const d of dekk.filter((x) => x.oppsett === 'tubeless')) {
      legg('Slanger og dekk', 'Tubeless-plugger', navn, false);
      legg('Slanger og dekk', tekstAvDeler('Tubeless-væske', d.tubeless?.vaeske), navn, false);
    }
    const komp = komponenter(s.id);
    // Kjedelås
    for (const k of komp.filter((x) => x.kategori === 'kjede')) {
      const gir = antallGir(k);
      legg('Deler', gir ? `Kjedelås ${gir}` : 'Kjedelås (antall gir ikke registrert)', navn);
    }
    // Bremseklosser: ett sett per ulik type på sykkelen
    const klosser = new Set(komp.filter((x) => /^bremseklosser/.test(x.kategori))
      .map((k) => (k.merke || k.modell || k.delenummer
        ? tekstAvDeler('Bremseklosser', k.merke, k.modell, k.delenummer ? `(${k.delenummer})` : '')
        : 'Bremseklosser (type ikke registrert)')));
    klosser.forEach((t) => legg('Deler', t, navn));
    // Girhenger
    for (const k of komp.filter((x) => x.kategori === 'girhenger')) {
      const tekst = [k.merke, k.modell, k.delenummer, k.storrelse].join(' ');
      legg('Deler', /udh/i.test(tekst) ? 'Girhenger UDH' : tekstAvDeler('Girhenger', k.merke, k.modell, k.delenummer, k.storrelse), navn);
    }
    // Verktøy fra verktøy-mappingen
    const verktoy = new Set();
    for (const { regel } of regelTreff(s)) (regel.tur || []).forEach((v) => verktoy.add(v));
    verktoy.forEach((v) => legg('Verktøy', v, navn, false));
  }
  // Ulike ventiltyper: pumpe som passer alle
  if (ventiler.size > 1) {
    legg('Verktøy', `Pumpe/pumpehode som passer ${[...ventiler].map(ventilNavn).join(' og ')} (eller ventiladapter)`, null, false);
  }
  fasteLinjer.forEach((t) => legg('Faste', t, null, false));
  (tur.egne || []).forEach((e) => {
    if (!grupper.has('Egne linjer')) grupper.set('Egne linjer', new Map());
    grupper.get('Egne linjer').set(e.id, { nokkel: e.id, tekst: e.tekst, antall: 1, sykler: [], visAntall: false, egen: true });
  });
  return [...grupper.entries()].map(([gruppe, m]) => ({ gruppe, linjer: [...m.values()] }));
}

export function linjeTekst(l) {
  return `${l.visAntall && l.antall > 1 ? `${l.antall} × ` : ''}${l.tekst}${l.sykler.length ? ` — ${l.sykler.join(', ')}` : ''}`;
}

// Hvor mye som gjenstår: sjekkpunkter som ikke er krysset av + pakkelinjer som ikke er pakket.
export function gjenstaar(tur) {
  let n = 0;
  for (const s of turSykler(tur)) n += turPunkter(s.id).filter((p) => !tur.sjekk?.[s.id]?.[p.id]).length;
  for (const g of pakkeliste(tur)) n += g.linjer.filter((l) => !tur.pakket?.[l.nokkel]).length;
  return n;
}

// Turer med dato i dag eller senere, nærmeste først.
export function kommendeTurer(alle) {
  return alle.filter((t) => t.dato && t.dato >= iDag()).sort((a, b) => a.dato.localeCompare(b.dato));
}
export function dagerTil(tur) {
  const d = dagerMellom(iDag(), tur.dato);
  return d === 0 ? 'i dag' : d === 1 ? 'i morgen' : `om ${d} dager`;
}
export { hent };
