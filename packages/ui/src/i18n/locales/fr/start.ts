export default {
  beta: {
    label: "Bêta",
    note: "Urahn est encore en version bêta, des changements et des erreurs sont possibles.",
  },
  begin: {
    title: "Commencer",
  },
  create: {
    action: "Nouveau projet",
    browserOnly: "Créer uniquement dans le navigateur",
    chooseFile: "Choisir l’emplacement…",
    defaultName: "Ma famille",
    description: {
      browser: "Un projet vide, enregistré dans ce navigateur.",
      desktop: "Un projet vide, sous forme de dossier dans Documents › Urahn.",
      file: "Un projet vide, sous forme de fichier sur votre ordinateur.",
      memory:
        "Un projet vide. Il ne subsiste que jusqu’à la fermeture ou au rechargement de l’onglet.",
    },
    fileHint:
      "Vous choisissez son emplacement à l’étape suivante, puis Urahn tient le fichier à jour.",
    nameLabel: "Nom du projet",
    title: "Nouveau projet",
  },
  delete: {
    confirm: "Supprimer le projet",
    description:
      "Le projet sera supprimé de cet appareil avec toutes ses données et tous ses médias. Sans sauvegarde, il ne pourra pas être récupéré.",
    forgetDescription:
      "Le dossier du projet reste sur votre appareil. Vous pouvez le rouvrir à tout moment.",
    title: "Supprimer «\u00A0{{name}}\u00A0»\u00A0?",
    forgetConfirm: "Retirer",
    forgetTitle: "Retirer «\u00A0{{name}}\u00A0» de la liste\u00A0?",
  },
  demo: {
    action: "Charger la famille Lindner",
    actionLarge: "Charger la grande famille (3\u00A0000 personnes)",
    description:
      "Neuf générations de la famille Lindner, avec plusieurs mariages, des parrains et marraines, de l’implexe et des citations.",
    largeLead: "Plutôt un grand arbre\u00A0?",
    loading: "Création de la famille d’exemple…",
    title: "Voir une famille d’exemple",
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
  location: {
    folder: "Dossier",
    opfs: "Dans ce navigateur",
  },
  opening: "Ouverture du projet…",
  projects: {
    empty: "Pas encore de projets sur cet appareil.",
    emptyHint:
      "Commencez par un nouveau projet, un fichier ou la famille d’exemple.",
    title: "Ouvrir un projet",
  },
  storage: {
    browser:
      "Vos projets se trouvent uniquement dans ce navigateur. Sauvegardez-les régulièrement dans un fichier de projet.",
    desktop:
      "Vos projets sont des dossiers de cet ordinateur. Les nouveaux sont créés dans Documents › Urahn.",
    memory:
      "Ce navigateur ne conserve rien durablement pour l’instant. Sauvegardez votre projet dans un fichier de projet avant de fermer l’onglet.",
    more: "En savoir plus",
  },
  tagline: "La généalogie qui reste chez vous.",
  native: {
    createFolderTitle: "Créer un dossier de projet",
    kindGedcom: "Fichier GEDCOM",
    kindGedzip: "Archive GEDZIP",
    kindProject: "Fichier de projet Urahn",
    kindTree: "Données généalogiques",
    openFolderTitle: "Ouvrir un dossier de projet",
    updateAvailable: "Urahn {{version}} est disponible",
    updateAvailableText:
      "Vous utilisez la version {{current}}. Urahn télécharge la nouvelle version, puis redémarre. Vos projets restent là où ils sont.",
    updateFailed: "La nouvelle version n’a pas pu être installée",
    updateFailedText:
      "Vous pouvez aussi la télécharger sur urahn.app et l’installer par-dessus l’ancienne.",
    updateLater: "Plus tard",
    updateNone: "Urahn est à jour",
    updateNoneText: "Vous utilisez la version {{current}}.",
    updateNow: "Mettre à jour maintenant",
    updateOk: "OK",
    updateUnknown: "La recherche d’une nouvelle version a échoué",
    updateUnknownText:
      "Vérifiez votre connexion internet et réessayez plus tard.",
  },
} as const;
