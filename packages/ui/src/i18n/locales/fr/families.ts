export default {
  detail: {
    addChild: "Ajouter un enfant",
    addEvent: "Ajouter un événement",
    children: "Enfants",
    delete: {
      description:
        "Les événements de la famille seront supprimés avec elle. Les personnes sont conservées.",
      title: "Supprimer cette famille\u00A0?",
    },
    frame: {
      addEnd: "Ajouter la fin",
      addStart: "Ajouter le début",
      death: "Décès de {{name}}",
      end: "Fin",
      start: "Début",
      title: "Début et fin",
    },
    move: "Déplacer {{name}}",
    relationTo: "Lien entre {{child}} et {{parent}}",
    removeChild: {
      label: "Retirer {{name}} de la famille",
    },
    swapPartners: "Échanger les places",
    type: "Type d’union",
  },
  link: {
    description:
      "Cherchez la personne dans le projet ou créez-la à partir de son nom.",
    person: "Personne",
    placeholder: "Rechercher une personne…",
    merged:
      "{{first}} et {{second}} avaient déjà une famille commune. Tous les enfants y figurent maintenant.",
    refused: {
      "couple-exists": "Ces deux personnes ont déjà une famille commune.",
      "already-linked": "Ces deux personnes sont déjà liées.",
      "family-full": "Cette famille compte déjà deux conjoints.",
      self: "Une personne ne peut pas être liée à elle-même.",
    },
    submit: "Lier",
    title: {
      child: "Ajouter un enfant",
      parent: "Ajouter un parent",
      partner: "Ajouter un conjoint",
      sibling: "Ajouter un frère ou une sœur",
    },
  },
  new: {
    coupleExists:
      "{{first}} et {{second}} ont déjà une famille commune. La voici.",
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
  ties: {
    action: "Fusionner",
    description:
      "Les deux fiches de cette famille se contredisent au sujet de ces enfants. Votre choix est conservé.",
    inMerge: "Les fiches se contredisent au sujet de ces enfants",
    question: "{{child}}, enfant de {{parent}}",
    title: "Qu’est-ce qui est exact ?",
  },
  title: "Familles",
  unknownPartner: "personne inconnue",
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
      until: {
        civil: {
          annulment: "d’union civile, jusqu’à l’annulation",
          death: "d’union civile, jusqu’au décès ({{name}})",
          divorce: "d’union civile, jusqu’à la dissolution",
          separation: "d’union civile, jusqu’à la séparation",
        },
        married: {
          annulment: "de mariage, jusqu’à l’annulation",
          death: "de mariage, jusqu’au décès ({{name}})",
          divorce: "de mariage, jusqu’au divorce",
          separation: "de mariage, jusqu’à la séparation",
        },
        together: {
          annulment: "de vie commune, jusqu’à l’annulation",
          death: "de vie commune, jusqu’au décès ({{name}})",
          divorce: "de vie commune, jusqu’au divorce",
          separation: "de vie commune, jusqu’à la séparation",
        },
      },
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
    ways: {
      birth: "Naissance\u00A0: {{name}}",
      label: "Les parcours de {{names}}",
      play: "Voir les deux parcours",
      title: "Deux chemins qui se croisent",
    },
  },
} as const;
