export default {
  chart: {
    addParent: "Añadir padre o madre",
    description: "Antepasados de {{name}} a lo largo de {{count}} generaciones",
    fanTitle: "Abanico: {{name}}",
    pedigreeTitle: "Árbol de ascendencia: {{name}}",
    repeated: "{{count}}× entre los antepasados",
  },
  detail: {
    empty:
      "Elige una persona en el diagrama. Con las flechas del teclado pasas a los padres, al hijo y a las casillas vecinas.",
    makeRoot: "Usar como persona de partida",
    occurrences: "Aparece {{count}}× (n.º de Sosa {{numbers}})",
    open: "Ver perfil",
    relation: "Parentesco",
    root: "Persona de partida",
    showInGraph: "Mostrar en el árbol",
    sosa: "N.º de Sosa",
    title: "Persona seleccionada",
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
      "Las casillas rayadas muestran a una misma persona en varios lugares. Pasa el cursor por una casilla o selecciónala para resaltar todas sus apariciones.",
    possible: "posibles",
    title: "Implexo",
    total: "Implexo total: {{percent}}\u00A0%",
  },
} as const;
