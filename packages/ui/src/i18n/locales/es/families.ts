export default {
  detail: {
    addChild: "Añadir hijo",
    addEvent: "Añadir evento",
    children: "Hijos",
    delete: {
      description:
        "También se eliminarán los eventos de la familia. Las personas se conservan.",
      title: "¿Eliminar esta familia?",
    },
    frame: {
      addEnd: "Añadir fin",
      addStart: "Añadir inicio",
      death: "Fallecimiento de {{name}}",
      end: "Fin",
      start: "Inicio",
      title: "Inicio y fin",
    },
    move: "Mover a {{name}}",
    relationTo: "Relación de {{child}} con {{parent}}",
    removeChild: {
      label: "Quitar a {{name}} de la familia",
    },
    swapPartners: "Intercambiar lugares",
    type: "Tipo de unión",
  },
  link: {
    description: "Busca a la persona en el proyecto o créala con su nombre.",
    person: "Persona",
    placeholder: "Buscar persona…",
    merged:
      "{{first}} y {{second}} ya tenían una familia en común. Ahora todos los hijos están en ella.",
    refused: {
      "couple-exists": "Estas dos personas ya tienen una familia en común.",
      "already-linked": "Estas dos personas ya están vinculadas.",
      "family-full": "Esta pareja ya está completa.",
      self: "Una persona no puede vincularse consigo misma.",
    },
    submit: "Vincular",
    title: {
      child: "Añadir hijo",
      parent: "Añadir padre o madre",
      partner: "Añadir pareja",
      sibling: "Añadir hermano o hermana",
    },
  },
  new: {
    coupleExists:
      "{{first}} y {{second}} ya tienen una familia en común. Aquí está.",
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
  ties: {
    action: "Unir",
    description:
      "Los dos registros de esta familia dicen cosas distintas sobre estos hijos. Se conserva lo que elijas.",
    inMerge: "Los registros no coinciden sobre estos hijos",
    question: "{{child}} como hijo o hija de {{parent}}",
    title: "¿Qué es correcto?",
  },
  title: "Familias",
  unknownPartner: "pareja desconocida",
  page: {
    elsewhere: "Esto se cambia en la página de la familia correspondiente.",
    figures: {
      ages: "Edades al casarse",
      and: "y",
      children_one: "{{count}} hijo",
      children_other: "{{count}} hijos",
      diedYoung_one: "uno murió en la infancia",
      diedYoung_other: "{{count}} murieron en la infancia",
      inFamily: "en esta familia",
      span: "entre el primer hijo y el último",
      until: {
        civil: {
          annulment: "de unión civil, hasta la anulación",
          death: "de unión civil, hasta el fallecimiento de {{name}}",
          divorce: "de unión civil, hasta la disolución",
          separation: "de unión civil, hasta la separación",
        },
        married: {
          annulment: "de matrimonio, hasta la anulación",
          death: "de matrimonio, hasta el fallecimiento de {{name}}",
          divorce: "de matrimonio, hasta el divorcio",
          separation: "de matrimonio, hasta la separación",
        },
        together: {
          annulment: "juntos, hasta la anulación",
          death: "juntos, hasta el fallecimiento de {{name}}",
          divorce: "juntos, hasta el divorcio",
          separation: "juntos, hasta la separación",
        },
      },
      years_one: "{{count}} año",
      years_other: "{{count}} años",
    },
    generations: {
      openFamily: "Ver familia",
      title: "Padres",
      unknownParents: "Padres desconocidos",
    },
    otherUnions: "Otras uniones",
    showInTree: "Mostrar en el árbol",
    story: {
      foreign:
        "Las entradas atenuadas pertenecen a una persona. Las cambias en su página.",
      child_birth: "Nace {{name}}",
      child_death: "Muere {{name}}",
      empty:
        "Aún no hay eventos. Añade un matrimonio o los nacimientos de los hijos y aquí aparecerán sus años en común.",
      partner_death: "Muere {{name}}",
      title: "Su vida en común",
      yearsIn_one: "tras {{count}} año",
      yearsIn_other: "tras {{count}} años",
    },
    ways: {
      birth: "Nacimiento de {{name}}",
      label: "Los caminos de {{names}}",
      play: "Reproducir ambos caminos",
      title: "Dos caminos que se encuentran",
    },
  },
} as const;
