export default {
  appearance: {
    dark: "Oscuro",
    label: "Apariencia",
    light: "Claro",
    system: "Automático",
  },
  maps: {
    hint: "Urahn carga las imágenes de los mapas desde OpenFreeMap. Si desactivas los mapas, no establece ninguna conexión para ello.",
    label: "Mapas",
    off: "No",
    on: "Sí",
  },
  language: { label: "Idioma" },
  project: {
    homePerson: "Persona principal",
    homePersonHint: "Con ella se abren el árbol y los antepasados.",
    name: "Nombre del proyecto",
    section: "Proyecto",
  },
  section: "Visualización",
  storage: {
    folder:
      "En una carpeta de tu dispositivo. Urahn escribe allí directamente la base de datos y los archivos multimedia.",
    section: "Ubicación y copia de seguridad",
  },
  title: "Configuración",
  welcome: {
    atStart: "Mostrar la introducción en cada inicio",
    section: "Introducción",
    show: "Mostrar ahora",
  },
} as const;
