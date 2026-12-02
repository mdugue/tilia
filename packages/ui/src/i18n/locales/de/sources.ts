export default {
  scan: {
    label: "Scans der Quelle",
    add: "Scan hinzufügen",
    remove: "Scan entfernen",
    previous: "Voriger Scan",
    next: "Nächster Scan",
    position: "{{current}} von {{total}}",
    closer: "Vergrößern",
    fit: "Ganz zeigen",
  },
  problems: {
    title: "Eine Quelle braucht einen Titel.",
  },
  citations: {
    add: "Beleg hinzufügen",
    proves: "Belegt",
    more: "Weitere Angaben",
    unlink: "Verknüpfung mit {{name}} lösen",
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
    description_one: "Ein Beleg aus dieser Quelle wird mitgelöscht.",
    description_other: "{{count}} Belege aus dieser Quelle werden mitgelöscht.",
    title: "„{{title}}“ löschen?",
  },
  edit: {
    hint: "Titel, Autor und Fundort der Quelle. Die einzelnen Belege verwaltest du auf der Seite der Quelle.",
  },
  empty: {
    description:
      "Füge die erste Quelle hinzu, zum Beispiel ein Kirchenbuch oder eine Familienbibel. Einzelne Einträge daraus hältst du später als Belege fest.",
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
  repositories: {
    delete: {
      description_one:
        "Eine Quelle liegt in diesem Archiv. Sie bleibt erhalten, ist dann aber keinem Archiv mehr zugeordnet.",
      description_other:
        "{{count}} Quellen liegen in diesem Archiv. Sie bleiben erhalten, sind dann aber keinem Archiv mehr zugeordnet.",
      title: "„{{name}}“ löschen?",
    },
    description:
      "Wo Quellen aufbewahrt werden: Archiv, Pfarramt, Bibliothek oder Privatbesitz.",
    edit: "Archiv bearbeiten",
    fields: {
      address: "Adresse",
      email: "E-Mail",
      name: "Name",
      note: "Notiz",
      phone: "Telefon",
      url: "Website",
    },
    new: "Neues Archiv",
  },
  sections: {
    facts: "Angaben",
    details: "Angaben zur Quelle",
  },
  subtitle: "{{sources}} Quellen · {{citations}} Belege",
  title: "Quellen",
} as const;
