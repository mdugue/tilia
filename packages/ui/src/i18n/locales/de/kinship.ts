export default {
  actions: {
    open: "Arbeitsblatt: {{name}}",
    showInGraph: "Im Stammbaum: {{name}}",
  },
  empty: {
    noPersons: "Noch keine Personen",
    noPersonsHint:
      "Sobald der Stammbaum Personen enthält, lässt sich hier ihre Verwandtschaft berechnen.",
    pick: "Zwei Personen wählen",
    pickHint:
      "Wähle Person A und Person B, um ihre Beziehung und den genauen Verwandtschaftspfad zu sehen.",
    same: "Dieselbe Person",
    sameHint:
      "In beiden Feldern steht dieselbe Person. Wähle eine zweite Person.",
  },
  facts: {
    commonAncestors: "Gemeinsame Vorfahren",
    degree: "Verwandtschaftsgrad (Zivilrecht)",
    down: "Generationen abwärts",
    half: "Halbverwandtschaft: nur ein gemeinsamer Vorfahr.",
    kind: {
      blood: "Blutsverwandt",
      "in-law": "Verschwägert",
      partner: "Partnerschaft",
      self: "Dieselbe Person",
      step: "Stiefverwandt",
    },
    nonBiological:
      "Der Pfad enthält nicht-leibliche Verbindungen (Adoption, Pflege, Stief- oder Vormundschaft).",
    share: "Gemeinsame Abstammung",
    title: "Kennzahlen",
    type: "Art",
    up: "Generationen aufwärts",
  },
  headline: "{{b}} ist {{term}} von {{a}}",
  notRelated: {
    description:
      "Innerhalb von {{count}} Generationen wurde keine Verbindung gefunden.",
    hint: "Fehlen Eltern-Kind- oder Partnerverknüpfungen, kann eine bestehende Verwandtschaft unentdeckt bleiben.",
    title: "Nicht verwandt",
  },
  path: {
    branch: "Linie von {{name}}",
    parentLink: "Kind von",
    partner: "Partner/in",
    partnerLink: "verbunden mit",
    title: "Verwandtschaftspfad",
  },
  personA: "Person A",
  personB: "Person B",
  relationships: {
    distance: "{{up}} ↑ / {{down}} ↓",
    label: "Beziehung für den Pfad auswählen",
    title_one: "{{count}} Beziehung",
    title_other: "{{count}} verschiedene Beziehungen",
  },
  subtitle: "Wie sind zwei Personen miteinander verwandt?",
  swap: "Personen tauschen",
  title: "Verwandtschaftsrechner",
} as const;
