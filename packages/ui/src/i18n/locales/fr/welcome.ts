export default {
  backup: {
    account:
      "Enregistrez votre projet comme fichier de temps en temps\u00A0: vous en aurez une copie même sans votre compte.",
    browser:
      "Enregistrez votre projet comme fichier sur votre ordinateur. Dans Chrome et Edge, Urahn tient ensuite ce fichier à jour de lui-même\u00A0; dans les autres navigateurs, enregistrez-le à nouveau à la fin de chaque séance.",
    desktop:
      "Pour faire une sauvegarde, copiez le dossier du projet ou enregistrez le projet comme fichier, par exemple sur un disque externe.",
    memory:
      "Enregistrez votre projet comme fichier avant de fermer ou de recharger l’onglet. Sinon, il sera perdu.",
  },
  data: {
    account:
      "Les nouveaux projets se trouvent dans votre compte. Pour l’instant, les photos et les documents restent sur l’appareil où vous les ajoutez.",
    browser:
      "Dans ce navigateur, sur cet appareil\u00A0: ni dans un cloud ni sur vos autres appareils. Si vous effacez les données de sites web du navigateur, vos projets sont effacés eux aussi.",
    desktop:
      "Sur votre ordinateur. Chaque projet est un dossier ordinaire qui contient la base de données et vos médias. Il se trouve dans Documents › Urahn, ou à l’endroit où vous le créez.",
    evictable:
      "Si l’espace vient à manquer, le navigateur peut aussi les supprimer de lui-même.",
    fileTip:
      "Dans Chrome et Edge, un projet peut aussi se trouver dans un fichier sur votre ordinateur, qu’Urahn tient à jour de lui-même.",
    memory:
      "Ce navigateur n’accorde pas de stockage durable à Urahn pour l’instant, par exemple en navigation privée. Rien ne subsiste après la fermeture ou le rechargement de l’onglet.",
    persisted: "Le navigateur s’est engagé à ne pas les supprimer de lui-même.",
  },
  kept: {
    account: "Vos projets se trouvent dans votre compte.",
    line: "Tout reste sur votre appareil, sans compte et sans cloud.",
    memory:
      "Ce navigateur ne conserve rien pour l’instant\u00A0: enregistrez votre projet comme fichier avant de fermer l’onglet.",
    more: "Où exactement\u00A0?",
  },
  language: "Langue",
  lead: "Ici, votre arbre grandit, génération après génération. Par quoi souhaitez-vous commencer\u00A0?",
  tasks: {
    demo: {
      description: "Onze générations de la famille Lindner.",
    },
    import: {
      description:
        "Un fichier Urahn ou un fichier GEDCOM d’Ancestry, de MyHeritage ou d’un autre logiciel.",
      title: "Apporter votre arbre",
    },
    own: {
      description: "D’abord vous, puis vos parents et grands-parents.",
      title: "Commencer avec ma famille",
    },
  },
  title: "Ravi de vous accueillir",
  videos: {
    consent:
      "Les vidéos viennent de YouTube, mais seulement quand vous cliquez sur l’une d’elles.",
    items: {
      addRelatives: "Ajouter des proches",
      backup: "Sauvegarder votre arbre",
      kinship: "Quel est notre lien de parenté\u00A0?",
      openGedcom: "Ouvrir un fichier GEDCOM",
      views: "Arbre, éventail ou ascendance",
    },
    language: "En anglais, sous-titré.",
    play: "Lire la vidéo\u00A0:",
    title: "Vous préférez regarder d’abord\u00A0?",
    watchOnYoutube: "Regarder sur YouTube",
  },
} as const;
