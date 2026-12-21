export default {
  plus: {
    section: "Urahn Plus",
    text: "Urahn sigue siendo gratis. Probablemente más adelante llegará Urahn Plus, para lo que convierte tu árbol en algo más grande, como un póster para la pared. Mientras Urahn esté en beta, puedes usarlo todo gratis, también lo que lleva la marca «Plus».",
    free: {
      title: "Siempre gratis",
      records:
        "Personas, familias, lugares, fuentes y archivos, tantos como quieras",
      views: "Todas las vistas de tu árbol",
      files:
        "Abrir y compartir archivos GEDCOM, guardar tu proyecto como archivo",
      posters:
        "Diseñar pósteres y tarjetas y guardarlos o imprimirlos hasta A4",
    },
    paid: {
      title: "Probablemente, más adelante en Plus",
      large: "Pósteres desde A3, en varias hojas o para una imprenta",
      credit: "Pósteres y tarjetas sin «urahn.app»",
      register: "Cuadrícula e índice de nombres",
    },
    promise:
      "Lo que hoy usas sin la marca «Plus» seguirá siendo gratis, también si llega Urahn Plus. Las novedades pueden ser de Plus, pero nada que sea gratis pasará a costar dinero.",
  },
  beta: {
    feedback: "Todo lo que notes nos ayuda. Escribe a",
    section: "Beta",
    text: "Urahn todavía está en beta. Lo básico ya funciona, pero algunas cosas cambiarán y puede haber errores. Tus datos se quedan en tu dispositivo igualmente; aun así, guarda tu proyecto como archivo de vez en cuando.",
  },
  about: {
    credits:
      "Los retratos históricos de las familias de ejemplo son obras de dominio público o publicadas bajo CC0, del Rijksmuseum de Ámsterdam, el Metropolitan Museum of Art y la State Library of New South Wales. No muestran a las personas inventadas a las que están asignados. Las demás imágenes de ejemplo son ilustraciones.",
    follow: "Novedades, guías y vídeos",
    licenses: "Licencias del software utilizado",
    licensesFailed: "No se pudieron cargar los textos de las licencias.",
    maps: "Datos del mapa: © colaboradores de OpenStreetMap. Imágenes del mapa: OpenFreeMap. Búsqueda de lugares: Nominatim.",
    support: "¿Te gusta Urahn? Puedes invitarnos a un café en Ko-fi.",
    supportLink: "Invítanos a un café",
    section: "Acerca de Urahn",
    website: "Sitio web",
    whatsNew: "Novedades",
    version: "Versión",
    builtOn: "del {{day}}",
    copyVersion: "Copiar versión",
    versionCopied: "Copiada",
    versionWeb:
      "La aplicación web siempre está al día y se actualiza sola. Los caracteres tras el número indican la compilación exacta. Si nos escribes por un error, copia la versión en tu mensaje.",
  },
  appearance: {
    dark: "Oscuro",
    label: "Apariencia",
    light: "Claro",
    system: "Automático",
  },
  errorReports: {
    hint: "Si algo falla, Urahn envía un informe de error anónimo para que se pueda corregir. Indica el punto del programa, la versión de Urahn, el navegador y el sistema operativo, pero nada de tu árbol genealógico.",
    label: "Informes de errores",
  },
  maps: {
    hint: "Urahn carga las imágenes de los mapas desde OpenFreeMap. Si desactivas los mapas, no establece ninguna conexión para ello.",
    label: "Mapas",
  },
  nameScript: {
    "as-entered": "Como se escribieron",
    hint: "Si un nombre está escrito, por ejemplo, en caracteres chinos y además en pinyin, los árboles, las listas y los diagramas pueden mostrar la forma latina. La página de la persona siempre muestra las dos.",
    label: "Nombres en otras escrituras",
    latin: "En escritura latina",
  },
  keys: {
    label: "Atajos de una sola tecla",
    hint: "Teclas como E o N hacen algo por sí solas. Si usas control por voz o tienes el pulso inestable, mejor desactívalas; los atajos con {{key}} siguen funcionando.",
    overview: "Todos los atajos de teclado",
  },
  language: { label: "Idioma" },
  project: {
    homePerson: "Persona principal",
    homePersonHint:
      "El árbol y los antepasados se abren con esta persona, y el parentesco se calcula desde ella. No cambia nada en los datos.",
    name: "Nombre del proyecto",
    section: "Proyecto",
  },
  scroll: {
    auto: "Automático",
    hint: "En automático, la rueda del ratón hace zoom y dos dedos en el trackpad mueven la vista. Si Urahn toma tu ratón por un trackpad, por ejemplo un Magic Mouse, elige «Zoom». Desplazarte con {{key}} pulsada o pellizcar siempre hace zoom.",
    label: "Desplazarse en los árboles",
    pan: "Mover",
    zoom: "Zoom",
  },
  section: "Visualización",
  storage: { section: "Ubicación y copia de seguridad" },
  title: "Configuración",
  preview: {
    features: {
      zusammenfuehren: {
        label: "Combinar árboles",
        hint: "Combina un archivo GEDCOM con el árbol abierto en lugar de crear un proyecto nuevo con él.",
      },
    },
    hint: "Prueba lo que todavía estamos preparando. Puede cambiar o volver a desaparecer. Lo que actives se aplica solo a este dispositivo.",
    section: "Funciones en vista previa",
  },
  switch: {
    off: "No",
    on: "Sí",
  },
  welcome: {
    hint: "Las tres formas de empezar, vídeos cortos y dónde se guardan tus datos.",
    section: "Bienvenida",
    show: "Mostrar ahora",
  },
} as const;
