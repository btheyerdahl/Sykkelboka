// ─────────────────────────────────────────────────────────────
// Firebase-konfigurasjon for Sykkelboka.
//
// Lim inn verdiene fra Firebase-konsollen:
//   Prosjektinnstillinger (tannhjulet) → Generelt → «Dine apper» → Web-app → «SDK setup and configuration» → «Config».
//
// Disse verdiene er IKKE hemmelige. De forteller bare nettleseren hvilket
// Firebase-prosjekt appen hører til, og alle som åpner appen kan se dem.
// Sikkerheten ligger i firestore.rules (bare dere to slipper inn).
// ─────────────────────────────────────────────────────────────

export const firebaseConfig = {
  apiKey: 'AIzaSyCTubK5M5Wi_tgwb9--SjLMPAuew-8XEYQ',
  authDomain: 'sykkelboka.firebaseapp.com',
  projectId: 'sykkelboka',
  appId: '1:191806107273:web:56b94015572e42b76be058',
};
