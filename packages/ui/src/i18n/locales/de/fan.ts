export default {
  chart: {
    addParent: "Elternteil hinzufügen",
    description: "Vorfahren von {{name}} über {{count}} Generationen",
    fanTitle: "Fächerdiagramm: {{name}}",
    pedigreeTitle: "Ahnentafel: {{name}}",
    repeated: "{{count}}× in der Ahnentafel",
  },
  detail: {
    empty:
      "Person im Diagramm auswählen. Pfeiltasten wechseln zu Eltern, Kind und Nachbarfeldern.",
    makeRoot: "Als Proband setzen",
    occurrences: "Kommt {{count}}× vor (Kekulé-Nr. {{numbers}})",
    open: "Arbeitsblatt öffnen",
    relation: "Verhältnis",
    root: "Proband",
    showInGraph: "Im Stammbaum zeigen",
    sosa: "Kekulé-Nr.",
    title: "Ausgewählte Person",
  },
  empty: {
    add: "Person anlegen",
    noPersons: "Noch keine Personen",
    noPersonsHint:
      "Lege die erste Person an, um ihre Vorfahren als Fächer oder Ahnentafel zu sehen.",
    noRoot: "Kein Proband gewählt",
    noRootHint: "Wähle die Person, deren Vorfahren gezeigt werden sollen.",
    pick: "Proband",
  },
  export: {
    button: "SVG",
    done: "SVG gespeichert",
    download: "Herunterladen",
    hint: "Speichert das Diagramm als eigenständige Vektorgrafik für Browser, Inkscape und Druck.",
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
      "Schraffierte Felder: dieselbe Person an mehreren Stellen. Zeigen oder Fokussieren markiert alle Vorkommen.",
    none: "Kein Ahnenschwund in den gezeigten Generationen.",
    possible: "möglich",
    title: "Ahnenschwund",
    total: "Implex gesamt: {{percent}} %",
  },
  list: {
    birth: "Geburt",
    death: "Tod",
    name: "Name",
    number: "Nr.",
    relation: "Verhältnis",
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
  subtitle: "Vorfahren von {{name}}",
  title: "Ahnentafel",
  zoom: {
    in: "Vergrößern",
    out: "Verkleinern",
    reset: "Zoom zurücksetzen",
  },
} as const;
