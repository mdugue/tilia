export default {
  detail: {
    addChild: "Ajouter un enfant",
    addEvent: "Événement",
    addPartner: "Ajouter",
    children: "Enfants",
    delete: {
      action: "Supprimer la famille",
      description:
        "La famille sera supprimée avec ses événements. Les personnes elles-mêmes sont conservées. Vous pourrez annuler cette action.",
      title: "Supprimer cette famille\u00A0?",
    },
    events: "Événements de la famille",
    label: "Famille",
    media: "Médias",
    moveDown: "Descendre {{name}}",
    moveUp: "Monter {{name}}",
    noChildren: "Pas encore d’enfants.",
    noEvents:
      "Pas encore d’événements\u00A0; par exemple un mariage ou une publication des bans.",
    notFound: "Cette famille n’existe plus",
    notes: "Notes",
    partnerActions: "Actions pour {{name}}",
    partners: "Conjoints",
    relationTo: "Lien entre {{child}} et {{parent}}",
    removeChild: {
      description: "Seul le lien est retiré\u00A0: la personne est conservée.",
      label: "Retirer {{name}} de la famille",
      title: "Retirer {{name}} de cette famille\u00A0?",
    },
    removePartner: {
      description:
        "La personne est conservée. Sa place dans cette famille se libère.",
      title: "Retirer {{name}} de cette famille\u00A0?",
    },
    replacePartner: "Remplacer par une autre personne",
    sources: "Citations",
    swapPartners: "Échanger les places",
    type: "Type d’union",
  },
  link: {
    description: "Choisissez une personne déjà présente dans le projet.",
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
      child: "Lier un enfant",
      parent: "Lier un parent",
      partner: "Lier un conjoint",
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
  unknownPartner: "inconnu",
} as const;
