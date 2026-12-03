export default {
  backup: {
    action: "Sicherungskopie speichern",
    description:
      "Eine Datei mit allen Daten, Medien und dem Änderungsverlauf. Daraus stellst du das Projekt jederzeit wieder her, auch auf einem anderen Gerät.",
    done: "Sicherungskopie gespeichert",
    last: "Letzte Sicherungskopie",
    never: "Noch keine",
    remindAction: "Sichern",
    remind_one: "{{count}} Änderung ist noch nicht gesichert.",
    remind_other: "{{count}} Änderungen sind noch nicht gesichert.",
    since: "Seitdem",
    title: "Sicherungskopie",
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
        "Als Projektdatei mit allen Daten, Medien und dem Änderungsverlauf. Auch für Verwandte, die Urahn nutzen.",
      title: "Für Urahn auf einem anderen Gerät",
    },
    withMedia: "Mediendateien mitgeben",
    withMediaHint: "Ergibt ein GEDZIP (.gdz), das nicht jedes Programm liest.",
  },
  report: {
    counts: {
      citations: "Belege",
      events: "Ereignisse",
      families: "Familien",
      media: "Medien",
      notes: "Notizen",
      persons: "Personen",
      places: "Orte",
      repositories: "Archive",
      sources: "Quellen",
    },
    format: "GEDCOM {{version}} · {{encoding}}",
    preserved_one: "{{count}} unbekanntes Tag unverändert übernommen",
    preserved_other: "{{count}} unbekannte Tags unverändert übernommen",
    title: "Import abgeschlossen",
    warnings_one: "{{count}} Hinweis",
    warnings_other: "{{count}} Hinweise",
  },
  status: {
    local: "Nur in diesem Browser",
    never: "Noch keine Sicherungskopie",
    safe: "Gesichert {{when}}",
    unsaved_one: "{{count}} Änderung ungesichert",
    unsaved_other: "{{count}} Änderungen ungesichert",
    volatile: "Wird nicht dauerhaft gespeichert",
  },
  where: {
    browser:
      "Liegt in diesem Browser auf diesem Gerät. Löschst du die Browserdaten, ist auch das Projekt gelöscht.",
    desktop: "Liegt als Ordner auf deinem Computer.",
    evictable:
      "Wird der Speicherplatz knapp, darf der Browser es auch von sich aus entfernen.",
    folder: "Liegt in einem Ordner auf deinem Computer.",
    memory:
      "Dieser Browser gibt Urahn gerade keinen dauerhaften Speicher. Das Projekt bleibt nur, bis du den Tab schließt oder neu lädst.",
    persisted: "Der Browser hat zugesagt, es nicht von sich aus zu entfernen.",
  },
} as const;
