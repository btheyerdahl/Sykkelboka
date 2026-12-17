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
  apiKey: 'ERSTATT_MEG',
  authDomain: 'ERSTATT_MEG.firebaseapp.com',
  projectId: 'ERSTATT_MEG',
  appId: 'ERSTATT_MEG',
};
