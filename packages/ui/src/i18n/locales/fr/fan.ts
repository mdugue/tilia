export default {
  chart: {
    addParent: "Ajouter un parent",
    description: "Ancêtres de {{name}} sur {{count}} générations",
    fanTitle: "Éventail\u00A0: {{name}}",
    pedigreeTitle: "Arbre ascendant\u00A0: {{name}}",
    repeated: "{{count}}× parmi les ancêtres",
  },
  detail: {
    empty:
      "Choisissez une personne dans le diagramme. Les touches fléchées mènent aux parents, à l’enfant et aux cases voisines.",
    makeRoot: "Prendre comme personne de départ",
    occurrences: "Apparaît {{count}}× (n°\u00A0Sosa {{numbers}})",
    open: "Ouvrir la personne",
    relation: "Parenté",
    root: "Personne de départ",
    showInGraph: "Afficher dans l’arbre",
    sosa: "N° Sosa",
    title: "Personne sélectionnée",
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
      "Les cases hachurées montrent une même personne à plusieurs endroits. Survolez une case ou sélectionnez-la pour mettre en évidence toutes ses occurrences.",
    possible: "possibles",
    title: "Implexe",
    total: "Implexe total\u00A0: {{percent}}\u00A0%",
  },
} as const;
