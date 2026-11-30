export default {
  actions: {
    saveCopy: "Kopie speichern",
  },
  count_one: "{{count}} Medium",
  count_other: "{{count}} Medien",
  delete: {
    description_one:
      "Der Katalogeintrag und {{count}} Verknüpfung werden entfernt. Das lässt sich rückgängig machen.",
    description_other:
      "Der Katalogeintrag und {{count}} Verknüpfungen werden entfernt. Das lässt sich rückgängig machen.",
    pruned_one: "{{count}} nicht mehr benötigte Datei aufgeräumt",
    pruned_other: "{{count}} nicht mehr benötigte Dateien aufgeräumt",
    title: "„{{title}}“ löschen?",
  },
  empty: {
    description:
      "Importiere Fotos, Scans und Dokumente – per Schaltfläche oder indem du Dateien hierher ziehst.",
    title: "Noch keine Medien",
  },
  facts: {
    dimensions: "Abmessungen",
    imported: "Importiert am",
    originalName: "Dateiname",
    sha256: "SHA-256",
    size: "Größe",
    type: "Dateityp",
  },
  fields: {
    date: "Datum der Aufnahme",
    description: "Beschreibung",
    title: "Titel",
    transcription: "Transkription",
    transcriptionStatus: "Stand der Transkription",
  },
  filter: {
    kind: {
      all: "Alle Dateien",
      documents: "Dokumente",
      images: "Bilder",
      label: "Dateiart",
    },
    link: {
      all: "Alle Medien",
      label: "Verknüpfung",
      linked: "Verknüpft",
      unlinked: "Nicht verknüpft",
    },
  },
  gallery: {
    count: "{{shown}} von {{total}}",
    label: "Medien",
    search: "Medien suchen",
  },
  import: {
    action: "Importieren",
    busy: "Importiere …",
    dropHint: "Dateien hier ablegen, um sie zu importieren",
    duplicates_one: "{{count}} Datei war schon vorhanden",
    duplicates_other: "{{count}} Dateien waren schon vorhanden",
    failed_one: "{{count}} Datei konnte nicht gelesen werden",
    failed_other: "{{count}} Dateien konnten nicht gelesen werden",
    imported_one: "{{count}} Datei importiert",
    imported_other: "{{count}} Dateien importiert",
  },
  links: {
    add: "Verknüpfen",
    empty: "Dieses Medium ist noch mit keinem Eintrag verknüpft.",
    person: "Mit Person verknüpfen",
    personPlaceholder: "Person suchen …",
    title: "Verknüpfte Einträge",
    unlink: "Verknüpfung lösen",
  },
  noMatch: {
    description: "Ändere die Suche oder die Filter.",
    title: "Kein Medium gefunden",
  },
  preview: {
    loading: "Original wird geladen …",
    missing: "Die Originaldatei fehlt im Projekt.",
    unavailable:
      "Für {{type}}-Dateien gibt es keine Vorschau. Speichere eine Kopie, um sie zu öffnen.",
  },
  regions: {
    add: "Bildbereich",
    height: "Höhe %",
    hint: "Bereich in Prozent der Bildgröße, gemessen von links oben.",
    invalid:
      "Werte zwischen 0 und 100; der Bereich muss innerhalb des Bildes liegen.",
    remove: "Bereich entfernen",
    save: "Bereich speichern",
    width: "Breite %",
    x: "Links %",
    y: "Oben %",
  },
  sections: {
    details: "Beschreibung und Transkription",
    file: "Datei",
  },
  title: "Medien",
} as const;
