export default {
  begin: { title: "Commencer" },
  create: {
    action: "Nouveau projet",
    defaultName: "Ma famille",
    description: {
      browser: "Un projet vide, enregistré dans ce navigateur.",
      desktop: "Un projet vide, sous forme de dossier dans Documents › Urahn.",
      memory:
        "Un projet vide. Il ne subsiste que jusqu’à la fermeture ou au rechargement de l’onglet.",
    },
    nameLabel: "Nom du projet",
    title: "Nouveau projet",
  },
  delete: {
    confirm: "Supprimer le projet",
    description:
      "«\u00A0{{name}}\u00A0» sera supprimé de cet appareil avec toutes ses données et tous ses médias. Cette action est irréversible.",
    forgetDescription:
      "«\u00A0{{name}}\u00A0» disparaît seulement de cette liste. Le dossier reste sur votre appareil.",
    title: "Supprimer le projet\u00A0?",
  },
  demo: {
    action: "Charger le projet de démonstration",
    actionLarge: "Charger la grande famille (3\u202F000 personnes)",
    description:
      "Neuf générations de la famille Lindner, avec plusieurs mariages, des parrains et marraines, de l’implexe et des citations.",
    loading: "Création du projet de démonstration…",
    title: "Voir la démonstration",
  },
  folder: {
    create: "Nouveau dossier de projet…",
    open: "Ouvrir un dossier de projet…",
  },
  import: {
    action: "Choisir un fichier…",
    description:
      "Un fichier de projet (.urahn) ou des données d’un autre logiciel au format GEDCOM (.ged) ou GEDZIP (.gdz). Vous pouvez aussi déposer le fichier ici.",
    drop: "Déposez le fichier ici",
    title: "Importer un fichier",
  },
  location: { folder: "Dossier", opfs: "Dans ce navigateur" },
  opening: "Ouverture du projet…",
  projects: {
    empty: "Pas encore de projets sur cet appareil.",
    emptyHint:
      "Commencez par un nouveau projet, un fichier ou la démonstration.",
    title: "Ouvrir un projet",
  },
  storage: {
    browser:
      "Vos projets se trouvent uniquement dans ce navigateur. Sauvegardez régulièrement un fichier de projet.",
    desktop:
      "Vos projets sont des dossiers de cet ordinateur\u00A0; les nouveaux sont créés dans Documents › Urahn.",
    memory:
      "Ce navigateur ne conserve rien durablement pour l’instant. Sauvegardez votre projet dans un fichier de projet avant de fermer l’onglet.",
    more: "En savoir plus",
  },
  tagline: "La généalogie qui reste chez vous.",
} as const;
