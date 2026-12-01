export default {
  chart: {
    addParent: "Elternteil hinzufügen",
    description: "Vorfahren von {{name}} über {{count}} Generationen",
    fanTitle: "Fächerdiagramm: {{name}}",
    pedigreeTitle: "Ahnentafel: {{name}}",
    repeated: "{{count}}× unter den Vorfahren",
  },
  detail: {
    occurrences: "Kommt {{count}}× vor (Kekulé-Nr.\u00A0{{numbers}})",
    sosa: "Kekulé-Nr.",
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
      "Schraffierte Felder zeigen dieselbe Person an mehreren Stellen. Fahre über ein Feld, um alle Vorkommen hervorzuheben.",
    possible: "möglich",
    title: "Ahnenschwund",
    total: "Ahnenschwund gesamt: {{percent}}\u00A0%",
  },
} as const;
