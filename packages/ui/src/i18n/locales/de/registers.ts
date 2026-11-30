export default {
  form: {
    reset: "Zurücksetzen",
  },
  panels: {
    citations: "Belege",
    media: "Medien",
    notes: "Notizen",
  },
  persons: {
    columns: {
      age: "Alter",
      born: "Geboren",
      children: "Kinder",
      citations: "Belege",
      died: "Gestorben",
      name: "Name",
      relatives: "Eltern / Partner",
    },
    count: "{{shown}} von {{total}}",
    empty: {
      description:
        "Füge die erste Person hinzu oder importiere eine GEDCOM-Datei.",
      title: "Noch keine Personen",
    },
    filter: {
      anySex: "Alle Geschlechter",
      anySurname: "Alle Nachnamen",
      life: "Status",
      lifeOptions: {
        all: "Lebende und Verstorbene",
        deceased: "Verstorbene",
        living: "Lebende",
      },
      phonetic: "Klingt ähnlich",
      phoneticHint:
        "Findet auch Namen, die ähnlich klingen – zum Beispiel Meier, Mayer und Meyr (Kölner Phonetik).",
      sex: "Geschlecht",
      surname: "Nachname",
      withoutSources: "Ohne Belege",
    },
    new: "Neue Person",
    noMatch: {
      description: "Ändere die Suche oder setze die Filter zurück.",
      title: "Keine Person gefunden",
    },
    search: "Personen suchen",
    title: "Personen",
  },
  record: {
    eventOf: "{{event}} von {{who}}",
    missing: "Diesen Eintrag gibt es nicht mehr.",
  },
  table: {
    count_one: "{{count}} Eintrag",
    count_other: "{{count}} Einträge",
    resetFilters: "Filter zurücksetzen",
    reverse: "Reihenfolge umkehren",
    sortBy: "Sortieren nach",
  },
} as const;
