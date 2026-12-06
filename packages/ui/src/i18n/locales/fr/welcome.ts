export default {
  backup: {
    browser:
      "Sauvegardez régulièrement votre projet dans un fichier de projet (.urahn), de préférence à la fin de chaque séance. Ce fichier contient toutes les données et tous les médias, et peut être réimporté à tout moment.",
    desktop:
      "Pour faire une sauvegarde, copiez le dossier du projet ou enregistrez un fichier de projet (.urahn), par exemple sur un disque externe.",
    memory:
      "Sauvegardez votre projet dans un fichier de projet (.urahn) avant de fermer ou de recharger l’onglet. Sinon, il sera perdu.",
  },
  data: {
    browser:
      "Dans ce navigateur, sur cet appareil\u00A0: ni dans un cloud ni sur vos autres appareils. Si vous effacez les données de sites web du navigateur, vos projets sont effacés eux aussi.",
    desktop:
      "Sur votre ordinateur. Chaque projet est un dossier ordinaire qui contient la base de données et vos médias. Il se trouve dans Documents › Urahn, ou à l’endroit où vous le créez.",
    evictable:
      "Si l’espace vient à manquer, le navigateur peut aussi les supprimer de lui-même.",
    folderTip:
      "Avec un dossier de projet, vous travaillez directement dans un dossier de votre disque.",
    memory:
      "Ce navigateur n’accorde pas de stockage durable à Urahn pour l’instant, par exemple en navigation privée. Rien ne subsiste après la fermeture ou le rechargement de l’onglet.",
    persisted: "Le navigateur s’est engagé à ne pas les supprimer de lui-même.",
  },
  kept: {
    line: "Tout reste sur votre appareil, sans compte et sans cloud.",
    memory:
      "Ce navigateur ne conserve rien pour l’instant\u00A0: enregistrez une copie de sauvegarde avant de fermer l’onglet.",
    more: "Où exactement\u00A0?",
  },
  language: "Langue",
  lead: "Par quoi voulez-vous commencer\u00A0?",
  reopen: "Afficher la présentation",
  tasks: {
    demo: {
      description: "Neuf générations de la famille Lindner pour essayer.",
      title: "Voir une famille d’exemple",
    },
    import: {
      description:
        "Un fichier GEDCOM d’Ancestry, MyHeritage, Gramps ou d’un autre logiciel, ou un fichier de projet Urahn.",
      title: "Reprendre un arbre d’un autre logiciel",
    },
    own: {
      description: "Vous vous ajoutez, puis vos parents et vos grands-parents.",
      title: "Commencer avec ma famille",
    },
  },
  title: "Bienvenue dans Urahn",
  videos: {
    consent: "Un clic charge la vidéo depuis YouTube.",
    items: {
      addRelatives: "Ajouter des proches",
      backup: "Sauvegarder votre arbre",
      kinship: "Quel est notre lien de parenté\u00A0?",
      openGedcom: "Ouvrir un fichier GEDCOM",
      views: "Arbre, éventail ou ascendance",
    },
    language: "En anglais, sous-titré.",
    play: "Lire la vidéo\u00A0:",
    title: "Expliqué en une minute",
    watchOnYoutube: "Regarder sur YouTube",
  },
} as const;
