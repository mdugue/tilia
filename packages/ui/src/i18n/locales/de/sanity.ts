export default {
  actions: {
    compare: "Vergleichen",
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
    missingSources: "Nicht belegt",
    person: "Nach Person filtern",
    showIgnored: "Ausgeblendete zeigen ({{count}})",
  },
  group: {
    label: "Gruppieren",
    noPerson: "Ohne Person",
    person: "Nach Person",
    severity: "Nach Wichtigkeit",
  },
  kept: {
    detail:
      "Urahn bewahrt sie im Projekt auf und schreibt sie beim Export wieder in die Datei. Brauchst du sie nicht, kannst du sie entfernen.",
    keep: "Belassen",
    remove: "Entfernen",
    removeDescription_one:
      "Die Angabe wird aus dem Projekt entfernt und beim Export nicht mehr geschrieben. Alles, was Urahn anzeigt, bleibt.",
    removeDescription_other:
      "Die {{count}} Angaben werden aus dem Projekt entfernt und beim Export nicht mehr geschrieben. Alles, was Urahn anzeigt, bleibt.",
    removeTitle: "Angaben entfernen, die Urahn nicht anzeigt?",
    removed: "Entfernt",
    title_one: "Eine Angabe aus GEDCOM-Dateien zeigt Urahn nicht an",
    title_other: "{{count}} Angaben aus GEDCOM-Dateien zeigt Urahn nicht an",
  },
  mergeFamilies: {
    action: "Zusammenführen",
    done: "Eine Familie: {{first}} und {{second}}",
  },
  merge: {
    action: "Zusammenführen",
    description:
      "Beide Einträge nebeneinander. Wo sie sich unterscheiden, wählst du, was vorne steht. Markierte Verwandte werden mit zusammengeführt.",
    different: "Verschiedene Personen",
    done: "Zusammengeführt: {{name}}",
    doneWith_one: "Zusammengeführt: {{name}} und {{count}} weitere Person",
    doneWith_other: "Zusammengeführt: {{name}} und {{count}} weitere Personen",
    noTwin: "Nicht dabei",
    parentAndChild:
      "Die beiden sind als Elternteil und Kind verbunden. Deshalb lassen sie sich nicht zusammenführen.",
    portraitOf: "Porträt aus Eintrag {{number}}: {{name}}",
    rows: {
      child: "Kinder",
      name: "Name",
      parent: "Eltern",
      partner: "Partner",
      portrait: "Porträt",
      sex: "Geschlecht",
    },
    summary:
      "Aus beiden Einträgen wird einer. Namen und Daten, die du nicht auswählst, bleiben als weitere Angaben erhalten, ebenso alle Belege, Notizen und Medien.",
    title: "Dieselbe Person?",
    twinOf: "Wer ist {{name}} im anderen Eintrag?",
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
