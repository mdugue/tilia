export default {
  problems: {
    name: "Ein Ort braucht einen Namen.",
    emptyName:
      "Bei den weiteren Namen ist eine Zeile leer. Trage den Namen ein oder entferne die Zeile.",
  },
  count_one: "{{count}} Ort",
  count_other: "{{count}} Orte",
  delete: {
    children_one: "Der untergeordnete Ort rückt eine Ebene nach oben.",
    children_other:
      "Die {{count}} untergeordneten Orte rücken eine Ebene nach oben.",
    events_one: "Ein Ereignis verliert seinen Ort.",
    events_other: "{{count}} Ereignisse verlieren ihren Ort.",
    title: "„{{name}}“ löschen?",
  },
  edit: {
    hint: "Namen in anderen Sprachen und aus früheren Zeiten stehen weiter unten.",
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
    events: "Ereignisse",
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
    hint: "Fragt OpenStreetMap (Nominatim) nach dem Ortsnamen.",
    none: "Kein Ort mit diesem Namen gefunden.",
    results: "Treffer",
    search: "Koordinaten suchen",
  },
  links: {
    gov: "Im GOV öffnen",
    osm: "In OpenStreetMap öffnen",
  },
  map: {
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
    edit: "Name bearbeiten",
    editNamed: "„{{name}}“ bearbeiten",
    empty: "Noch keine weiteren Namen.",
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
    coordinates: "Koordinaten",
    within: "Orte darin",
  },
  search: "Orte suchen",
  sections: {
    details: "Angaben zum Ort",
  },
  title: "Orte",
  tree: {
    eventCount_one: "{{count}} Ereignis (mit untergeordneten Orten)",
    eventCount_other: "{{count}} Ereignisse (mit untergeordneten Orten)",
    label: "Alle Orte",
  },
} as const;
