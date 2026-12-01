export default {
  detail: {
    addChild: "Añadir hijo",
    addEvent: "Evento",
    addPartner: "Añadir",
    children: "Hijos",
    delete: {
      description:
        "También se eliminarán los eventos de la familia. Las personas se conservan.",
      title: "¿Eliminar esta familia?",
    },
    events: "Eventos de la familia",
    moveDown: "Bajar a {{name}}",
    moveUp: "Subir a {{name}}",
    noChildren: "Aún no hay hijos.",
    noEvents:
      "Aún no hay eventos. Añade, por ejemplo, el matrimonio o las amonestaciones.",
    partnerActions: "Acciones para {{name}}",
    partners: "Pareja",
    relationTo: "Relación de {{child}} con {{parent}}",
    removeChild: {
      description:
        "La persona se conserva; solo se deshace su vínculo con esta familia.",
      label: "Quitar a {{name}} de la familia",
      title: "¿Quitar a {{name}} de esta familia?",
    },
    removePartner: {
      description:
        "La persona se conserva; su lugar en esta familia queda libre.",
      title: "¿Quitar a {{name}} de esta familia?",
    },
    replacePartner: "Sustituir por otra persona",
    swapPartners: "Intercambiar lugares",
    type: "Tipo de unión",
  },
  link: {
    description: "Elige una persona que ya esté en el proyecto.",
    existingPerson: "Vincular a una persona existente…",
    newPerson: "Nueva persona…",
    person: "Persona",
    placeholder: "Buscar persona…",
    refused: {
      "already-linked": "Estas dos personas ya están vinculadas.",
      "family-full": "Esta pareja ya está completa.",
      self: "Una persona no puede vincularse consigo misma.",
    },
    submit: "Vincular",
    title: {
      child: "Vincular hijo",
      parent: "Vincular padre o madre",
      partner: "Vincular pareja",
    },
  },
  new: {
    action: "Nueva familia",
    description:
      "Elige a las personas de la pareja que ya existan. Quien falte se puede añadir después desde la propia familia.",
    partner1: "Primera persona",
    partner2: "Segunda persona",
    title: "Nueva familia",
  },
  register: {
    children: "Hijos",
    empty: "Aún no hay familias",
    emptyHint:
      "Las familias se crean solas en cuanto vinculas padres, parejas o hijos. También puedes empezar una aquí.",
    marriage: "Matrimonio",
    noMatch: "Ninguna familia coincide con tu búsqueda.",
    partners: "Pareja",
    place: "Lugar",
    search: "Buscar familias",
    type: "Tipo",
  },
  title: "Familias",
  unknownPartner: "pareja desconocida",
  edit: {
    childrenHint:
      "El orden se fija con las flechas. Cada cambio se guarda al momento.",
    partnersHint:
      "Quitar a alguien de aquí no elimina a la persona. Solo queda libre su lugar en esta familia.",
  },
  page: {
    figures: {
      ages: "Edades al casarse",
      and: "y",
      children_one: "{{count}} hijo",
      children_other: "{{count}} hijos",
      diedYoung_one: "uno murió en la infancia",
      diedYoung_other: "{{count}} murieron en la infancia",
      inFamily: "en esta familia",
      span: "entre el primer hijo y el último",
      untilDeath: "de matrimonio, hasta el fallecimiento de {{name}}",
      untilDivorce: "de matrimonio, hasta el divorcio",
      years_one: "{{count}} año",
      years_other: "{{count}} años",
    },
    generations: {
      openFamily: "Ver familia",
      title: "Tres generaciones",
      unknownParents: "Padres desconocidos",
    },
    otherUnions: "Otras uniones",
    showInTree: "Mostrar en el árbol",
    story: {
      child_birth: "Nace {{name}}",
      child_death: "Muere {{name}}",
      empty:
        "Aún no hay eventos. Añade un matrimonio o los nacimientos de los hijos y aquí aparecerán sus años en común.",
      partner_death: "Muere {{name}}",
      title: "Su vida en común",
      yearsIn_one: "al cabo de {{count}} año",
      yearsIn_other: "al cabo de {{count}} años",
    },
  },
} as const;
