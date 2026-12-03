export default {
  backup: {
    action: "Enregistrer une sauvegarde",
    description:
      "Un fichier avec toutes les données, les médias et l’historique des modifications. Il vous permet de restaurer le projet à tout moment, y compris sur un autre appareil.",
    done: "Sauvegarde enregistrée",
    last: "Dernière sauvegarde",
    never: "Aucune pour l’instant",
    remindAction: "Sauvegarder",
    remind_one: "{{count}} modification n’est pas encore sauvegardée.",
    remind_other: "{{count}} modifications ne sont pas encore sauvegardées.",
    since: "Depuis",
    title: "Sauvegarde",
  },
  changes_one: "{{count}} modification",
  changes_other: "{{count}} modifications",
  desktopApp: {
    hint: "Durablement sur l’ordinateur",
    label: "Urahn pour Mac et Windows",
  },
  export: {
    action: "Exporter",
    excludeLiving: "Exclure les personnes en vie et les personnes privées",
    legacy: "Enregistrer pour les logiciels plus anciens",
    legacyHint: "GEDCOM 5.5.1 au lieu de 7.0, sans fichiers de médias.",
    other: {
      description:
        "Au format GEDCOM, le format d’échange de la généalogie. L’historique des modifications reste dans Urahn.",
      title: "Pour un autre logiciel ou un site",
    },
    question: "À quoi le fichier doit-il servir\u00A0?",
    title: "Exporter",
    urahn: {
      description:
        "Dans un fichier de projet avec toutes les données, les médias et l’historique des modifications. Convient aussi aux proches qui utilisent Urahn.",
      title: "Pour Urahn sur un autre appareil",
    },
    withMedia: "Joindre les fichiers de médias",
    withMediaHint:
      "Le résultat est un GEDZIP (.gdz), que tous les logiciels ne lisent pas.",
  },
  report: {
    counts: {
      citations: "Citations",
      events: "Événements",
      families: "Familles",
      media: "Médias",
      notes: "Notes",
      persons: "Personnes",
      places: "Lieux",
      repositories: "Dépôts",
      sources: "Sources",
    },
    format: "GEDCOM {{version}} · {{encoding}}",
    preserved_one: "{{count}} balise inconnue reprise telle quelle",
    preserved_other: "{{count}} balises inconnues reprises telles quelles",
    title: "Importation terminée",
    warnings_one: "{{count}} remarque",
    warnings_other: "{{count}} remarques",
  },
  status: {
    local: "Dans ce navigateur uniquement",
    never: "Pas encore de sauvegarde",
    safe: "Sauvegarde {{when}}",
    unsaved_one: "{{count}} modification sans sauvegarde",
    unsaved_other: "{{count}} modifications sans sauvegarde",
    volatile: "Rien n’est conservé durablement",
  },
  where: {
    browser:
      "Se trouve dans ce navigateur, sur cet appareil. Si vous effacez les données du navigateur, le projet est effacé lui aussi.",
    desktop: "C’est un dossier de votre ordinateur.",
    evictable:
      "Si l’espace vient à manquer, le navigateur peut aussi le supprimer de lui-même.",
    folder: "Se trouve dans un dossier de votre ordinateur.",
    memory:
      "Ce navigateur n’accorde pour l’instant aucun stockage durable à Urahn. Le projet n’est conservé que jusqu’à la fermeture ou au rechargement de l’onglet.",
    persisted: "Le navigateur s’est engagé à ne pas le supprimer de lui-même.",
  },
} as const;
