export default {
  citations: {
    count_one: "{{count}} Beleg",
    count_other: "{{count}} Belege",
    empty: "Aus dieser Quelle gibt es noch keinen Beleg.",
    new: "Neuer Beleg",
    noPage: "Ohne Fundstelle",
    quality: "Verlässlichkeit",
    title: "Belege",
    unlinked: "Belegt noch nichts",
  },
  delete: {
    description_one:
      "{{count}} Beleg aus dieser Quelle wird mitgelöscht. Das lässt sich rückgängig machen.",
    description_other:
      "{{count}} Belege aus dieser Quelle werden mitgelöscht. Das lässt sich rückgängig machen.",
    title: "„{{title}}“ löschen?",
  },
  empty: {
    description:
      "Füge die erste Quelle hinzu – zum Beispiel ein Kirchenbuch oder eine Familienbibel. Einzelne Einträge daraus hältst du später als Belege fest.",
    title: "Noch keine Quellen",
  },
  fields: {
    abbreviation: "Kurztitel",
    author: "Autor",
    callNumber: "Signatur",
    noRepository: "Kein Archiv",
    note: "Notiz",
    publication: "Erschienen",
    repository: "Archiv",
    text: "Text oder Beschreibung",
    title: "Titel",
    type: "Art",
  },
  list: {
    anyType: "Alle Arten",
    search: "Quellen suchen",
    withoutRepository: "Ohne Archiv",
  },
  new: {
    action: "Neue Quelle",
    description:
      "Weitere Angaben und die einzelnen Belege kannst du danach ergänzen.",
    title: "Neue Quelle",
  },
  noMatch: {
    description: "Ändere die Suche oder den Filter.",
    title: "Keine Quelle gefunden",
  },
  pane: {
    label: "Ansicht",
    repositories: "Archive",
    sources: "Quellen",
  },
  repositories: {
    count_one: "{{count}} Archiv",
    count_other: "{{count}} Archive",
    delete: {
      description_one:
        "{{count}} Quelle bleibt erhalten, ist dann aber keinem Archiv mehr zugeordnet. Das lässt sich rückgängig machen.",
      description_other:
        "{{count}} Quellen bleiben erhalten, sind dann aber keinem Archiv mehr zugeordnet. Das lässt sich rückgängig machen.",
      title: "„{{name}}“ löschen?",
    },
    deleteNamed: "„{{name}}“ löschen",
    description:
      "Wo Quellen aufbewahrt werden: Archiv, Pfarramt, Bibliothek oder Privatbesitz.",
    edit: "Archiv bearbeiten",
    editNamed: "„{{name}}“ bearbeiten",
    empty: {
      description:
        "Ein Archiv hält fest, wo eine Quelle liegt und wie du es erreichst.",
      title: "Noch keine Archive",
    },
    fields: {
      address: "Adresse",
      email: "E-Mail",
      name: "Name",
      note: "Notiz",
      phone: "Telefon",
      url: "Website",
    },
    new: "Neues Archiv",
    sourceCount_one: "{{count}} Quelle",
    sourceCount_other: "{{count}} Quellen",
  },
  sections: {
    details: "Angaben zur Quelle",
  },
  select: {
    description: "Wähle eine Quelle, um ihre Angaben und Belege zu bearbeiten.",
    title: "Keine Quelle ausgewählt",
  },
  subtitle: "{{sources}} Quellen · {{citations}} Belege",
  title: "Quellen",
} as const;
