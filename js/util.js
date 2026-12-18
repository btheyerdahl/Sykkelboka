// Små hjelpefunksjoner: lage HTML, datoer, kopiering, meldinger og skjemaer.

// Lager et HTML-element. Tekst settes alltid som tekst (aldri som HTML).
export function h(tag, attrs, ...barn) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  leggTil(el, barn);
  return el;
}
function leggTil(el, barn) {
  for (const b of barn) {
    if (b === null || b === undefined || b === false) continue;
    if (Array.isArray(b)) leggTil(el, b);
    else el.append(b instanceof Node ? b : String(b));
  }
}

// ── Datoer ──────────────────────────────────────────────────
// Datoer lagres som 'åååå-mm-dd' og vises som 'dd.mm.åååå'.
export function iDag() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function visDato(iso) {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}
// Godtar 'åååå-mm-dd', 'dd.mm.åååå' og 'åååå'. Returnerer 'åååå-mm-dd' eller ''.
export function tolkDato(s) {
  if (!s) return '';
  s = String(s).trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = /^(\d{4})$/.exec(s);
  if (m) return `${m[1]}-01-01`;
  return '';
}
function tilDate(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
}
// Hele måneder fra a til b (iso-datoer).
export function mndMellom(a, b = iDag()) {
  if (!a || !b) return null;
  const x = tilDate(a), y = tilDate(b);
  let n = (y.getFullYear() - x.getFullYear()) * 12 + (y.getMonth() - x.getMonth());
  if (y.getDate() < x.getDate()) n--;
  return n;
}
export function dagerMellom(a, b = iDag()) {
  return Math.round((tilDate(b) - tilDate(a)) / 86400000);
}
export function leggTilMnd(iso, n) {
  const d = tilDate(iso);
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
// «14 mnd», «2 år og 3 mnd», «12 dager»
export function varighet(a, b = iDag()) {
  const mnd = mndMellom(a, b);
  if (mnd === null) return '';
  if (mnd < 1) { const d = dagerMellom(a, b); return d === 1 ? '1 dag' : `${Math.max(d, 0)} dager`; }
  if (mnd < 24) return `${mnd} mnd`;
  const ar = Math.floor(mnd / 12), rest = mnd % 12;
  return rest ? `${ar} år og ${rest} mnd` : `${ar} år`;
}
export function siden(iso) {
  if (!iso) return '';
  if (iso === iDag()) return 'i dag';
  return `for ${varighet(iso)} siden`;
}

// Gjeldende sesongsjekk: vår fra 1. mars, høst fra 1. september (høsten varer til og med februar).
export function gjeldendeSesong(iso = iDag()) {
  const [a, m] = iso.split('-').map(Number);
  if (m >= 3 && m <= 8) return { periode: 'vår', aar: a };
  if (m >= 9) return { periode: 'høst', aar: a };
  return { periode: 'høst', aar: a - 1 };
}
export function sesongNavn(s) {
  return `${s.periode === 'vår' ? 'Vårsjekk' : 'Høstsjekk'} ${s.aar}`;
}

// ── Tall ────────────────────────────────────────────────────
export function tolkTall(s) {
  if (s === null || s === undefined || s === '') return null;
  const n = Number(String(s).replace(',', '.').replace('%', '').trim());
  return Number.isFinite(n) ? n : null;
}
export function visTall(n) {
  return n === null || n === undefined ? '' : String(n).replace('.', ',');
}

// ── Diverse ─────────────────────────────────────────────────
export function slug(s) {
  return String(s || '').toLowerCase()
    .replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}
export function nyId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
export function tekstAv(...deler) {
  return deler.filter((x) => x !== null && x !== undefined && String(x).trim() !== '').join(' ');
}

export async function kopier(tekst) {
  try {
    await navigator.clipboard.writeText(tekst);
  } catch {
    const t = h('textarea', { value: tekst, style: 'position:fixed;top:-100px' });
    document.body.append(t); t.select(); document.execCommand('copy'); t.remove();
  }
  melding('Kopiert');
}
// Delenummer som kan kopieres med ett trykk.
export function kopierbar(tekst, etikett = '') {
  if (!tekst) return null;
  return h('button', { type: 'button', class: 'kopier', title: 'Trykk for å kopiere', onclick: () => kopier(tekst) },
    etikett ? h('span', { class: 'liten' }, etikett + ' ') : null, h('span', { class: 'mono' }, tekst), ' ⧉');
}

// ── Melding nederst på skjermen ────────────────────────────
let meldingTimer;
export function melding(tekst, feil = false) {
  let el = document.getElementById('melding');
  if (!el) { el = h('div', { id: 'melding', role: 'status' }); document.body.append(el); }
  el.textContent = tekst;
  el.className = 'vis' + (feil ? ' feil' : '');
  clearTimeout(meldingTimer);
  meldingTimer = setTimeout(() => { el.className = ''; }, feil ? 6000 : 2200);
}

// ── Modalvindu (brukes til alle skjemaer) ───────────────────
const modaler = [];
export function apneModal(tittel, innhold) {
  const lukk = () => {
    bakgrunn.remove();
    modaler.splice(modaler.indexOf(lukk), 1);
    if (!modaler.length) document.body.classList.remove('modal-apen');
    document.dispatchEvent(new Event('modal-lukket'));
  };
  const bakgrunn = h('div', { class: 'modal-bakgrunn' },
    h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'modal-topp' },
        h('h2', {}, tittel),
        h('button', { type: 'button', class: 'lukk', 'aria-label': 'Lukk', onclick: () => lukk() }, '✕')),
      h('div', { class: 'modal-innhold' }, typeof innhold === 'function' ? innhold(() => lukk()) : innhold)));
  document.body.append(bakgrunn);
  document.body.classList.add('modal-apen');
  modaler.push(lukk);
  return lukk;
}
export function modalApen() { return modaler.length > 0; }
export function lukkAlleModaler() { while (modaler.length) modaler[modaler.length - 1](); }

export function bekreft(tekst, jaTekst = 'Ja') {
  return new Promise((ok) => {
    let svar = false;
    apneModal('Bekreft', (lukk) => [
      h('p', {}, tekst),
      h('div', { class: 'knapper' },
        h('button', { class: 'knapp', onclick: () => { svar = true; lukk(); } }, jaTekst),
        h('button', { class: 'knapp sekundaer', onclick: () => lukk() }, 'Avbryt')),
    ]);
    document.addEventListener('modal-lukket', () => ok(svar), { once: true });
  });
}

// ── Skjemafelt ──────────────────────────────────────────────
export function felt(etikett, input, hjelp) {
  return h('label', { class: 'felt' }, h('span', { class: 'etikett' }, etikett), input,
    hjelp ? h('span', { class: 'hjelp' }, hjelp) : null);
}
export function tekstfelt(navn, verdi = '', attrs = {}) {
  return h('input', { type: 'text', name: navn, value: verdi ?? '', autocomplete: 'off', ...attrs });
}
export function tallfelt(navn, verdi = '', attrs = {}) {
  return h('input', { type: 'text', inputmode: 'decimal', name: navn, value: verdi ?? '', autocomplete: 'off', ...attrs });
}
export function datofelt(navn, verdi = '') {
  return h('input', { type: 'date', name: navn, value: verdi || '' });
}
export function tekstomrade(navn, verdi = '', attrs = {}) {
  return h('textarea', { name: navn, rows: 3, ...attrs }, verdi ?? '');
}
// valg: liste av strenger eller {id, navn}
export function velger(navn, valg, verdi = '', tomTekst = null) {
  // En lagret verdi som ikke står i listen (f.eks. fritekst fra import) beholdes som eget valg.
  const finnes = valg.some((v) => String(typeof v === 'string' ? v : v.id) === String(verdi ?? ''));
  return h('select', { name: navn },
    tomTekst !== null ? h('option', { value: '' }, tomTekst) : null,
    verdi && !finnes ? h('option', { value: verdi, selected: true }, `${verdi} (fra import)`) : null,
    valg.map((v) => {
      const id = typeof v === 'string' ? v : v.id;
      const tekst = typeof v === 'string' ? v : v.navn;
      return h('option', { value: id, selected: String(id) === String(verdi ?? '') }, tekst);
    }));
}
export function skjemaVerdier(skjema) {
  const ut = {};
  for (const el of skjema.elements) {
    if (!el.name) continue;
    if (el.type === 'checkbox') ut[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) ut[el.name] = el.value; }
    else ut[el.name] = el.value.trim();
  }
  return ut;
}

// Last ned tekst som fil.
export function lastNed(filnavn, tekst, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([tekst], { type }));
  const a = h('a', { href: url, download: filnavn });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
