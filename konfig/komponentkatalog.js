// ─────────────────────────────────────────────────────────────
// Komponentkatalog – alle deler utenom rammen.
//
// Hver linje er én kategori:
//   id         – lagres i databasen. Ikke endre id på en kategori som er i bruk.
//   navn       – det som vises i appen.
//   synlighet  – 'primær' (vises øverst på sykkelsiden) eller 'sekundær' (under «Alle deler»).
//   typer      – hvilke sykkeltyper kategorien gjelder for. Utelatt = alle typer.
//                Mulige verdier: 'el', 'landevei', 'grus', 'sti', 'barn'.
//   krever     – (valgfritt) kategorien gjelder bare sykler med:
//                'skivebrems', 'felgbrems', 'hydraulisk' eller 'mekanisk' (bremser).
//
// Rekkefølgen her er rekkefølgen delene vises i.
// Dekk og slanger er ikke komponenter – de ligger under «Dekk».
// ─────────────────────────────────────────────────────────────

export const katalog = [
  // Primær – slitedeler og det som trengs oftest
  { id: 'kjede', navn: 'Kjede', synlighet: 'primær' },
  { id: 'kassett', navn: 'Kassett', synlighet: 'primær' },
  { id: 'bremseklosser-foran', navn: 'Bremseklosser foran', synlighet: 'primær' },
  { id: 'bremseklosser-bak', navn: 'Bremseklosser bak', synlighet: 'primær' },
  { id: 'bremseskive-foran', navn: 'Bremseskive foran', synlighet: 'primær', krever: 'skivebrems' },
  { id: 'bremseskive-bak', navn: 'Bremseskive bak', synlighet: 'primær', krever: 'skivebrems' },
  { id: 'gaffel', navn: 'Gaffel/demper foran', synlighet: 'primær', typer: ['el', 'grus', 'sti', 'barn'] },
  { id: 'bakdemper', navn: 'Bakdemper', synlighet: 'primær', typer: ['el', 'sti'] },
  { id: 'batteri', navn: 'Batteri', synlighet: 'primær', typer: ['el'] },
  { id: 'girwire', navn: 'Girwire', synlighet: 'primær' },
  { id: 'bremsewire', navn: 'Bremsewire', synlighet: 'primær', krever: 'mekanisk' },
  { id: 'styreteip', navn: 'Styreteip/håndtak', synlighet: 'primær' },
  { id: 'girhenger', navn: 'Girhenger', synlighet: 'primær' },

  // Sekundær – samlet under «Alle deler»
  { id: 'kranksett', navn: 'Kranksett', synlighet: 'sekundær' },
  { id: 'klinger', navn: 'Klinger', synlighet: 'sekundær' },
  { id: 'bakgir', navn: 'Bakgir', synlighet: 'sekundær' },
  { id: 'forgir', navn: 'Forgir', synlighet: 'sekundær' },
  { id: 'girhendler', navn: 'Girhendler', synlighet: 'sekundær' },
  { id: 'bremsehendler', navn: 'Bremsehendler/kalipere', synlighet: 'sekundær' },
  { id: 'bremsevaeske', navn: 'Bremsevæske', synlighet: 'sekundær', krever: 'hydraulisk' },
  { id: 'hjul-foran', navn: 'Hjul/felger foran', synlighet: 'sekundær' },
  { id: 'hjul-bak', navn: 'Hjul/felger bak', synlighet: 'sekundær' },
  { id: 'nav', navn: 'Nav', synlighet: 'sekundær' },
  { id: 'felgtape', navn: 'Felgtape', synlighet: 'sekundær' },
  { id: 'tubeless-ventiler', navn: 'Tubeless-ventiler', synlighet: 'sekundær' },
  { id: 'krankboks', navn: 'Krankboks', synlighet: 'sekundær' },
  { id: 'styrelager', navn: 'Styrelager', synlighet: 'sekundær' },
  { id: 'styre', navn: 'Styre', synlighet: 'sekundær' },
  { id: 'stem', navn: 'Stem', synlighet: 'sekundær' },
  { id: 'sadelpinne', navn: 'Sadelpinne/dropper', synlighet: 'sekundær' },
  { id: 'sadel', navn: 'Sadel', synlighet: 'sekundær' },
  { id: 'pedaler', navn: 'Pedaler', synlighet: 'sekundær' },
  { id: 'aksel-foran', navn: 'Aksel foran', synlighet: 'sekundær' },
  { id: 'aksel-bak', navn: 'Aksel bak', synlighet: 'sekundær' },
  { id: 'skivefeste', navn: 'Feste for bremseskiver', synlighet: 'sekundær', krever: 'skivebrems' },
  { id: 'motor', navn: 'Motor', synlighet: 'sekundær', typer: ['el'] },
  { id: 'display', navn: 'Display', synlighet: 'sekundær', typer: ['el'] },
  { id: 'lader', navn: 'Lader', synlighet: 'sekundær', typer: ['el'] },
  { id: 'annet', navn: 'Annet', synlighet: 'sekundær' },
];

// Kategorier som har med bremser å gjøre. Her vises bremsesystem og væsketype tydelig.
export const bremsekategorier = [
  'bremseklosser-foran', 'bremseklosser-bak', 'bremseskive-foran', 'bremseskive-bak',
  'bremsewire', 'bremsehendler', 'bremsevaeske', 'skivefeste',
];
