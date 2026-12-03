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
    action: "Charger la démonstration",
    actionLarge: "Charger la grande famille (3\u00A0000 personnes)",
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
  location: {
    folder: "Dossier",
    opfs: "Dans ce navigateur",
  },
  opening: "Ouverture du projet…",
  projects: {
    empty: "Pas encore de projets sur cet appareil.",
    emptyHint:
      "Commencez par un nouveau projet, un fichier ou la démonstration.",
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
    cannotCreate:
      "Impossible de créer un dossier de projet à cet emplacement\u00A0: {{folder}}",
    createFolderTitle: "Créer un dossier de projet",
    kindGedcom: "Fichier GEDCOM",
    kindGedzip: "Archive GEDZIP",
    kindProject: "Fichier de projet Urahn",
    kindTree: "Données généalogiques",
    missing:
      "Le dossier du projet est introuvable. Il a peut-être été déplacé ou renommé\u00A0: {{folder}}",
    notProject:
      "«\u00A0{{folder}}\u00A0» n’est pas un projet Urahn. Un dossier de projet se termine par .urahn et contient le fichier tree.sqlite.",
    openFolderTitle: "Ouvrir un dossier de projet",
  },
} as const;
