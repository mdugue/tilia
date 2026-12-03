export default {
  backup: {
    action: "Guardar copia de seguridad",
    description:
      "Un archivo con todos los datos, los archivos multimedia y el historial de cambios. Con él recuperas el proyecto cuando quieras, también en otro dispositivo.",
    done: "Copia de seguridad guardada",
    last: "Última copia de seguridad",
    never: "Ninguna todavía",
    remindAction: "Guardar copia",
    remind_one: "{{count}} cambio aún no está en ninguna copia.",
    remind_other: "{{count}} cambios aún no están en ninguna copia.",
    since: "Desde entonces",
    title: "Copia de seguridad",
  },
  changes_one: "{{count}} cambio",
  changes_other: "{{count}} cambios",
  desktopApp: {
    hint: "Siempre en tu equipo",
    label: "Urahn para Mac y Windows",
  },
  export: {
    action: "Exportar",
    excludeLiving: "Omitir a las personas vivas y a las privadas",
    legacy: "Guardar para programas antiguos",
    legacyHint: "GEDCOM 5.5.1 en lugar de 7.0, sin archivos multimedia.",
    other: {
      description:
        "En GEDCOM, el formato de intercambio de la genealogía. El historial de cambios se queda en Urahn.",
      title: "Para otro programa o un portal",
    },
    question: "¿Para qué necesitas el archivo?",
    title: "Exportar",
    urahn: {
      description:
        "En un archivo de proyecto con todos los datos, los archivos multimedia y el historial de cambios. También para familiares que usan Urahn.",
      title: "Para Urahn en otro dispositivo",
    },
    withMedia: "Incluir los archivos multimedia",
    withMediaHint:
      "El resultado es un GEDZIP (.gdz), que no todos los programas leen.",
  },
  report: {
    counts: {
      citations: "Citas",
      events: "Eventos",
      families: "Familias",
      media: "Multimedia",
      notes: "Notas",
      persons: "Personas",
      places: "Lugares",
      repositories: "Repositorios",
      sources: "Fuentes",
    },
    format: "GEDCOM {{version}} · {{encoding}}",
    preserved_one: "{{count}} etiqueta desconocida conservada tal cual",
    preserved_other: "{{count}} etiquetas desconocidas conservadas tal cual",
    title: "Importación completada",
    warnings_one: "{{count}} aviso",
    warnings_other: "{{count}} avisos",
  },
  status: {
    local: "Solo en este navegador",
    never: "Aún no hay copia de seguridad",
    safe: "Copia guardada {{when}}",
    unsaved_one: "{{count}} cambio sin copia",
    unsaved_other: "{{count}} cambios sin copia",
    volatile: "No se guarda de forma permanente",
  },
  where: {
    browser:
      "Está en este navegador y en este dispositivo. Si borras los datos del navegador, también se borra el proyecto.",
    desktop: "Es una carpeta de tu equipo.",
    evictable:
      "Si falta espacio, el navegador también puede eliminarlo por su cuenta.",
    folder: "Está en una carpeta de tu equipo.",
    memory:
      "Ahora mismo este navegador no le da a Urahn un almacenamiento permanente. El proyecto solo se conserva hasta que cierres o recargues la pestaña.",
    persisted: "El navegador se ha comprometido a no eliminarlo por su cuenta.",
  },
} as const;
