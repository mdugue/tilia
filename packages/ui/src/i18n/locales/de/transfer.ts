export default {
  backup: {
    action: "Projektdatei sichern",
    description:
      "Alles in einer Datei: sämtliche Daten, alle Medien und der Änderungsverlauf. Damit stellst du das Projekt in Urahn vollständig wieder her, auch auf einem anderen Gerät.",
    done: "Gesichert",
    last: "Zuletzt gesichert {{when}}",
    never: "Von diesem Gerät noch nie gesichert",
    title: "Sichern",
  },
  export: {
    description:
      "GEDCOM ist das Austauschformat der Familienforschung. Für deine eigene Sicherung nimmst du die Projektdatei.",
    excludeLiving: "Lebende und private Personen auslassen",
    gedcom551: {
      description:
        "Für ältere Programme, die 7.0 nicht lesen. Ohne Mediendateien.",
      title: "GEDCOM 5.5.1 (.ged)",
    },
    gedcom7: {
      description: "Der aktuelle Standard. Nur die Daten, ohne Mediendateien.",
      title: "GEDCOM 7.0 (.ged)",
    },
    gedzip: {
      description: "Daten und Mediendateien zusammen in einer Datei.",
      title: "GEDZIP (.gdz)",
    },
    title: "Für andere Programme exportieren",
  },
  import: {
    action: "Datei wählen …",
    description:
      "Aus einer Projektdatei (.tilia), einer GEDCOM-Datei (.ged) oder einem GEDZIP (.gdz) wird ein neues Projekt. Das geöffnete Projekt bleibt unverändert.",
    title: "Importieren",
  },
  report: {
    counts: {
      citations: "Belege",
      events: "Ereignisse",
      families: "Familien",
      media: "Medien",
      notes: "Notizen",
      persons: "Personen",
      places: "Orte",
      repositories: "Archive",
      sources: "Quellen",
    },
    format: "GEDCOM {{version}} · {{encoding}}",
    preserved_one: "{{count}} unbekanntes Tag unverändert übernommen",
    preserved_other: "{{count}} unbekannte Tags unverändert übernommen",
    title: "Import abgeschlossen",
    warnings_one: "{{count}} Hinweis",
    warnings_other: "{{count}} Hinweise",
  },
  title: "Sichern, exportieren, importieren",
} as const;
