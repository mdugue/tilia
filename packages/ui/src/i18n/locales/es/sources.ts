export default {
  citations: {
    count_one: "{{count}} cita",
    count_other: "{{count}} citas",
    empty: "Aún no hay ninguna cita de esta fuente.",
    new: "Nueva cita",
    noPage: "Sin página ni asiento",
    quality: "Fiabilidad",
    title: "Citas",
    unlinked: "Aún no documenta nada",
  },
  delete: {
    description_one:
      "También se eliminará {{count}} cita de esta fuente. Puedes deshacerlo.",
    description_other:
      "También se eliminarán {{count}} citas de esta fuente. Puedes deshacerlo.",
    title: "¿Eliminar «{{title}}»?",
  },
  empty: {
    description:
      "Añade la primera fuente; por ejemplo, un libro parroquial o una biblia familiar. Sus anotaciones concretas las recogerás después como citas.",
    title: "Aún no hay fuentes",
  },
  fields: {
    abbreviation: "Título abreviado",
    author: "Autor",
    callNumber: "Signatura",
    noRepository: "Sin repositorio",
    note: "Nota",
    publication: "Publicación",
    repository: "Repositorio",
    text: "Texto o descripción",
    title: "Título",
    type: "Tipo",
  },
  list: {
    anyType: "Todos los tipos",
    search: "Buscar fuentes",
    withoutRepository: "Sin repositorio",
  },
  new: {
    action: "Nueva fuente",
    description: "Los demás datos y las citas puedes añadirlos después.",
    title: "Nueva fuente",
  },
  noMatch: {
    description: "Cambia la búsqueda o el filtro.",
    title: "No se ha encontrado ninguna fuente",
  },
  repositories: {
    delete: {
      description_one:
        "{{count}} fuente se conserva, pero dejará de estar asignada a un repositorio. Puedes deshacerlo.",
      description_other:
        "{{count}} fuentes se conservan, pero dejarán de estar asignadas a un repositorio. Puedes deshacerlo.",
      title: "¿Eliminar «{{name}}»?",
    },
    description:
      "Dónde se conservan las fuentes: archivo, parroquia, biblioteca o colección particular.",
    edit: "Editar repositorio",
    fields: {
      address: "Dirección",
      email: "Correo electrónico",
      name: "Nombre",
      note: "Nota",
      phone: "Teléfono",
      url: "Sitio web",
    },
    new: "Nuevo repositorio",
  },
  sections: {
    details: "Datos de la fuente",
  },
  select: {
    description: "Elige una fuente para editar sus datos y sus citas.",
    title: "Ninguna fuente seleccionada",
  },
  subtitle: "{{sources}} fuentes · {{citations}} citas",
  title: "Fuentes",
} as const;
