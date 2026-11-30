export default {
  citations: {
    count_one: "{{count}} Beleg",
    count_other: "{{count}} Belege",
    empty: "Aus dieser Quelle ist noch kein Beleg erfasst.",
    new: "Neuer Beleg",
    noPage: "Ohne Seitenangabe",
    quality: "Qualität",
    title: "Belege",
    unlinked: "Belegt noch keinen Eintrag",
  },
  delete: {
    description_one:
      "{{count}} Beleg dieser Quelle wird mit gelöscht. Das lässt sich rückgängig machen.",
    description_other:
      "{{count}} Belege dieser Quelle werden mit gelöscht. Das lässt sich rückgängig machen.",
    title: "„{{title}}“ löschen?",
  },
  empty: {
    description:
      "Lege die erste Quelle an, z. B. ein Kirchenbuch oder eine Familienbibel.",
    title: "Noch keine Quellen",
  },
  fields: {
    abbreviation: "Kurztitel",
    author: "Autor / Urheber",
    callNumber: "Signatur",
    noRepository: "Ohne Archiv",
    note: "Notiz",
    publication: "Veröffentlichung",
    repository: "Archiv",
    text: "Text / Beschreibung",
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
        "{{count}} Quelle bleibt erhalten, verliert aber den Verweis auf dieses Archiv.",
      description_other:
        "{{count}} Quellen bleiben erhalten, verlieren aber den Verweis auf dieses Archiv.",
      title: "„{{name}}“ löschen?",
    },
    deleteNamed: "„{{name}}“ löschen",
    description:
      "Die Stelle, an der Quellen aufbewahrt werden: Archiv, Pfarramt, Bibliothek, Privatbesitz.",
    edit: "Archiv bearbeiten",
    editNamed: "„{{name}}“ bearbeiten",
    empty: {
      description:
        "Archive halten fest, wo eine Quelle liegt und wie man sie erreicht.",
      title: "Noch keine Archive",
    },
    fields: {
      address: "Adresse",
      email: "E-Mail",
      name: "Name",
      note: "Notiz",
      phone: "Telefon",
      url: "Webseite",
    },
    new: "Neues Archiv",
    sourceCount_one: "{{count}} Quelle",
    sourceCount_other: "{{count}} Quellen",
  },
  sections: {
    details: "Angaben zur Quelle",
  },
  select: {
    description:
      "Wähle links eine Quelle, um ihre Angaben und Belege zu bearbeiten.",
    title: "Keine Quelle ausgewählt",
  },
  subtitle: "{{sources}} Quellen · {{citations}} Belege",
  title: "Quellen",
} as const;
