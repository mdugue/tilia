export default {
  actions: {
    ignore: "Ausblenden",
    openFamily: "Familie anzeigen",
    openMedia: "Medien anzeigen",
    openPerson: "Profil anzeigen",
    restore: "Wieder einblenden",
  },
  allClear: {
    hint: "Die Prüfung hat nichts Auffälliges gefunden.",
    ignoredHint_one:
      "Keine offenen Hinweise. {{count}} Hinweis ist ausgeblendet.",
    ignoredHint_other:
      "Keine offenen Hinweise. {{count}} Hinweise sind ausgeblendet.",
    title: "Alles stimmig",
  },
  fields: {
    check: "Prüfung",
    severity: "Wichtigkeit",
  },
  filter: {
    duplicates: "Mögliche Duplikate",
    missingSources: "Fehlende Belege",
    person: "Nach Person filtern",
    showIgnored: "Ausgeblendete zeigen ({{count}})",
  },
  group: {
    label: "Gruppieren",
    noPerson: "Ohne Person",
    person: "Nach Person",
    severity: "Nach Wichtigkeit",
  },
  noMatch: {
    hint: "Kein Hinweis passt zu den Filtern.",
    reset: "Filter zurücksetzen",
    title: "Kein Hinweis gefunden",
  },
  options: {
    button: "Optionen",
    decrease: "Verringern",
    hint: "Die Prüfung läuft nach jeder Änderung neu. Die Grenzwerte gelten für alle Projekte auf diesem Gerät.",
    increase: "Erhöhen",
    maxAge: "Höchstalter (Jahre)",
    maxFatherAge: "Höchstalter des Vaters bei Geburt",
    maxMotherAge: "Höchstalter der Mutter bei Geburt",
    maxPartnerAgeGap: "Altersunterschied der Partner",
    minMarriageAge: "Mindestalter bei Heirat",
    minParentAge: "Mindestalter der Eltern bei Geburt",
    reset: "Auf Standard zurücksetzen",
    thresholds: "Grenzwerte",
    title: "Prüfoptionen",
  },
  presets: {
    all: "Alle",
  },
  running: "Daten werden geprüft …",
  severityTitle: {
    error: "Widersprüche",
    info: "Anregungen",
    warning: "Auffälligkeiten",
  },
  subtitlePersons_one: "{{count}} Person",
  subtitlePersons_other: "{{count}} Personen",
  subtitle_one: "{{count}} Hinweis bei {{persons}}",
  subtitle_other: "{{count}} Hinweise bei {{persons}}",
  title: "Prüfung",
} as const;
