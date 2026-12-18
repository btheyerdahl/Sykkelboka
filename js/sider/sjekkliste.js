import {
  h, visDato, visTall, siden, gjeldendeSesong, sesongNavn, apneModal, felt, tekstomrade, melding, bekreft, iDag, velger,
} from '../util.js';
import { punkter } from '../../konfig/sjekklister.js';
import { kjedeTerskel } from '../../konfig/innstillinger.js';
import {
  sykkel as hentSykkel, egenskaper, hent, sjekklisteId, lagreNy, oppdater, komponenter, monterteDekk, dekksett,
  kjedemalinger, loggfor, sesongStatus, kategoriNavn, dekkTittel, dekkKort,
} from '../data.js';
import { loggSkjema, borByttesSkjema, bremseBoks } from '../skjema.js';
import { referanseBoks, referanseDemper, tubelessPafyll } from './sykkel.js';

// Punktene i en mal som gjelder for sykkelen (type og oppsett).
export function filtrerPunkter(liste, sykkelId) {
  const s = hentSykkel(sykkelId);
  const eg = egenskaper(sykkelId);
  return liste.filter((p) => (!p.typer || p.typer.includes(s.type)) && (!p.krever || eg[p.krever]));
}
export function punkterFor(sykkelId, sesong) {
  return filtrerPunkter(punkter.filter((p) => p.sesong === 'begge' || p.sesong === sesong.periode), sykkelId);
}

function lagreSjekk(id, sykkelId, sesong, endringer) {
  const eksisterende = hent('sjekklister', id);
  if (eksisterende) { oppdater('sjekklister', id, { ...endringer, oppdatert: new Date().toISOString() }); return; }
  const ny = { sykkelId, periode: sesong.periode, aar: sesong.aar, status: 'påbegynt', avkrysset: {}, notater: {}, oppdatert: new Date().toISOString() };
  for (const [k, v] of Object.entries(endringer)) {
    const [a, b] = k.split('.');
    if (b) ny[a][b] = v; else ny[a] = v;
  }
  lagreNy('sjekklister', id, ny);
}

export function sjekklisteSide(sykkelId) {
  const s = hentSykkel(sykkelId);
  if (!s) return h('section', { class: 'side' }, h('h1', {}, 'Fant ikke sykkelen'));
  const sesong = gjeldendeSesong();
  const id = sjekklisteId(sykkelId, sesong);
  const sl = hent('sjekklister', id) || { avkrysset: {}, notater: {} };
  const liste = punkterFor(sykkelId, sesong);
  const antall = liste.filter((p) => sl.avkrysset?.[p.id]).length;
  const status = sesongStatus(sykkelId, sesong);

  const notat = (p) => apneModal(`Notat: ${p.tekst}`, (lukk) => {
    const f = h('form', { class: 'skjema', onsubmit: (e) => {
      e.preventDefault();
      lagreSjekk(id, sykkelId, sesong, { [`notater.${p.id}`]: f.notat.value.trim() });
      lukk();
    } },
    felt('Notat eller måleverdi', tekstomrade('notat', sl.notater?.[p.id] || '', { rows: 3, placeholder: 'f.eks. foran 1,8 bar, bak 2,0 bar' })),
    h('div', { class: 'knapper' }, h('button', { class: 'knapp', type: 'submit' }, 'Lagre'),
      h('button', { class: 'knapp sekundaer', type: 'button', onclick: () => lukk() }, 'Avbryt')));
    return f;
  });

  return h('section', { class: 'side' },
    h('a', { class: 'tilbake', href: `#/sykkel/${sykkelId}` }, `‹ ${s.navn}`),
    h('h1', {}, sesongNavn(sesong)),
    h('p', { class: 'undertekst' }, s.navn),
    status === 'ferdig' ? h('p', { class: 'bekreftelse' }, `✓ ${sesongNavn(sesong)} er fullført for denne sykkelen.`) : null,
    referanseBoks(s),
    h('p', { class: 'fremdrift' }, `${antall} av ${liste.length} punkter. Lagres automatisk – du kan fortsette senere.`),
    h('ul', { class: 'sjekkliste' }, liste.map((p) => {
      const krysset = !!sl.avkrysset?.[p.id];
      return h('li', { class: krysset ? 'krysset' : '' },
        h('label', { class: 'sjekkpunkt' },
          h('input', { type: 'checkbox', checked: krysset, onchange: (e) => lagreSjekk(id, sykkelId, sesong, { [`avkrysset.${p.id}`]: e.target.checked }) }),
          h('span', {}, p.tekst, p.hjelp ? h('span', { class: 'hjelp' }, p.hjelp) : null)),
        spesial(s, p),
        sl.notater?.[p.id] ? h('p', { class: 'notat' }, sl.notater[p.id]) : null,
        h('div', { class: 'tekstknapper' }, h('button', { onclick: () => notat(p) }, sl.notater?.[p.id] ? 'Endre notat' : 'Notat/verdi')));
    })),
    h('div', { class: 'knapper' },
      h('button', { class: 'knapp sekundaer', onclick: () => velgBorByttes(sykkelId) }, 'Marker del som bør byttes'),
      status !== 'ferdig' ? h('button', { class: 'knapp', onclick: () => fullfor(s, sesong, id, liste, sl) }, 'Fullfør sjekklisten') : null));
}

// Ekstra innhold for punkter med spesialfunksjon.
export function spesial(s, p) {
  if (p.handling === 'kjedemaling') {
    const kjeder = komponenter(s.id).filter((k) => k.kategori === 'kjede');
    if (!kjeder.length) return h('p', { class: 'hjelp' }, 'Ingen kjede registrert på sykkelen.');
    return kjeder.map((k) => {
      const m = kjedemalinger(k).slice(-1)[0];
      return h('div', { class: 'spesial' },
        m ? h('span', { class: m.kjedemaling > kjedeTerskel ? 'tekst-varsel' : '' }, `Siste måling: ${visTall(m.kjedemaling)} % (${visDato(m.dato)}). `) : 'Ingen målinger ennå. ',
        h('button', { class: 'knapp liten-knapp sekundaer', onclick: () => loggSkjema({ sykkelId: s.id, objektType: 'komponent', objektId: k.id, handling: 'kjedemaling' }) }, 'Registrer kjedemåling'));
    });
  }
  if (p.handling === 'dekktrykk') {
    const d = monterteDekk(s.id);
    return d.length ? h('div', { class: 'spesial' }, d.map((x) => h('div', {}, `${dekkKort(x)}: `,
      h('strong', {}, [x.trykk?.foran && `foran ${x.trykk.foran}`, x.trykk?.bak && `bak ${x.trykk.bak}`].filter(Boolean).join(' · ') || 'trykk ikke registrert'))))
      : null;
  }
  if (p.handling === 'demper') {
    const f = referanseDemper(s, 'demperForan'), b = referanseDemper(s, 'demperBak');
    if (!f && !b) return h('p', { class: 'hjelp' }, 'Ingen referanseverdier for dempere (legg dem inn under Info).');
    return h('div', { class: 'spesial' }, f ? h('div', {}, h('strong', {}, 'Foran: '), f) : null, b ? h('div', {}, h('strong', {}, 'Bak: '), b) : null);
  }
  if (p.handling === 'tubeless') {
    return monterteDekk(s.id).filter((d) => d.oppsett === 'tubeless').map((d) => h('div', { class: 'spesial' },
      `${dekkTittel(d)}: sist påfylt ${d.tubeless?.sistPafylt ? `${visDato(d.tubeless.sistPafylt)} (${siden(d.tubeless.sistPafylt)})` : 'ukjent'}. `,
      h('button', { class: 'knapp liten-knapp sekundaer', onclick: () => tubelessPafyll(d) }, 'Registrer påfyll')));
  }
  if (p.handling === 'bremser') return bremseBoks(s);
  return null;
}

export function velgBorByttes(sykkelId) {
  apneModal('Marker del som bør byttes', (lukk) => {
    const valg = [
      ...komponenter(sykkelId).map((k) => ({ id: `komponent:${k.id}`, navn: `${kategoriNavn(k.kategori)}${k.merke ? ` – ${k.merke} ${k.modell || ''}` : ''}` })),
      ...dekksett(sykkelId).map((d) => ({ id: `dekk:${d.id}`, navn: `Dekk: ${dekkKort(d)} (${d.status === 'montert' ? 'montert' : 'lager'})` })),
    ];
    const v = velger('obj', valg, '');
    const f = h('form', { class: 'skjema', onsubmit: (e) => {
      e.preventDefault();
      const [type, id] = v.value.split(':');
      lukk();
      if (type === 'komponent') borByttesSkjema('komponent', hent('komponenter', id));
      else borByttesSkjema('dekk', hent('dekk', id));
    } },
    felt('Del', v),
    h('div', { class: 'knapper' }, h('button', { class: 'knapp', type: 'submit' }, 'Neste'),
      h('button', { class: 'knapp sekundaer', type: 'button', onclick: () => lukk() }, 'Avbryt')));
    return f;
  });
}

async function fullfor(s, sesong, id, liste, sl) {
  const mangler = liste.filter((p) => !sl.avkrysset?.[p.id]);
  if (mangler.length && !(await bekreft(`${mangler.length} punkt(er) er ikke krysset av. Fullføre likevel?`, 'Fullfør'))) return;
  const notater = liste.filter((p) => sl.notater?.[p.id]).map((p) => `${p.tekst}: ${sl.notater[p.id]}`);
  const tekst = [
    `${liste.length - mangler.length} av ${liste.length} punkter utført.`,
    mangler.length ? `Ikke utført: ${mangler.map((p) => p.tekst).join('; ')}.` : '',
    notater.length ? `Notater: ${notater.join('; ')}.` : '',
  ].filter(Boolean).join('\n');
  loggfor({ sykkelId: s.id, dato: iDag(), handling: 'sesongsjekk', sesong, tekst });
  lagreSjekk(id, s.id, sesong, { status: 'ferdig' });
  melding(`${sesongNavn(sesong)} fullført`);
}
