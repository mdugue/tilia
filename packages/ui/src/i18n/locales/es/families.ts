export default {
  detail: {
    addChild: "Añadir hijo",
    addEvent: "Evento",
    addPartner: "Añadir",
    children: "Hijos",
    delete: {
      action: "Eliminar familia",
      description:
        "También se eliminarán los eventos de la familia. Las personas se conservan.",
      title: "¿Eliminar esta familia?",
    },
    events: "Eventos de la familia",
    label: "Familia",
    media: "Multimedia",
    moveDown: "Bajar a {{name}}",
    moveUp: "Subir a {{name}}",
    noChildren: "Aún no hay hijos.",
    noEvents: "Aún no hay eventos; por ejemplo, matrimonio o amonestaciones.",
    notFound: "Esta familia ya no existe",
    notes: "Notas",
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
    sources: "Citas",
    swapPartners: "Intercambiar posiciones",
    type: "Tipo de unión",
  },
  link: {
    description: "Elige una persona que ya esté en el proyecto.",
    existingPerson: "Vincular a una persona existente…",
    newPerson: "Persona nueva…",
    person: "Persona",
    placeholder: "Buscar persona…",
    refused: {
      "already-linked": "Estas dos personas ya están vinculadas.",
      "family-full": "Esta familia ya tiene dos miembros en la pareja.",
      self: "Una persona no puede vincularse consigo misma.",
    },
    submit: "Vincular",
    title: {
      child: "Vincular hijo",
      parent: "Vincular progenitor",
      partner: "Vincular pareja",
    },
  },
  new: {
    action: "Nueva familia",
    description:
      "Elige a los miembros de la pareja que ya existan. A quien falte podrás añadirlo después desde la propia familia.",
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
  unknownPartner: "desconocido",
} as const;
