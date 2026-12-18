// ─────────────────────────────────────────────────────────────
// Verktøyforslag ut fra standardene som er registrert på sykkelen.
//
// Hver regel har:
//   navn       – hva regelen gjelder (vises som begrunnelse).
//   kategorier – (valgfritt) bare komponenter i disse kategoriene sjekkes
//                (se id-ene i komponentkatalog.js). Utelatt = alle komponenter.
//   sok        – søkeord (regulært uttrykk) som testes mot komponentens
//                merke, modell, delenummer, størrelse/standard og notat.
//                /…/i betyr at store/små bokstaver ikke spiller noen rolle.
//                Utelatt = det holder at kategorien finnes.
//   bremser    – (i stedet for kategorier/sok) testes mot «bremsesystem + væske» på sykkelen.
//   dekk       – (i stedet for kategorier/sok) testes mot oppsettet på monterte dekk
//                («tubeless» eller «slange») og ventiltypen.
//   verktoy    – liste med generiske verktøybeskrivelser.
//   tur        – (valgfritt) verktøy som bør være med på tur (havner på pakkelisten).
//
// Bruk generiske beskrivelser, ikke produktnumre.
// ─────────────────────────────────────────────────────────────

export const regler = [
  { navn: 'BSA / Hollowtech II (utvendige lagerskåler)', kategorier: ['krankboks'], sok: /bsa|hollowtech|68 ?mm|73 ?mm|gxp|dub/i,
    verktoy: ['Krankboksverktøy for utvendige lagerskåler (passer skålene som er montert)'] },
  { navn: 'Pressfit-krankboks', kategorier: ['krankboks'], sok: /press ?fit|pf ?\d|bb ?86|bb ?92|bb30|pf30|bb ?right/i,
    verktoy: ['Presseverktøy for krankbokslager', 'Utslagsverktøy for pressfit-lager'] },
  { navn: 'T47-krankboks', kategorier: ['krankboks'], sok: /t47/i,
    verktoy: ['Krankboksverktøy for T47-lagerskåler'] },
  { navn: 'Centerlock', sok: /center ?lock/i,
    verktoy: ['Centerlock låseringverktøy (innvendig eller utvendig fortanning, avhengig av låseringen)'] },
  { navn: '6-bolt bremseskiver', sok: /6[- ]?bolt/i,
    verktoy: ['Torx T25 og momentnøkkel (lavt moment)'], tur: ['Torx T25'] },
  { navn: 'Kassett', kategorier: ['kassett'],
    verktoy: ['Kassettverktøy (passer navets frinav-standard)', 'Kjedepisk'] },
  { navn: 'Kjede', kategorier: ['kjede'],
    verktoy: ['Kjedeverktøy (kjedekutter) for riktig antall gir', 'Kjedelåstang', 'Kjedemåler'], tur: ['Kjedeverktøy (kjedekutter)'] },
  { navn: 'Gjennomgående aksler', kategorier: ['aksel-foran', 'aksel-bak'], sok: /x ?1\d\d|thru|boost/i,
    verktoy: ['Unbrakonøkkel (sekskant) i riktig størrelse for akselen, eventuelt momentnøkkel'], tur: ['Nøkkel/unbrako for gjennomgående aksler'] },
  { navn: 'Hydrauliske bremser med mineralolje', bremser: /hydraulisk.*mineral/i,
    verktoy: ['Luftesett for mineralolje (passer bremsene)', 'Mineralolje beregnet for bremser'] },
  { navn: 'Hydrauliske bremser med DOT-væske', bremser: /hydraulisk.*dot/i,
    verktoy: ['Luftesett for DOT-væske (passer bremsene)', 'Riktig DOT-væske', 'Hansker og isopropanol'] },
  { navn: 'Skivebremser', bremser: /skivebrems/i,
    verktoy: ['Verktøy for å presse tilbake bremsestempler', 'Isopropanol til skiver og klosser'] },
  { navn: 'Luftdempere', kategorier: ['gaffel', 'bakdemper'],
    verktoy: ['Demperpumpe (høytrykk) med manometer'], tur: ['Demperpumpe (høytrykk)'] },
  { navn: 'Tubeless', dekk: /tubeless/i,
    verktoy: ['Ventilkjerneverktøy', 'Sprøyte eller påfyllingsflaske for tubeless-væske', 'Plugg-sett for punktering'], tur: ['Ventilkjerneverktøy'] },
  { navn: 'Slange', dekk: /slange/i,
    verktoy: ['Dekkspaker', 'Lappesaker'], tur: ['Dekkspaker', 'Lappesaker'] },
];
