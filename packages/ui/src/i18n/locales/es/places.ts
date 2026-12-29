export default {
  complete: {
    title: "Completar lugares",
    ready_one: "Se puede completar {{count, number}} lugar",
    ready_other: "Se pueden completar {{count, number}} lugares",
    text: "Urahn solo rellena lo que está vacío: las coordenadas, el tipo y dónde está situado el lugar. La búsqueda se hace en este dispositivo.",
    action_one: "Completar {{count, number}} lugar",
    action_other: "Completar {{count, number}} lugares",
    done_one: "{{count, number}} lugar completado",
    done_other: "{{count, number}} lugares completados",
    groups: {
      certain: "Encontrados sin dudas",
      choice: "Para revisar",
      unknown: "No están en el directorio de lugares",
    },
    unknownHint:
      "En la página de cada lugar puedes buscarlo o escribir los datos tú mismo.",
    busy: "Buscando lugares…",
    failed: {
      title: "Falta el directorio de lugares",
      text: "La primera vez, Urahn lo descarga de internet. ¿Tienes conexión?",
      retry: "Intentar de nuevo",
    },
    empty: "Aquí ya no falta nada",
    choose: "¿Qué lugar es «{{name}}»?",
    take: "Completar «{{name}}»",
    credit: "Datos de lugares de GeoNames",
  },
  list: {
    all: "Todos",
    count: "{{shown, number}} de {{total, number}}",
    located: "Con coordenadas",
    locatedNo: "Sin coordenadas, no aparece en el mapa",
    locatedShort: "Mapa",
    locatedYes: "Tiene coordenadas y aparece en el mapa",
    unlocated: "Sin coordenadas",
  },
  picker: {
    create: "Crear el lugar «{{name}}»",
    within: "en {{place}}",
  },
  problems: {
    position:
      "No se pueden leer las coordenadas. Introduce la latitud y la longitud, por ejemplo «51.016, 13.65».",
    name: "Un lugar necesita un nombre.",
    emptyName:
      "Uno de los otros nombres está vacío. Escribe el nombre o quita la fila.",
  },
  count_one: "{{count, number}} lugar",
  count_other: "{{count, number}} lugares",
  delete: {
    title: "¿Eliminar «{{name}}»?",
    children_one: "El lugar subordinado sube un nivel.",
    children_other: "Los {{count}} lugares subordinados suben un nivel.",
    events_one: "Un evento se queda sin lugar.",
    events_other: "{{count}} eventos se quedan sin lugar.",
  },
  empty: {
    description: "Añade el primer lugar, por ejemplo un país o un pueblo.",
    title: "Aún no hay lugares",
  },
  events: {
    note: "Los eventos se cambian en la página de la persona o de la familia.",
    empty: "Aquí todavía no hay ningún evento.",
    more_one: "Mostrar {{count}} más",
    more_other: "Mostrar {{count}} más",
    title: "Eventos",
  },
  fields: {
    persons: "Personas",
    place: "Lugar",
    years: "Período",
    govId: "Identificador GOV",
    position: "Coordenadas",
    positionHint: "51.016, 13.65",
    name: "Nombre",
    parent: "Pertenece a",
    parentNone: "Nivel superior",
    type: "Tipo",
  },
  geocode: {
    credit: "Datos de OpenStreetMap",
    differs: "El resultado dice otra cosa:",
    failed: "La búsqueda no funcionó. ¿Tienes conexión?",
    moved:
      "Los lugares se buscan ahora en {{host}}. Haz clic otra vez si el nombre del lugar puede enviarse allí.",
    none: "No se encontró ningún lugar con este nombre.",
    off: "Ahora mismo no se pueden buscar lugares. Inténtalo más tarde.",
    results: "Resultados",
    search: "Buscar datos del lugar",
    take: "Usar",
    takeNamed: "Usar para {{field}}",
  },
  map: {
    all: "Mapa de los lugares",
    regions: "Zona del mapa",
    approximate:
      "Ubicación aproximada: este lugar no tiene coordenadas propias y se muestra el lugar al que pertenece.",
    label: "Mapa de {{name}}",
    move: "¿El lugar está en otro sitio? Arrastra el punto hasta allí.",
    put: "Haz clic en el mapa para situar el lugar.",
  },
  matches_one: "{{count}} resultado",
  matches_other: "{{count}} resultados",
  mode: {
    label: "Vista",
    list: "Lista",
    tree: "Árbol",
  },
  names: {
    languageShort: "Idioma",
    add: "Añadir nombre",
    description:
      "Nombres históricos o en otros idiomas, si quieres con el periodo en el que estuvieron en uso.",
    language: "Idioma (p.\u00A0ej. la, pl)",
    name: "Nombre",
    period: "Periodo (p.\u00A0ej. de 1350 a 1650)",
    removeNamed: "Quitar «{{name}}»",
    title: "Otros nombres",
  },
  new: {
    action: "Nuevo lugar",
    around: "También se creará: {{places}}",
    description:
      "Con «Buscar datos del lugar», Urahn completa el tipo, la ubicación y otros nombres. También puedes añadirlos más tarde.",
    title: "Nuevo lugar",
  },
  noMatch: {
    description: "Ningún lugar ni nombre histórico coincide con la búsqueda.",
    title: "No se encontró ningún lugar",
  },
  research: {
    gov: "Buscar en GOV",
    govEntry: "Abrir en GOV",
    matricula: "Libros parroquiales en Matricula",
    osm: "Abrir en OpenStreetMap",
    title: "Buscar en otros sitios",
  },
  search: "Buscar lugares",
  sections: {
    details: "Datos del lugar",
  },
  title: "Lugares",
  tree: {
    label: "Todos los lugares",
  },
  moves: {
    from: "Vinieron de",
    label: "De dónde vino la gente a {{place}} y adónde se fue",
    title: "De dónde y adónde",
    to: "Se fueron a",
  },
  page: {
    withinNote:
      "Lo que se encuentra en este lugar se define en la página de cada uno de esos lugares.",
    within: "Lugares que contiene",
  },
} as const;
