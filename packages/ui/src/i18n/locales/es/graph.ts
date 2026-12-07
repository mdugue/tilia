export default {
  canvas: {
    home: "Ir a la persona de partida",
    keyboardHint:
      "Tab entra en el árbol y las flechas llevan a la persona o unión más cercana. Intro convierte a una persona en la persona de partida e Inicio vuelve a ella.",
    label: "Árbol genealógico de {{name}}",
  },
  card: {
    born: "Nacimiento",
    collapseChildren: "Ocultar hijos",
    collapseParents: "Ocultar padres",
    died: "Defunción",
    editFamily: "Editar familia",
    married: "Matrimonio",
  },
  circle: {
    empty:
      "Los registros todavía no nombran a nadie fuera de la familia de esta persona: padrinos, testigos y vecinos aparecen aquí en cuanto los anotes.",
    label: "Entorno de {{name}}",
    often: "{{relation}}, {{count}}×",
    size_one: "Entorno: {{count}} persona",
    size_other: "Entorno: {{count}} personas",
    thread: "{{who}}: {{relation}} de {{of}}",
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
    editAfterSave: "Podrás editar el perfil cuando hayas guardado el árbol.",
    editProfile: "Editar perfil",
    title: "Detalles",
  },
  slot: {
    child: "Hijo",
    childOf: "Añadir hijo de {{name}}",
    parent: "Padre o madre",
    parentOf: "Añadir padre o madre de {{name}}",
    partner: "Pareja",
    partnerOf: "Añadir pareja de {{name}}",
    sibling: "Hermano",
    siblingOf: "Añadir hermano de {{name}}",
  },
  status: {
    computing: "Construyendo el árbol…",
    failed: "Ahora mismo no se puede construir el árbol",
    failedHint:
      "El cálculo en segundo plano no responde. Inténtalo de nuevo. Las demás vistas siguen funcionando.",
    retry: "Reintentar",
  },
  toolbar: {
    circle: "Entorno",
    options: "Vista",
    partners: "Todas las parejas",
    reset: "Restablecer vista",
    siblings: "Hermanos",
  },
} as const;
