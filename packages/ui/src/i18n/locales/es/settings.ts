export default {
  plus: {
    section: "Urahn Plus",
    text: "Urahn sigue siendo gratis. Probablemente más adelante llegará Urahn Plus, por ejemplo para pósteres grandes. Durante la beta todo es gratis.",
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
    feedback: "Cuéntanos lo que notes:",
    section: "Beta",
    text: "Urahn todavía está en beta. Algunas cosas cambiarán y puede haber errores. Guarda tu proyecto como archivo de vez en cuando.",
  },
  about: {
    credits:
      "Los retratos históricos de las familias de ejemplo son obras de dominio público o publicadas bajo CC0, del Rijksmuseum de Ámsterdam, el Metropolitan Museum of Art y la State Library of New South Wales. No muestran a las personas inventadas a las que están asignados. Las demás imágenes de ejemplo son ilustraciones.",
    follow: "Novedades, guías y vídeos",
    licenses: "Licencias del software utilizado",
    licensesFailed: "No se pudieron cargar los textos de las licencias.",
    maps: "Datos del mapa: © colaboradores de OpenStreetMap. Imágenes del mapa: OpenFreeMap. Búsqueda de lugares: Nominatim. Directorio de lugares: GeoNames, abreviado (CC BY 4.0).",
    support: "¿Te gusta Urahn? Puedes invitarnos a un café en Ko-fi.",
    supportLink: "Invítanos a un café",
    section: "Acerca de Urahn",
    website: "Sitio web",
    whatsNew: "Novedades",
    version: "Versión",
    builtOn: "del {{day}}",
    copyVersion: "Copiar versión",
    versionCopied: "Copiada",
  },
  appearance: {
    dark: "Oscuro",
    label: "Apariencia",
    light: "Claro",
    system: "Automático",
  },
  errorReports: {
    hint: "Anónimos, cuando algo falla. No contienen nada de tu árbol genealógico.",
    label: "Informes de errores",
  },
  maps: {
    hint: "Las imágenes de los mapas vienen de OpenFreeMap.",
    label: "Mapas",
  },
  nameScript: {
    "as-entered": "Como se escribieron",
    hint: "Por ejemplo, pinyin en lugar de caracteres chinos.",
    label: "Nombres en otras escrituras",
    latin: "En escritura latina",
  },
  keys: {
    label: "Atajos de una sola tecla",
    hint: "Por ejemplo, E para editar. Los atajos con {{key}} funcionan siempre.",
    overview: "Todos los atajos de teclado",
  },
  language: { label: "Idioma" },
  project: {
    homePerson: "Persona principal",
    homePersonHint: "El árbol y el parentesco se abren con esta persona.",
    name: "Nombre del proyecto",
    section: "Proyecto",
  },
  tint: {
    hint: "Se aplica a Árbol, Mapa, Tiempo, Abanico y Ascendencia.",
    label: "Colores en las vistas de la familia",
    sex: "Sexo",
    surname: "Apellido",
  },
  scroll: {
    auto: "Automático",
    hint: "¿Tu ratón mueve la imagen en vez de hacer zoom? Entonces elige «Zoom».",
    label: "Desplazarse en los árboles",
    pan: "Mover",
    zoom: "Zoom",
  },
  section: "Visualización",
  storage: { section: "Ubicación y copia de seguridad" },
  title: "Configuración",
  preview: {
    features: {},
    hint: "Prueba lo que todavía estamos preparando. Puede cambiar o volver a desaparecer. Lo que actives se aplica solo a este dispositivo.",
    section: "Funciones en vista previa",
  },
  switch: {
    off: "No",
    on: "Sí",
  },
  welcome: {
    section: "Bienvenida",
    show: "Mostrar ahora",
  },
} as const;
