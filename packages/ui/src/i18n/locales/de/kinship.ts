export default {
  actions: {
    open: "Profil von {{name}} anzeigen",
    showInGraph: "{{name}} im Stammbaum zeigen",
  },
  empty: {
    noPersons: "Noch keine Personen",
    noPersonsHint:
      "Sobald es Personen gibt, kannst du hier nachsehen, wie sie verwandt sind.",
    pick: "Wähle zwei Personen",
    pickHint:
      "Wähle Person A und Person B, und Urahn zeigt, wie die beiden verwandt sind – mit dem genauen Weg dazwischen.",
    same: "Zweimal dieselbe Person",
    sameHint: "Wähle für eines der beiden Felder eine andere Person.",
  },
  facts: {
    commonAncestors: "Gemeinsame Vorfahren",
    degree: "Verwandtschaftsgrad (Zivilrecht)",
    down: "Generationen abwärts",
    half: "Halbverwandt: nur ein gemeinsamer Vorfahr.",
    kind: {
      blood: "Blutsverwandt",
      "in-law": "Verschwägert",
      partner: "Partnerschaft",
      self: "Dieselbe Person",
      step: "Stiefverwandt",
    },
    nonBiological:
      "Der Weg führt über nicht leibliche Verhältnisse (Adoption, Pflege, Stief- oder Vormundschaft).",
    share: "Gemeinsame Abstammung",
    title: "In Zahlen",
    type: "Art",
    up: "Generationen aufwärts",
  },
  headline: "{{b}} ist {{term}} von {{a}}",
  notRelated: {
    description:
      "In {{count}} Generationen gibt es keine Verwandtschaft zwischen den beiden.",
    hint: "Fehlen Verknüpfungen zu Eltern, Kindern oder Partnern, bleibt eine Verwandtschaft womöglich unentdeckt.",
    title: "Keine Verwandtschaft gefunden",
  },
  path: {
    branch: "Linie von {{name}}",
    parentLink: "Kind von",
    partner: "Partner",
    partnerLink: "Partner von",
    title: "So sind sie verwandt",
  },
  personA: "Person A",
  personB: "Person B",
  relationships: {
    distance: "{{up}} ↑ / {{down}} ↓",
    label: "Wähle, welche Verwandtschaft gezeigt wird",
    title_one: "Auf {{count}} Art verwandt",
    title_other: "Auf {{count}} Arten verwandt",
  },
  subtitle: "Wie sind zwei Personen miteinander verwandt?",
  swap: "Personen tauschen",
  title: "Verwandtschaft",
} as const;
