export default {
  actions: {
    showInTree: "Mostrar en el árbol",
  },
  empty: {
    noPersons: "Aún no hay personas",
    noPersonsHint:
      "En cuanto haya personas, aquí podrás consultar qué parentesco las une.",
    pickHint:
      "Elige la persona A y la persona B. Urahn te mostrará qué parentesco las une y el camino que las conecta.",
    sameHint: "Es la misma persona dos veces. Elige otra para A o B.",
  },
  facts: {
    commonAncestors: "Antepasados comunes",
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
  },
  figures: {
    degree: "{{degree}}.º grado",
    degreeLabel: "Grado de parentesco según el derecho civil",
    down: "hacia abajo hasta {{name}}",
    generations_one: "{{count}} generación",
    generations_other: "{{count}} generaciones",
    up: "hacia arriba desde {{name}}",
  },
  headline: "{{b}} es {{term}} de {{a}}",
  notRelated: {
    description:
      "No hay ningún vínculo entre estas dos personas en un máximo de {{count}} pasos.",
    hint: "Si faltan vínculos con padres, hijos o parejas, puede que un parentesco pase inadvertido.",
    title: "No se encontró ningún parentesco",
  },
  path: {
    fold: "Mostrar menos",
    folded_one: "{{count}} generación más",
    folded_other: "{{count}} generaciones más",
    label: "Camino de {{a}} a {{b}}",
    partnerLink: "pareja de",
    step: {
      child: "Hijo/a",
      daughter: "Hija",
      father: "Padre",
      husband: "Esposo",
      mother: "Madre",
      parent: "Progenitor",
      partner: "Pareja",
      son: "Hijo",
      wife: "Esposa",
    },
    title: "Así están emparentados",
  },
  choose: "Elegir persona",
  personA: "Persona A",
  personB: "Persona B",
  relationships: {
    label: "Elige qué parentesco se muestra",
    title_one: "Emparentados de {{count}} manera",
    title_other: "Emparentados de {{count}} maneras",
    via: "a través de {{name}}",
  },
  subtitle: "¿Qué parentesco une a dos personas?",
  swap: "Intercambiar personas",
  title: "Parentesco",
} as const;
