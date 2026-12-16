export default {
  scan: {
    label: "Numérisations de la source",
    add: "Ajouter une numérisation",
    remove: "Retirer la numérisation",
    previous: "Numérisation précédente",
    next: "Numérisation suivante",
    position: "{{current}} sur {{total}}",
    closer: "Agrandir",
    fit: "Afficher en entier",
  },
  problems: {
    title: "Une source doit avoir un titre.",
  },
  citations: {
    add: "Ajouter une citation",
    proves: "Atteste",
    more: "Plus d’informations",
    unlink: "Dissocier {{name}}",
    count_one: "{{count}} citation",
    count_other: "{{count}} citations",
    empty: "Aucune citation n’est encore tirée de cette source.",
    noPage: "Sans page ni acte",
    title: "Citations",
    unlinked: "N’atteste encore rien",
    general: "en général",
    moreProves_one: "et {{count}} autre",
    moreProves_other: "et {{count}} autres",
  },
  prove: {
    start: "Sourcer les données d’une personne",
    pick: "De qui cette citation atteste-t-elle les données\u00A0?",
    panel: "Sourcer les données de {{name}}",
    close: "Fermer",
    scopeLabel: "Quelles personnes",
    scope: {
      person: "Cette personne seule",
      descendants: "Avec les descendants",
      ancestors: "Avec les ancêtres",
    },
    persons_one: "{{formatted}} personne",
    persons_other: "{{formatted}} personnes",
    partners: "conjoints compris",
    cited_one: "{{formatted}} donnée déjà sourcée",
    cited_other: "{{formatted}} données déjà sourcées",
    kind: {
      name: "Noms",
      parents: "Parents",
      union: "Unions",
    },
    action_one: "Sourcer {{formatted}} donnée",
    action_other: "Sourcer {{formatted}} données",
    nothing: "Tout est déjà sourcé ici avec cette citation.",
    empty: "Il n’y a encore aucune donnée à sourcer ici.",
  },
  delete: {
    description_one:
      "Une citation tirée de cette source sera supprimée avec elle.",
    description_other:
      "{{count}} citations tirées de cette source seront supprimées avec elle.",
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
    citations: "Citations",
    count_one: "{{count, number}} source",
    count_other: "{{count, number}} sources",
    all: "Toutes",
    cited: "Avec citations",
    search: "Rechercher des sources",
    uncited: "Sans citations",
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
        "Ce dépôt contient une source. Elle est conservée, mais ne sera plus rattachée à aucun dépôt.",
      description_other:
        "Ce dépôt contient {{count}} sources. Elles sont conservées, mais ne seront plus rattachées à aucun dépôt.",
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
    facts: "Informations",
    details: "Informations sur la source",
  },
  subtitle: "{{sources, number}} sources · {{citations, number}} citations",
  title: "Sources",
} as const;
