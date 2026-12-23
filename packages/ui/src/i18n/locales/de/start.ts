export default {
  beta: {
    label: "Beta",
  },
  create: {
    action: "Neues Projekt",
    defaultName: "Meine Familie",
    description: {
      account:
        "Ein leeres Projekt in deinem Konto. Du findest es auf jedem Gerät, auf dem du dich anmeldest.",
      browser:
        "Ein leeres Projekt in diesem Browser. Als Datei auf deinem Computer speicherst du es, wann immer du willst.",
      desktop: "Ein leeres Projekt als Ordner unter Dokumente › Urahn.",
      memory:
        "Ein leeres Projekt. Es bleibt nur, bis du den Tab schließt oder neu lädst.",
    },
    choosePlace: "Speicherort wählen …",
    inBrowserHint:
      "Das Projekt liegt dann in diesem Browser. Als Datei speichern kannst du es auch später.",
    inFile: "In einer Datei auf dem Computer speichern",
    inFileHint:
      "Im nächsten Schritt wählst du, wo sie liegt. Danach hält Urahn sie von selbst aktuell.",
    nameLabel: "Projektname",
    title: "Neues Projekt",
  },
  delete: {
    accountDescription:
      "Das Projekt wird mit allen Daten aus deinem Konto gelöscht, auch für deine anderen Geräte. Ohne Sicherung lässt es sich nicht wiederherstellen.",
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
    large: "Große Familie",
    actionLarge: "Große Familie laden (3.000 Personen)",
    loading: "Beispielfamilie wird erstellt …",
    title: "Beispielfamilie ansehen",
  },
  folder: {
    create: "Neuer Projektordner …",
    open: "Projektordner öffnen …",
  },
  import: {
    action: "Datei öffnen …",
    drop: "Datei hier ablegen",
  },
  location: {
    account: "In deinem Konto",
    folder: "Ordner",
    folderNamed: "Ordner „{{name}}“",
    file: "{{name}}",
    opfs: "In diesem Browser",
  },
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
  projects: {
    current: "Geöffnet",
    title: "Deine Projekte",
  },
  storage: {
    account:
      "Neue Projekte liegen in deinem Konto. Fotos und Dokumente bleiben vorerst auf dem Gerät, auf dem du sie hinzufügst.",
    browser:
      "Deine Projekte liegen in diesem Browser. Speichere sie als Datei, dann liegen sie auch sicher auf deinem Computer.",
    desktop:
      "Deine Projekte sind Ordner auf diesem Computer. Neue legt Urahn unter Dokumente › Urahn an.",
    memory:
      "Dieser Browser speichert gerade nichts dauerhaft. Speichere dein Projekt als Datei, bevor du den Tab schließt.",
    more: "Mehr dazu",
  },
} as const;
