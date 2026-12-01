export default {
  backup: {
    action: "Guardar copia del proyecto",
    description:
      "Todo en un solo archivo: todos los datos, todos los archivos multimedia y el historial de cambios. Con él recuperas el proyecto completo en Urahn, también en otro dispositivo.",
    done: "Copia guardada",
    last: "Última copia: {{when}}",
    never: "Desde este dispositivo aún no se ha guardado ninguna copia",
    title: "Copia de seguridad",
  },
  export: {
    description:
      "GEDCOM es el formato de intercambio de la genealogía. Para tu propia copia de seguridad, usa el archivo de proyecto.",
    excludeLiving: "Omitir a las personas vivas y a las privadas",
    gedcom551: {
      description:
        "Para programas antiguos que no leen la versión 7.0. Sin archivos multimedia.",
      title: "GEDCOM 5.5.1 (.ged)",
    },
    gedcom7: {
      description:
        "El estándar actual. Solo los datos, sin archivos multimedia.",
      title: "GEDCOM 7.0 (.ged)",
    },
    gedzip: {
      description: "Datos y archivos multimedia juntos en un solo archivo.",
      title: "GEDZIP (.gdz)",
    },
    title: "Exportar para otros programas",
  },
  import: {
    action: "Elegir archivo…",
    description:
      "A partir de un archivo de proyecto (.urahn), un archivo GEDCOM (.ged) o un GEDZIP (.gdz) se crea un proyecto nuevo. El proyecto abierto no se modifica.",
    title: "Importar",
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
  title: "Copia de seguridad, exportación e importación",
} as const;
