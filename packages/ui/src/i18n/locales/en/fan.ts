export default {
  chart: {
    addParent: "Add parent",
    description: "Ancestors of {{name}} over {{count}} generations",
    fanTitle: "Fan chart: {{name}}",
    pedigreeTitle: "Pedigree: {{name}}",
    repeated: "{{count}}× in the ancestor table",
  },
  detail: {
    empty:
      "Select a person in the chart. Arrow keys move to parents, child and neighbouring slots.",
    makeRoot: "Make root person",
    occurrences: "Appears {{count}}× (Sosa no. {{numbers}})",
    open: "Open worksheet",
    relation: "Relationship",
    root: "Root person",
    showInGraph: "Show in tree",
    sosa: "Sosa no.",
    title: "Selected person",
  },
  empty: {
    add: "Add person",
    noPersons: "No persons yet",
    noPersonsHint:
      "Add the first person to see their ancestors as a fan chart or pedigree.",
    noRoot: "No root person selected",
    noRootHint: "Choose the person whose ancestors should be shown.",
    pick: "Root person",
  },
  export: {
    button: "SVG",
    done: "SVG saved",
    download: "Download",
    hint: "Saves the chart as a standalone vector graphic for browsers, Inkscape and print.",
    printLight: "Light background for print",
    title: "Export as SVG",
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
      "Hatched slots: the same person in several places. Hover or focus one to mark all occurrences.",
    none: "No pedigree collapse in the generations shown.",
    possible: "possible",
    title: "Pedigree collapse",
    total: "Overall implex: {{percent}}%",
  },
  list: {
    birth: "Birth",
    death: "Death",
    name: "Name",
    number: "No.",
    relation: "Relationship",
  },
  mode: {
    fan: "Fan",
    label: "View",
    list: "List",
    pedigree: "Pedigree",
  },
  opening: {
    label: "Opening angle",
    option: "{{angle}}°",
  },
  subtitle: "Ancestors of {{name}}",
  title: "Ancestor chart",
  zoom: {
    in: "Zoom in",
    out: "Zoom out",
    reset: "Reset zoom",
  },
} as const;
