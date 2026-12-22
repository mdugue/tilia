export default {
  backup: {
    action: "Als Datei speichern …",
    description:
      "Eine Datei mit allen Daten, Medien und dem Änderungsverlauf. Mit ihr öffnest du das Projekt jederzeit wieder, auch auf einem anderen Gerät.",
    descriptionInPlace:
      "Du wählst einmal, wo die Datei liegen soll. Danach hält Urahn sie von selbst aktuell, und du kannst sie auch auf einem anderen Gerät öffnen.",
    done: "Als Datei gespeichert",
    last: "Zuletzt als Datei gespeichert",
    never: "Noch nie",
    remindAction: "Speichern",
    remind_one: "{{count}} Änderung steht bisher nur in diesem Browser.",
    remind_other: "{{count}} Änderungen stehen bisher nur in diesem Browser.",
    since: "Seitdem",
  },
  changes_one: "{{count}} Änderung",
  changes_other: "{{count}} Änderungen",
  desktopApp: {
    hint: "Dauerhaft auf dem Computer",
    label: "Urahn für Mac und Windows",
  },
  export: {
    action: "Exportieren",
    excludeLiving: "Lebende und private Personen auslassen",
    legacy: "Für ältere Programme speichern",
    legacyHint: "GEDCOM 5.5.1 statt 7.0, ohne Mediendateien.",
    other: {
      description:
        "Als GEDCOM, dem Austauschformat der Familienforschung. Der Änderungsverlauf bleibt in Urahn.",
      title: "Für ein anderes Programm oder ein Portal",
    },
    question: "Wofür brauchst du die Datei?",
    title: "Exportieren",
    urahn: {
      description:
        "Als Projektdatei mit allen Daten und Medien, auch für Verwandte, die Urahn nutzen. Gelöschte Einträge und der Änderungsverlauf bleiben hier.",
      title: "Für Urahn auf einem anderen Gerät",
    },
    withMedia: "Mediendateien mitgeben",
    withMediaHint: "Ergibt ein GEDZIP (.gdz), das nicht jedes Programm liest.",
  },
  file: {
    saved: "Gespeichert in {{name}}",
    linked: "Urahn hält „{{name}}“ ab jetzt aktuell",
    leftBehind:
      "Die bisherige Datei „{{name}}“ bleibt liegen, wird aber nicht mehr aktualisiert.",
    readIn: "„{{name}}“ ist geöffnet",
    readInHint:
      "Was du jetzt änderst, steht erst in diesem Browser und noch nicht in der Datei.",
    nameKept: "Die Datei heißt weiterhin „{{name}}“.",
    problem: {
      "changed-outside": {
        action: "Datei überschreiben",
        line: "Datei außerhalb geändert",
        load: "Stand der Datei laden",
        text: "„{{name}}“ wurde außerhalb von Urahn geändert, vielleicht auf einem anderen Gerät. Du kannst ihren Stand laden oder die Datei mit dem Stand aus diesem Browser überschreiben.",
      },
      failed: {
        action: "Erneut versuchen",
        line: "Datei nicht gespeichert",
        text: "Urahn konnte „{{name}}“ nicht schreiben. Vielleicht hält ein anderes Programm die Datei gerade fest, oder auf dem Datenträger ist kein Platz mehr. Mit der nächsten Änderung versucht Urahn es von selbst noch einmal.",
      },
      missing: {
        action: "Neuen Speicherort wählen …",
        line: "Datei nicht erreichbar",
        text: "Urahn kann „{{name}}“ nicht mehr schreiben. Vielleicht wurde die Datei verschoben oder gelöscht.",
      },
      "not-allowed": {
        action: "Zugriff erlauben",
        line: "Zugriff auf Datei erlauben",
        text: "Nach einem Neustart des Browsers braucht Urahn deine Erlaubnis, „{{name}}“ weiter zu schreiben. Bis dahin bleiben neue Änderungen nur im Browser.",
      },
    },
  },
  fileState: {
    apart: {
      text: "Die Datei gehört zum Projekt „{{project}}“. Seit beide auseinandergingen, wurden sie jeweils für sich geändert, die Datei zuletzt am {{date}}.",
      textUndated:
        "Die Datei gehört zum Projekt „{{project}}“. Seit beide auseinandergingen, wurden sie jeweils für sich geändert.",
      title: "„{{name}}“ wurde getrennt weitergeführt",
    },
    older:
      "„{{name}}“ ist älter als das Projekt hier. Urahn hat den neueren Stand geöffnet.",
    openOld: "Alten Stand als eigenes Projekt öffnen",
    copy: "Als eigenes Projekt öffnen",
    merge: "Zusammenführen …",
    stay: "Hier weiterarbeiten",
    took: "Stand aus „{{name}}“ geladen",
  },
  folder: {
    problem: {
      failed: {
        action: "Erneut versuchen",
        line: "Ordner nicht gespeichert",
        text: "Urahn konnte die letzten Änderungen nicht in den Projektordner schreiben. Sie bleiben nur erhalten, solange dieser Tab offen ist. Mit der nächsten Änderung versucht Urahn es von selbst noch einmal.",
      },
      missing: {
        action: "Erneut versuchen",
        line: "Ordner nicht erreichbar",
        text: "Urahn findet den Projektordner nicht mehr. Vielleicht wurde er verschoben oder gelöscht, oder der Datenträger ist nicht angeschlossen. Die letzten Änderungen bleiben nur erhalten, solange dieser Tab offen ist.",
      },
      "not-allowed": {
        action: "Zugriff erlauben",
        line: "Zugriff auf Ordner erlauben",
        text: "Urahn darf gerade nicht in den Projektordner schreiben. Die letzten Änderungen bleiben nur erhalten, solange dieser Tab offen ist.",
      },
    },
  },
  merge: {
    action: "Zusammenführen",
    added: "Neu aus der Datei: {{items}}",
    apart: "Verschiedene Personen",
    base: "Die Datei ist aus einem Stand dieses Baums vom {{date}} entstanden. Was seitdem nur auf einer Seite geändert wurde, wird übernommen, auch Gelöschtes.",
    basis: {
      family: "Gefunden über die Familie",
      identity: "Dieselbe Kennung",
      reference: "Dieselbe Nummer in derselben Liste",
      similar: "Gleicher Name, passende Daten",
    },
    changedInFile: "Nur in der Datei geändert",
    choice: {
      description:
        "Du kannst daraus ein eigenes Projekt machen oder sie mit dem offenen Stammbaum zusammenführen. Beim Zusammenführen siehst du zuerst, was dazukommt.",
      merge: "Mit diesem Baum zusammenführen",
      project: "Als neues Projekt öffnen",
      title: "Wie soll „{{name}}“ geöffnet werden?",
    },
    citeFile: "Datei als Quelle anlegen",
    citeFileHint:
      "Alles, was aus der Datei dazukommt, wird mit einer Quelle „{{name}}“ belegt. Die Quellen in der Datei bleiben, wie sie sind.",
    deletedInFile_one: "In der Datei gelöscht ({{count}})",
    deletedInFile_other: "In der Datei gelöscht ({{count}})",
    deletedInFileHint:
      "Diese Personen wurden in der Datei gelöscht und sind hier seitdem unverändert. Beim Zusammenführen werden sie entfernt, außer du behältst sie.",
    done: "„{{name}}“ ist zusammengeführt",
    familiesRemoved_one:
      "{{count}} Familie, die in der Datei gelöscht wurde, wird entfernt.",
    familiesRemoved_other:
      "{{count}} Familien, die in der Datei gelöscht wurden, werden entfernt.",
    fileSource: {
      program: "Geschrieben mit {{program}}.",
      merged: "Zusammengeführt am {{date}}.",
      written: "Die Datei ist vom {{date}}.",
    },
    keepHere: "Wie hier lassen",
    keepPerson: "Behalten",
    known_one: "{{count}} Person ist hier schon",
    known_other: "{{count}} Personen sind hier schon",
    knownNothing: "Die Datei bringt zu ihnen nichts Neues.",
    knownWithNew_one: "Neue Angaben zu {{count}} bekannten Person",
    knownWithNew_other: "Neue Angaben zu {{count}} bekannten Personen",
    likely_one: "Vermutlich dieselbe Person ({{count}})",
    likely_other: "Vermutlich dieselbe Person ({{count}})",
    likelyHint:
      "Urahn hat diese Personen nur an Namen, Daten und Familie erkannt. Was nicht stimmt, kommt als eigene Person dazu.",
    new_one: "Neu in diesem Baum ({{count}})",
    new_other: "Neu in diesem Baum ({{count}})",
    newNone: "Die Datei bringt keine neuen Personen mit.",
    onlyHere_one:
      "{{count}} Person gibt es nur in diesem Baum. Sie bleibt, wie sie ist.",
    onlyHere_other:
      "{{count}} Personen gibt es nur in diesem Baum. Sie bleiben, wie sie sind.",
    removed: "Entfällt: {{items}}",
    removePerson: "Doch entfernen",
    same: "Doch dieselbe Person",
    sameAs: "ist hier",
    sourcesAdded_one: "{{count}} Quelle aus der Datei kommt dazu.",
    sourcesAdded_other: "{{count}} Quellen aus der Datei kommen dazu.",
    sourcesKnown_one: "{{count}} Quelle aus der Datei gibt es hier schon.",
    sourcesKnown_other: "{{count}} Quellen aus der Datei gibt es hier schon.",
    stayDeleted_one:
      "{{count}} Person, die hier gelöscht wurde, kommt nicht wieder.",
    stayDeleted_other:
      "{{count}} Personen, die hier gelöscht wurden, kommen nicht wieder.",
    takeChange: "Änderung übernehmen",
    title: "Zusammenführen mit {{name}}",
  },
  report: {
    keptHere: "Das Projekt liegt jetzt in diesem Browser.",
    counts: {
      citations: "Fundstellen",
      events: "Ereignisse",
      families: "Familien",
      media: "Medien",
      notes: "Notizen",
      persons: "Personen",
      places: "Orte",
      repositories: "Archive",
      sources: "Quellen",
    },
    kept: {
      groups: {
        contact: "Anschriften und Kontaktdaten: {{count}}",
        languages: "Übersetzungen und Sprachangaben: {{count}}",
        ordinances: "Verordnungen der Kirche Jesu Christi (HLT): {{count}}",
        other: "Weitere GEDCOM-Angaben: {{count}}",
        programs: "Eigene Angaben anderer Programme: {{count}}",
        submitter: "Einsender der Datei: {{count}}",
      },
      hint: "Urahn bewahrt sie im Projekt auf und schreibt sie beim Export wieder in die Datei. Unter „Prüfung“ lassen sie sich entfernen.",
      summary_one: "Eine Angabe aus der Datei zeigt Urahn nicht an",
      summary_other: "{{count}} Angaben aus der Datei zeigt Urahn nicht an",
    },
    format: "GEDCOM {{version}} · {{encoding}}",
    missingMedia_one:
      "Ein Medium ist ohne seine Datei eingetragen. Du kannst sie bei den Medien nachreichen.",
    missingMedia_other:
      "{{count}} Medien sind ohne ihre Dateien eingetragen. Du kannst sie bei den Medien nachreichen.",
    surnamePrefixes: {
      hint_one:
        "Bei einem Namen steht „von“, „zu“ oder „van der“ jetzt als Vorsatz: „von Siemens“ wird unter S einsortiert.",
      hint_other:
        "Bei {{count}} Namen steht „von“, „zu“ oder „van der“ jetzt als Vorsatz: „von Siemens“ wird unter S einsortiert.",
      label: "Namensvorsätze vom Nachnamen trennen",
    },
    title: "Import abgeschlossen",
    warnings_one: "{{count}} Hinweis",
    warnings_other: "{{count}} Hinweise",
  },
  status: {
    file: "Gespeichert in {{name}}",
    fileKept: "In Datei gespeichert",
    saving: "Speichert …",
    fileSaving: "Speichert in {{name}} …",
    local: "Nur in diesem Browser",
    never: "Noch nicht als Datei gespeichert",
    safe: "Als Datei gespeichert {{when}}",
    unsaved_one: "{{count}} Änderung nur im Browser",
    unsaved_other: "{{count}} Änderungen nur im Browser",
    volatile: "Wird nicht dauerhaft gespeichert",
  },
  where: {
    browserRisk:
      "Als Datei gespeichert, bleibt das Projekt auch erhalten, wenn die Browserdaten einmal gelöscht werden.",
    browser:
      "Liegt in diesem Browser. Als Datei gespeichert, bleibt es auch erhalten, wenn die Browserdaten einmal gelöscht werden.",
    desktop: "Liegt als Ordner auf deinem Computer.",
    evictable:
      "Wird der Speicherplatz knapp, darf der Browser es auch von sich aus entfernen.",
    file: "Gesichert in der Datei „{{name}}“. Urahn hält sie von selbst aktuell.",
    fileKept: "Urahn hält die Datei von selbst aktuell.",
    folder: "Liegt in einem Ordner auf deinem Computer.",
    memory:
      "Dieser Browser gibt Urahn gerade keinen dauerhaften Speicher. Das Projekt bleibt nur, bis du den Tab schließt oder neu lädst.",
    persisted: "Der Browser hat zugesagt, es nicht von sich aus zu entfernen.",
  },
} as const;
