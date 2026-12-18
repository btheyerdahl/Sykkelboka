// ─────────────────────────────────────────────────────────────
// Sjekklister for vår og høst.
//
// Alle punkter står i én liste. Appen setter sammen riktig sjekkliste
// for hver sykkel ut fra feltene under:
//
//   id        – unik kort id (lagres når du krysser av). Ikke endre id på punkter i bruk.
//   tekst     – det som vises.
//   hjelp     – (valgfritt) litt ekstra forklaring under punktet.
//   sesong    – 'vår', 'høst' eller 'begge'.
//   typer     – (valgfritt) bare for disse sykkeltypene: 'el', 'landevei', 'grus', 'sti', 'barn'.
//               Utelatt = alle typer.
//   krever    – (valgfritt) bare når sykkelen har:
//                 'tubeless'   – minst ett montert tubeless-dekk
//                 'demper'     – gaffel/demper foran eller bakdemper
//                 'hydraulisk' – hydrauliske bremser
//                 'skivebrems' – skivebremser
//                 'lys'        – ekstrautstyr med «lys» i navnet
//   handling  – (valgfritt) spesialfunksjon i appen:
//                 'kjedemaling' – registrer kjedemåling (lagres i loggen)
//                 'dekktrykk'   – viser anbefalt dekktrykk
//                 'demper'      – viser referanseverdier for dempere
//                 'tubeless'    – registrer påfyll av tubeless-væske (oppdaterer «sist påfylt»)
//                 'bremser'     – viser bremsesystem og væsketype
// ─────────────────────────────────────────────────────────────

export const punkter = [
  // Alle sykler, begge sesonger
  { id: 'rengjoring', tekst: 'Rengjøring', sesong: 'begge' },
  { id: 'dekk', tekst: 'Dekk: slitasje, kutt og trykk', sesong: 'begge', handling: 'dekktrykk' },
  { id: 'kjede', tekst: 'Kjede: rens, smøring og kjedemåling', sesong: 'begge', handling: 'kjedemaling' },
  { id: 'bremser', tekst: 'Bremser: klosser, skiver/felgflate og funksjon', sesong: 'begge', handling: 'bremser' },
  { id: 'gir', tekst: 'Girjustering og girhenger (rett?)', sesong: 'begge' },
  { id: 'bolter', tekst: 'Bolter og tiltrekkingsmoment', sesong: 'begge' },
  { id: 'styrelager', tekst: 'Styrelager: slark og gange', sesong: 'begge' },
  { id: 'hjullager', tekst: 'Hjullagre: slark og gange', sesong: 'begge' },
  { id: 'lys', tekst: 'Lys foran og bak virker, lading', sesong: 'begge', krever: 'lys' },

  // Tubeless
  { id: 'tubeless-vaeske', tekst: 'Skift/etterfyll tubeless-væske', sesong: 'vår', krever: 'tubeless', handling: 'tubeless' },

  // Dempere
  { id: 'demper-trykk', tekst: 'Lufttrykk i gaffel og bakdemper mot referanseverdiene', sesong: 'vår', krever: 'demper', handling: 'demper' },
  { id: 'demper-sag', tekst: 'Sjekk sag', sesong: 'vår', krever: 'demper', handling: 'demper' },
  { id: 'demper-tetninger', tekst: 'Støvtetninger: rens og sjekk for lekkasje', sesong: 'vår', krever: 'demper' },
  { id: 'dropper', tekst: 'Dropper-pinne: funksjon og slark', sesong: 'vår', krever: 'demper' },

  // Hydrauliske bremser
  { id: 'trykkpunkt', tekst: 'Sjekk trykkpunkt på bremsene – vurder lufting', sesong: 'begge', krever: 'hydraulisk', handling: 'bremser' },

  // El-sykler
  { id: 'el-batteri', tekst: 'Batteri og kontakter: rene og tørre', sesong: 'vår', typer: ['el'] },
  { id: 'el-motor', tekst: 'Motor og display: feilkoder, funksjon', sesong: 'vår', typer: ['el'] },
  { id: 'el-programvare', tekst: 'Programvare: se etter oppdateringer', sesong: 'vår', typer: ['el'] },
  { id: 'el-vinterlagring', tekst: 'Lagre batteriet innendørs, tørt og i romtemperatur med 30–60 % lading',
    hjelp: 'Sjekk ladenivået hver 1.–2. måned gjennom vinteren.', sesong: 'høst', typer: ['el'] },

  // Barnesykler
  { id: 'barn-hoyde', tekst: 'Setehøyde og styrehøyde justert etter vekst', sesong: 'begge', typer: ['barn'] },
  { id: 'barn-hendler', tekst: 'Bremsehendler lette å nå', sesong: 'begge', typer: ['barn'] },
  { id: 'barn-ringeklokke', tekst: 'Ringeklokke virker', sesong: 'begge', typer: ['barn'] },

  // Høst
  { id: 'hoest-vinter', tekst: 'Vinterlagring eller bytte til vinterdekk/piggdekk', sesong: 'høst' },
];

// ─────────────────────────────────────────────────────────────
// «Før tur»-sjekk (langtur og sykkelferie). Ikke sesongbundet.
// Samme felter som over, unntatt «sesong».
// ─────────────────────────────────────────────────────────────
export const turpunkter = [
  { id: 'tur-kjede', tekst: 'Kjede: mål slitasje – god margin før turen', handling: 'kjedemaling' },
  { id: 'tur-klosser', tekst: 'Bremseklosser: god margin igjen', handling: 'bremser' },
  { id: 'tur-dekk', tekst: 'Dekk: slitasje, kutt og trykk', handling: 'dekktrykk' },
  { id: 'tur-tubeless', tekst: 'Tubeless-væske: nok og fersk', krever: 'tubeless', handling: 'tubeless' },
  { id: 'tur-bremser', tekst: 'Bremsefunksjon foran og bak' },
  { id: 'tur-trykkpunkt', tekst: 'Fast trykkpunkt på bremsene', krever: 'hydraulisk' },
  { id: 'tur-gir', tekst: 'Girjustering: alle gir går rent' },
  { id: 'tur-bolter', tekst: 'Bolter og tiltrekkingsmoment' },
  { id: 'tur-hjul', tekst: 'Hjul: eiker, slark og retthet' },
  { id: 'tur-lys', tekst: 'Lys virker og er ladet', krever: 'lys' },
  { id: 'tur-batteri', tekst: 'Batteriet er fulladet', typer: ['el'] },
  { id: 'tur-lader', tekst: 'Laderen er pakket', typer: ['el'] },
];
