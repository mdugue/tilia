export default {
  complete: {
    title: "Compléter les lieux",
    ready_one: "{{count, number}} lieu peut être complété",
    ready_other: "{{count, number}} lieux peuvent être complétés",
    text: "Urahn ne remplit que ce qui est vide\u00A0: les coordonnées, le type et l’endroit où se trouve le lieu. La recherche se fait sur cet appareil.",
    action_one: "Compléter {{count, number}} lieu",
    action_other: "Compléter {{count, number}} lieux",
    done_one: "{{count, number}} lieu complété",
    done_other: "{{count, number}} lieux complétés",
    groups: {
      certain: "Trouvés sans ambiguïté",
      choice: "À vérifier",
      unknown: "Absents du répertoire des lieux",
    },
    unknownHint:
      "Sur la page d’un lieu, vous pouvez le rechercher ou saisir les données vous-même.",
    busy: "Recherche des lieux…",
    failed: {
      title: "Le répertoire des lieux n’est pas encore là",
      text: "La première fois, Urahn le télécharge sur Internet. Êtes-vous en ligne\u00A0?",
      retry: "Réessayer",
    },
    empty: "Il ne manque plus rien ici",
    choose: "Quel lieu est «\u00A0{{name}}\u00A0»\u00A0?",
    take: "Compléter «\u00A0{{name}}\u00A0»",
    credit: "Données de lieux de GeoNames",
  },
  list: {
    all: "Tous",
    count: "{{shown, number}} sur {{total, number}}",
    located: "Avec coordonnées",
    locatedNo: "Sans coordonnées, absent de la carte",
    locatedShort: "Carte",
    locatedYes: "A des coordonnées et apparaît sur la carte",
    unlocated: "Sans coordonnées",
  },
  picker: {
    create: "Créer le lieu «\u00A0{{name}}\u00A0»",
    within: "dans {{place}}",
  },
  problems: {
    position:
      "Ces coordonnées sont illisibles. Saisissez la latitude et la longitude, par exemple «\u00A051.016, 13.65\u00A0».",
    name: "Un lieu a besoin d’un nom.",
    emptyName:
      "L’un des autres noms est vide. Saisissez le nom ou retirez la ligne.",
  },
  count_one: "{{count, number}} lieu",
  count_other: "{{count, number}} lieux",
  delete: {
    title: "Supprimer «\u00A0{{name}}\u00A0»\u00A0?",
    children_one: "Le lieu subordonné remonte d’un niveau.",
    children_other: "Les {{count}} lieux subordonnés remontent d’un niveau.",
    events_one: "Un événement perd son lieu.",
    events_other: "{{count}} événements perdent leur lieu.",
  },
  empty: {
    description: "Ajoutez un premier lieu, par exemple un pays ou un village.",
    title: "Pas encore de lieux",
  },
  events: {
    note: "Vous modifiez les événements sur la page de la personne ou de la famille.",
    empty: "Aucun événement n’a encore eu lieu ici.",
    more_one: "Afficher {{count}} de plus",
    more_other: "Afficher {{count}} de plus",
    title: "Événements",
  },
  fields: {
    persons: "Personnes",
    place: "Lieu",
    years: "Période",
    govId: "Identifiant GOV",
    position: "Coordonnées",
    positionHint: "51.016, 13.65",
    name: "Nom",
    parent: "Situé dans",
    parentNone: "Niveau supérieur",
    type: "Type",
  },
  geocode: {
    credit: "Données d’OpenStreetMap",
    differs: "Le résultat indique autre chose\u00A0:",
    failed: "La recherche a échoué. Êtes-vous en ligne\u00A0?",
    moved:
      "Les lieux sont désormais recherchés sur {{host}}. Cliquez de nouveau si le nom du lieu peut y être envoyé.",
    none: "Aucun lieu trouvé sous ce nom.",
    off: "La recherche de lieux n’est pas disponible pour le moment. Réessayez plus tard.",
    results: "Résultats",
    search: "Rechercher les données du lieu",
    take: "Reprendre",
    takeNamed: "Reprendre pour {{field}}",
  },
  map: {
    all: "Carte des lieux",
    regions: "Zone de la carte",
    approximate:
      "Position approximative\u00A0: ce lieu n’a pas de coordonnées propres. La carte montre le lieu qui le contient.",
    label: "Carte\u00A0: {{name}}",
    move: "Le lieu se trouve ailleurs\u00A0? Faites glisser le point au bon endroit.",
    put: "Cliquez sur la carte pour y placer le lieu.",
  },
  matches_one: "{{count}} résultat",
  matches_other: "{{count}} résultats",
  mode: {
    label: "Présentation",
    list: "Liste",
    tree: "Arborescence",
  },
  names: {
    languageShort: "Langue",
    add: "Ajouter un nom",
    description:
      "Noms historiques ou dans d’autres langues, éventuellement avec la période où ils étaient en usage.",
    language: "Langue (p.\u00A0ex. la, pl)",
    name: "Nom",
    period: "Période (p.\u00A0ex. de 1350 à 1650)",
    removeNamed: "Retirer «\u00A0{{name}}\u00A0»",
    title: "Autres noms",
  },
  new: {
    action: "Nouveau lieu",
    around: "Sera aussi créé\u00A0: {{places}}",
    description:
      "«\u00A0Rechercher les données du lieu\u00A0» remplit le type, la situation et les autres noms. Vous pouvez aussi les ajouter plus tard.",
    title: "Nouveau lieu",
  },
  noMatch: {
    description: "Aucun lieu ni nom historique ne correspond à la recherche.",
    title: "Aucun lieu trouvé",
  },
  research: {
    gov: "Chercher dans le GOV",
    govEntry: "Ouvrir dans le GOV",
    matricula: "Registres paroissiaux sur Matricula",
    osm: "Ouvrir dans OpenStreetMap",
    title: "Chercher ailleurs",
  },
  search: "Rechercher des lieux",
  sections: {
    details: "Informations sur le lieu",
  },
  title: "Lieux",
  tree: {
    label: "Tous les lieux",
  },
  moves: {
    from: "Venus de",
    label: "D’où l’on est venu à {{place}} et où l’on est parti",
    title: "D’où et vers où",
    to: "Partis pour",
  },
  page: {
    withinNote:
      "Ce qui se trouve dans ce lieu se définit sur la page de chacun de ces lieux.",
    within: "Lieux qu’il contient",
  },
} as const;
