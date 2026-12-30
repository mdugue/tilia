export default {
  beta: {
    label: "Beta",
  },
  create: {
    action: "Nuevo proyecto",
    defaultName: "Mi familia",
    description: {
      account:
        "Un proyecto vacío en tu cuenta. Lo encontrarás en cada dispositivo en el que inicies sesión.",
      browser:
        "Un proyecto vacío en este navegador. Puedes guardarlo como archivo en tu equipo cuando quieras.",
      desktop: "Un proyecto vacío en una carpeta dentro de Documentos › Urahn.",
      memory:
        "Un proyecto vacío. Solo se conserva hasta que cierres o recargues la pestaña.",
    },
    choosePlace: "Elegir ubicación…",
    inBrowserHint:
      "El proyecto quedará en este navegador. También puedes guardarlo como archivo más adelante.",
    inFile: "Guardar en un archivo en tu equipo",
    inFileHint:
      "En el siguiente paso eliges dónde. Después, Urahn lo mantiene al día por sí solo.",
    nameLabel: "Nombre del proyecto",
    title: "Nuevo proyecto",
  },
  delete: {
    accountDescription:
      "El proyecto se eliminará de tu cuenta con todos sus datos, también en tus otros dispositivos. Sin una copia de seguridad no se puede recuperar.",
    confirm: "Eliminar proyecto",
    description:
      "El proyecto se eliminará de este dispositivo con todos sus datos y archivos multimedia. Sin una copia de seguridad no se puede recuperar.",
    forgetDescription:
      "La carpeta del proyecto se conserva en tu dispositivo. Puedes volver a abrirla cuando quieras.",
    title: "¿Eliminar «{{name}}»?",
    forgetConfirm: "Quitar",
    forgetTitle: "¿Quitar «{{name}}» de la lista?",
  },
  demo: {
    large: "Familia grande",
    actionLarge: "Cargar la familia grande (3000 personas)",
    loading: "Creando la familia de ejemplo…",
    title: "Ver una familia de ejemplo",
  },
  folder: {
    create: "Nueva carpeta de proyecto…",
    open: "Abrir carpeta de proyecto…",
  },
  import: {
    action: "Abrir un archivo…",
    drop: "Suelta aquí el archivo",
  },
  location: {
    account: "En tu cuenta",
    folder: "Carpeta",
    folderNamed: "Carpeta «{{name}}»",
    file: "{{name}}",
    opfs: "En este navegador",
  },
  projects: {
    current: "Abierto",
    title: "Tus proyectos",
  },
  storage: {
    account:
      "Los proyectos nuevos se guardan en tu cuenta. De momento, las fotos y los documentos se quedan en el dispositivo en el que los añades.",
    browser:
      "Tus proyectos están en este navegador. Guárdalos como archivo para tenerlos seguros también en tu equipo.",
    desktop:
      "Tus proyectos son carpetas de este equipo. Los nuevos se crean en Documentos › Urahn.",
    memory:
      "Ahora mismo este navegador no guarda nada de forma permanente. Guarda tu proyecto como archivo antes de cerrar la pestaña.",
    more: "Más información",
  },
  native: {
    createFolderTitle: "Crear una carpeta de proyecto",
    kindGedcom: "Archivo GEDCOM",
    kindGedzip: "Archivo GEDZIP",
    kindProject: "Archivo de proyecto de Urahn",
    kindTree: "Datos genealógicos",
    openFolderTitle: "Abrir una carpeta de proyecto",
    updateAvailable: "Ya está disponible Urahn {{version}}",
    updateAvailableText:
      "Estás usando la versión {{current}}. Urahn descarga la nueva versión y después se reinicia. Tus proyectos se quedan donde están.",
    updateFailed: "No se pudo instalar la nueva versión",
    updateFailedText:
      "También puedes descargarla en urahn.app e instalarla sobre la anterior.",
    updateLater: "Más tarde",
    updateNone: "Urahn está actualizado",
    updateNoneText: "Estás usando la versión {{current}}.",
    updateNow: "Actualizar ahora",
    updateOk: "Aceptar",
    updateUnknown: "No se pudo buscar una nueva versión",
    updateUnknownText:
      "Comprueba tu conexión a internet y vuelve a intentarlo más tarde.",
  },
} as const;
