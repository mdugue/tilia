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
    action: "Familie Lindner laden",
    actionLarge: "Große Familie laden (3.000 Personen)",
    description:
      "Neun Generationen der Familie Lindner mit mehreren Ehen, Taufpaten, Ahnenschwund und Belegen.",
    largeLead: "Lieber einen großen Baum?",
    loading: "Beispielfamilie wird erstellt …",
    title: "Beispielfamilie ansehen",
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
    createFolderTitle: "Neuen Projektordner anlegen",
    kindGedcom: "GEDCOM-Datei",
    kindGedzip: "GEDZIP-Archiv",
    kindProject: "Urahn-Projektdatei",
    kindTree: "Stammbaumdaten",
    openFolderTitle: "Projektordner öffnen",
    updateAvailable: "Urahn {{version}} ist da",
    updateAvailableText:
      "Du verwendest Version {{current}}. Urahn lädt die neue Version und startet danach neu. Deine Projekte bleiben, wo sie sind.",
    updateFailed: "Die neue Version ließ sich nicht installieren",
    updateFailedText:
      "Du kannst sie auch auf urahn.app laden und über die alte installieren.",
    updateLater: "Später",
    updateNone: "Urahn ist auf dem neuesten Stand",
    updateNoneText: "Du verwendest Version {{current}}.",
    updateNow: "Jetzt aktualisieren",
    updateOk: "OK",
    updateUnknown: "Die Suche nach einer neuen Version ist fehlgeschlagen",
    updateUnknownText:
      "Prüfe deine Internetverbindung und versuch es später noch einmal.",
  },
  opening: "Projekt wird geöffnet …",
  projects: {
    empty: "Noch keine Projekte auf diesem Gerät.",
    emptyHint:
      "Beginne mit einem neuen Projekt, einer Datei oder der Beispielfamilie.",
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
