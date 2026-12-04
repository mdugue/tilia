export default {
  actions: {
    load: "Laden",
    saveCopy: "Kopie speichern",
  },
  count_one: "{{count}} Medium",
  count_other: "{{count}} Medien",
  delete: {
    description_one:
      "Das Medium ist mit einem Eintrag verknüpft und wird dort entfernt.",
    description_other:
      "Das Medium ist mit {{count}} Einträgen verknüpft und wird dort entfernt.",
    pruned_one: "{{count}} ungenutzte Datei gelöscht",
    pruned_other: "{{count}} ungenutzte Dateien gelöscht",
    title: "„{{title}}“ löschen?",
  },
  empty: {
    description:
      "Füge Fotos, Scans, Videos, Tonaufnahmen und Dokumente hinzu. Klicke dazu auf „Importieren“ oder ziehe die Dateien hierher.",
    title: "Noch keine Medien",
  },
  facts: {
    dimensions: "Abmessungen",
    imported: "Importiert am",
    originalName: "Dateiname",
    originalPath: "Ursprünglicher Pfad",
    sha256: "SHA-256",
    size: "Größe",
    type: "Dateityp",
  },
  fields: {
    date: "Aufnahmedatum",
    description: "Beschreibung",
    title: "Titel",
    transcription: "Abschrift",
    transcriptionStatus: "Stand der Abschrift",
  },
  filter: {
    file: "Datei im Projekt",
    kind: {
      all: "Alle",
      audio: "Audio",
      documents: "Dokumente",
      images: "Bilder",
      label: "Art",
      videos: "Videos",
    },
    link: {
      all: "Alle Medien",
      label: "Verknüpfung",
      linked: "Verknüpft",
      missing: "Ohne Datei",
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
    busy: "Wird importiert …",
    dropHint: "Dateien zum Importieren hier ablegen",
    duplicates_one: "{{count}} Datei war schon da",
    duplicates_other: "{{count}} Dateien waren schon da",
    failed_one: "{{count}} Datei ließ sich nicht lesen",
    failed_other: "{{count}} Dateien ließen sich nicht lesen",
    imported_one: "{{count}} Datei importiert",
    imported_other: "{{count}} Dateien importiert",
    supplied_one: "{{count}} fehlende Datei ergänzt",
    supplied_other: "{{count}} fehlende Dateien ergänzt",
    unsupported: {
      description:
        "Dieser Dateityp wird nicht unterstützt ({{types}}): {{names}}. Urahn importiert Bilder, Videos, Audio und Dokumente, zum Beispiel JPG, PNG, MOV, MP4, MP3 und PDF. ZIP-Dateien musst du vorher entpacken.",
      pickAgain:
        "Aus dieser Auswahl wurde nichts importiert. Wähle die übrigen Dateien noch einmal aus.",
      title_one: "{{count}} Datei nicht importiert",
      title_other: "{{count}} Dateien nicht importiert",
    },
  },
  kind: {
    audio: "Audio",
    file: "Datei",
    image: "Bild",
    pdf: "PDF",
    text: "Text",
    video: "Video",
  },
  links: {
    unlinkNamed: "Verknüpfung mit {{name}} entfernen",
    person: "Mit Person verknüpfen",
    title: "Verknüpft mit",
  },
  missing: {
    badge: "Datei fehlt",
    banner_one:
      "Zu einem Medium fehlt die Datei. Importiere sie oder ziehe sie hierher: Urahn erkennt sie am Dateinamen.",
    banner_other:
      "Zu {{count}} Medien fehlen die Dateien. Importiere sie oder ziehe sie hierher: Urahn erkennt sie am Dateinamen.",
    preview:
      "Die Datei „{{name}}“ kam beim Import nicht mit. Füge sie bei den Medien hinzu: Urahn erkennt sie am Dateinamen.",
    show: "Zeigen",
  },
  noMatch: {
    description: "Ändere die Suche oder die Filter.",
    title: "Kein Medium gefunden",
  },
  playback: {
    background_one: "Abspielkopie für {{count}} Video wird erstellt …",
    background_other: "Abspielkopien für {{count}} Videos werden erstellt …",
    badge: "Abspielkopie · Original unverändert",
    create: "Abspielkopie erstellen",
    creating: "Abspielkopie wird erstellt …",
    done_one: "{{count}} Abspielkopie erstellt",
    done_other: "{{count}} Abspielkopien erstellt",
    failed:
      "Die Abspielkopie ließ sich nicht erstellen. Das Original ist unverändert.",
    hint: "Urahn kann eine Abspielkopie erstellen (H.264/AAC, MP4), die überall läuft. Das Original bleibt unverändert.",
    saveOriginal: "Original speichern",
    unavailable: {
      desktop:
        "Auf diesem Computer fehlt ein Konverter (macOS: avconvert, sonst ffmpeg im Suchpfad).",
      web: "In diesem Browser kann Urahn keine Abspielkopie erstellen.",
    },
  },
  preview: {
    audioOnly:
      "Hier lässt sich nur der Ton dieses Videos abspielen, nicht das Bild. Die Datei selbst ist unverändert.",
    cannotPlay: {
      desktop:
        "Die App kann dieses Format nicht abspielen. Die Datei selbst ist unverändert.",
      web: "Dieser Browser kann dieses Format nicht abspielen. Die Datei selbst ist unverändert.",
    },
    cannotPlayHint: {
      apple:
        "MOV- und MP4-Videos mit H.264 oder HEVC laufen in Safari und in der Urahn-App für macOS. Du kannst auch eine Kopie speichern und sie in einem Videoplayer öffnen.",
      generic:
        "Speichere eine Kopie, um die Datei in einem anderen Programm zu öffnen.",
    },
    large:
      "Diese Datei ist {{size}} groß und wird deshalb nicht automatisch geladen.",
    loading: "Original wird geladen …",
    missing: "Die Originaldatei fehlt im Projekt.",
    pdf: {
      fallback: "PDF wird nicht angezeigt?",
      open: "In neuem Tab öffnen",
    },
    textTruncated: "Hier siehst du die ersten {{size}} der Datei.",
    unavailable:
      "Für {{type}}-Dateien gibt es keine Vorschau. Speichere eine Kopie, um die Datei zu öffnen.",
  },
  regions: {
    add: "Bildausschnitt",
    dragHint:
      "Verschiebe den Ausschnitt oder ziehe an seinen Rändern. Die Pfeiltasten funktionieren auch.",
    handle: {
      e: "Rechter Rand",
      n: "Oberer Rand",
      ne: "Ecke oben rechts",
      nw: "Ecke oben links",
      s: "Unterer Rand",
      se: "Ecke unten rechts",
      sw: "Ecke unten links",
      w: "Linker Rand",
    },
    height: "Höhe\u00A0%",
    hint: "Ausschnitt in Prozent der Bildgröße, von links oben gemessen.",
    invalid: "Gib Werte von 0 bis 100 ein. Der Ausschnitt muss im Bild liegen.",
    markOnPicture: "Im Bild markieren",
    remove: "Ausschnitt entfernen",
    save: "Ausschnitt übernehmen",
    selection: "Ausschnitt",
    typeValues: "Werte eingeben",
    width: "Breite\u00A0%",
    x: "Links\u00A0%",
    y: "Oben\u00A0%",
  },
  sections: {
    details: "Beschreibung und Abschrift",
    file: "Datei",
  },
  title: "Medien",
} as const;
