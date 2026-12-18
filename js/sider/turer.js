// Turer: liste, ny tur og «Før tur»-sjekk med pakkeliste.
import {
  h, visDato, iDag, apneModal, felt, tekstfelt, datofelt, melding, bekreft, nyId, kopier,
} from '../util.js';
import {
  state, hent, aktiveSykler, lagreNy, oppdater, slett, loggfor,
} from '../data.js';
import {
  turSykler, turPunkter, pakkeliste, linjeTekst, gjenstaar, dagerTil,
} from '../tur.js';
import { spesial, velgBorByttes } from './sjekkliste.js';

const alleTurer = () => [...state.data.turer.values()]
  .sort((a, b) => (b.dato || '9999').localeCompare(a.dato || '9999') || (b.opprettet || '').localeCompare(a.opprettet || ''));
const apne = new Set();

export function turSkjema(tur = null) {
  apneModal(tur ? 'Rediger tur' : 'Ny tur', (lukk) => {
    const valgt = new Set(tur?.sykkelIder || []);
    const f = h('form', { class: 'skjema', onsubmit: (e) => {
      e.preventDefault();
      const navn = f.navn.value.trim();
      const ider = [...f.querySelectorAll('input[name=sykkel]:checked')].map((x) => x.value);
      if (!navn) { melding('Gi turen et navn', true); return; }
      if (!ider.length) { melding('Velg minst én sykkel', true); return; }
      if (tur) {
        oppdater('turer', tur.id, { navn, dato: f.dato.value, sykkelIder: ider });
        lukk(); melding('Lagret');
      } else {
        const id = nyId();
        lagreNy('turer', id, {
          navn, dato: f.dato.value, sykkelIder: ider, sjekk: {}, pakket: {}, egne: [],
          status: 'planlagt', opprettet: new Date().toISOString(),
        });
        lukk();
        location.hash = `#/tur/${id}`;
      }
    } },
    felt('Navn på turen', tekstfelt('navn', tur?.navn, { placeholder: 'f.eks. Dovre rundt', required: true })),
    felt('Dato (valgfritt)', datofelt('dato', tur?.dato), 'Med dato vises turen på forsiden frem til den dagen.'),
    h('div', { class: 'felt' }, h('span', { class: 'etikett' }, 'Sykler som skal være med'),
      aktiveSykler().map((s) => h('label', { class: 'avkrysning' },
        h('input', { type: 'checkbox', name: 'sykkel', value: s.id, checked: valgt.has(s.id) }),
        s.navn, s.eier ? h('span', { class: 'liten' }, ` (${s.eier})`) : null))),
    h('div', { class: 'knapper' }, h('button', { class: 'knapp', type: 'submit' }, tur ? 'Lagre' : 'Opprett tur'),
      h('button', { class: 'knapp sekundaer', type: 'button', onclick: () => lukk() }, 'Avbryt')),
    tur ? h('button', { type: 'button', class: 'knapp fare', onclick: async () => {
      if (await bekreft(`Slette turen «${tur.navn}»? Loggføringer beholdes.`, 'Slett')) {
        slett('turer', tur.id); lukk(); location.hash = '#/turer';
      }
    } }, 'Slett turen') : null);
    return f;
  });
}

export function turerSide() {
  const turer = alleTurer();
  return h('section', { class: 'side' },
    h('div', { class: 'tittelrad' }, h('h1', {}, 'Turer'), h('button', { class: 'knapp liten-knapp', onclick: () => turSkjema() }, '+ Ny tur')),
    turer.length ? h('div', { class: 'kortliste' }, turer.map((t) => {
      const rest = gjenstaar(t);
      return h('a', { class: 'kort', href: `#/tur/${t.id}` },
        h('div', { class: 'kort-topp' }, h('h2', {}, t.navn),
          t.status === 'klargjort' ? h('span', { class: 'merke ok' }, 'Klargjort') : h('span', { class: 'merke noytral' }, `${rest} gjenstår`)),
        h('p', { class: 'undertekst' }, [t.dato ? `${visDato(t.dato)}${t.dato >= iDag() ? ` (${dagerTil(t)})` : ''}` : 'Uten dato',
          turSykler(t).map((s) => s.navn).join(', ')].filter(Boolean).join(' · ')));
    })) : h('p', { class: 'tom' }, 'Ingen turer ennå. Trykk «+ Ny tur».'));
}

export function turSide(id) {
  const tur = hent('turer', id);
  if (!tur) return h('section', { class: 'side' }, h('h1', {}, 'Fant ikke turen'), h('a', { href: '#/turer' }, 'Til turene'));
  const sykler = turSykler(tur);
  const liste = pakkeliste(tur);
  const rest = gjenstaar(tur);

  const settSjekk = (sid, pid, verdi) => {
    const endr = tur.sjekk?.[sid] ? { [`sjekk.${sid}.${pid}`]: verdi } : { [`sjekk.${sid}`]: { [pid]: verdi } };
    oppdater('turer', tur.id, endr);
  };
  const settPakket = (n, verdi) => oppdater('turer', tur.id, { [`pakket.${n}`]: verdi });

  const sykkelSjekk = (s) => {
    const punkter = turPunkter(s.id);
    const krysset = punkter.filter((p) => tur.sjekk?.[s.id]?.[p.id]).length;
    const n = `${tur.id}-${s.id}`;
    return h('details', { class: 'alle-deler', open: apne.has(n), ontoggle: (e) => { if (e.target.open) apne.add(n); else apne.delete(n); } },
      h('summary', {}, `${s.navn} – ${krysset} av ${punkter.length}`, krysset === punkter.length ? ' ✓' : ''),
      h('ul', { class: 'sjekkliste' }, punkter.map((p) => {
        const ok = !!tur.sjekk?.[s.id]?.[p.id];
        return h('li', { class: ok ? 'krysset' : '' },
          h('label', { class: 'sjekkpunkt' },
            h('input', { type: 'checkbox', checked: ok, onchange: (e) => settSjekk(s.id, p.id, e.target.checked) }),
            h('span', {}, p.tekst, p.hjelp ? h('span', { class: 'hjelp' }, p.hjelp) : null)),
          spesial(s, p));
      })),
      h('button', { class: 'knapp sekundaer bred', onclick: () => velgBorByttes(s.id) }, 'Marker del som bør byttes'));
  };

  const somTekst = () => [
    `Pakkeliste – ${tur.navn}${tur.dato ? ` (${visDato(tur.dato)})` : ''}`,
    ...liste.flatMap((g) => ['', `${g.gruppe}:`, ...g.linjer.map((l) => `${tur.pakket?.[l.nokkel] ? '[x]' : '[ ]'} ${linjeTekst(l)}`)]),
  ].join('\n');

  const nyLinje = () => apneModal('Legg til på pakkelisten', (lukk) => {
    const f = h('form', { class: 'skjema', onsubmit: (e) => {
      e.preventDefault();
      const tekst = f.tekst.value.trim();
      if (!tekst) return;
      oppdater('turer', tur.id, { egne: [...(tur.egne || []), { id: `e${nyId()}`, tekst }] });
      lukk();
    } },
    felt('Tekst', tekstfelt('tekst', '', { required: true, placeholder: 'f.eks. Kjedeolje' })),
    h('div', { class: 'knapper' }, h('button', { class: 'knapp', type: 'submit' }, 'Legg til'),
      h('button', { class: 'knapp sekundaer', type: 'button', onclick: () => lukk() }, 'Avbryt')));
    return f;
  });

  const klargjor = async () => {
    const tekst = `Klargjort for turen «${tur.navn}»${tur.dato ? ` (${visDato(tur.dato)})` : ''}.`;
    if (rest && !(await bekreft(`${rest} punkt(er) gjenstår. Markere turen som klargjort likevel?`, 'Klargjort'))) return;
    sykler.forEach((s) => loggfor({ sykkelId: s.id, dato: iDag(), handling: 'turklargjoring', tekst }));
    oppdater('turer', tur.id, { status: 'klargjort', klargjort: iDag() });
    melding('Turen er klargjort og loggført');
  };

  return h('section', { class: 'side' },
    h('a', { class: 'tilbake', href: '#/turer' }, '‹ Turer'),
    h('h1', {}, tur.navn),
    h('p', { class: 'undertekst' }, tur.dato ? `${visDato(tur.dato)}${tur.dato >= iDag() ? ` – ${dagerTil(tur)}` : ''}` : 'Uten dato'),
    tur.status === 'klargjort'
      ? h('p', { class: 'bekreftelse' }, `✓ Klargjort ${visDato(tur.klargjort)}`)
      : h('p', { class: 'fremdrift' }, rest ? `${rest} punkter gjenstår` : 'Alt er sjekket og pakket.'),
    h('div', { class: 'tekstknapper' }, h('button', { onclick: () => turSkjema(tur) }, 'Rediger tur og sykler')),

    h('h2', { class: 'seksjon' }, 'Sjekk per sykkel'),
    sykler.length ? sykler.map(sykkelSjekk) : h('p', { class: 'tom' }, 'Ingen sykler valgt.'),

    h('div', { class: 'tittelrad seksjon' }, h('h2', {}, 'Pakkeliste'),
      h('button', { class: 'knapp liten-knapp sekundaer', onclick: () => kopier(somTekst()) }, 'Kopier som tekst')),
    liste.map((g) => h('div', {},
      h('h3', { class: 'gruppetittel' }, g.gruppe),
      h('ul', { class: 'sjekkliste' }, g.linjer.map((l) => {
        const ok = !!tur.pakket?.[l.nokkel];
        return h('li', { class: ok ? 'krysset' : '' },
          h('label', { class: 'sjekkpunkt' },
            h('input', { type: 'checkbox', checked: ok, onchange: (e) => settPakket(l.nokkel, e.target.checked) }),
            h('span', {}, `${l.visAntall && l.antall > 1 ? `${l.antall} × ` : ''}${l.tekst}`,
              l.sykler.length ? h('span', { class: 'hjelp' }, l.sykler.join(', ')) : null)),
          l.egen ? h('div', { class: 'tekstknapper' }, h('button', { onclick: () => oppdater('turer', tur.id, { egne: (tur.egne || []).filter((x) => x.id !== l.nokkel) }) }, 'Fjern')) : null);
      })))),
    h('button', { class: 'knapp sekundaer bred', onclick: nyLinje }, '+ Legg til linje'),
    tur.status !== 'klargjort' ? h('button', { class: 'knapp bred', onclick: klargjor }, 'Turen er klargjort') : null);
}
