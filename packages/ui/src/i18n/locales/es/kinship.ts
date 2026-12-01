export default {
  actions: {
    open: "Abrir a {{name}}",
    showInGraph: "Mostrar a {{name}} en el árbol",
  },
  empty: {
    noPersons: "Aún no hay personas",
    noPersonsHint:
      "En cuanto haya personas, aquí podrás consultar qué parentesco las une.",
    pick: "Elige dos personas",
    pickHint:
      "Elige la persona A y la persona B, y Urahn te mostrará qué parentesco las une, con el camino exacto entre ambas.",
    same: "La misma persona dos veces",
    sameHint: "Elige otra persona en uno de los dos campos.",
  },
  facts: {
    commonAncestors: "Antepasados comunes",
    degree: "Grado de parentesco (derecho civil)",
    down: "Generaciones hacia abajo",
    half: "Parentesco de vínculo sencillo: un solo antepasado común.",
    kind: {
      blood: "Consanguinidad",
      "in-law": "Afinidad",
      partner: "Pareja",
      self: "La misma persona",
      step: "Familia reconstituida",
    },
    nonBiological:
      "El camino pasa por relaciones no biológicas (adopción, acogida, familia reconstituida o tutela).",
    share: "Ascendencia compartida",
    title: "En cifras",
    type: "Tipo",
    up: "Generaciones hacia arriba",
  },
  headline: "{{b}} es {{term}} de {{a}}",
  notRelated: {
    description:
      "En {{count}} generaciones no hay ningún parentesco entre estas dos personas.",
    hint: "Si faltan vínculos con padres, hijos o parejas, puede que un parentesco pase inadvertido.",
    title: "No se ha encontrado parentesco",
  },
  path: {
    branch: "Línea de {{name}}",
    parentLink: "Hijo/a de",
    partner: "Pareja",
    partnerLink: "Pareja de",
    title: "Así están emparentados",
  },
  personA: "Persona A",
  personB: "Persona B",
  relationships: {
    distance: "{{up}} ↑ / {{down}} ↓",
    label: "Elige qué parentesco se muestra",
    title_one: "Emparentados de {{count}} manera",
    title_other: "Emparentados de {{count}} maneras",
  },
  subtitle: "¿Qué parentesco une a dos personas?",
  swap: "Intercambiar personas",
  title: "Parentesco",
} as const;
