# Sykkelboka

Register, vedlikeholdslogg, sesongsjekklister, «Før tur»-sjekk med pakkeliste og handleliste
for familiens sykler.
Webapp for iPhone (legges på hjemskjermen), med Firebase som database.

## Teknisk valg

Ren JavaScript med ES-moduler, uten byggesteg og uten npm. Filene i repoet er
akkurat det som kjører i nettleseren. Det gjør appen enkel å vedlikeholde: ingen
avhengigheter å oppdatere, ingenting å bygge, og konfigurasjonsfilene kan redigeres
direkte på github.com. Firebase-biblioteket lastes fra Googles CDN.

- **Firebase Authentication** (e-post og passord) og **Firestore** på gratisplanen (Spark).
  Ingen Cloud Functions og ingen Storage.
- **Offline**: Firestore lagrer data på telefonen og sender endringer når det er dekning.
  En liten service worker (`sw.js`) gjør at selve appen åpner seg uten nett.

## Om sikkerhet: Firebase-konfigurasjonen er ikke hemmelig

`js/firebase-config.js` inneholder `apiKey` og andre verdier. Det ser hemmelig ut, men er
det ikke: verdiene forteller bare nettleseren hvilket Firebase-prosjekt appen hører til, og
alle som åpner appen kan se dem. **Sikkerheten ligger i security rules** (`firestore.rules`),
som bare slipper inn de to bruker-ID-ene dere legger inn der. I tillegg skrur du av at nye kan
registrere seg (steg 3 under).

Repoet er offentlig (GitHub Pages krever det på gratisplanen). Derfor:
- **Ikke** legg passord eller e-postadresser i repoet.
- **Ikke** legg den utfylte seed-filen med rammenumre i repoet. Den lastes opp i appen (steg 8).

---

## Oppsett, steg for steg

### 1. Lag Firebase-prosjektet
1. Gå til <https://console.firebase.google.com> og logg inn med Google-kontoen din.
2. Trykk **Create a project** (Opprett et prosjekt). Gi det navnet `sykkelboka`.
3. Google Analytics: slå det **av** (trengs ikke). Trykk **Create project**.
4. Prosjektet står på gratisplanen **Spark**. Ikke oppgrader.

### 2. Registrer web-appen og hent konfigurasjonen
1. På prosjektets forside: trykk på ikonet **`</>`** (Web).
2. App nickname: `sykkelboka`. **Ikke** huk av for Firebase Hosting. Trykk **Register app**.
3. Du får se en kodeblokk med `const firebaseConfig = { apiKey: "...", ... }`.
4. Kopier verdiene for `apiKey`, `authDomain`, `projectId` og `appId` inn i
   `js/firebase-config.js` i repoet (erstatt `ERSTATT_MEG`).

### 3. Slå på innlogging og lag de to brukerne
1. Venstremenyen: **Build → Authentication** → **Get started**.
2. Fanen **Sign-in method** → **Email/Password** → slå på **Enable** (den øverste) → **Save**.
3. Fanen **Users** → **Add user**: skriv e-post og passord for deg. Gjenta for kona.
4. I brukerlisten står en **User UID** for hver (en lang kode). Kopier begge. De trengs i steg 5.
5. Fanen **Settings** → **User actions**: fjern haken for **Enable create (sign-up)** → **Save**.
   Da kan ingen andre lage seg en bruker.

### 4. Opprett Firestore-databasen
1. Venstremenyen: **Build → Firestore Database** → **Create database**.
2. Location: velg `eur3 (europe-west)` → **Next**.
3. Velg **Start in production mode** → **Create**.

### 5. Legg inn security rules
1. Åpne `firestore.rules` i repoet. Bytt ut `ERSTATT_MED_UID_1` og `ERSTATT_MED_UID_2`
   med de to UID-ene fra steg 3 (behold enkeltfnuttene `'...'`).
2. I Firebase-konsollen: **Firestore Database** → fanen **Rules**.
3. Slett alt som står der, lim inn hele innholdet fra `firestore.rules` → **Publish**.

Bruker-ID-ene er ikke hemmelige og kan trygt ligge i repoet.
Hvis du logger inn og får «Ingen tilgang», viser appen bruker-ID-en som mangler i reglene.

### 6. Tillat GitHub Pages-adressen i Firebase
1. **Authentication** → **Settings** → **Authorized domains** → **Add domain**.
2. Skriv `BRUKERNAVN.github.io` (ditt GitHub-brukernavn) → **Add**.

### 7. Publiser på GitHub Pages
1. Last opp filene til et GitHub-repo (for eksempel `sykkelboka`).
2. I repoet på github.com: **Settings** → **Pages**.
3. Under **Build and deployment**: Source = **Deploy from a branch**, Branch = **main**, mappe **/ (root)** → **Save**.
4. Etter et par minutter er appen på `https://BRUKERNAVN.github.io/sykkelboka/`.

**På iPhone:** åpne adressen i Safari → del-knappen (firkant med pil opp) → **Legg til på Hjem-skjerm**.

### 8. Legg inn dagens sykler (seed)
1. Fyll ut sykkelparken i samme format som `seed/sykler.json`. Lagre den utfylte filen
   **utenfor repoet** eller som `seed/sykler.privat.json`. Det navnet blir aldri lastet opp
   (det står i `.gitignore`).
2. Logg inn i appen og gå til den skjulte admin-siden:
   `https://BRUKERNAVN.github.io/sykkelboka/#/admin-seed`
3. Trykk **Last opp fil** og velg filen, eller lim inn innholdet.
4. Se over forhåndsvisningen og trykk **Importer N sykler**.

Admin-siden sjekker mot serveren og hopper over sykler som allerede finnes. Den kan derfor
kjøres på nytt uten at det blir duplikater. En sykkel kjennes igjen på `"id"`, eller på
`"navn"` hvis `id` mangler.

---

## Seed- og importformatet

Se `seed/sykler.json`. Samme format brukes i **Sykler → + Ny sykkel → Importer fra JSON**,
der du kan lime inn én sykkel (et objekt), en liste eller `{ "sykler": [ … ] }`.
Sykler importert der får alle deler merket **uverifisert**. På sykkelsiden bekrefter du hver
del med ett trykk på merket «Uverifisert ✓?».

### Oppdatere en sykkel fra JSON

Importerer du JSON med en `id` som finnes fra før, oppdateres sykkelen i stedet for å lages på nytt.
Du får se en forhåndsvisning med nye, endrede og uendrede felt og deler før noe lagres.

- Deler matches på kategori, dekksett på posisjon og sesong, ekstrautstyr på navn.
- **Tomme felt i JSON-en betyr «ikke endre»**, ikke «slett».
- Endret spesifikasjon på en del lagres som ny spesifikasjon. Den gamle vises under
  «Tidligere spesifikasjon» på delen. Det blir ikke et bytte i loggen.
- Loggen, kjedemålinger, «bør byttes», deler du har bekreftet, montert/lager-status på dekk og
  datoer som loggen styrer (monteringsdato, sist påfylt), blir aldri overskrevet.
- Nye deler fra importen merkes uverifisert.

Slik kan du få startdata fylt på via Claude i chat: be om JSON for én sykkel med riktig `id`,
og lim den inn under **Sykler → + Ny sykkel → Importer fra JSON**.

### Tøm alle data

Nederst på admin-siden (`#/admin-seed`) kan du slette alle data, for eksempel for å kjøre alt
opp på nytt fra en oppdatert seed-fil. Last ned sikkerhetskopien først, og skriv `SLETT` for å bekrefte.

### Endringer fra det opprinnelige forslaget
- `"id"` (valgfritt) per sykkel, for eksempel `"pappa-sti"`. Den hindrer duplikater ved ny import.
- `"status"` (`"aktiv"`/`"arkivert"`) og `"notat"` på sykkelen, `"notat"` på dekk.
- `"kategori"` kan være id-en fra katalogen (`"bremseklosser-foran"`) eller navnet
  (`"Bremseklosser foran"`). Ukjente kategorier lagres som «Annet», og appen sier fra.
- Datoer kan skrives `2024-05-01` eller `01.05.2024`. Appen viser alltid dd.mm.åååå.
- `"verktoy"` kan være en liste med tekster: `["Momentnøkkel 2–24 Nm"]`.
- Ventiltype (`"ventil"`) lagres som `presta`, `schrader` (bilventil) eller `dunlop`
  (vanlig sykkelventil). I JSON kan du også skrive «bilventil», «Schrader» eller «vanlig».
- Bremsesystem og bremsevæske kan være fritekst, for eksempel «mineralolje (antatt, Shimano)».
  Teksten beholdes og vises, og du kan velge en verdi fra listen senere.

## Redigere konfigurasjonsfilene

Alle ligger i mappen `konfig/` og kan redigeres direkte på github.com: åpne filen →
blyant-ikonet (**Edit this file**) → gjør endringen → **Commit changes**. Etter et par minutter
er endringen ute. Lukk og åpne appen på telefonen for å få den nye versjonen.
Hver fil har forklaringer øverst.

| Fil | Hva den styrer |
| --- | --- |
| `konfig/komponentkatalog.js` | Delekategorier: navn, primær/sekundær, hvilke sykkeltyper og bremsesystem de gjelder for. |
| `konfig/sjekklister.js` | Punktene i vår- og høstsjekken, og hvilke sykler/oppsett de gjelder for. Nederst: `turpunkter` for «Før tur»-sjekken. |
| `konfig/verktoy.js` | Regler for verktøyforslag ut fra standarder (BSA, Centerlock, mineralolje …). Feltet `tur` sier hvilke verktøy som havner på pakkelisten. |
| `konfig/pakkeliste.js` | Faste linjer som alltid står på pakkelisten (resten lages automatisk). |
| `konfig/innstillinger.js` | Visningsnavn for brukerne, sykkeltyper, bremsetyper, kjedeterskel (0,5 %), handlingstyper. |

Viktig: `id`-er som allerede er brukt i databasen må ikke endres. Navn og tekster kan endres fritt.
Pass på at komma, fnutter og klammer står riktig. Blir appen hvit etter en endring, er det
som regel en skrivefeil i filen du endret.

## Slik regner appen

- **Intervall**: regnes fra siste bytte, vedlikehold, service eller lufting av delen, ellers
  fra monteringsdatoen.
- **Holdbarhet** («forrige: 18 mnd»): regnes ut fra bytte-loggen. Hvert bytte lagrer forrige
  monteringsdato og spesifikasjon.
- **Sesong**: vårsjekken gjelder fra 1. mars til 31. august, høstsjekken fra 1. september til
  slutten av februar. En fullført sjekkliste lagres som loggføring av typen «Sesongsjekk».
- **Før tur**: velg sykler under **Mer → Turer** eller **+ Ny tur** på forsiden. Hver sykkel får en
  sjekkliste. Pakkelisten lages fra registeret: reserveslanger med dimensjon og ventil,
  tubeless-plugger og -væske, kjedelås etter antall gir (leses fra «12-speed» o.l. på kjeden),
  bremseklosser, girhenger (UDH gjenkjennes) og verktøy. Like linjer slås sammen. Har syklene ulike
  ventiler, legges en pumpe som passer alle til. «Turen er klargjort» loggfører «Turklargjøring» på
  hver sykkel. Turer med dato vises på forsiden frem til datoen.
- **Dekk og ventiler** (**Sykler → Dekk og ventiler**): tabell over monterte dekk på alle aktive
  sykler, gruppert på ventiltype, dimensjon eller eier.
- **Handlelisten** er alt som er markert «bør byttes». Når du trykker «Montert», åpnes
  bytte-skjemaet. Når det er lagret, forsvinner linjen.

## Data i Firestore

Samlinger: `sykler`, `komponenter`, `dekk`, `ekstrautstyr`, `verktoy`, `logg`, `sjekklister`, `turer`.
Alt utenom `sykler` har feltet `sykkelId`. Sykler arkiveres, de slettes ikke.

**Sikkerhetskopi**: Mer → **Eksporter alle data** laster ned én JSON-fil med alt.

## Filstruktur

```
index.html, manifest.webmanifest, sw.js   appen, PWA-manifest og offline-støtte
firestore.rules                           security rules (lim inn i Firebase-konsollen)
css/app.css                               utseende
ikoner/                                   app-ikon
js/firebase-config.js                     Firebase-konfigurasjon (offentlig)
js/firebase.js                            oppstart, offline-lagring
js/app.js                                 navigasjon og innlogging
js/data.js                                lesing/skriving og utregninger
js/import.js                              import, oppdatering fra JSON, eksport og tømming
js/tur.js                                 «Før tur»: sjekkpunkter og pakkeliste
js/skjema.js                              skjemaene
js/sider/                                 én fil per side
konfig/                                   konfigurasjonsfilene
seed/sykler.json                          mal for seed-filen
```

## Oppdatere appen på telefonen

Appen henter nye filer når den har dekning. Hvis en endring ikke vises, lukk appen helt
(sveip den bort) og åpne den igjen. Ved større endringer kan du øke versjonen øverst i
`sw.js` (`sykkelboka-v1` → `sykkelboka-v2`).
