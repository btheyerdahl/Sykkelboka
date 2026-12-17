// Felles skjemaer i modalvindu: sykkel, komponent, dekk, ekstrautstyr, logg, «bør byttes».
import {
  h, apneModal, felt, tekstfelt, tallfelt, datofelt, tekstomrade, velger, skjemaVerdier,
  iDag, melding, nyId, tolkTall, visTall, bekreft, tekstAv, visDato,
} from './util.js';
import {
  sykkeltyper, bremsetyper, bremsevaesker, handlinger, kjedeTerskel,
  dekksesonger, dekkposisjoner, slangetyper, ventiltyper,
} from '../konfig/innstillinger.js';
import { katalog } from '../konfig/komponentkatalog.js';
import {
  alleSykler, aktiveSykler, sykkel as hentSykkel, komponenter, dekksett, ekstrautstyr, katalogFor,
  katalogKategori, kategoriNavn, lagreNy, oppdater, slett, loggfor, dekkTittel, dekkKort, dekkFlagg,
  bremseInfo, erBremsekategori, kjedemalinger, objektRef,
} from './data.js';

// Liten boks som viser bremsesystem og væsketype. Vises der bremser omtales.
export function bremseBoks(s) {
  const b = bremseInfo(s);
  if (!b.type && !b.vaeske) return h('div', { class: 'bremseboks' }, 'Bremsesystem er ikke registrert.');
  return h('div', { class: 'bremseboks' },
    h('span', {}, b.type || 'Bremsesystem ukjent'),
    b.vaeske && b.vaeske !== 'ikke relevant' ? h('strong', {}, ` · Væske: ${b.vaeske}`) : null);
}

function skjema(onSubmit, ...innhold) {
  const f = h('form', { class: 'skjema', onsubmit: (e) => { e.preventDefault(); onSubmit(skjemaVerdier(f), f); } }, ...innhold);
  return f;
}
const lagreKnapper = (lukk, tekst = 'Lagre') => h('div', { class: 'knapper' },
  h('button', { class: 'knapp', type: 'submit' }, tekst),
  h('button', { class: 'knapp sekundaer', type: 'button', onclick: () => lukk() }, 'Avbryt'));
const utfortAvFelt = (verdi = 'selv') => felt('Utført av', h('div', { class: 'radio-rad' },
  ...['selv', 'verksted'].map((v) => h('label', { class: 'radio' },
    h('input', { type: 'radio', name: 'utfortAv', value: v, checked: v === verdi }), v === 'selv' ? 'Selv' : 'Verksted'))));

// ── Sykkel ──────────────────────────────────────────────────
export function sykkelSkjema(s = null, vedLagret) {
  const eiere = [...new Set(alleSykler().map((x) => x.eier).filter(Boolean))];
  const ref = s?.referanse || {};
  const demperFelt = (pre, r = {}) => h('div', { class: 'rad4' },
    felt('Lufttrykk', tekstfelt(`${pre}.lufttrykk`, r.lufttrykk, { placeholder: 'psi' })),
    felt('Sag (%)', tekstfelt(`${pre}.sag`, r.sag)),
    felt('Rebound', tekstfelt(`${pre}.rebound`, r.rebound, { placeholder: 'klikk' })),
    felt('Kompresjon', tekstfelt(`${pre}.kompresjon`, r.kompresjon, { placeholder: 'klikk' })));
  apneModal(s ? 'Rediger sykkel' : 'Ny sykkel', (lukk) => skjema((v) => {
    if (!v.navn) { melding('Navn må fylles ut', true); return; }
    const data = {
      navn: v.navn, eier: v.eier, type: v.type, merke: v.merke, modell: v.modell, aarsmodell: v.aarsmodell,
      rammestorrelse: v.rammestorrelse, rammenummer: v.rammenummer, kjopsdato: v.kjopsdato, notat: v.notat,
      bremsesystem: { type: v.bremsetype, vaeske: v.vaeske },
      referanse: {
        demperForan: { lufttrykk: v['df.lufttrykk'], sag: v['df.sag'], rebound: v['df.rebound'], kompresjon: v['df.kompresjon'] },
        demperBak: { lufttrykk: v['db.lufttrykk'], sag: v['db.sag'], rebound: v['db.rebound'], kompresjon: v['db.kompresjon'] },
      },
    };
    let id = s?.id;
    if (s) oppdater('sykler', id, data);
    else {
      id = nyId();
      lagreNy('sykler', id, { ...data, status: 'aktiv', opprettet: new Date().toISOString() });
    }
    lukk();
    melding('Lagret');
    vedLagret?.(id);
  },
  felt('Navn/kallenavn', tekstfelt('navn', s?.navn, { required: true })),
  felt('Eier', tekstfelt('eier', s?.eier, { list: 'eiere' })),
  h('datalist', { id: 'eiere' }, eiere.map((e) => h('option', { value: e }))),
  felt('Type', velger('type', sykkeltyper, s?.type || 'sti')),
  h('div', { class: 'rad2' }, felt('Merke', tekstfelt('merke', s?.merke)), felt('Modell', tekstfelt('modell', s?.modell))),
  h('div', { class: 'rad2' }, felt('Årsmodell', tekstfelt('aarsmodell', s?.aarsmodell, { inputmode: 'numeric' })),
    felt('Rammestørrelse', tekstfelt('rammestorrelse', s?.rammestorrelse))),
  felt('Rammenummer', tekstfelt('rammenummer', s?.rammenummer)),
  felt('Kjøpsdato', datofelt('kjopsdato', s?.kjopsdato)),
  h('h3', {}, 'Bremser'),
  felt('Bremsesystem', velger('bremsetype', bremsetyper, s?.bremsesystem?.type, '– velg –')),
  felt('Bremsevæske', velger('vaeske', bremsevaesker, s?.bremsesystem?.vaeske, '– velg –'),
    'Feil væske ødelegger pakningene. DOT og mineralolje kan ikke blandes.'),
  h('h3', {}, 'Referanseverdier for dempere'),
  h('p', { class: 'hjelp' }, 'Alle felt er valgfrie. Dekktrykk legges på hvert dekksett.'),
  h('h4', {}, 'Demper foran'), demperFelt('df', ref.demperForan),
  h('h4', {}, 'Demper bak'), demperFelt('db', ref.demperBak),
  felt('Notat', tekstomrade('notat', s?.notat)),
  lagreKnapper(lukk)));
}

// ── Komponent ───────────────────────────────────────────────
export function komponentSkjema(sykkelId, k = null) {
  const s = hentSykkel(sykkelId);
  const kategorier = katalogFor(s);
  if (k && !kategorier.some((x) => x.id === k.kategori)) kategorier.push(katalogKategori(k.kategori) || { id: k.kategori, navn: k.kategori });
  apneModal(k ? `Rediger: ${kategoriNavn(k.kategori)}` : 'Ny del', (lukk) => skjema((v) => {
    const data = {
      kategori: v.kategori, merke: v.merke, modell: v.modell, delenummer: v.delenummer, storrelse: v.storrelse,
      montert: v.montert, intervallMnd: tolkTall(v.intervallMnd), notat: v.notat,
    };
    if (k) oppdater('komponenter', k.id, data);
    else lagreNy('komponenter', nyId(), {
      ...data, sykkelId, synlighet: null, kilde: 'manuell', verifisert: true, borByttes: null, opprettet: new Date().toISOString(),
    });
    lukk(); melding('Lagret');
  },
  felt('Kategori', velger('kategori', kategorier, k?.kategori || kategorier[0]?.id)),
  h('div', { class: 'rad2' }, felt('Merke', tekstfelt('merke', k?.merke)), felt('Modell', tekstfelt('modell', k?.modell))),
  felt('Delenummer', tekstfelt('delenummer', k?.delenummer, { autocapitalize: 'characters' })),
  felt('Størrelse/standard', tekstfelt('storrelse', k?.storrelse, { placeholder: 'f.eks. 12-speed, 180 mm 6-bolt, BSA 68 mm' })),
  felt('Monteringsdato', datofelt('montert', k?.montert)),
  felt('Intervall (måneder)', tallfelt('intervallMnd', k?.intervallMnd ?? ''), 'Tomt = ingen påminnelse.'),
  felt('Notat', tekstomrade('notat', k?.notat)),
  lagreKnapper(lukk),
  k ? h('button', { type: 'button', class: 'knapp fare', onclick: async () => {
    if (await bekreft(`Slette ${kategoriNavn(k.kategori)}? Loggføringene beholdes.`, 'Slett')) { slett('komponenter', k.id); lukk(); }
  } }, 'Slett delen') : null));
}

// ── Dekksett ────────────────────────────────────────────────
export function dekkSkjema(sykkelId, d = null) {
  apneModal(d ? 'Rediger dekksett' : 'Nytt dekksett', (lukk) => {
    const tl = d?.tubeless || {}, sl = d?.slange || {};
    const tubelessDel = h('div', { class: 'gruppe' },
      h('div', { class: 'rad2' }, felt('Ventiltype', velger('tl.ventil', ventiltyper, tl.ventil || 'presta')),
        felt('Ventillengde', tekstfelt('tl.ventillengde', tl.ventillengde, { placeholder: 'f.eks. 44 mm' }))),
      felt('Tubeless-væske', tekstfelt('tl.vaeske', tl.vaeske)),
      felt('Sist påfylt', datofelt('tl.sistPafylt', tl.sistPafylt)));
    const slangeDel = h('div', { class: 'gruppe' },
      h('div', { class: 'rad2' }, felt('Slangetype', velger('sl.type', slangetyper, sl.type || 'butyl')),
        felt('Slangedimensjon', tekstfelt('sl.dimensjon', sl.dimensjon))),
      h('div', { class: 'rad2' }, felt('Ventiltype', velger('sl.ventil', ventiltyper, sl.ventil || 'presta')),
        felt('Ventillengde', tekstfelt('sl.ventillengde', sl.ventillengde, { placeholder: 'f.eks. 60 mm' }))));
    const oppsettVelger = velger('oppsett', [{ id: 'tubeless', navn: 'Tubeless' }, { id: 'slange', navn: 'Slange' }], d?.oppsett || 'tubeless');
    const visOppsett = () => {
      const t = oppsettVelger.value === 'tubeless';
      tubelessDel.hidden = !t; slangeDel.hidden = t;
      tubelessDel.querySelectorAll('input,select').forEach((e) => { e.disabled = !t; });
      slangeDel.querySelectorAll('input,select').forEach((e) => { e.disabled = t; });
    };
    oppsettVelger.addEventListener('change', visOppsett);
    const f = skjema((v) => {
      const data = {
        posisjon: v.posisjon, merke: v.merke, modell: v.modell, dekktype: v.dekktype, dimensjon: v.dimensjon,
        sesong: v.sesong, trykk: { foran: v['trykk.foran'], bak: v['trykk.bak'] }, oppsett: v.oppsett,
        tubeless: v.oppsett === 'tubeless' ? { ventil: v['tl.ventil'], ventillengde: v['tl.ventillengde'], vaeske: v['tl.vaeske'], sistPafylt: v['tl.sistPafylt'] } : null,
        slange: v.oppsett === 'slange' ? { type: v['sl.type'], dimensjon: v['sl.dimensjon'], ventil: v['sl.ventil'], ventillengde: v['sl.ventillengde'] } : null,
        forsteMontering: v.forsteMontering, status: v.status, notat: v.notat,
      };
      if (d) oppdater('dekk', d.id, data);
      else lagreNy('dekk', nyId(), { ...data, sykkelId, borByttes: {}, opprettet: new Date().toISOString() });
      lukk(); melding('Lagret');
    },
    h('div', { class: 'rad2' }, felt('Posisjon', velger('posisjon', dekkposisjoner, d?.posisjon || 'par')),
      felt('Sesong', velger('sesong', dekksesonger, d?.sesong || 'sommer'))),
    h('div', { class: 'rad2' }, felt('Merke', tekstfelt('merke', d?.merke)), felt('Modell', tekstfelt('modell', d?.modell))),
    felt('Dekktype', tekstfelt('dekktype', d?.dekktype, { placeholder: 'f.eks. tubeless ready, clincher, slitebane' })),
    felt('Dimensjon', tekstfelt('dimensjon', d?.dimensjon, { placeholder: 'f.eks. 40-622 (700x40c)' })),
    h('div', { class: 'rad2' }, felt('Trykk foran', tekstfelt('trykk.foran', d?.trykk?.foran, { placeholder: 'bar/psi' })),
      felt('Trykk bak', tekstfelt('trykk.bak', d?.trykk?.bak, { placeholder: 'bar/psi' }))),
    felt('Oppsett', oppsettVelger), tubelessDel, slangeDel,
    felt('Første montering', datofelt('forsteMontering', d?.forsteMontering)),
    felt('Status', velger('status', [{ id: 'montert', navn: 'Montert' }, { id: 'lager', navn: 'På lager' }], d?.status || 'montert')),
    felt('Notat', tekstomrade('notat', d?.notat)),
    lagreKnapper(lukk),
    d ? h('button', { type: 'button', class: 'knapp fare', onclick: async () => {
      if (await bekreft('Slette dette dekksettet? Loggføringene beholdes.', 'Slett')) { slett('dekk', d.id); lukk(); }
    } }, 'Slett dekksettet') : null);
    visOppsett();
    return f;
  });
}

// ── Ekstrautstyr ────────────────────────────────────────────
export function ekstrautstyrSkjema(sykkelId, e = null) {
  apneModal(e ? 'Rediger ekstrautstyr' : 'Nytt ekstrautstyr', (lukk) => skjema((v) => {
    if (!v.navn) { melding('Navn må fylles ut', true); return; }
    const data = { navn: v.navn, merke: v.merke, modell: v.modell, spesifikasjon: v.spesifikasjon, montert: v.montert, notat: v.notat };
    if (e) oppdater('ekstrautstyr', e.id, data);
    else lagreNy('ekstrautstyr', nyId(), { ...data, sykkelId, opprettet: new Date().toISOString() });
    lukk(); melding('Lagret');
  },
  felt('Navn', tekstfelt('navn', e?.navn, { list: 'utstyrsnavn', required: true })),
  h('datalist', { id: 'utstyrsnavn' }, ['Lys foran', 'Lys bak', 'Skjermer', 'Bagasjebrett', 'Ringeklokke', 'Sykkelcomputer', 'Barnesete', 'Lås', 'Støtte']
    .map((n) => h('option', { value: n }))),
  h('div', { class: 'rad2' }, felt('Merke', tekstfelt('merke', e?.merke)), felt('Modell', tekstfelt('modell', e?.modell))),
  felt('Delenummer/spesifikasjon', tekstfelt('spesifikasjon', e?.spesifikasjon)),
  felt('Monteringsdato', datofelt('montert', e?.montert)),
  felt('Notat', tekstomrade('notat', e?.notat)),
  lagreKnapper(lukk),
  e ? h('button', { type: 'button', class: 'knapp fare', onclick: async () => {
    if (await bekreft(`Slette ${e.navn}?`, 'Slett')) { slett('ekstrautstyr', e.id); lukk(); }
  } }, 'Slett') : null));
}

// ── «Bør byttes» ────────────────────────────────────────────
// type: 'komponent' eller 'dekk'. element (dekk): 'dekk' | 'slange' | 'vaeske' (velges i skjemaet hvis tomt).
export function borByttesSkjema(type, obj, element = null) {
  const s = hentSykkel(obj.sykkelId);
  const tittel = type === 'komponent' ? kategoriNavn(obj.kategori) : dekkTittel(obj);
  const elementer = [{ id: 'dekk', navn: 'Dekket' }, { id: 'slange', navn: 'Slange' }, { id: 'vaeske', navn: 'Tubeless-væske' }]
    .filter((x) => x.id === 'dekk' || (x.id === 'slange' && obj.oppsett === 'slange') || (x.id === 'vaeske' && obj.oppsett === 'tubeless'));
  apneModal(`Bør byttes: ${tittel}`, (lukk) => skjema((v) => {
    const flagg = { status: 'bør byttes', kommentar: v.kommentar, dato: iDag() };
    if (type === 'komponent') oppdater('komponenter', obj.id, { borByttes: flagg });
    else oppdater('dekk', obj.id, dekkFlagg(obj, v.element || element || 'dekk', flagg));
    lukk(); melding('Lagt på handlelisten');
  },
  type === 'komponent' && erBremsekategori(obj.kategori) ? bremseBoks(s) : null,
  type === 'dekk' && !element ? felt('Hva skal byttes?', velger('element', elementer, 'dekk')) : null,
  felt('Kommentar (valgfritt)', tekstomrade('kommentar', '', { rows: 2 })),
  lagreKnapper(lukk, 'Legg på handlelisten')));
}

// ── Loggføring ──────────────────────────────────────────────
// valg: { sykkelId, objektType, objektId, handling, element, etterLagring }
export function loggSkjema(valg = {}) {
  apneModal(valg.handling === 'bytte' ? 'Logg bytte' : 'Logg vedlikehold', (lukk) => {
    const sykkelVelger = velger('sykkelId', aktiveSykler().map((s) => ({ id: s.id, navn: s.navn })), valg.sykkelId || '', valg.sykkelId ? null : '– velg sykkel –');
    const objektVelger = h('select', { name: 'objekt' });
    const handlingVelger = velger('handling', handlinger.filter((x) => x.id !== 'sesongsjekk'), valg.handling || 'vedlikehold');
    const ekstra = h('div', {});

    const fyllObjekter = () => {
      const sid = sykkelVelger.value;
      objektVelger.replaceChildren(h('option', { value: '' }, 'Hele sykkelen'));
      if (!sid) return;
      const gruppe = (navn, liste) => liste.length && objektVelger.append(h('optgroup', { label: navn }, liste));
      gruppe('Deler', komponenter(sid).map((k) => h('option', { value: `komponent:${k.id}` }, tekstAv(kategoriNavn(k.kategori), k.merke ? `– ${tekstAv(k.merke, k.modell)}` : ''))));
      gruppe('Dekk', dekksett(sid).map((d) => h('option', { value: `dekk:${d.id}` }, `${dekkKort(d)} (${d.status === 'montert' ? 'montert' : 'lager'})`)));
      gruppe('Ekstrautstyr', ekstrautstyr(sid).map((e) => h('option', { value: `ekstrautstyr:${e.id}` }, e.navn)));
      if (valg.objektId) objektVelger.value = `${valg.objektType}:${valg.objektId}`;
    };
    const valgtObjekt = () => {
      const [type, id] = (objektVelger.value || ':').split(':');
      if (!type) return { type: null, obj: null };
      const samling = type === 'komponent' ? 'komponenter' : type;
      const obj = (type === 'komponent' ? komponenter(sykkelVelger.value) : type === 'dekk' ? dekksett(sykkelVelger.value) : ekstrautstyr(sykkelVelger.value)).find((x) => x.id === id);
      return { type, obj, samling };
    };
    const visEkstra = () => {
      ekstra.replaceChildren();
      const { type, obj } = valgtObjekt();
      const handling = handlingVelger.value;
      const s = hentSykkel(sykkelVelger.value);
      if (type === 'komponent' && erBremsekategori(obj?.kategori) || handling === 'lufting') ekstra.append(bremseBoks(s));
      if (handling === 'kjedemaling') {
        const forrige = obj ? kjedemalinger(obj).slice(-1)[0] : null;
        ekstra.append(felt('Kjedemåling (%)', tallfelt('kjedemaling', '', { placeholder: 'f.eks. 0,5' }),
          `Terskel for bytte: ${visTall(kjedeTerskel)} %.${forrige ? ` Forrige: ${visTall(forrige.kjedemaling)} % (${visDato(forrige.dato)}).` : ''}`));
      }
      if (handling === 'bytte' && type === 'dekk') {
        ekstra.append(felt('Hva ble byttet?', velger('element', [{ id: 'dekk', navn: 'Dekket' }, { id: 'slange', navn: 'Slange' }, { id: 'vaeske', navn: 'Tubeless-væske' }], valg.element || 'dekk')));
      }
      if (handling === 'bytte' && (type === 'komponent' || type === 'dekk' || type === 'ekstrautstyr') && obj) {
        const spekFelt = type === 'komponent'
          ? [['merke', 'Merke'], ['modell', 'Modell'], ['delenummer', 'Delenummer'], ['storrelse', 'Størrelse/standard']]
          : type === 'dekk' ? [['merke', 'Merke'], ['modell', 'Modell'], ['dimensjon', 'Dimensjon']]
            : [['merke', 'Merke'], ['modell', 'Modell'], ['spesifikasjon', 'Spesifikasjon']];
        const spek = h('div', { class: 'gruppe', hidden: true }, spekFelt.map(([n, e]) => felt(e, tekstfelt(`ny.${n}`, obj[n]))),
          h('p', { class: 'hjelp' }, 'Den gamle spesifikasjonen lagres i loggen.'));
        const avkr = h('input', { type: 'checkbox', name: 'nySpekValgt', onchange: () => { spek.hidden = !avkr.checked; } });
        ekstra.append(h('label', { class: 'avkrysning' }, avkr, 'Den nye delen er annerledes (endre spesifikasjon)'), spek);
      }
    };
    sykkelVelger.addEventListener('change', () => { fyllObjekter(); visEkstra(); });
    objektVelger.addEventListener('change', visEkstra);
    handlingVelger.addEventListener('change', visEkstra);
    fyllObjekter(); visEkstra();

    return skjema(async (v) => {
      if (!v.sykkelId) { melding('Velg sykkel', true); return; }
      const { type, obj } = valgtObjekt();
      let kjede = null;
      if (v.handling === 'kjedemaling') {
        kjede = tolkTall(v.kjedemaling);
        if (kjede === null) { melding('Skriv inn kjedemålingen, f.eks. 0,5', true); return; }
      }
      let nySpek = null;
      if (v.nySpekValgt) {
        nySpek = {};
        for (const [n, verdi] of Object.entries(v)) if (n.startsWith('ny.')) nySpek[n.slice(3)] = verdi;
      }
      loggfor({
        sykkelId: v.sykkelId, objektType: type, objekt: obj, dato: v.dato, handling: v.handling,
        utfortAv: v.utfortAv, tekst: v.tekst, kjedemaling: kjede, nySpek, element: v.element,
      });
      lukk();
      melding('Loggført');
      if (kjede !== null && kjede > kjedeTerskel && type === 'komponent' && obj && !obj.borByttes) {
        if (await bekreft(`Kjeden er målt til ${visTall(kjede)} %, over terskelen på ${visTall(kjedeTerskel)} %. Markere kjeden som «bør byttes»?`, 'Marker bør byttes')) {
          oppdater('komponenter', obj.id, { borByttes: { status: 'bør byttes', kommentar: `Kjedemåling ${visTall(kjede)} %`, dato: iDag() } });
          melding('Lagt på handlelisten');
        }
      }
      valg.etterLagring?.();
    },
    felt('Sykkel', sykkelVelger),
    felt('Gjelder', objektVelger),
    felt('Handling', handlingVelger),
    ekstra,
    felt('Dato', datofelt('dato', iDag())),
    utfortAvFelt(),
    felt('Notat', tekstomrade('tekst', '', { rows: 3 })),
    lagreKnapper(lukk));
  });
}

// Rediger eller slett en loggføring.
export function redigerLogg(l) {
  apneModal('Rediger loggføring', (lukk) => skjema((v) => {
    const endr = { dato: v.dato, utfortAv: v.utfortAv, tekst: v.tekst };
    if (l.handling === 'kjedemaling') endr.kjedemaling = tolkTall(v.kjedemaling);
    oppdater('logg', l.id, endr);
    lukk(); melding('Lagret');
  },
  felt('Dato', datofelt('dato', l.dato)),
  l.handling === 'kjedemaling' ? felt('Kjedemåling (%)', tallfelt('kjedemaling', visTall(l.kjedemaling))) : null,
  utfortAvFelt(l.utfortAv),
  felt('Notat', tekstomrade('tekst', l.tekst)),
  h('p', { class: 'hjelp' }, 'Endringer her påvirker ikke delene (f.eks. monteringsdato).'),
  lagreKnapper(lukk),
  h('button', { type: 'button', class: 'knapp fare', onclick: async () => {
    if (await bekreft('Slette denne loggføringen?', 'Slett')) { slett('logg', l.id); lukk(); }
  } }, 'Slett loggføringen')));
}

export { objektRef, katalog };
