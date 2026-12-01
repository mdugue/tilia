export default {
  chart: {
    addParent: "Ajouter un parent",
    description: "Ancêtres de {{name}} sur {{count}} générations",
    fanTitle: "Éventail\u00A0: {{name}}",
    pedigreeTitle: "Arbre ascendant\u00A0: {{name}}",
    repeated: "{{count}}× parmi les ancêtres",
  },
  detail: {
    occurrences: "Apparaît {{count}}× (n°\u00A0Sosa {{numbers}})",
    sosa: "N° Sosa",
  },
  generations: {
    label: "Générations",
    option_one: "{{count}} génération",
    option_other: "{{count}} générations",
  },
  implex: {
    distinct: "distincts",
    generation: "Gén.",
    known: "connus",
    legend:
      "Les cases hachurées montrent une même personne à plusieurs endroits. Survolez une case pour mettre en évidence toutes ses occurrences.",
    possible: "possibles",
    title: "Implexe",
    total: "Implexe total\u00A0: {{percent}}\u00A0%",
  },
} as const;
