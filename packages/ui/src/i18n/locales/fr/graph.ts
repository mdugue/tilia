export default {
  canvas: {
    home: "Aller à la personne de départ",
    keyboardHint:
      "Tab entre dans l’arbre, les touches fléchées mènent à la personne ou à l’union la plus proche. Entrée fait d’une personne la personne de départ, Origine y ramène.",
    label: "Arbre généalogique de {{name}}",
  },
  card: {
    born: "Naissance",
    collapseChildren: "Masquer les enfants",
    collapseParents: "Masquer les parents",
    died: "Décès",
    editFamily: "Modifier la famille",
    married: "Mariage",
  },
  circle: {
    empty:
      "Les entrées ne nomment encore personne hors de la famille pour cette personne\u00A0: parrains, témoins et voisins apparaissent ici dès qu’ils sont saisis.",
    label: "Entourage de {{name}}",
    often: "{{relation}}, {{count}}×",
    size_one: "Entourage\u00A0: {{count}} personne",
    size_other: "Entourage\u00A0: {{count}} personnes",
    thread: "{{who}}\u00A0: {{relation}} de {{of}}",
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
    editAfterSave:
      "Vous pourrez modifier le profil une fois l'arbre enregistré.",
    editProfile: "Modifier le profil",
    title: "Détails",
  },
  slot: {
    child: "Enfant",
    childOf: "Ajouter un enfant à {{name}}",
    parent: "Parent",
    parentOf: "Ajouter un parent à {{name}}",
    partner: "Conjoint",
    partnerOf: "Ajouter un conjoint à {{name}}",
    sibling: "Frère ou sœur",
    siblingOf: "Ajouter un frère ou une sœur à {{name}}",
  },
  status: {
    computing: "Construction de l’arbre…",
    failed: "Impossible de construire l’arbre pour le moment",
    failedHint:
      "Le calcul en arrière-plan ne répond pas. Réessayez. Toutes les autres vues continuent de fonctionner.",
    retry: "Réessayer",
  },
  toolbar: {
    circle: "Entourage",
    options: "Affichage",
    partners: "Tous les conjoints",
    reset: "Réinitialiser l’affichage",
    siblings: "Frères et sœurs",
  },
} as const;
