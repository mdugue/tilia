export default {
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
    lat: "Latitud",
    latInvalid: "Un número de −90 a 90",
    lng: "Longitud",
    lngInvalid: "Un número de −180 a 180",
    name: "Nombre",
    parent: "Pertenece a",
    parentNone: "Nivel superior",
    type: "Tipo",
  },
  geocode: {
    failed: "La búsqueda no funcionó. ¿Tienes conexión?",
    none: "No se encontró ningún lugar con este nombre.",
    results: "Resultados",
    search: "Buscar coordenadas",
  },
  map: {
    all: "Mapa de los lugares",
    regions: "Zona del mapa",
    approximate:
      "Ubicación aproximada: este lugar no tiene coordenadas propias y se muestra el lugar al que pertenece.",
    label: "Mapa de {{name}}",
    none: "Aún sin coordenadas. Introdúcelas abajo o búscalas por el nombre del lugar.",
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
    description:
      "Las coordenadas, el identificador GOV y otros nombres puedes añadirlos después.",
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
  page: {
    withinNote:
      "Lo que se encuentra en este lugar se define en la página de cada uno de esos lugares.",
    within: "Lugares que contiene",
  },
} as const;
