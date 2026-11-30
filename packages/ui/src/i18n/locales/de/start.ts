export default {
  begin: { title: "Neu beginnen" },
  create: {
    action: "Neues Projekt",
    defaultName: "Meine Familie",
    description: {
      browser: "Ein leeres Projekt, gespeichert in diesem Browser.",
      desktop: "Ein leeres Projekt als Ordner unter Dokumente › Tilia.",
      memory:
        "Ein leeres Projekt. Es bleibt nur, bis du den Tab schließt oder neu lädst.",
    },
    nameLabel: "Projektname",
    title: "Neues Projekt",
  },
  delete: {
    confirm: "Projekt löschen",
    description:
      "„{{name}}“ wird mit allen Daten und Medien von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.",
    forgetDescription:
      "„{{name}}“ verschwindet nur aus dieser Liste. Der Ordner auf deinem Gerät bleibt erhalten.",
    title: "Projekt löschen?",
  },
  demo: {
    action: "Demo-Projekt laden",
    actionLarge: "Große Familie laden (3.000 Personen)",
    description:
      "Neun Generationen der Familie Lindner – mit mehreren Ehen, Taufpaten, Ahnenschwund und Belegen.",
    loading: "Demo-Projekt wird erstellt …",
    title: "Demo ansehen",
  },
  folder: {
    create: "Neuer Projektordner …",
    open: "Projektordner öffnen …",
  },
  import: {
    action: "Datei wählen …",
    description:
      "Eine Projektdatei (.tilia) oder Daten aus einem anderen Programm als GEDCOM (.ged) oder GEDZIP (.gdz). Du kannst die Datei auch hierher ziehen.",
    drop: "Datei hier ablegen",
    title: "Datei importieren",
  },
  location: { folder: "Ordner", opfs: "In diesem Browser" },
  opening: "Projekt wird geöffnet …",
  projects: {
    empty: "Noch keine Projekte auf diesem Gerät.",
    emptyHint: "Beginne mit einem neuen Projekt, einer Datei oder der Demo.",
    title: "Projekt öffnen",
  },
  storage: {
    browser:
      "Deine Projekte liegen nur in diesem Browser. Sichere regelmäßig eine Projektdatei.",
    desktop:
      "Deine Projekte sind Ordner auf diesem Computer, neue liegen unter Dokumente › Tilia.",
    memory:
      "Dieser Browser speichert gerade nichts dauerhaft. Sichere dein Projekt als Projektdatei, bevor du den Tab schließt.",
    more: "Mehr dazu",
  },
  tagline: "Familienforschung, die bei dir bleibt.",
} as const;
