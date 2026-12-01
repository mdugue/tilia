export default {
  actions: {
    open: "View {{name}}’s profile",
    showInGraph: "Show {{name}} in family tree",
  },
  empty: {
    noPersons: "No people yet",
    noPersonsHint:
      "Once there are people, you can look up here how they’re related.",
    pick: "Choose two people",
    pickHint:
      "Choose person A and person B, and Urahn shows how the two are related – with the exact path between them.",
    same: "Same person twice",
    sameHint: "Choose a different person for one of the two fields.",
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
      "The path includes non-biological relations (adoption, foster care, step-parents or guardianship).",
    share: "Shared ancestry",
    title: "In numbers",
    type: "Type",
    up: "Generations up",
  },
  headline: "{{b}} is the {{term}} of {{a}}",
  notRelated: {
    description:
      "There is no relationship between the two within {{count}} generations.",
    hint: "If links to parents, children or partners are missing, a relationship may go unnoticed.",
    title: "No relationship found",
  },
  path: {
    branch: "Line of {{name}}",
    parentLink: "child of",
    partner: "Partner",
    partnerLink: "partner of",
    title: "How they’re related",
  },
  personA: "Person A",
  personB: "Person B",
  relationships: {
    distance: "{{up}} ↑ / {{down}} ↓",
    label: "Choose which relationship to show",
    title_one: "Related in {{count}} way",
    title_other: "Related in {{count}} ways",
  },
  subtitle: "How are two people related?",
  swap: "Swap people",
  title: "Kinship",
} as const;
