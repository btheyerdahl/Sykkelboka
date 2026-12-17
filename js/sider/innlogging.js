import { auth, signInWithEmailAndPassword } from '../firebase.js';
import { h } from '../util.js';

const feilmeldinger = {
  'auth/invalid-credential': 'Feil e-post eller passord.',
  'auth/invalid-email': 'Ugyldig e-postadresse.',
  'auth/wrong-password': 'Feil e-post eller passord.',
  'auth/user-not-found': 'Feil e-post eller passord.',
  'auth/too-many-requests': 'For mange forsøk. Vent litt og prøv igjen.',
  'auth/network-request-failed': 'Ingen nettforbindelse. Første innlogging krever dekning.',
  'auth/user-disabled': 'Brukeren er deaktivert.',
};

export function innloggingSide() {
  const feil = h('p', { class: 'feiltekst', role: 'alert' });
  const knapp = h('button', { class: 'knapp', type: 'submit' }, 'Logg inn');
  const f = h('form', { class: 'skjema', onsubmit: async (e) => {
    e.preventDefault();
    feil.textContent = '';
    knapp.disabled = true; knapp.textContent = 'Logger inn …';
    try {
      await signInWithEmailAndPassword(auth, f.epost.value.trim(), f.passord.value);
    } catch (err) {
      feil.textContent = feilmeldinger[err.code] || `Innlogging feilet (${err.code || err.message}).`;
      knapp.disabled = false; knapp.textContent = 'Logg inn';
    }
  } },
  h('label', { class: 'felt' }, h('span', { class: 'etikett' }, 'E-post'),
    h('input', { type: 'email', name: 'epost', autocomplete: 'username', required: true })),
  h('label', { class: 'felt' }, h('span', { class: 'etikett' }, 'Passord'),
    h('input', { type: 'password', name: 'passord', autocomplete: 'current-password', required: true })),
  feil, knapp);
  return h('main', { class: 'innlogging' },
    h('img', { src: 'ikoner/ikon-192.png', alt: '', width: 96, height: 96 }),
    h('h1', {}, 'Sykkelboka'), f);
}
