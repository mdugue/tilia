export default {
  chart: {
    description: "Vorfahren von {{name}} über {{count}} Generationen",
    fanTitle: "Fächerdiagramm: {{name}}",
    pedigreeTitle: "Ahnentafel: {{name}}",
    repeated: "{{count}}× unter den Vorfahren",
  },
  detail: {
    occurrences: "Kommt {{count}}× vor (Kekulé-Nr.\u00A0{{numbers}})",
    sosa: "Kekulé-Nr.",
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
