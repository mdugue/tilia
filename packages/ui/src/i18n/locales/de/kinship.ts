export default {
  actions: {
    showInTree: "Im Stammbaum zeigen",
  },
  empty: {
    noPersons: "Noch keine Personen",
    noPersonsHint:
      "Sobald es Personen gibt, kannst du hier nachsehen, wie sie verwandt sind.",
    pickHint:
      "Wähle Person A und Person B. Urahn zeigt dann, wie die beiden verwandt sind und welcher Weg sie verbindet.",
    sameHint: "Zweimal dieselbe Person: Wähle für A oder B eine andere.",
  },
  facts: {
    commonAncestors: "Gemeinsame Vorfahren",
    half: "Halbverwandt: nur ein gemeinsamer Vorfahr.",
    kind: {
      blood: "Blutsverwandt",
      "in-law": "Verschwägert",
      other: "Weitläufig verbunden",
      partner: "Partnerschaft",
      step: "Stiefverwandt",
    },
    nonBiological:
      "Der Weg führt über nicht leibliche Verhältnisse (Adoption, Pflege, Stief- oder Vormundschaft).",
    share: "Gemeinsame Abstammung",
  },
  figures: {
    degree: "{{degree}}. Grad",
    degreeLabel: "Verwandtschaftsgrad nach Zivilrecht",
    down: "abwärts bis zu {{name}}",
    generations_one: "{{count}} Generation",
    generations_other: "{{count}} Generationen",
    up: "aufwärts von {{name}} aus",
  },
  headline: "{{b}} ist {{term}} von {{a}}",
  notRelated: {
    description:
      "Über höchstens {{count}} Schritte gibt es keine Verbindung zwischen den beiden.",
    hint: "Fehlen Verknüpfungen zu Eltern, Kindern oder Partnern, bleibt eine Verwandtschaft womöglich unentdeckt.",
    title: "Keine Verwandtschaft gefunden",
  },
  path: {
    fold: "Kürzer zeigen",
    folded_one: "{{count}} weitere Generation",
    folded_other: "{{count}} weitere Generationen",
    label: "Weg von {{a}} zu {{b}}",
    partnerLink: "Partner von",
    step: {
      child: "Kind",
      daughter: "Tochter",
      father: "Vater",
      husband: "Ehemann",
      mother: "Mutter",
      parent: "Elternteil",
      partner: "Partner",
      son: "Sohn",
      wife: "Ehefrau",
    },
    title: "So sind sie verwandt",
  },
  choose: "Person wählen",
  personA: "Person A",
  personB: "Person B",
  relationships: {
    label: "Wähle, welche Verwandtschaft gezeigt wird",
    title_one: "Auf {{count}} Art verwandt",
    title_other: "Auf {{count}} Arten verwandt",
    via: "über {{name}}",
  },
  subtitle: "Wie sind zwei Personen miteinander verwandt?",
  swap: "Personen tauschen",
  title: "Verwandtschaft",
} as const;
