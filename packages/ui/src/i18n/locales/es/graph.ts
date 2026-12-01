export default {
  canvas: {
    home: "Ir a la persona de partida",
    keyboardHint:
      "Tab entra en el árbol y las flechas llevan a la persona o unión más cercana. Intro convierte a una persona en la persona de partida e Inicio vuelve a ella.",
    label: "Árbol genealógico de {{name}}",
  },
  card: {
    add: "Añadir",
    addChild: "Hijo",
    addParent: "Padre o madre",
    addPartner: "Pareja",
    born: "Nacimiento",
    children: "Hijos",
    collapseChildren: "Ocultar hijos",
    collapseParents: "Ocultar padres",
    died: "Defunción",
    married: "Matrimonio",
    openFamily: "Ver familia",
    openPerson: "Ver perfil",
    parents: "Padres",
    partners: "Parejas",
  },
  edge: {
    relation: "Relación con los padres: {{relation}}",
    relationFor: "Relación con {{name}}: {{relation}}",
  },
  legend: {
    title: "Leyenda",
  },
  node: {
    collapseChildren: "Ocultar los hijos de {{name}}",
    collapseParents: "Ocultar los padres de {{name}}",
    expandChildren: "Mostrar los hijos de {{name}}",
    expandParents: "Mostrar los padres de {{name}}",
    focusSuffix: "persona de partida",
    showChildren_one: "Mostrar {{count}} hijo",
    showChildren_other: "Mostrar {{count}} hijos",
    showParents_one: "Mostrar al padre o a la madre",
    showParents_other: "Mostrar {{count}} padres",
    unionLabel: "{{type}}: {{partners}}",
    unionLabelYear: "{{type}} {{year}}: {{partners}}",
    unknownPartner: "pareja desconocida",
  },
  panel: {
    title: "Detalles",
  },
  status: {
    computing: "Construyendo el árbol…",
    failed: "Ahora mismo no se puede construir el árbol",
    failedHint:
      "El cálculo en segundo plano no responde. Inténtalo de nuevo. Las demás vistas siguen funcionando.",
    retry: "Reintentar",
  },
  toolbar: {
    options: "Vista",
    partners: "Todas las parejas",
    reset: "Restablecer vista",
    siblings: "Hermanos",
  },
} as const;
