export default {
  complete: {
    title: "Orte ergänzen",
    ready_one: "{{count, number}} Ort lässt sich ergänzen",
    ready_other: "{{count, number}} Orte lassen sich ergänzen",
    text: "Urahn füllt nur leere Angaben aus: Koordinaten, Art und worin ein Ort liegt. Gesucht wird auf diesem Gerät.",
    action_one: "{{count, number}} Ort ergänzen",
    action_other: "{{count, number}} Orte ergänzen",
    done_one: "{{count, number}} Ort ergänzt",
    done_other: "{{count, number}} Orte ergänzt",
    groups: {
      certain: "Eindeutig gefunden",
      choice: "Bitte prüfen",
      unknown: "Nicht im Ortsverzeichnis",
    },
    unknownHint:
      "Auf der Seite des Ortes kannst du ihn nachschlagen oder die Angaben selbst eintragen.",
    busy: "Orte werden gesucht\u00A0…",
    failed: {
      title: "Das Ortsverzeichnis fehlt noch",
      text: "Beim ersten Mal lädt Urahn es aus dem Internet. Bist du online?",
      retry: "Erneut versuchen",
    },
    empty: "Hier fehlt nichts mehr",
    choose: "Welcher Ort ist „{{name}}“?",
    take: "„{{name}}“ ergänzen",
    credit: "Ortsdaten von GeoNames",
  },
  list: {
    all: "Alle",
    count: "{{shown, number}} von {{total, number}}",
    located: "Mit Koordinaten",
    locatedNo: "Ohne Koordinaten, fehlt auf der Karte",
    locatedShort: "Karte",
    locatedYes: "Hat Koordinaten und erscheint auf der Karte",
    unlocated: "Ohne Koordinaten",
  },
  picker: {
    create: "„{{name}}“ als neuen Ort anlegen",
    within: "in {{place}}",
  },
  problems: {
    position:
      "Die Koordinaten sind nicht lesbar. Trage Breiten- und Längengrad ein, zum Beispiel „51.016, 13.65“.",
    name: "Ein Ort braucht einen Namen.",
    emptyName:
      "Bei den weiteren Namen ist eine Zeile leer. Trage den Namen ein oder entferne die Zeile.",
  },
  count_one: "{{count, number}} Ort",
  count_other: "{{count, number}} Orte",
  delete: {
    children_one: "Der untergeordnete Ort rückt eine Ebene nach oben.",
    children_other:
      "Die {{count}} untergeordneten Orte rücken eine Ebene nach oben.",
    events_one: "Ein Ereignis verliert seinen Ort.",
    events_other: "{{count}} Ereignisse verlieren ihren Ort.",
    title: "„{{name}}“ löschen?",
  },
  empty: {
    description:
      "Füge den ersten Ort hinzu, zum Beispiel ein Land oder ein Dorf.",
    title: "Noch keine Orte",
  },
  events: {
    note: "Ereignisse änderst du auf der Seite der Person oder der Familie.",
    empty: "Hier hat noch kein Ereignis stattgefunden.",
    more_one: "{{count}} weiteres zeigen",
    more_other: "{{count}} weitere zeigen",
    title: "Ereignisse",
  },
  fields: {
    persons: "Personen",
    place: "Ort",
    years: "Zeitraum",
    govId: "GOV-Kennung",
    position: "Koordinaten",
    positionHint: "51.016, 13.65",
    name: "Name",
    parent: "Liegt in",
    parentNone: "Oberste Ebene",
    type: "Art",
  },
  geocode: {
    credit: "Daten von OpenStreetMap",
    differs: "Das steht im Treffer anders:",
    failed: "Das Nachschlagen hat nicht geklappt. Bist du online?",
    moved:
      "Orte werden jetzt bei {{host}} nachgeschlagen. Klicke noch einmal, wenn der Ortsname dorthin gehen darf.",
    none: "Kein Ort mit diesem Namen gefunden.",
    off: "Das Nachschlagen ist zurzeit nicht möglich. Versuche es später noch einmal.",
    results: "Treffer",
    search: "Ort nachschlagen",
    take: "Übernehmen",
    takeNamed: "{{field}} übernehmen",
  },
  map: {
    all: "Karte der Orte",
    regions: "Ausschnitt der Karte",
    approximate:
      "Ungefähre Lage: Dieser Ort hat keine eigenen Koordinaten, gezeigt wird der übergeordnete Ort.",
    label: "Karte von {{name}}",
    move: "Liegt der Ort woanders? Zieh den Punkt an die richtige Stelle.",
    put: "Klicke auf die Karte, um den Ort dort einzutragen.",
  },
  matches_one: "{{count}} Treffer",
  matches_other: "{{count}} Treffer",
  mode: {
    label: "Darstellung",
    list: "Liste",
    tree: "Baum",
  },
  names: {
    languageShort: "Sprache",
    add: "Name hinzufügen",
    description:
      "Historische oder fremdsprachige Namen, auf Wunsch mit dem Zeitraum, in dem sie galten.",
    language: "Sprache (z.\u00A0B. la, pl)",
    name: "Name",
    period: "Zeitraum (z.\u00A0B. von 1350 bis 1650)",
    removeNamed: "„{{name}}“ entfernen",
    title: "Weitere Namen",
  },
  new: {
    action: "Neuer Ort",
    around: "Wird mit angelegt: {{places}}",
    description:
      "Mit „Ort nachschlagen“ füllt Urahn Art, Lage und weitere Namen aus. Du kannst sie auch später ergänzen.",
    title: "Neuer Ort",
  },
  noMatch: {
    description: "Kein Ort und kein historischer Name passt zur Suche.",
    title: "Kein Ort gefunden",
  },
  moves: {
    from: "Kamen aus",
    label: "Woher Menschen nach {{place}} kamen und wohin sie gingen",
    title: "Woher und wohin",
    to: "Gingen nach",
  },
  page: {
    withinNote:
      "Was in diesem Ort liegt, legst du auf der Seite des jeweiligen Ortes fest.",
    within: "Orte darin",
  },
  research: {
    gov: "Im GOV suchen",
    govEntry: "Im GOV öffnen",
    matricula: "Kirchenbücher bei Matricula",
    osm: "In OpenStreetMap öffnen",
    title: "Weitersuchen",
  },
  search: "Orte suchen",
  sections: {
    details: "Angaben zum Ort",
  },
  title: "Orte",
  tree: {
    label: "Alle Orte",
  },
} as const;
