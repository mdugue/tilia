export default {
  chart: {
    addParent: "Add parent",
    description: "Ancestors of {{name}} over {{count}} generations",
    fanTitle: "Fan chart: {{name}}",
    pedigreeTitle: "Pedigree: {{name}}",
    repeated: "{{count}}× among the ancestors",
  },
  detail: {
    occurrences: "Appears {{count}}× (Ahnentafel no. {{numbers}})",
    sosa: "Ahnentafel no.",
  },
  generations: {
    label: "Generations",
    option_one: "{{count}} generation",
    option_other: "{{count}} generations",
  },
  implex: {
    distinct: "distinct",
    generation: "Gen.",
    known: "known",
    legend:
      "Hatched slots show the same person in several places. Hover over one to highlight every occurrence.",
    possible: "possible",
    title: "Pedigree collapse",
    total: "Overall pedigree collapse: {{percent}}%",
  },
} as const;
