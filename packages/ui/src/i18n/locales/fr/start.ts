export default {
  beta: {
    label: "Bêta",
  },
  create: {
    action: "Nouveau projet",
    defaultName: "Ma famille",
    description: {
      account:
        "Un projet vide dans votre compte. Vous le retrouvez sur chaque appareil où vous vous connectez.",
      browser:
        "Un projet vide dans ce navigateur. Vous pouvez l’enregistrer comme fichier sur votre ordinateur quand vous le souhaitez.",
      desktop: "Un projet vide, sous forme de dossier dans Documents › Urahn.",
      memory:
        "Un projet vide. Il ne subsiste que jusqu’à la fermeture ou au rechargement de l’onglet.",
    },
    choosePlace: "Choisir l’emplacement…",
    inBrowserHint:
      "Le projet sera dans ce navigateur. Vous pourrez aussi l’enregistrer comme fichier plus tard.",
    inFile: "Enregistrer dans un fichier sur votre ordinateur",
    inFileHint:
      "À l’étape suivante, vous choisissez son emplacement. Urahn le tient ensuite à jour de lui-même.",
    nameLabel: "Nom du projet",
    title: "Nouveau projet",
  },
  delete: {
    accountDescription:
      "Le projet sera supprimé de votre compte avec toutes ses données, sur vos autres appareils aussi. Sans sauvegarde, il ne pourra pas être récupéré.",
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
    large: "Grande famille",
    actionLarge: "Charger la grande famille (3\u00A0000 personnes)",
    loading: "Création de la famille d’exemple…",
    title: "Voir une famille d’exemple",
  },
  folder: {
    create: "Nouveau dossier de projet…",
    open: "Ouvrir un dossier de projet…",
  },
  import: {
    action: "Ouvrir un fichier…",
    drop: "Déposez le fichier ici",
  },
  location: {
    account: "Dans votre compte",
    folder: "Dossier",
    folderNamed: "Dossier «\u00A0{{name}}\u00A0»",
    file: "{{name}}",
    opfs: "Dans ce navigateur",
  },
  projects: {
    current: "Ouvert",
    title: "Vos projets",
  },
  storage: {
    account:
      "Les nouveaux projets se trouvent dans votre compte. Pour l’instant, les photos et les documents restent sur l’appareil où vous les ajoutez.",
    browser:
      "Vos projets se trouvent dans ce navigateur. Enregistrez-les comme fichiers pour qu’ils soient aussi en sécurité sur votre ordinateur.",
    desktop:
      "Vos projets sont des dossiers de cet ordinateur. Les nouveaux sont créés dans Documents › Urahn.",
    memory:
      "Ce navigateur ne conserve rien durablement pour l’instant. Enregistrez votre projet comme fichier avant de fermer l’onglet.",
    more: "En savoir plus",
  },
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
