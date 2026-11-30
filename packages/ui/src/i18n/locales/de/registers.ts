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
        "Lege die erste Person an oder importiere eine GEDCOM-Datei.",
      title: "Noch keine Personen",
    },
    filter: {
      anySex: "Alle Geschlechter",
      anySurname: "Alle Nachnamen",
      life: "Lebensstatus",
      lifeOptions: {
        all: "Lebend und verstorben",
        deceased: "Verstorben",
        living: "Lebend",
      },
      phonetic: "Klingt wie",
      phoneticHint:
        "Findet auch ähnlich klingende Namen (Kölner Phonetik), z. B. Meier, Mayer, Meyr.",
      sex: "Geschlecht",
      surname: "Nachname",
      withoutSources: "Ohne Belege",
    },
    new: "Neue Person",
    noMatch: {
      description: "Ändere die Suche oder setze die Filter zurück.",
      title: "Keine Person gefunden",
    },
    search: "Namen suchen",
    title: "Personen",
  },
  record: {
    eventOf: "{{event}} von {{who}}",
    missing: "Dieser Eintrag existiert nicht mehr.",
  },
  table: {
    count_one: "{{count}} Eintrag",
    count_other: "{{count}} Einträge",
    resetFilters: "Filter zurücksetzen",
    reverse: "Reihenfolge umkehren",
    sortBy: "Sortieren nach",
  },
} as const;
