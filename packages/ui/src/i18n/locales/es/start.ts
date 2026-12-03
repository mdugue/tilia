export default {
  beta: {
    label: "Beta",
    note: "Urahn sigue en fase beta: todavía cambia bastante y puede haber errores.",
  },
  begin: {
    title: "Empezar",
  },
  create: {
    action: "Nuevo proyecto",
    browserOnly: "Crear solo en el navegador",
    chooseFile: "Elegir ubicación…",
    defaultName: "Mi familia",
    description: {
      browser: "Un proyecto vacío, guardado en este navegador.",
      desktop: "Un proyecto vacío en una carpeta dentro de Documentos › Urahn.",
      file: "Un proyecto vacío en un archivo de tu equipo.",
      memory:
        "Un proyecto vacío. Solo se conserva hasta que cierres o recargues la pestaña.",
    },
    fileHint:
      "Ahora eliges dónde guardarlo y Urahn mantiene el archivo al día desde entonces.",
    nameLabel: "Nombre del proyecto",
    title: "Nuevo proyecto",
  },
  delete: {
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
    action: "Cargar la demostración",
    actionLarge: "Cargar la familia grande (3000 personas)",
    description:
      "Nueve generaciones de la familia Lindner, con varios matrimonios, padrinos de bautismo, implexo y citas.",
    loading: "Creando el proyecto de demostración…",
    title: "Ver la demostración",
  },
  folder: {
    create: "Nueva carpeta de proyecto…",
    open: "Abrir carpeta de proyecto…",
  },
  import: {
    action: "Elegir archivo…",
    description:
      "Un archivo de proyecto (.urahn) o datos de otro programa en GEDCOM (.ged) o GEDZIP (.gdz). También puedes arrastrar el archivo hasta aquí.",
    drop: "Suelta aquí el archivo",
    title: "Importar un archivo",
  },
  location: {
    folder: "Carpeta",
    opfs: "En este navegador",
  },
  opening: "Abriendo el proyecto…",
  projects: {
    empty: "Aún no hay proyectos en este dispositivo.",
    emptyHint:
      "Empieza con un proyecto nuevo, con un archivo o con la demostración.",
    title: "Abrir un proyecto",
  },
  storage: {
    browser:
      "Tus proyectos solo están en este navegador. Guarda con regularidad una copia en un archivo de proyecto.",
    desktop:
      "Tus proyectos son carpetas de este equipo. Los nuevos se crean en Documentos › Urahn.",
    memory:
      "Ahora mismo este navegador no guarda nada de forma permanente. Guarda tu proyecto en un archivo de proyecto antes de cerrar la pestaña.",
    more: "Más información",
  },
  tagline: "Genealogía que se queda contigo.",
  native: {
    cannotCreate:
      "En esta ubicación no se puede crear una carpeta de proyecto: {{folder}}",
    createFolderTitle: "Crear una carpeta de proyecto",
    kindGedcom: "Archivo GEDCOM",
    kindGedzip: "Archivo GEDZIP",
    kindProject: "Archivo de proyecto de Urahn",
    kindTree: "Datos genealógicos",
    missing:
      "No se encontró la carpeta del proyecto. Puede que se haya movido o que haya cambiado de nombre: {{folder}}",
    notProject:
      "«{{folder}}» no es un proyecto de Urahn. Una carpeta de proyecto termina en .urahn y contiene el archivo tree.sqlite.",
    openFolderTitle: "Abrir una carpeta de proyecto",
  },
} as const;
