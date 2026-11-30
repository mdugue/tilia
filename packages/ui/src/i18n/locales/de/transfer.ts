export default {
  export: {
    done: "Export abgeschlossen",
    excludeLiving: "Lebende und private Personen auslassen",
    gedcom551: {
      description: "Für ältere Programme (UTF-8, Zeugen als _SHAR).",
      title: "GEDCOM 5.5.1 (.ged)",
    },
    gedcom7: {
      description: "Aktueller Standard, ohne Mediendateien.",
      title: "GEDCOM 7.0 (.ged)",
    },
    gedzip: {
      description: "GEDCOM 7.0 samt Mediendateien in einem Archiv.",
      title: "GEDZIP (.gdz)",
    },
    tilia: {
      description:
        "Vollständiges, verlustfreies Projektarchiv für Tilia auf Desktop, Web und iPhone.",
      title: "Tilia-Archiv (.tilia)",
    },
    title: "Exportieren",
  },
  import: {
    action: "Datei als neues Projekt importieren …",
    description:
      "Importiert ein .tilia-Archiv, eine GEDCOM-Datei (5.5.1 oder 7.0) oder ein GEDZIP als eigenes Projekt.",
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
    preserved_one: "{{count}} unbekanntes Tag wurde unverändert aufbewahrt",
    preserved_other: "{{count}} unbekannte Tags wurden unverändert aufbewahrt",
    title: "Import abgeschlossen",
    warnings_one: "{{count}} Hinweis",
    warnings_other: "{{count}} Hinweise",
  },
  title: "Import & Export",
} as const;
