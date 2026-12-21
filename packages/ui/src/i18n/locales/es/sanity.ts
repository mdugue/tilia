export default {
  actions: {
    compare: "Comparar",
    ignore: "Ocultar",
    openFamily: "Ver familia",
    openMedia: "Ver medios",
    openPerson: "Ver perfil",
    restore: "Volver a mostrar",
  },
  allClear: {
    hint: "La revisión no encontró nada llamativo.",
    ignoredHint_one: "No hay avisos pendientes. {{count}} aviso está oculto.",
    ignoredHint_other:
      "No hay avisos pendientes. {{count}} avisos están ocultos.",
    title: "Todo encaja",
  },
  fields: {
    check: "Comprobación",
    severity: "Importancia",
  },
  filter: {
    duplicates: "Posibles duplicados",
    missingSources: "Citas que faltan",
    person: "Filtrar por persona",
    showIgnored: "Mostrar ocultos ({{count}})",
  },
  group: {
    label: "Agrupar",
    noPerson: "Sin persona",
    person: "Por persona",
    severity: "Por importancia",
  },
  kept: {
    detail:
      "Urahn los guarda en el proyecto y los vuelve a escribir en el archivo al exportar. Si no los necesitas, puedes eliminarlos.",
    keep: "Dejar así",
    remove: "Eliminar",
    removeDescription_one:
      "El dato se elimina del proyecto y ya no se escribe al exportar. Todo lo que Urahn muestra se queda.",
    removeDescription_other:
      "Los {{count}} datos se eliminan del proyecto y ya no se escriben al exportar. Todo lo que Urahn muestra se queda.",
    removeTitle: "¿Eliminar los datos que Urahn no muestra?",
    removed: "Eliminado",
    title_one: "Urahn no muestra un dato de archivos GEDCOM",
    title_other: "Urahn no muestra {{count}} datos de archivos GEDCOM",
  },
  mergeFamilies: {
    action: "Unir",
    done: "Una sola familia: {{first}} y {{second}}",
  },
  merge: {
    action: "Unir",
    description:
      "Los dos registros, uno al lado del otro. Donde difieren, eliges qué va primero. Los familiares resaltados también se unen.",
    different: "Son personas distintas",
    done: "Unidos en: {{name}}",
    doneWith_one: "Unidos en: {{name}} y {{count}} persona más",
    doneWith_other: "Unidos en: {{name}} y {{count}} personas más",
    noTwin: "No aparece",
    parentAndChild:
      "Los dos están vinculados como padre o madre e hijo, así que no se pueden unir.",
    portraitOf: "Retrato del registro {{number}}: {{name}}",
    rows: {
      child: "Hijos",
      name: "Nombre",
      parent: "Padres",
      partner: "Parejas",
      portrait: "Retrato",
      sex: "Sexo",
    },
    summary:
      "Los dos registros pasan a ser uno. Los nombres y fechas que no elijas se conservan como datos adicionales, igual que todas las citas, notas y multimedia.",
    title: "¿La misma persona?",
    twinOf: "¿Quién es {{name}} en el otro registro?",
  },
  noMatch: {
    hint: "Ningún aviso coincide con los filtros.",
    reset: "Restablecer filtros",
    title: "No se encontró ningún aviso",
  },
  options: {
    button: "Opciones",
    decrease: "Reducir",
    hint: "La revisión se repite después de cada cambio. Los límites valen para todos los proyectos de este dispositivo.",
    increase: "Aumentar",
    maxAge: "Edad máxima (años)",
    maxFatherAge: "Edad máxima del padre al nacer un hijo",
    maxMotherAge: "Edad máxima de la madre al nacer un hijo",
    maxPartnerAgeGap: "Diferencia de edad en la pareja",
    minMarriageAge: "Edad mínima para casarse",
    minParentAge: "Edad mínima de los padres al nacer un hijo",
    reset: "Restablecer valores predeterminados",
    thresholds: "Límites",
    title: "Opciones de revisión",
  },
  presets: {
    all: "Todas",
  },
  running: "Revisando los datos…",
  severityTitle: {
    error: "Contradicciones",
    info: "Sugerencias",
    warning: "Anomalías",
  },
  subtitlePersons_one: "{{count}} persona",
  subtitlePersons_other: "{{count}} personas",
  subtitle_one: "{{count}} aviso en {{persons}}",
  subtitle_other: "{{count}} avisos en {{persons}}",
  title: "Revisión",
} as const;
