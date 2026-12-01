export default {
  citations: {
    count_one: "{{count}} citation",
    count_other: "{{count}} citations",
    empty: "Aucune citation n’est encore tirée de cette source.",
    new: "Nouvelle citation",
    noPage: "Sans page ni acte",
    quality: "Fiabilité",
    title: "Citations",
    unlinked: "N’atteste encore rien",
  },
  delete: {
    description_one:
      "{{count}} citation tirée de cette source sera supprimée avec elle. Vous pourrez annuler cette action.",
    description_other:
      "{{count}} citations tirées de cette source seront supprimées avec elle. Vous pourrez annuler cette action.",
    title: "Supprimer «\u00A0{{title}}\u00A0»\u00A0?",
  },
  empty: {
    description:
      "Ajoutez une première source, par exemple un registre paroissial ou une bible de famille. Vous en consignerez ensuite les actes un à un, sous forme de citations.",
    title: "Pas encore de sources",
  },
  fields: {
    abbreviation: "Titre abrégé",
    author: "Auteur",
    callNumber: "Cote",
    noRepository: "Aucun dépôt",
    note: "Note",
    publication: "Publication",
    repository: "Dépôt",
    text: "Texte ou description",
    title: "Titre",
    type: "Type",
  },
  list: {
    anyType: "Tous les types",
    search: "Rechercher des sources",
    withoutRepository: "Sans dépôt",
  },
  new: {
    action: "Nouvelle source",
    description:
      "Vous pourrez ajouter ensuite les autres informations et les citations.",
    title: "Nouvelle source",
  },
  noMatch: {
    description: "Modifiez la recherche ou le filtre.",
    title: "Aucune source trouvée",
  },
  repositories: {
    delete: {
      description_one:
        "{{count}} source est conservée, mais ne sera plus rattachée à aucun dépôt. Vous pourrez annuler cette action.",
      description_other:
        "{{count}} sources sont conservées, mais ne seront plus rattachées à aucun dépôt. Vous pourrez annuler cette action.",
      title: "Supprimer «\u00A0{{name}}\u00A0»\u00A0?",
    },
    description:
      "Là où les sources sont conservées\u00A0: archives, paroisse, bibliothèque ou collection privée.",
    edit: "Modifier le dépôt",
    fields: {
      address: "Adresse",
      email: "E-mail",
      name: "Nom",
      note: "Note",
      phone: "Téléphone",
      url: "Site web",
    },
    new: "Nouveau dépôt",
  },
  sections: {
    details: "Informations sur la source",
  },
  select: {
    description:
      "Choisissez une source pour modifier ses informations et ses citations.",
    title: "Aucune source sélectionnée",
  },
  subtitle: "{{sources}} sources · {{citations}} citations",
  title: "Sources",
} as const;
