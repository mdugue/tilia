export default {
  chart: {
    addParent: "Elternteil hinzufügen",
    description: "Vorfahren von {{name}} über {{count}} Generationen",
    fanTitle: "Fächerdiagramm: {{name}}",
    pedigreeTitle: "Ahnentafel: {{name}}",
    repeated: "{{count}}× unter den Vorfahren",
  },
  detail: {
    empty:
      "Wähle eine Person im Diagramm. Mit den Pfeiltasten gelangst du zu Eltern, Kind und Nachbarfeldern.",
    makeRoot: "Zur Ausgangsperson machen",
    occurrences: "Kommt {{count}}× vor (Kekulé-Nr.\u00A0{{numbers}})",
    open: "Person öffnen",
    relation: "Verwandtschaft",
    root: "Ausgangsperson",
    showInGraph: "Im Stammbaum zeigen",
    sosa: "Kekulé-Nr.",
    title: "Ausgewählte Person",
  },
  empty: {
    add: "Person hinzufügen",
    noPersons: "Noch keine Personen",
    noPersonsHint:
      "Füge die erste Person hinzu, um ihre Vorfahren als Fächer oder Ahnentafel zu sehen.",
    noRoot: "Keine Ausgangsperson gewählt",
    noRootHint: "Wähle die Person, deren Vorfahren du sehen möchtest.",
    pick: "Ausgangsperson",
  },
  export: {
    button: "SVG",
    done: "SVG gespeichert",
    download: "Herunterladen",
    hint: "Speichert das Diagramm als Vektorgrafik – für Browser, Inkscape und Druck.",
    printLight: "Heller Hintergrund für den Druck",
    title: "Als SVG exportieren",
  },
  generations: {
    label: "Generationen",
    option_one: "{{count}} Generation",
    option_other: "{{count}} Generationen",
  },
  implex: {
    distinct: "verschieden",
    generation: "Gen.",
    known: "bekannt",
    legend:
      "Schraffierte Felder zeigen dieselbe Person an mehreren Stellen. Fahre über ein Feld oder wähle es aus, um alle Vorkommen hervorzuheben.",
    none: "Kein Ahnenschwund in diesen Generationen.",
    possible: "möglich",
    title: "Ahnenschwund",
    total: "Implex gesamt: {{percent}}\u00A0%",
  },
  list: {
    birth: "Geburt",
    death: "Tod",
    name: "Name",
    number: "Nr.",
    relation: "Verwandtschaft",
  },
  mode: {
    fan: "Fächer",
    label: "Darstellung",
    list: "Liste",
    pedigree: "Ahnentafel",
  },
  opening: {
    label: "Öffnungswinkel",
    option: "{{angle}}°",
  },
  root: { change: "Person der Vorfahrentafel wechseln" },
  subtitle: "Vorfahren von {{name}}",
  title: "Vorfahren",
  zoom: {
    in: "Vergrößern",
    out: "Verkleinern",
    reset: "Zoom zurücksetzen",
  },
} as const;
