export default {
  chart: {
    addParent: "Add parent",
    description: "Ancestors of {{name}} over {{count}} generations",
    fanTitle: "Fan chart: {{name}}",
    pedigreeTitle: "Pedigree: {{name}}",
    repeated: "{{count}}× among the ancestors",
  },
  detail: {
    empty:
      "Select a person in the chart. Use the arrow keys to move to parents, child and neighbouring slots.",
    makeRoot: "Make root person",
    occurrences: "Appears {{count}}× (Sosa no. {{numbers}})",
    open: "Open person",
    relation: "Relationship",
    root: "Root person",
    showInGraph: "Show in family tree",
    sosa: "Sosa no.",
    title: "Selected person",
  },
  empty: {
    add: "Add person",
    noPersons: "No people yet",
    noPersonsHint:
      "Add the first person to see their ancestors as a fan chart or pedigree.",
    noRoot: "No root person chosen",
    noRootHint: "Choose the person whose ancestors you want to see.",
    pick: "Root person",
  },
  export: {
    button: "SVG",
    done: "SVG saved",
    download: "Download",
    hint: "Saves the chart as a vector graphic – for browsers, Inkscape and print.",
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
      "Hatched slots show the same person in several places. Hover over or select one to highlight every occurrence.",
    none: "No pedigree collapse in these generations.",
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
  root: { change: "Change the person of the chart" },
  subtitle: "Ancestors of {{name}}",
  title: "Ancestors",
  zoom: {
    in: "Zoom in",
    out: "Zoom out",
    reset: "Reset zoom",
  },
} as const;
