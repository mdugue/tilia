export default {
  beta: {
    label: "Beta",
    note: "Urahn ist noch in der Beta: Es ändert sich einiges, und Fehler sind möglich.",
  },
  begin: { title: "Neu beginnen" },
  create: {
    action: "Neues Projekt",
    browserOnly: "Nur im Browser anlegen",
    chooseFile: "Speicherort wählen …",
    defaultName: "Meine Familie",
    description: {
      browser: "Ein leeres Projekt, gespeichert in diesem Browser.",
      desktop: "Ein leeres Projekt als Ordner unter Dokumente › Urahn.",
      file: "Ein leeres Projekt als Datei auf deinem Computer.",
      memory:
        "Ein leeres Projekt. Es bleibt nur, bis du den Tab schließt oder neu lädst.",
    },
    fileHint:
      "Du wählst gleich den Speicherort, und Urahn hält die Datei von da an aktuell.",
    nameLabel: "Projektname",
    title: "Neues Projekt",
  },
  delete: {
    confirm: "Projekt löschen",
    description:
      "Das Projekt wird mit allen Daten und Medien von diesem Gerät gelöscht. Ohne Sicherung lässt es sich nicht wiederherstellen.",
    forgetConfirm: "Entfernen",
    forgetDescription:
      "Der Projektordner bleibt auf deinem Gerät erhalten. Du kannst ihn jederzeit wieder öffnen.",
    forgetTitle: "„{{name}}“ aus der Liste entfernen?",
    title: "„{{name}}“ löschen?",
  },
  demo: {
    action: "Demo-Projekt laden",
    actionLarge: "Große Familie laden (3.000 Personen)",
    description:
      "Neun Generationen der Familie Lindner mit mehreren Ehen, Taufpaten, Ahnenschwund und Belegen.",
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
      "Eine Projektdatei (.urahn) oder Daten aus einem anderen Programm als GEDCOM (.ged) oder GEDZIP (.gdz). Du kannst die Datei auch hierher ziehen.",
    drop: "Datei hier ablegen",
    title: "Datei importieren",
  },
  location: { folder: "Ordner", opfs: "In diesem Browser" },
  native: {
    cannotCreate:
      "An diesem Ort lässt sich kein Projektordner anlegen: {{folder}}",
    createFolderTitle: "Neuen Projektordner anlegen",
    kindGedcom: "GEDCOM-Datei",
    kindGedzip: "GEDZIP-Archiv",
    kindProject: "Urahn-Projektdatei",
    kindTree: "Stammbaumdaten",
    missing:
      "Der Projektordner wurde nicht gefunden. Vielleicht wurde er verschoben oder umbenannt: {{folder}}",
    notProject:
      "„{{folder}}“ ist kein Urahn-Projekt. Ein Projektordner endet auf .urahn und enthält die Datei tree.sqlite.",
    openFolderTitle: "Projektordner öffnen",
  },
  opening: "Projekt wird geöffnet …",
  projects: {
    empty: "Noch keine Projekte auf diesem Gerät.",
    emptyHint: "Beginne mit einem neuen Projekt, einer Datei oder der Demo.",
    title: "Projekt öffnen",
  },
  storage: {
    browser:
      "Deine Projekte liegen nur in diesem Browser. Speichere regelmäßig eine Sicherungskopie.",
    desktop:
      "Deine Projekte sind Ordner auf diesem Computer. Neue legt Urahn unter Dokumente › Urahn an.",
    memory:
      "Dieser Browser speichert gerade nichts dauerhaft. Speichere eine Sicherungskopie, bevor du den Tab schließt.",
    more: "Mehr dazu",
  },
  tagline: "Familienforschung, die bei dir bleibt.",
} as const;
