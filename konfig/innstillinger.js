// ─────────────────────────────────────────────────────────────
// Sykkelboka – generelle innstillinger
// Denne filen er offentlig (den ligger på GitHub Pages).
// Ikke skriv e-postadresser, passord eller andre private ting her.
// ─────────────────────────────────────────────────────────────

// Visningsnavn for de to brukerne i «registrert av».
// Nøkkelen er bruker-ID-en (UID) fra Firebase-konsollen → Authentication → Users.
// Står en bruker ikke her, vises første del av e-postadressen.
export const brukere = {
  'CnFai8bR9wNeqr2XbXCx44bC52x2': 'Meg',
  'oFW3Piyv6xPrxE9xWtD31QBDlEJ2': 'Kona',
};

// Sykkeltyper. «id» lagres i databasen – ikke endre den for typer som er i bruk.
export const sykkeltyper = [
  { id: 'el', navn: 'El-sykkel' },
  { id: 'landevei', navn: 'Landevei' },
  { id: 'grus', navn: 'Grus' },
  { id: 'sti', navn: 'Sti' },
  { id: 'barn', navn: 'Barnesykkel' },
];

// Bremsesystem og bremsevæske (valg i skjemaene).
export const bremsetyper = [
  'hydraulisk skivebrems',
  'mekanisk skivebrems',
  'hydraulisk felgbrems',
  'mekanisk felgbrems',
  'annet (f.eks. navbrems)',
];
export const bremsevaesker = ['DOT 4', 'DOT 5.1', 'mineralolje', 'ikke relevant'];

// Kjedemåling: over denne verdien (i prosent) foreslår appen å markere kjeden «bør byttes».
export const kjedeTerskel = 0.5;

// Handlingstyper i loggen. «id» lagres i databasen.
export const handlinger = [
  { id: 'bytte', navn: 'Bytte' },
  { id: 'vedlikehold', navn: 'Vedlikehold' },
  { id: 'justering', navn: 'Justering' },
  { id: 'kontroll', navn: 'Kontroll' },
  { id: 'trykk', navn: 'Trykksjekk/etterfylling' },
  { id: 'tubeless', navn: 'Påfyll tubeless-væske' },
  { id: 'lufting', navn: 'Lufting av bremser' },
  { id: 'service', navn: 'Service' },
  { id: 'kjedemaling', navn: 'Kjedemåling' },
  { id: 'sesongsjekk', navn: 'Sesongsjekk' },
  { id: 'turklargjoring', navn: 'Turklargjøring' },
];

// Handlinger som nullstiller et vedlikeholdsintervall på en komponent.
export const nullstillerIntervall = ['bytte', 'vedlikehold', 'service', 'lufting'];

// Valg for dekk.
export const dekksesonger = ['sommer', 'vinter', 'piggdekk', 'helår'];
export const dekkposisjoner = ['par', 'foran', 'bak'];
export const slangetyper = ['butyl', 'TPU', 'lateks'];
// Ventiltyper er en fast liste. «id» lagres i databasen.
export const ventiltyper = [
  { id: 'presta', navn: 'presta' },
  { id: 'schrader', navn: 'bilventil (Schrader)' },
  { id: 'dunlop', navn: 'Dunlop (vanlig sykkelventil)' },
];
