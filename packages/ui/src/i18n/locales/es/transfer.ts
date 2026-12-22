export default {
  backup: {
    action: "Guardar como archivo…",
    description:
      "Un archivo con todos los datos, los archivos multimedia y el historial de cambios. Con él abres el proyecto cuando quieras, también en otro dispositivo.",
    descriptionInPlace:
      "Eliges una vez dónde va el archivo. Después, Urahn lo mantiene al día por sí solo, y también puedes abrirlo en otro dispositivo.",
    done: "Guardado como archivo",
    last: "Último guardado como archivo",
    never: "Nunca",
    remindAction: "Guardar",
    remind_one: "{{count}} cambio solo está en este navegador por ahora.",
    remind_other: "{{count}} cambios solo están en este navegador por ahora.",
    since: "Desde entonces",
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
        "En un archivo de proyecto con todos los datos y los archivos multimedia, también para familiares que usan Urahn. Las entradas eliminadas y el historial de cambios se quedan aquí.",
      title: "Para Urahn en otro dispositivo",
    },
    withMedia: "Incluir los archivos multimedia",
    withMediaHint:
      "El resultado es un GEDZIP (.gdz), que no todos los programas leen.",
  },
  file: {
    saved: "Guardado en {{name}}",
    linked: "Urahn mantiene ahora «{{name}}» al día",
    leftBehind:
      "El archivo anterior, «{{name}}», se queda en su sitio, pero ya no se actualiza.",
    readIn: "«{{name}}» está abierto",
    readInHint:
      "Lo que cambies a partir de ahora está solo en este navegador, todavía no en el archivo.",
    nameKept: "El archivo se sigue llamando «{{name}}».",
    problem: {
      "changed-outside": {
        action: "Sobrescribir el archivo",
        line: "Archivo modificado fuera de Urahn",
        load: "Cargar el estado del archivo",
        text: "«{{name}}» se ha modificado fuera de Urahn, quizá en otro dispositivo. Puedes cargar su estado o sobrescribir el archivo con lo que hay en este navegador.",
      },
      failed: {
        action: "Reintentar",
        line: "Archivo no guardado",
        text: "Urahn no ha podido escribir «{{name}}». Puede que otro programa esté usando el archivo o que no quede espacio en el disco. Con el próximo cambio, Urahn lo intentará de nuevo por sí solo.",
      },
      missing: {
        action: "Elegir otra ubicación…",
        line: "No se puede acceder al archivo",
        text: "Urahn ya no puede escribir «{{name}}». Puede que el archivo se haya movido o eliminado.",
      },
      "not-allowed": {
        action: "Permitir el acceso",
        line: "Permitir el acceso al archivo",
        text: "Después de reiniciar el navegador, Urahn necesita tu permiso para seguir escribiendo «{{name}}». Hasta entonces, los cambios nuevos se quedan solo en el navegador.",
      },
    },
  },
  fileState: {
    apart: {
      text: "El archivo pertenece al proyecto «{{project}}». Desde que se separaron, cada uno se modificó por su cuenta; el archivo, por última vez el {{date}}.",
      textUndated:
        "El archivo pertenece al proyecto «{{project}}». Desde que se separaron, cada uno se modificó por su cuenta.",
      title: "«{{name}}» siguió su propio camino",
    },
    older:
      "«{{name}}» es anterior al proyecto de aquí. Urahn abrió el estado más reciente.",
    openOld: "Abrir el estado anterior como proyecto aparte",
    copy: "Abrir como proyecto aparte",
    merge: "Combinar…",
    stay: "Seguir trabajando aquí",
    took: "Estado de «{{name}}» cargado",
  },
  folder: {
    problem: {
      failed: {
        action: "Reintentar",
        line: "Carpeta no guardada",
        text: "Urahn no ha podido escribir los últimos cambios en la carpeta del proyecto. Solo se conservan mientras esta pestaña siga abierta. Con el próximo cambio, Urahn lo intentará de nuevo por sí solo.",
      },
      missing: {
        action: "Reintentar",
        line: "Carpeta no disponible",
        text: "Urahn ya no encuentra la carpeta del proyecto. Puede que se haya movido o eliminado, o que el disco no esté conectado. Los últimos cambios solo se conservan mientras esta pestaña siga abierta.",
      },
      "not-allowed": {
        action: "Permitir el acceso",
        line: "Permitir el acceso a la carpeta",
        text: "Ahora mismo Urahn no tiene permiso para escribir en la carpeta del proyecto. Los últimos cambios solo se conservan mientras esta pestaña siga abierta.",
      },
    },
  },
  merge: {
    action: "Combinar",
    added: "Nuevo del archivo: {{items}}",
    apart: "Personas distintas",
    base: "El archivo procede de una versión de este árbol del {{date}}. Lo que desde entonces solo cambió en un lado se adopta, también lo eliminado.",
    basis: {
      family: "Encontrada a través de la familia",
      identity: "Mismo identificador",
      reference: "Mismo número en la misma lista",
      similar: "Mismo nombre, fechas que coinciden",
    },
    changedInFile: "Cambiado solo en el archivo",
    choice: {
      description:
        "Puedes convertirlo en un proyecto propio o combinarlo con el árbol abierto. Al combinar, primero ves lo que se añade.",
      merge: "Combinar con este árbol",
      project: "Abrir como proyecto nuevo",
      title: "¿Cómo quieres abrir «{{name}}»?",
    },
    citeFile: "Añadir el archivo como fuente",
    citeFileHint:
      "Todo lo que añade el archivo queda respaldado con una fuente «{{name}}». Las fuentes del archivo se mantienen como están.",
    deletedInFile_one: "Eliminada en el archivo ({{count}})",
    deletedInFile_other: "Eliminadas en el archivo ({{count}})",
    deletedInFileHint:
      "Estas personas se eliminaron en el archivo y aquí no han cambiado desde entonces. Al combinar se quitan, salvo que las conserves.",
    done: "«{{name}}» se ha combinado",
    familiesRemoved_one:
      "Se quitará {{count}} familia eliminada en el archivo.",
    familiesRemoved_other:
      "Se quitarán {{count}} familias eliminadas en el archivo.",
    fileSource: {
      merged: "Combinado el {{date}}.",
      program: "Escrito con {{program}}.",
      written: "El archivo es del {{date}}.",
    },
    keepHere: "Dejar como está aquí",
    keepPerson: "Conservar",
    known_one: "{{count}} persona ya está aquí",
    known_other: "{{count}} personas ya están aquí",
    knownNothing: "El archivo no aporta nada nuevo sobre ellas.",
    knownWithNew_one: "Datos nuevos sobre {{count}} persona conocida",
    knownWithNew_other: "Datos nuevos sobre {{count}} personas conocidas",
    likely_one: "Probablemente la misma persona ({{count}})",
    likely_other: "Probablemente las mismas personas ({{count}})",
    likelyHint:
      "Urahn reconoció a estas personas solo por nombre, fechas y familia. Quien no coincida se añade como persona propia.",
    new_one: "Nuevo en este árbol ({{count}})",
    new_other: "Nuevo en este árbol ({{count}})",
    newNone: "El archivo no trae personas nuevas.",
    onlyHere_one:
      "{{count}} persona solo existe en este árbol. Se queda como está.",
    onlyHere_other:
      "{{count}} personas solo existen en este árbol. Se quedan como están.",
    removed: "Se quita: {{items}}",
    removePerson: "Quitar de todos modos",
    same: "Sí es la misma persona",
    sameAs: "está aquí",
    sourcesAdded_one: "Se añade {{count}} fuente del archivo.",
    sourcesAdded_other: "Se añaden {{count}} fuentes del archivo.",
    sourcesKnown_one: "{{count}} fuente del archivo ya está aquí.",
    sourcesKnown_other: "{{count}} fuentes del archivo ya están aquí.",
    stayDeleted_one: "{{count}} persona eliminada aquí no vuelve.",
    stayDeleted_other: "{{count}} personas eliminadas aquí no vuelven.",
    takeChange: "Adoptar el cambio",
    title: "Combinar con {{name}}",
  },
  report: {
    keptHere: "El proyecto está ahora en este navegador.",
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
    kept: {
      groups: {
        contact: "Direcciones y datos de contacto: {{count}}",
        languages: "Traducciones y datos de idioma: {{count}}",
        ordinances:
          "Ordenanzas de La Iglesia de Jesucristo de los Santos de los Últimos Días: {{count}}",
        other: "Otros datos GEDCOM: {{count}}",
        programs: "Datos propios de otros programas: {{count}}",
        submitter: "Remitente del archivo: {{count}}",
      },
      hint: "Urahn los guarda en el proyecto y los vuelve a escribir en el archivo al exportar. Puedes eliminarlos en «Revisión».",
      summary_one: "Urahn no muestra un dato del archivo",
      summary_other: "Urahn no muestra {{count}} datos del archivo",
    },
    format: "GEDCOM {{version}} · {{encoding}}",
    missingMedia_one:
      "Un elemento multimedia está registrado sin su archivo. Puedes añadirlo más tarde en Medios.",
    missingMedia_other:
      "{{count}} elementos multimedia están registrados sin sus archivos. Puedes añadirlos más tarde en Medios.",
    surnamePrefixes: {
      hint_one:
        "En un nombre, «von», «zu» o «van der» es ahora una partícula: «von Siemens» se ordena por la S.",
      hint_other:
        "En {{count}} nombres, «von», «zu» o «van der» es ahora una partícula: «von Siemens» se ordena por la S.",
      label: "Separar las partículas del apellido",
    },
    title: "Importación completada",
    warnings_one: "{{count}} aviso",
    warnings_other: "{{count}} avisos",
  },
  status: {
    file: "Guardado en {{name}}",
    fileKept: "Guardado en archivo",
    saving: "Guardando…",
    fileSaving: "Guardando en {{name}}…",
    local: "Solo en este navegador",
    never: "Aún no se guardó como archivo",
    safe: "Guardado como archivo {{when}}",
    unsaved_one: "{{count}} cambio solo en el navegador",
    unsaved_other: "{{count}} cambios solo en el navegador",
    volatile: "No se guarda de forma permanente",
  },
  where: {
    browserRisk:
      "Guardado como archivo, el proyecto se conserva aunque algún día se borren los datos del navegador.",
    browser:
      "Está en este navegador. Guardado como archivo, se conserva aunque algún día se borren los datos del navegador.",
    desktop: "Es una carpeta de tu equipo.",
    evictable:
      "Si falta espacio, el navegador también puede eliminarlo por su cuenta.",
    file: "A salvo en el archivo «{{name}}». Urahn lo mantiene al día por sí solo.",
    fileKept: "Urahn mantiene el archivo al día por sí solo.",
    folder: "Está en una carpeta de tu equipo.",
    memory:
      "Ahora mismo este navegador no le da a Urahn un almacenamiento permanente. El proyecto solo se conserva hasta que cierres o recargues la pestaña.",
    persisted: "El navegador se ha comprometido a no eliminarlo por su cuenta.",
  },
} as const;
