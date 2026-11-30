export default {
  delete: {
    description: "Das lässt sich rückgängig machen.",
    title: "Aufgabe „{{title}}“ löschen?",
  },
  edit: {
    title: "Aufgabe bearbeiten",
  },
  empty: {
    description:
      "Halte fest, was noch zu klären ist: fehlende Daten, Archivbesuche, offene Fragen.",
    title: "Noch keine Forschungsaufgaben",
  },
  fields: {
    description: "Beschreibung",
    person: "Person (optional)",
    personPlaceholder: "Person suchen …",
    priority: "Priorität",
    record: "Gehört zu",
    title: "Titel",
  },
  filter: {
    priority: {
      all: "Alle Prioritäten",
      label: "Priorität",
    },
    status: {
      active: "Aktiv",
      all: "Alle",
      dismissed: "Verworfen",
      done: "Erledigt",
      in_progress: "In Arbeit",
      label: "Status",
      open: "Offen",
    },
  },
  new: {
    action: "Neue Aufgabe",
    description:
      "Eine Aufgabe kann für sich stehen oder an einer Person hängen.",
    title: "Neue Forschungsaufgabe",
  },
  noMatch: {
    description: "Ändere die Suche oder die Filter.",
    title: "Keine Aufgabe gefunden",
  },
  row: {
    delete: "Aufgabe „{{title}}“ löschen",
    priority: "Priorität: {{priority}}",
    status: "Status: {{status}} – ändern",
    updated: "Zuletzt geändert",
  },
  search: "Aufgaben suchen",
  subtitle: "{{open}} aktiv · {{total}} gesamt",
  title: "Offene Forschungsaufgaben",
} as const;
