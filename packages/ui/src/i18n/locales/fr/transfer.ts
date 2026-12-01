export default {
  backup: {
    action: "Sauvegarder le fichier de projet",
    description:
      "Tout dans un seul fichier\u00A0: l’ensemble des données, tous les médias et l’historique des modifications. Il vous permet de restaurer entièrement le projet dans Urahn, y compris sur un autre appareil.",
    done: "Sauvegardé",
    last: "Dernière sauvegarde\u00A0: {{when}}",
    never: "Jamais sauvegardé depuis cet appareil",
    title: "Sauvegarder",
  },
  export: {
    description:
      "GEDCOM est le format d’échange de la généalogie. Pour votre propre sauvegarde, utilisez le fichier de projet.",
    excludeLiving: "Exclure les personnes en vie et les personnes privées",
    gedcom551: {
      description:
        "Pour les logiciels plus anciens qui ne lisent pas la version 7.0. Sans fichiers de médias.",
      title: "GEDCOM 5.5.1 (.ged)",
    },
    gedcom7: {
      description:
        "La norme actuelle. Les données seules, sans fichiers de médias.",
      title: "GEDCOM 7.0 (.ged)",
    },
    gedzip: {
      description: "Données et fichiers de médias réunis dans un seul fichier.",
      title: "GEDZIP (.gdz)",
    },
    title: "Exporter pour d’autres logiciels",
  },
  import: {
    action: "Choisir un fichier…",
    description:
      "Un fichier de projet (.urahn), un fichier GEDCOM (.ged) ou un GEDZIP (.gdz) donne un nouveau projet. Le projet ouvert reste inchangé.",
    title: "Importer",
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
  title: "Sauvegarder, exporter, importer",
} as const;
