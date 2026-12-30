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
    anyway: "Trotzdem exportieren",
    excludeLiving: "Lebende und private Personen auslassen",
    legacy: "Für ältere Programme speichern",
    legacyHint: "GEDCOM 5.5.1 statt 7.0, ohne Mediendateien.",
    other: {
      description:
        "Als GEDCOM, dem Austauschformat der Familienforschung. Der Änderungsverlauf bleibt in Urahn.",
      title: "Für ein anderes Programm oder ein Portal",
    },
    question: "Wofür brauchst du die Datei?",
    telling_one: "Ein Titel nennt noch jemanden, der ausgelassen wird:",
    telling_other:
      "{{count, number}} Titel von Bildern und Quellen nennen noch Personen, die ausgelassen werden:",
    tellingMore_one: "Ein weiterer",
    tellingMore_other: "{{count, number}} weitere",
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
    moveHint: "Zeigt den Ordner der Datei",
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
    merge: "Importieren …",
    stay: "Hier weiterarbeiten",
    took: "Stand aus „{{name}}“ geladen",
  },
  merge: {
    action: "Importieren",
    title: "„{{name}}“ importieren",
    into: "In „{{project}}“",
    fromFile: "In der Datei",
    here: "Hier",
    summary: {
      new_one: "{{count, number}} neue Person kommt dazu.",
      new_other: "{{count, number}} neue Personen kommen dazu.",
      changed_one: "{{count, number}} bekannte Person bekommt neue Angaben.",
      changed_other:
        "{{count, number}} bekannte Personen bekommen neue Angaben.",
      deleted_one:
        "{{count, number}} Person wird entfernt, weil sie in der Datei gelöscht wurde.",
      deleted_other:
        "{{count, number}} Personen werden entfernt, weil sie in der Datei gelöscht wurden.",
      open_one: "{{count, number}} Frage ist offen.",
      open_other: "{{count, number}} Fragen sind offen.",
      nothing: "Die Datei bringt keine neuen Personen oder Angaben.",
      nothingOnPersons: "Zu den Personen bringt die Datei nichts Neues.",
      differs_one: "{{count, number}} Angabe weicht ab.",
      differs_other: "{{count, number}} Angaben weichen ab.",
      records_one: "Ein Ort, eine Quelle oder ein Archiv wird ergänzt.",
      records_other:
        "{{count, number}} Orte, Quellen oder Archive werden ergänzt.",
      base: "Die Datei ist aus dem Stand dieses Stammbaums vom {{date}} entstanden. Was seitdem nur dort geändert wurde, wird übernommen, auch Gelöschtes.",
      sources_one: "{{count, number}} Quelle kommt dazu.",
      sources_other: "{{count, number}} Quellen kommen dazu.",
      stayDeleted_one:
        "{{count, number}} Person, die hier gelöscht wurde, kommt nicht wieder.",
      stayDeleted_other:
        "{{count, number}} Personen, die hier gelöscht wurden, kommen nicht wieder.",
      familiesRemoved_one:
        "{{count, number}} Familie wird entfernt, weil sie in der Datei gelöscht wurde.",
      familiesRemoved_other:
        "{{count, number}} Familien werden entfernt, weil sie in der Datei gelöscht wurden.",
    },
    tabs: {
      label: "Was die Datei bringt",
      ask: "Zu klären",
      differs: "Abweichend",
      new: "Neu",
      changed: "Ergänzt",
      deleted: "Gelöscht",
      same: "Unverändert",
    },
    ask: {
      lead: "Ist das dieselbe Person? Was offen bleibt, kommt als eigene Person dazu. Nach dem Import kannst du die beiden noch vergleichen und zusammenführen.",
      reason: {
        birth: "Vieles stimmt überein, aber die Geburt weicht ab.",
        death: "Vieles stimmt überein, aber der Tod weicht ab.",
        givenName:
          "Vieles stimmt überein, aber eine von beiden hat mehr Vornamen.",
        name: "Bisher spricht nur der Name dafür.",
        rival: "Auch eine andere Person in der Datei könnte es sein.",
        several: "Hier kommen mehrere Personen infrage.",
        surname: "Vieles stimmt überein, aber der Nachname weicht ab.",
      },
      same: "Dieselbe Person",
      two: "Zwei Personen",
      noneOfThem: "Keine davon",
      all: "Überall „Dieselbe Person“ wählen",
    },
    differs: {
      lead: "Hier kann nur eine Angabe gelten. Wenn du nichts auswählst, bleibt es wie hier. Die andere steht danach in einer Notiz, ein anderer Ortsname als weiterer Name.",
      all: "Überall „In der Datei“ wählen",
      allHere: "Überall „Hier“ wählen",
      note: "Beim Import nicht ausgewählt: {{value}}",
    },
    search: "Personen suchen",
    assign: {
      action: "Zuordnen …",
      done: "Ist hier {{name}}",
      title: "Wer ist {{name}} hier?",
      undo: "Zuordnung aufheben",
    },
    facts: {
      parents: "Eltern",
      partners: "Verbunden mit",
      children: "Kinder",
      more_one: "{{count, number}} weitere Person",
      more_other: "{{count, number}} weitere Personen",
    },
    branch: {
      lead: "Was du nicht brauchst, kannst du weglassen. Ist jemand schon hier, ordne die Person zu.",
      persons_one: "{{count, number}} Person",
      persons_other: "{{count, number}} Personen",
      taken: "{{taken, number}} von {{total, number}} Personen",
      leave: "Weglassen",
      take: "Doch übernehmen",
      child_one: "Kind von {{names}}",
      child_other: "Kinder von {{names}} und ihre Familien",
      parent_one: "Vater oder Mutter von {{names}}",
      parent_other: "Eltern von {{names}} und deren Familie",
      partner_one: "Verbunden mit {{names}}",
      partner_other: "Angeheiratete Familie von {{names}}",
      apart_one: "Ohne Verbindung zu deinem Stammbaum",
      apart_other: "Ohne Verbindung zu deinem Stammbaum",
    },
    gains: {
      lead: "Wo beide etwas anderes sagen, bleibt beides erhalten. Was ausgewählt ist, steht an erster Stelle.",
      added: "Kommt dazu: {{items}}",
      removed: "Entfällt: {{items}}",
      relatives: "Jetzt verwandt mit: {{names}}",
      citations_one: "{{count, number}} Fundstelle",
      citations_other: "{{count, number}} Fundstellen",
      notes_one: "{{count, number}} Notiz",
      notes_other: "{{count, number}} Notizen",
      media_one: "{{count, number}} Bild oder Dokument",
      media_other: "{{count, number}} Bilder oder Dokumente",
      details: "Angaben zur Person",
      first: "{{value}} an erster Stelle: {{name}}",
      name: "Name",
      changedInFile: "Nur in der Datei geändert",
      changedOnBoth: "Hier und in der Datei geändert",
      keepHere: "Wie hier lassen",
      takeChange: "Änderung übernehmen",
      apart: "Zwei Personen",
      isApart: "Kommt als eigene Person dazu.",
      same: "Doch dieselbe Person",
    },
    basis: {
      chosen: "Von dir zugeordnet",
      family: "Über die Familie erkannt",
      identity: "An der Kennung erkannt",
      reference: "An einer gemeinsamen Nummer erkannt",
      similar: "An Name und Daten erkannt",
    },
    deleted: {
      lead: "Diese Personen wurden in der Datei gelöscht und sind hier seitdem unverändert. Beim Import werden sie entfernt, außer du behältst sie.",
      keep: "Behalten",
      remove: "Doch entfernen",
    },
    same: {
      lead: "Zu diesen Personen bringt die Datei nichts Neues.",
      onlyHere_one:
        "{{count, number}} weitere Person gibt es nur hier. Sie bleibt, wie sie ist.",
      onlyHere_other:
        "{{count, number}} weitere Personen gibt es nur hier. Sie bleiben, wie sie sind.",
    },
    citeFile: "Datei als Quelle anlegen",
    citeFileHint:
      "So siehst du später, was aus „{{name}}“ stammt. Die Quellen in der Datei bleiben, wie sie sind.",
    fileSource: {
      program: "Geschrieben mit {{program}}.",
      merged: "Importiert am {{date}}.",
      written: "Die Datei ist vom {{date}}.",
    },
    choice: {
      description:
        "Du kannst sie als eigenes Projekt öffnen oder in „{{project}}“ importieren. Beim Importieren siehst du zuerst, was dazukommt.",
      merge: "Importieren …",
      project: "Als eigenes Projekt öffnen",
      title: "Was soll mit „{{name}}“ passieren?",
    },
    done: {
      title: "„{{name}}“ ist importiert",
      new_one: "{{count, number}} neue Person ist dazugekommen.",
      new_other: "{{count, number}} neue Personen sind dazugekommen.",
      changed_one: "{{count, number}} bekannte Person hat neue Angaben.",
      changed_other: "{{count, number}} bekannte Personen haben neue Angaben.",
      records_one: "Ein Ort, eine Quelle oder ein Archiv ist ergänzt.",
      records_other:
        "{{count, number}} Orte, Quellen oder Archive sind ergänzt.",
      removed_one: "{{count, number}} Person wurde entfernt.",
      removed_other: "{{count, number}} Personen wurden entfernt.",
      nothing: "Der Stammbaum ist auf dem Stand der Datei.",
      undo: "Import widerrufen",
      undone: "Der Import ist widerrufen",
      later:
        "Seit dem Import wurde noch etwas geändert. Widerrufe zuerst diese Änderungen.",
      close: "Fertig",
      open: "Noch offen",
      openLead:
        "Diese Paare könnten dieselbe Person sein. Beide stehen jetzt im Stammbaum.",
      compare: "Vergleichen",
      newPersons: "Neu dazugekommen",
      changedPersons: "Ergänzt",
    },
  },
  report: {
    places_one:
      "Bei {{count, number}} Ort kann Urahn Koordinaten und Art ergänzen.",
    places_other:
      "Bei {{count, number}} Orten kann Urahn Koordinaten und Art ergänzen.",
    placesLink: "Orte ansehen",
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
    fileSaving: "Speichert in {{name}} …",
    local: "Nur im Browser",
    never: "Noch nicht als Datei gespeichert",
    safe: "Als Datei gespeichert {{when}}",
    unsaved_one: "{{count}} Änderung nur im Browser",
    unsaved_other: "{{count}} Änderungen nur im Browser",
    volatile: "Wird nicht dauerhaft gespeichert",
  },
  where: {
    account:
      "Liegt in deinem Konto. Fotos und Dokumente liegen vorerst nur in diesem Browser.",
    browserRisk:
      "Als Datei gespeichert, bleibt das Projekt auch erhalten, wenn die Browserdaten einmal gelöscht werden.",
    browser:
      "Liegt in diesem Browser. Als Datei gespeichert, bleibt es auch erhalten, wenn die Browserdaten einmal gelöscht werden.",
    desktop: "Liegt als Ordner auf deinem Computer.",
    evictable:
      "Wird der Speicherplatz knapp, darf der Browser es auch von sich aus entfernen.",
    fileKept: "Urahn hält die Datei von selbst aktuell.",
    memory:
      "Dieser Browser gibt Urahn gerade keinen dauerhaften Speicher. Das Projekt bleibt nur, bis du den Tab schließt oder neu lädst.",
    persisted: "Der Browser hat zugesagt, es nicht von sich aus zu entfernen.",
  },
} as const;
