export default {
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
    lat: "Breitengrad",
    latInvalid: "Eine Zahl von −90 bis 90",
    lng: "Längengrad",
    lngInvalid: "Eine Zahl von −180 bis 180",
    name: "Name",
    parent: "Liegt in",
    parentNone: "Oberste Ebene",
    type: "Art",
  },
  geocode: {
    failed: "Die Suche hat nicht funktioniert. Bist du online?",
    none: "Kein Ort mit diesem Namen gefunden.",
    results: "Treffer",
    search: "Koordinaten suchen",
  },
  map: {
    all: "Karte der Orte",
    regions: "Ausschnitt der Karte",
    approximate:
      "Ungefähre Lage: Dieser Ort hat keine eigenen Koordinaten, gezeigt wird der übergeordnete Ort.",
    label: "Karte von {{name}}",
    none: "Noch keine Koordinaten. Trage sie unten ein oder suche sie über den Ortsnamen.",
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
    description:
      "Koordinaten, GOV-Kennung und weitere Namen kannst du danach ergänzen.",
    title: "Neuer Ort",
  },
  noMatch: {
    description: "Kein Ort und kein historischer Name passt zur Suche.",
    title: "Kein Ort gefunden",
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
