export default {
  actions: {
    open: "Ver el perfil de {{name}}",
    showInGraph: "Mostrar a {{name}} en el árbol",
  },
  empty: {
    noPersons: "Aún no hay personas",
    noPersonsHint:
      "En cuanto haya personas, aquí podrás consultar qué parentesco las une.",
    pick: "Elige dos personas",
    pickHint:
      "Elige la persona A y la persona B. Urahn te mostrará qué parentesco las une y el camino que las conecta.",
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
      step: "Familia reconstituida",
      other: "Vínculo lejano",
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
      "No hay ningún vínculo entre estas dos personas en un máximo de {{count}} pasos.",
    hint: "Si faltan vínculos con padres, hijos o parejas, puede que un parentesco pase inadvertido.",
    title: "No se encontró ningún parentesco",
  },
  path: {
    branch: "Línea de {{name}}",
    parentLink: "hijo/a de",
    partnerLink: "pareja de",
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
