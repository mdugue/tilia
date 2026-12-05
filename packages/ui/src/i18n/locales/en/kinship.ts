export default {
  actions: {
    showInTree: "Show in family tree",
  },
  empty: {
    noPersons: "No people yet",
    noPersonsHint:
      "Once there are people, you can look up here how they’re related.",
    pickHint:
      "Choose person A and person B. Urahn then shows how the two are related and the path that connects them.",
    sameHint: "That’s the same person twice. Choose someone else for A or B.",
  },
  facts: {
    commonAncestors: "Common ancestors",
    half: "Half relationship: only one common ancestor.",
    kind: {
      blood: "Blood relatives",
      "in-law": "Related by marriage",
      other: "Distantly connected",
      partner: "Partners",
      step: "Step relatives",
    },
    nonBiological:
      "The path includes non-biological relations (adoption, foster care, step-parents or guardianship).",
    share: "Shared ancestry",
  },
  figures: {
    degree: "Degree {{degree}}",
    degreeLabel: "Degree of kinship under civil law",
    down: "down to {{name}}",
    generations_one: "{{count}} generation",
    generations_other: "{{count}} generations",
    up: "up from {{name}}",
  },
  headline: "{{b}} is the {{term}} of {{a}}",
  notRelated: {
    description: "Nothing connects the two within {{count}} steps.",
    hint: "If links to parents, children or partners are missing, a relationship may go unnoticed.",
    title: "No relationship found",
  },
  path: {
    fold: "Show less",
    folded_one: "{{count}} more generation",
    folded_other: "{{count}} more generations",
    label: "Path from {{a}} to {{b}}",
    partnerLink: "partner of",
    step: {
      child: "Child",
      daughter: "Daughter",
      father: "Father",
      husband: "Husband",
      mother: "Mother",
      parent: "Parent",
      partner: "Partner",
      son: "Son",
      wife: "Wife",
    },
    title: "How they’re related",
  },
  choose: "Choose a person",
  personA: "Person A",
  personB: "Person B",
  relationships: {
    label: "Choose which relationship to show",
    title_one: "Related in {{count}} way",
    title_other: "Related in {{count}} ways",
    via: "through {{name}}",
  },
  subtitle: "How are two people related?",
  swap: "Swap people",
  title: "Kinship",
} as const;
