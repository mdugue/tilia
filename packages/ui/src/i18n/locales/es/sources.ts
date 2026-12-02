export default {
  scan: {
    label: "Escaneos de la fuente",
    add: "Añadir escaneo",
    remove: "Quitar escaneo",
    previous: "Escaneo anterior",
    next: "Escaneo siguiente",
    position: "{{current}} de {{total}}",
    closer: "Ampliar",
    fit: "Ver completo",
  },
  problems: {
    title: "Una fuente necesita un título.",
  },
  citations: {
    add: "Añadir cita",
    proves: "Acredita",
    more: "Más datos",
    unlink: "Desvincular {{name}}",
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
    description_one: "También se eliminará una cita de esta fuente.",
    description_other: "También se eliminarán {{count}} citas de esta fuente.",
    title: "¿Eliminar «{{title}}»?",
  },
  empty: {
    description:
      "Añade la primera fuente, por ejemplo un libro parroquial o una biblia familiar. Después podrás registrar cada una de sus anotaciones como cita.",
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
    title: "No se encontró ninguna fuente",
  },
  repositories: {
    delete: {
      description_one:
        "En este repositorio hay una fuente. Se conserva, pero dejará de estar asignada a un repositorio.",
      description_other:
        "En este repositorio hay {{count}} fuentes. Se conservan, pero dejarán de estar asignadas a un repositorio.",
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
    facts: "Datos",
    details: "Datos de la fuente",
  },
  subtitle: "{{sources}} fuentes · {{citations}} citas",
  title: "Fuentes",
  edit: {
    hint: "Título, autor y localización de la fuente. Las citas se gestionan en la página de la fuente.",
  },
} as const;
