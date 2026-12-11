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
  merge: {
    action: "Unir",
    description:
      "Los dos registros, uno al lado del otro. Si son la misma persona, únelos en uno solo.",
    different: "Son personas distintas",
    done: "Unidos en: {{name}}",
    keep: "Conservar",
    keepName: "Conservar a {{name}}",
    keepQuestion: "¿Qué registro se queda?",
    parentAndChild:
      "Los dos están vinculados como padre o madre e hijo, así que no se pueden unir.",
    rows: {
      born: "Nacimiento",
      children: "Hijos",
      died: "Defunción",
      parents: "Padres",
      partners: "Parejas",
    },
    summary:
      "Los nombres, eventos, familias, citas, notas y multimedia de {{other}} pasan a {{keep}}. Después solo queda un registro.",
    title: "¿La misma persona?",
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
