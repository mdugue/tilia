export default {
  detail: {
    addChild: "Ajouter un enfant",
    addEvent: "Ajouter un événement",
    addPartner: "Ajouter",
    children: "Enfants",
    delete: {
      description:
        "Les événements de la famille seront supprimés avec elle. Les personnes sont conservées.",
      title: "Supprimer cette famille\u00A0?",
    },
    events: "Événements de la famille",
    moveDown: "Déplacer {{name}} vers le bas",
    moveUp: "Déplacer {{name}} vers le haut",
    noChildren: "Pas encore d’enfants.",
    noEvents:
      "Pas encore d’événements. Ajoutez par exemple le mariage ou la publication des bans.",
    partnerActions: "Actions pour {{name}}",
    partners: "Conjoints",
    relationTo: "Lien entre {{child}} et {{parent}}",
    removeChild: {
      description:
        "La personne est conservée. Seul son lien avec cette famille est retiré.",
      label: "Retirer {{name}} de la famille",
      title: "Retirer {{name}} de cette famille\u00A0?",
    },
    removePartner: {
      description:
        "La personne est conservée. Sa place dans cette famille se libère.",
      title: "Retirer {{name}} de cette famille\u00A0?",
    },
    replacePartner: "Remplacer par une autre personne",
    swapPartners: "Échanger les places",
    type: "Type d’union",
  },
  link: {
    description:
      "Cherchez la personne dans le projet ou créez-la à partir de son nom.",
    existingPerson: "Lier une personne existante…",
    newPerson: "Nouvelle personne…",
    person: "Personne",
    placeholder: "Rechercher une personne…",
    refused: {
      "already-linked": "Ces deux personnes sont déjà liées.",
      "family-full": "Cette famille compte déjà deux conjoints.",
      self: "Une personne ne peut pas être liée à elle-même.",
    },
    submit: "Lier",
    title: {
      child: "Ajouter un enfant",
      parent: "Ajouter un parent",
      partner: "Ajouter un conjoint",
    },
  },
  new: {
    action: "Nouvelle famille",
    description:
      "Choisissez les conjoints qui existent déjà. Les autres pourront être ajoutés ensuite, directement dans la famille.",
    partner1: "Première personne",
    partner2: "Deuxième personne",
    title: "Nouvelle famille",
  },
  register: {
    children: "Enfants",
    empty: "Pas encore de familles",
    emptyHint:
      "Les familles se créent d’elles-mêmes dès que vous liez des parents, des conjoints ou des enfants. Vous pouvez aussi en commencer une ici.",
    marriage: "Mariage",
    noMatch: "Aucune famille ne correspond à votre recherche.",
    partners: "Conjoints",
    place: "Lieu",
    search: "Rechercher des familles",
    type: "Type",
  },
  title: "Familles",
  unknownPartner: "personne inconnue",
  edit: {
    childrenHint:
      "L’ordre se règle avec les flèches. Chaque modification est enregistrée aussitôt.",
    partnersHint:
      "Retirer quelqu’un ici ne supprime pas la personne\u00A0: seule sa place dans cette famille se libère.",
  },
  page: {
    elsewhere: "Vous modifiez cela sur la page de la famille concernée.",
    figures: {
      ages: "Âges au mariage",
      and: "et",
      children_one: "{{count}} enfant",
      children_other: "{{count}} enfants",
      diedYoung_one: "un est mort en bas âge",
      diedYoung_other: "{{count}} sont morts en bas âge",
      inFamily: "dans cette famille",
      span: "entre le premier et le dernier enfant",
      untilDeath: "de mariage, jusqu’au décès ({{name}})",
      untilDivorce: "de mariage, jusqu’au divorce",
      years_one: "{{count}} an",
      years_other: "{{count}} ans",
    },
    generations: {
      openFamily: "Afficher la famille",
      title: "Parents",
      unknownParents: "Parents inconnus",
    },
    otherUnions: "Autres unions",
    showInTree: "Afficher dans l’arbre",
    story: {
      foreign:
        "Les entrées grisées appartiennent à une personne. Vous les modifiez sur sa page.",
      child_birth: "Naissance\u00A0: {{name}}",
      child_death: "Décès\u00A0: {{name}}",
      empty:
        "Pas encore d’événements. Ajoutez un mariage ou les naissances des enfants\u00A0: leurs années communes apparaîtront ici.",
      partner_death: "Décès\u00A0: {{name}}",
      title: "Leur vie commune",
      yearsIn_one: "après {{count}} an",
      yearsIn_other: "après {{count}} ans",
    },
  },
} as const;
