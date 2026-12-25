export default {
  actions: {
    apply: "Aplicar",
    cancel: "Cancelar",
    close: "Cerrar",
    confirm: "Confirmar",
    create: "Crear",
    delete: "Eliminar",
    more: "Más acciones",
    edit: "Editar",
    open: "Abrir",
    options: "Opciones",
    view: "Ver",
    remove: "Quitar",
    save: "Guardar",
    undo: "Deshacer",
    deleteAsk: "Eliminar…",
    newTab: "Abrir en una pestaña nueva",
  },
  plus: {
    mark: "Plus",
    title:
      "Gratis durante la beta; probablemente más adelante parte de Urahn Plus",
  },
  busy: {
    importing: "Leyendo el árbol…",
    opening: "Abriendo el proyecto…",
    preparing: "Preparando el archivo…",
  },
  canvas: {
    fit: "Ajustar a la ventana",
    fullView: "Ver a pantalla completa",
    leaveFullView: "Salir de pantalla completa",
    pictureHint: "Amplía y reduce con + y −, muestra el tamaño original con 0",
    zoom: "Zoom",
    zoomIn: "Acercar",
    zoomLevel: "Zoom {{percent}}\u00A0%",
    zoomOut: "Alejar",
  },
  count: {
    families_one: "{{count, number}} familia",
    families_other: "{{count, number}} familias",
    persons_one: "{{count, number}} persona",
    persons_other: "{{count, number}} personas",
  },
  errors: {
    generic: "Algo salió mal",
    notFound: "Este registro ya no existe.",
  },
  feedback: {
    deleted: "Eliminado",
    saved: "Guardado",
    undone: "Deshecho",
  },
  map: {
    failed: "No se pudo cargar el mapa.",
    journey: {
      goOn: "Continuar",
      pause: "Pausar",
      summary_one: "{{count, number}} lugar",
      summary_other:
        "{{count, number}} lugares · {{km, number}} km en línea recta",
    },
    off: "Los mapas están desactivados en la configuración.",
    offline: "El mapa necesita conexión a internet.",
    unplaced_one: "{{count}} evento está en un lugar sin coordenadas.",
    unplaced_other: "{{count}} eventos están en lugares sin coordenadas.",
  },
  outbound: {
    fields: {
      birthYear: "año de nacimiento",
      coordinates: "coordenadas",
      given: "nombre",
      govId: "identificador GOV",
      place: "lugar de nacimiento",
      placeName: "nombre del lugar",
      placeWithParents: "nombre del lugar con los lugares en que se encuentra",
      surname: "apellido",
    },
    opens: "Abre {{host}} con: {{fields}}",
    sends: "Envía a {{host}}: {{fields}}",
  },
  none: "–",
  optional: "opcional",
  problems: {
    "cannot-create": {
      text: "Urahn no puede escribir en esta ubicación: {{folder}}",
      title: "Aquí no se puede crear un proyecto",
    },
    crash: {
      text: "Lo que estaba guardado sigue ahí. Vuelve a cargar Urahn para continuar.",
      title: "Algo ha fallado aquí",
    },
    details: "Detalles",
    "folder-missing": {
      text: "Puede que se haya movido o que haya cambiado de nombre: {{folder}}",
      title: "La carpeta del proyecto ya no está",
    },
    "library-denied": {
      text: "Ahí crea Urahn los proyectos nuevos. Permite el acceso en los ajustes de tu ordenador o crea el proyecto como carpeta en otra ubicación.",
      title: "Urahn no tiene acceso a «Documentos»",
    },
    "media-missing": {
      text: "Impórtalo en «Multimedia» o suéltalo allí: Urahn lo reconoce por el nombre del archivo.",
      title: "El archivo original no está en el proyecto",
    },
    "newer-version": {
      text: "Esto se guardó con una versión más reciente de Urahn. Actualiza Urahn y podrás abrirlo. Hasta entonces, no cambia nada.",
      title: "Hace falta un Urahn más reciente",
    },
    "not-family-file": {
      text: "Urahn lee archivos de proyecto (.urahn) y archivos GEDCOM (.ged, .gdz).",
      title: "«{{name}}» no es un archivo de árbol genealógico",
    },
    "not-project": {
      text: "Una carpeta de proyecto termina en .urahn y contiene el archivo tree.sqlite.",
      title: "«{{folder}}» no es un proyecto de Urahn",
    },
    "open-in-tab": {
      text: "Ciérralo allí y podrás eliminarlo.",
      title: "El proyecto está abierto en otra pestaña",
    },
    "own-file": {
      text: "Elige otro nombre de archivo para conservar los dos proyectos.",
      title: "Ese es el archivo de «{{project}}»",
    },
    "poster-changed": {
      text: "Cambiaste el póster o saliste de él mientras se creaba el archivo. Guárdalo otra vez.",
      title: "El póster no se guardó",
    },
    "project-not-here": {
      text: "Se eliminó o está guardado en otro navegador o en otro dispositivo. Por eso ves otro proyecto.",
      title: "El proyecto de este enlace no está aquí",
    },
    "project-unavailable": {
      text: "Urahn abrió otro proyecto en su lugar. Puedes intentarlo de nuevo desde «Todos los proyectos…» en el menú del proyecto.",
      title: "No se pudo abrir «{{name}}»",
    },
    reload: "Volver a cargar",
    stalled: {
      text: "Está tardando mucho más de lo normal. Vuelve a cargar Urahn: tus árboles genealógicos se quedan como están.",
      title: "Urahn no termina de iniciarse",
    },
    start: {
      text: "Vuelve a cargar Urahn. Si no sirve, envíanos los detalles a hello@urahn.app.",
      title: "Urahn no ha podido iniciarse",
    },
    "tab-closed": {
      text: "Se acaba de cerrar otra pestaña con Urahn. Comprueba si tu cambio está ahí y, si no, hazlo de nuevo.",
      title: "Puede que el cambio no se haya guardado",
    },
    "changed-elsewhere": {
      text: "Ya se ha cargado la última versión. Échale un vistazo y guarda de nuevo.",
      title: "El proyecto se ha cambiado en otro lugar",
    },
    "server-unreachable": {
      text: "Comprueba tu conexión a internet e inténtalo de nuevo.",
      title: "Ahora mismo no se puede acceder a tu cuenta",
    },
    "signed-out": {
      text: "Recarga la página e inicia sesión de nuevo.",
      title: "Tu sesión ha terminado",
    },
    "tab-unresponsive": {
      text: "Recarga o cierra las otras pestañas con Urahn y luego recarga esta.",
      title: "Otra pestaña con Urahn no responde",
    },
    "storage-full": {
      text: "El cambio no se ha guardado. Libera espacio e inténtalo de nuevo.",
      title: "No queda espacio en este dispositivo",
    },
    "unreadable-file": {
      text: "El archivo está dañado o incompleto. Tus proyectos no han cambiado.",
      title: "No se puede leer «{{name}}»",
    },
  },
  personPicker: {
    asName: "Anotar «{{name}}» solo como nombre",
    create: "Crear a «{{name}}»",
    all: "Todas las personas",
    childOf: "Padres:",
    choose: "Elegir persona…",
    found_one: "{{count}} resultado",
    found_other: "{{count}} resultados",
    home: "Persona principal",
    keys: {
      close: "cerrar",
      move: "moverse",
      pick: "elegir",
    },
    more: "{{shown}} de {{total}} resultados. Sigue escribiendo para acotar la búsqueda.",
    noMatch: "Nadie coincide con «{{query}}».",
    nobody: "Aún no hay personas en el proyecto.",
    opened: "Vistas recientemente",
    partnerOf: "⚭",
    picked: "Elegidas recientemente",
    placeholder: "Apellido, nombre o nombre habitual…",
    soundsAlike: "Grafía parecida",
    suggested: "Sugerencia",
  },
  sortable: {
    cancel: "{{name}} vuelve a su sitio.",
    drop: "{{name}} soltado, posición {{position}} de {{total}}.",
    grab: "{{name}} tomado, posición {{position}} de {{total}}.",
    hint: "La barra espaciadora toma el elemento, las flechas lo mueven, la barra espaciadora lo suelta y Escape cancela.",
    move: "{{name}}, posición {{position}} de {{total}}.",
  },
  unknown: "Desconocido",
  unnamed: "Sin nombre",
  /** A person without a name. */
  unnamedPerson: "Sin nombre",
} as const;
