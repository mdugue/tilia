export default {
  canvas: {
    home: "Aller à la personne de départ",
    keyboardHint:
      "Tab entre dans l’arbre, les touches fléchées mènent à la personne ou à l’union la plus proche. Entrée fait d’une personne la personne de départ, Origine y ramène.",
    label: "Arbre généalogique de {{name}}",
  },
  card: {
    add: "Ajouter",
    addChild: "Enfant",
    addParent: "Parent",
    addPartner: "Conjoint",
    born: "Naissance",
    children: "Enfants",
    collapseChildren: "Masquer les enfants",
    collapseParents: "Masquer les parents",
    died: "Décès",
    married: "Mariage",
    openFamily: "Afficher la famille",
    openPerson: "Afficher le profil",
    parents: "Parents",
    partners: "Conjoints",
  },
  edge: {
    relation: "Lien avec les parents\u00A0: {{relation}}",
    relationFor: "Lien avec {{name}}\u00A0: {{relation}}",
  },
  legend: {
    title: "Légende",
  },
  node: {
    collapseChildren: "Masquer les enfants\u00A0: {{name}}",
    collapseParents: "Masquer les parents\u00A0: {{name}}",
    expandChildren: "Afficher les enfants\u00A0: {{name}}",
    expandParents: "Afficher les parents\u00A0: {{name}}",
    focusSuffix: "personne de départ",
    showChildren_one: "Afficher {{count}} enfant",
    showChildren_other: "Afficher {{count}} enfants",
    showParents_one: "Afficher {{count}} parent",
    showParents_other: "Afficher {{count}} parents",
    unionLabel: "{{type}}\u00A0: {{partners}}",
    unionLabelYear: "{{type}} {{year}}\u00A0: {{partners}}",
    unknownPartner: "personne inconnue",
  },
  panel: {
    title: "Détails",
  },
  status: {
    computing: "Construction de l’arbre…",
    failed: "Impossible de construire l’arbre pour le moment",
    failedHint:
      "Le calcul en arrière-plan ne répond pas. Réessayez. Toutes les autres vues continuent de fonctionner.",
    retry: "Réessayer",
  },
  toolbar: {
    options: "Affichage",
    partners: "Tous les conjoints",
    reset: "Réinitialiser l’affichage",
    siblings: "Frères et sœurs",
  },
} as const;
