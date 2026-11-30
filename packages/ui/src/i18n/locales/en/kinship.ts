export default {
  actions: {
    open: "Worksheet: {{name}}",
    showInGraph: "In tree: {{name}}",
  },
  empty: {
    noPersons: "No persons yet",
    noPersonsHint:
      "Once the tree contains persons, their relationship can be calculated here.",
    pick: "Choose two persons",
    pickHint:
      "Choose person A and person B to see their relationship and the exact path between them.",
    same: "Same person",
    sameHint: "Both fields hold the same person. Choose a second person.",
  },
  facts: {
    commonAncestors: "Common ancestors",
    degree: "Degree of kinship (civil law)",
    down: "Generations down",
    half: "Half relationship: only one common ancestor.",
    kind: {
      blood: "Blood relatives",
      "in-law": "Related by marriage",
      partner: "Partners",
      self: "Same person",
      step: "Step relatives",
    },
    nonBiological:
      "The path contains non-biological links (adoption, foster care, step or guardianship).",
    share: "Shared ancestry",
    title: "Key figures",
    type: "Type",
    up: "Generations up",
  },
  headline: "{{b}} is the {{term}} of {{a}}",
  notRelated: {
    description: "No connection was found within {{count}} generations.",
    hint: "Missing parent-child or partner links can hide an existing relationship.",
    title: "Not related",
  },
  path: {
    branch: "Line of {{name}}",
    parentLink: "child of",
    partner: "Partner",
    partnerLink: "partner of",
    title: "Relationship path",
  },
  personA: "Person A",
  personB: "Person B",
  relationships: {
    distance: "{{up}} ↑ / {{down}} ↓",
    label: "Choose the relationship to show",
    title_one: "{{count}} relationship",
    title_other: "{{count}} distinct relationships",
  },
  subtitle: "How are two persons related?",
  swap: "Swap persons",
  title: "Relationship calculator",
} as const;
