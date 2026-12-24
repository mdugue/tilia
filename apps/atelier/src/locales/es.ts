import type { Messages } from "@urahn/ui/extension";

export const es: Messages = {
  account: {
    as: "Has iniciado sesión como {{email}}",
    section: "Cuenta",
    signOut: "Cerrar sesión",
  },
  find: {
    adoptLabel: "Añadir a {{name}}",
    adopted: "{{name}}: se añadió al árbol",
    again: "Buscar otra vez",
    agrees: "Lo que coincide",
    clues: {
      hint: "Solo encaja una parte. También puede ser alguien con el mismo nombre.",
      title: "Pistas por comprobar",
    },
    complete: "Todos los parientes de esta entrada ya están en el árbol.",
    confidence: {
      likely: "Probablemente la misma persona en {{site}}",
      possible: "Quizás la misma persona en {{site}}",
    },
    differs: "Lo que difiere",
    doubt: {
      apart: "No vivieron en la misma época.",
      parent_age:
        "El progenitor habría sido demasiado joven cuando nació el hijo.",
      parent_dead: "El hijo habría nacido después de la muerte del progenitor.",
    },
    failed: "La búsqueda no es posible en este momento. Inténtalo más tarde.",
    intro:
      "Compara el árbol con WikiTree, con periódicos antiguos del Deutsches Zeitungsportal y con expedientes de archivos alemanes en la Deutsche Digitale Bibliothek. El nombre, las fechas y los parientes más cercanos se envían a un modelo de lenguaje; las palabras de búsqueda, también a estos sitios.",
    key: {
      hint: "Tus búsquedas usan tu propia clave y se te cobran allí. Se queda en este navegador y solo se envía al servidor de Atelier al buscar; el servidor no la guarda.",
      label: "Tu clave para Vercel AI Gateway",
      noCredit: "El saldo de tu clave no alcanza para la búsqueda.",
      refused: "La clave no fue aceptada. Quítala e introduce otra.",
      remove: "Quitar la clave",
      save: "Recordar la clave",
      where: "¿Dónde consigo una?",
    },
    missing: "Parientes que faltan aquí",
    noRelatives: "La entrada no nombra parientes.",
    nothing: "No se encontró nada que coincida.",
    notice: {
      adopt: "Añadir como cita",
      adoptLabel: "Añadir {{issue}} como cita",
      adopted: "Cita añadida",
      archive: {
        likely: "Probablemente esta persona en un expediente de archivo",
        possible: "Quizás esta persona en un expediente de archivo",
        wording:
          "Así describe el archivo el expediente ({{site}}). Lo que contiene solo lo muestra el propio expediente.",
      },
      check: "Qué lo aclararía",
      cited: "Citado en esta persona.",
      contradicts: "Lo que periódicos y expedientes dicen de otro modo",
      newspaper: {
        likely: "Probablemente esta persona en el periódico",
        possible: "Quizás esta persona en el periódico",
        wording:
          "Texto leído por máquina ({{site}}). Comprueba las palabras en la imagen de la página.",
      },
      next: "Esto lo aclararía: {{check}}",
      page: "pág. {{page}}",
      relative: {
        adopt: "Citar en {{name}}",
        cited: "Citado en {{name}}.",
        likely: "Probablemente {{name}} ({{relation}})",
        possible: "Quizá {{name}} ({{relation}})",
      },
      supports: "Lo que confirman periódicos y expedientes",
      unsettled: "Aún no es seguro que sea la misma persona.",
    },
    objections: "Objeciones de la segunda revisión",
    relation: {
      child: "Hijo o hija",
      child_F: "Hija",
      child_M: "Hijo",
      parent: "Progenitor",
      parent_F: "Madre",
      parent_M: "Padre",
      partner: "Pareja",
      partner_F: "Pareja",
      partner_M: "Pareja",
      sibling: "Hermano o hermana",
      sibling_F: "Hermana",
      sibling_M: "Hermano",
    },
    searching: "Buscando… Puede tardar unos minutos.",
    start: "Buscar parientes",
    state: {
      contradicts: "En el árbol figura aquí",
      elsewhere: "Quizás ya está en el árbol",
    },
    steps: {
      read: "Lee {{what}} en {{site}}",
      review: "Revisa los resultados otra vez",
      search: "Busca {{what}} en {{site}}",
    },
    title: "Encontrar parientes",
    unreachable: "{{site}}: sin respuesta. Aun así, puede haber algo allí.",
  },
  leads: {
    columns: {
      clues: "Se conoce",
      missing: "Falta",
      name: "Persona",
      search: "Búsqueda",
    },
    empty: {
      description:
        "Aquí aparecen personas fallecidas a las que les faltan padres y de las que se sabe lo suficiente.",
      title: "Ninguna búsqueda prometedora",
    },
    intro:
      "Estimado solo a partir de tu árbol. Si WikiTree conoce a la persona, lo muestra la búsqueda.",
    missing: {
      both: "Ambos padres",
      father: "Padre",
      mother: "Madre",
      one: "Uno de los padres",
    },
    relatives_one: "{{count}} pariente",
    relatives_other: "{{count}} parientes",
    search: {
      failed: "No es posible",
      found_one: "{{count}} hallazgo",
      found_other: "{{count}} hallazgos",
      nothing: "Nada encontrado",
      searching: "Buscando…",
    },
    title: "Búsquedas prometedoras",
  },
};
