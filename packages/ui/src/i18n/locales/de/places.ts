export default {
  count_one: "{{count}} Ort",
  count_other: "{{count}} Orte",
  delete: {
    description:
      "Untergeordnete Orte ({{children}}) rücken eine Ebene nach oben, {{events}} Ereignisse verlieren ihren Ort. Das lässt sich rückgängig machen.",
    title: "„{{name}}“ löschen?",
  },
  empty: {
    description: "Lege den ersten Ort an, z. B. ein Land oder ein Dorf.",
    title: "Noch keine Orte",
  },
  events: {
    empty: "An diesem Ort ist noch kein Ereignis verzeichnet.",
    more_one: "{{count}} weiteres anzeigen",
    more_other: "{{count}} weitere anzeigen",
    title: "Ereignisse",
  },
  fields: {
    events: "Ereignisse",
    govId: "GOV-Kennung",
    lat: "Breitengrad",
    latInvalid: "Zahl zwischen −90 und 90",
    lng: "Längengrad",
    lngInvalid: "Zahl zwischen −180 und 180",
    name: "Name",
    parent: "Übergeordneter Ort",
    parentNone: "Keiner (oberste Ebene)",
    type: "Art",
  },
  links: {
    gov: "Im GOV öffnen",
    osm: "In OpenStreetMap öffnen",
  },
  matches_one: "{{count}} Treffer",
  matches_other: "{{count}} Treffer",
  mode: {
    label: "Darstellung",
    list: "Liste",
    tree: "Baum",
  },
  names: {
    add: "Name hinzufügen",
    description:
      "Historische oder fremdsprachige Namen, optional mit Gültigkeitszeitraum.",
    edit: "Name bearbeiten",
    editNamed: "„{{name}}“ bearbeiten",
    empty: "Keine weiteren Namen verzeichnet.",
    language: "Sprache (z. B. la, pl)",
    name: "Name",
    period: "Gültig (z. B. von 1350 bis 1650)",
    removeNamed: "„{{name}}“ entfernen",
    title: "Historische und andere Namen",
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
  search: "Orte suchen",
  sections: {
    details: "Stammdaten",
  },
  select: {
    description:
      "Wähle links einen Ort, um Namen, Koordinaten und Ereignisse zu sehen.",
    title: "Kein Ort ausgewählt",
  },
  title: "Orte",
  tree: {
    eventCount_one: "{{count}} Ereignis (einschließlich untergeordneter Orte)",
    eventCount_other:
      "{{count}} Ereignisse (einschließlich untergeordneter Orte)",
    label: "Ortsverzeichnis",
  },
} as const;
