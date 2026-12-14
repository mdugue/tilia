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
    add: "Fundstelle hinzufügen",
    proves: "Belegt",
    more: "Weitere Angaben",
    unlink: "Verknüpfung mit {{name}} lösen",
    count_one: "{{count}} Fundstelle",
    count_other: "{{count}} Fundstellen",
    empty: "Aus dieser Quelle gibt es noch keine Fundstelle.",
    noPage: "Ohne Seite und Nummer",
    title: "Fundstellen",
    unlinked: "Belegt noch nichts",
    general: "allgemein",
    moreProves_one: "und {{count}} weitere",
    moreProves_other: "und {{count}} weitere",
  },
  prove: {
    start: "Angaben einer Person belegen",
    pick: "Wessen Angaben belegt diese Fundstelle?",
    panel: "Angaben von {{name}} belegen",
    close: "Schließen",
    scopeLabel: "Welche Personen",
    scope: {
      person: "Nur diese Person",
      descendants: "Mit Nachkommen",
      ancestors: "Mit Vorfahren",
    },
    persons_one: "{{formatted}} Person",
    persons_other: "{{formatted}} Personen",
    partners: "Partner eingeschlossen",
    cited_one: "{{formatted}} Angabe schon belegt",
    cited_other: "{{formatted}} Angaben schon belegt",
    kind: {
      name: "Namen",
      parents: "Eltern",
      union: "Verbindungen",
    },
    action_one: "{{formatted}} Angabe belegen",
    action_other: "{{formatted}} Angaben belegen",
    nothing: "Mit dieser Fundstelle ist hier schon alles belegt.",
    empty: "Hier gibt es noch keine Angaben zum Belegen.",
  },
  delete: {
    description_one: "Eine Fundstelle aus dieser Quelle wird mitgelöscht.",
    description_other:
      "{{count}} Fundstellen aus dieser Quelle werden mitgelöscht.",
    title: "„{{title}}“ löschen?",
  },
  empty: {
    description:
      "Füge die erste Quelle hinzu, zum Beispiel ein Kirchenbuch oder eine Familienbibel. Einzelne Einträge daraus hältst du später als Fundstellen fest.",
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
    all: "Alle",
    cited: "Mit Fundstellen",
    search: "Quellen suchen",
    uncited: "Ohne Fundstellen",
    withoutRepository: "Ohne Archiv",
  },
  new: {
    action: "Neue Quelle",
    description:
      "Weitere Angaben und die einzelnen Fundstellen kannst du danach ergänzen.",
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
  subtitle: "{{sources}} Quellen · {{citations}} Fundstellen",
  title: "Quellen",
} as const;
