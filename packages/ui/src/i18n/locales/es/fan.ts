export default {
  chart: {
    addParent: "Añadir padre o madre",
    description: "Antepasados de {{name}} a lo largo de {{count}} generaciones",
    fanTitle: "Abanico: {{name}}",
    pedigreeTitle: "Árbol de ascendencia: {{name}}",
    repeated: "{{count}}× entre los antepasados",
  },
  detail: {
    occurrences: "Aparece {{count}}× (n.º de Sosa {{numbers}})",
    sosa: "N.º de Sosa",
  },
  generations: {
    label: "Generaciones",
    option_one: "{{count}} generación",
    option_other: "{{count}} generaciones",
  },
  implex: {
    distinct: "distintos",
    generation: "Gen.",
    known: "conocidos",
    legend:
      "Las casillas rayadas muestran a una misma persona en varios lugares. Pasa el cursor por una casilla para resaltar todas sus apariciones.",
    possible: "posibles",
    title: "Implexo",
    total: "Implexo total: {{percent}}\u00A0%",
  },
} as const;
