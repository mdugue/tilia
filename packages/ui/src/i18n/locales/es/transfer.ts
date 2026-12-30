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
    anyway: "Exportar de todos modos",
    excludeLiving: "Omitir a las personas vivas y a las privadas",
    legacy: "Guardar para programas antiguos",
    legacyHint: "GEDCOM 5.5.1 en lugar de 7.0, sin archivos multimedia.",
    other: {
      description:
        "En GEDCOM, el formato de intercambio de la genealogía. El historial de cambios se queda en Urahn.",
      title: "Para otro programa o un portal",
    },
    question: "¿Para qué necesitas el archivo?",
    telling_one: "Un título todavía nombra a alguien que se omite:",
    telling_other:
      "{{count, number}} títulos de imágenes y fuentes todavía nombran a personas que se omiten:",
    tellingMore_one: "Uno más",
    tellingMore_other: "{{count, number}} más",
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
    moveHint: "Muestra la carpeta del archivo",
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
    merge: "Importar…",
    stay: "Seguir trabajando aquí",
    took: "Estado de «{{name}}» cargado",
  },
  merge: {
    action: "Importar",
    title: "Importar «{{name}}»",
    into: "En «{{project}}»",
    fromFile: "En el archivo",
    here: "Aquí",
    summary: {
      new_one: "Se añade {{count, number}} persona nueva.",
      new_other: "Se añaden {{count, number}} personas nuevas.",
      changed_one: "{{count, number}} persona conocida recibe datos nuevos.",
      changed_other:
        "{{count, number}} personas conocidas reciben datos nuevos.",
      deleted_one:
        "Se quita {{count, number}} persona porque se eliminó en el archivo.",
      deleted_other:
        "Se quitan {{count, number}} personas porque se eliminaron en el archivo.",
      open_one: "Queda {{count, number}} pregunta abierta.",
      open_other: "Quedan {{count, number}} preguntas abiertas.",
      nothing: "El archivo no trae personas ni datos nuevos.",
      nothingOnPersons: "El archivo no trae nada nuevo sobre las personas.",
      differs_one: "{{count, number}} dato es distinto.",
      differs_other: "{{count, number}} datos son distintos.",
      records_one: "Un lugar, una fuente o un repositorio recibe datos nuevos.",
      records_other:
        "{{count, number}} lugares, fuentes o repositorios reciben datos nuevos.",
      base: "El archivo surgió de este árbol tal como estaba el {{date}}. Lo que desde entonces solo se cambió allí se incorpora, también lo eliminado.",
      sources_one: "Se añade {{count, number}} fuente.",
      sources_other: "Se añaden {{count, number}} fuentes.",
      stayDeleted_one:
        "{{count, number}} persona que se eliminó aquí no vuelve.",
      stayDeleted_other:
        "{{count, number}} personas que se eliminaron aquí no vuelven.",
      familiesRemoved_one:
        "Se quita {{count, number}} familia porque se eliminó en el archivo.",
      familiesRemoved_other:
        "Se quitan {{count, number}} familias porque se eliminaron en el archivo.",
    },
    tabs: {
      label: "Lo que trae el archivo",
      ask: "Por aclarar",
      differs: "Distintos",
      new: "Nuevas",
      changed: "Completadas",
      deleted: "Eliminadas",
      same: "Sin cambios",
    },
    ask: {
      lead: "¿Es la misma persona? Lo que dejes abierto se añade como persona aparte. Después de importar aún puedes comparar y combinar las dos.",
      reason: {
        birth: "Coinciden muchas cosas, pero el nacimiento es distinto.",
        death: "Coinciden muchas cosas, pero la defunción es distinta.",
        givenName:
          "Coinciden muchas cosas, pero una de las dos tiene más nombres.",
        name: "Por ahora solo lo indica el nombre.",
        rival: "También podría ser otra persona del archivo.",
        several: "Aquí hay varias personas posibles.",
        surname: "Coinciden muchas cosas, pero el apellido es distinto.",
      },
      same: "La misma persona",
      two: "Dos personas",
      noneOfThem: "Ninguna de ellas",
      all: "Elegir «La misma persona» en todas",
    },
    differs: {
      lead: "Aquí solo puede valer uno de los dos datos. Si no eliges nada, queda como aquí. El otro se conserva en una nota; un nombre de lugar distinto, como otro nombre.",
      all: "Elegir «En el archivo» en todos",
      allHere: "Elegir «Aquí» en todos",
      note: "No elegido al importar: {{value}}",
    },
    search: "Buscar personas",
    assign: {
      action: "Asignar…",
      done: "Aquí es {{name}}",
      title: "¿Quién es {{name}} aquí?",
      undo: "Deshacer la asignación",
    },
    facts: {
      parents: "Padres",
      partners: "Parejas",
      children: "Hijos",
      more_one: "{{count, number}} persona más",
      more_other: "{{count, number}} personas más",
    },
    branch: {
      lead: "Puedes omitir lo que no necesites. Si alguien ya está aquí, asigna la persona.",
      persons_one: "{{count, number}} persona",
      persons_other: "{{count, number}} personas",
      taken: "{{taken, number}} de {{total, number}} personas",
      leave: "Omitir",
      take: "Incluir de todos modos",
      child_one: "Hijo o hija de {{names}}",
      child_other: "Hijos de {{names}} y sus familias",
      parent_one: "Padre o madre de {{names}}",
      parent_other: "Padres de {{names}} y su familia",
      partner_one: "Pareja de {{names}}",
      partner_other: "Familia política de {{names}}",
      apart_one: "Sin conexión con tu árbol",
      apart_other: "Sin conexión con tu árbol",
    },
    gains: {
      lead: "Donde los dos dicen algo distinto, se conservan ambos datos. El que elijas va primero.",
      added: "Se añade: {{items}}",
      removed: "Se quita: {{items}}",
      relatives: "Ahora es pariente de: {{names}}",
      citations_one: "{{count, number}} cita",
      citations_other: "{{count, number}} citas",
      notes_one: "{{count, number}} nota",
      notes_other: "{{count, number}} notas",
      media_one: "{{count, number}} imagen o documento",
      media_other: "{{count, number}} imágenes o documentos",
      details: "datos de la persona",
      first: "{{value}} que va primero: {{name}}",
      name: "Nombre",
      changedInFile: "Cambiado solo en el archivo",
      changedOnBoth: "Cambiado aquí y en el archivo",
      keepHere: "Dejar como está aquí",
      takeChange: "Incorporar el cambio",
      apart: "Dos personas",
      isApart: "Se añade como persona aparte.",
      same: "Sí es la misma persona",
    },
    basis: {
      chosen: "Asignada por ti",
      family: "Reconocida por la familia",
      identity: "Reconocida por el identificador",
      reference: "Reconocida por un número en común",
      similar: "Reconocida por el nombre y las fechas",
    },
    deleted: {
      lead: "Estas personas se eliminaron en el archivo y aquí no han cambiado desde entonces. Al importar se quitan, a menos que las conserves.",
      keep: "Conservar",
      remove: "Quitar de todos modos",
    },
    same: {
      lead: "El archivo no trae nada nuevo sobre estas personas.",
      onlyHere_one:
        "{{count, number}} persona más está solo aquí. Queda como está.",
      onlyHere_other:
        "{{count, number}} personas más están solo aquí. Quedan como están.",
    },
    citeFile: "Añadir el archivo como fuente",
    citeFileHint:
      "Así verás más adelante qué procede de «{{name}}». Las fuentes del archivo quedan como están.",
    fileSource: {
      program: "Escrito con {{program}}.",
      merged: "Importado el {{date}}.",
      written: "El archivo es del {{date}}.",
    },
    choice: {
      description:
        "Puedes abrirlo como proyecto aparte o importarlo en «{{project}}». Al importar, primero ves lo que se añade.",
      merge: "Importar…",
      project: "Abrir como proyecto aparte",
      title: "¿Qué quieres hacer con «{{name}}»?",
    },
    done: {
      title: "«{{name}}» se ha importado",
      new_one: "Se ha añadido {{count, number}} persona nueva.",
      new_other: "Se han añadido {{count, number}} personas nuevas.",
      changed_one: "{{count, number}} persona conocida tiene datos nuevos.",
      changed_other:
        "{{count, number}} personas conocidas tienen datos nuevos.",
      records_one: "Un lugar, una fuente o un repositorio tiene datos nuevos.",
      records_other:
        "{{count, number}} lugares, fuentes o repositorios tienen datos nuevos.",
      removed_one: "Se ha quitado {{count, number}} persona.",
      removed_other: "Se han quitado {{count, number}} personas.",
      nothing: "El árbol está al día con el archivo.",
      undo: "Deshacer la importación",
      undone: "Importación deshecha",
      later:
        "Después de importar se cambió algo más. Deshaz primero esos cambios.",
      close: "Listo",
      open: "Aún por aclarar",
      openLead:
        "Estas parejas podrían ser la misma persona. Ahora las dos están en el árbol.",
      compare: "Comparar",
      newPersons: "Recién añadidas",
      changedPersons: "Completadas",
    },
  },
  report: {
    places_one:
      "Urahn puede añadir las coordenadas y el tipo de {{count, number}} lugar.",
    places_other:
      "Urahn puede añadir las coordenadas y el tipo de {{count, number}} lugares.",
    placesLink: "Ver lugares",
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
    fileSaving: "Guardando en {{name}}…",
    local: "Solo en el navegador",
    never: "Aún no se guardó como archivo",
    safe: "Guardado como archivo {{when}}",
    unsaved_one: "{{count}} cambio solo en el navegador",
    unsaved_other: "{{count}} cambios solo en el navegador",
    volatile: "No se guarda de forma permanente",
  },
  where: {
    account:
      "Está en tu cuenta. De momento, las fotos y los documentos solo están en este navegador.",
    browserRisk:
      "Guardado como archivo, el proyecto se conserva aunque algún día se borren los datos del navegador.",
    browser:
      "Está en este navegador. Guardado como archivo, se conserva aunque algún día se borren los datos del navegador.",
    desktop: "Es una carpeta de tu equipo.",
    evictable:
      "Si falta espacio, el navegador también puede eliminarlo por su cuenta.",
    fileKept: "Urahn mantiene el archivo al día por sí solo.",
    memory:
      "Ahora mismo este navegador no le da a Urahn un almacenamiento permanente. El proyecto solo se conserva hasta que cierres o recargues la pestaña.",
    persisted: "El navegador se ha comprometido a no eliminarlo por su cuenta.",
  },
} as const;
