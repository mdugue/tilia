export default {
  count_one: "{{count}} lieu",
  count_other: "{{count}} lieux",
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
    empty: "Aucun événement n’a encore eu lieu ici.",
    more_one: "Afficher {{count}} de plus",
    more_other: "Afficher {{count}} de plus",
    title: "Événements",
  },
  fields: {
    events: "Événements",
    govId: "Identifiant GOV",
    lat: "Latitude",
    latInvalid: "Un nombre de −90 à 90",
    lng: "Longitude",
    lngInvalid: "Un nombre de −180 à 180",
    name: "Nom",
    parent: "Situé dans",
    parentNone: "Niveau supérieur",
    type: "Type",
  },
  geocode: {
    failed: "La recherche a échoué. Êtes-vous en ligne\u00A0?",
    hint: "Interroge OpenStreetMap (Nominatim) sur le nom du lieu.",
    none: "Aucun lieu trouvé sous ce nom.",
    results: "Résultats",
    search: "Rechercher les coordonnées",
  },
  links: {
    gov: "Ouvrir dans le GOV",
    osm: "Ouvrir dans OpenStreetMap",
  },
  map: {
    approximate:
      "Position approximative\u00A0: ce lieu n’a pas de coordonnées propres, c’est le lieu qui le contient qui est affiché.",
    label: "Carte\u00A0: {{name}}",
    none: "Pas encore de coordonnées. Saisissez-les ci-dessous ou recherchez-les à partir du nom du lieu.",
  },
  matches_one: "{{count}} résultat",
  matches_other: "{{count}} résultats",
  mode: {
    label: "Présentation",
    list: "Liste",
    tree: "Arborescence",
  },
  names: {
    add: "Ajouter un nom",
    description:
      "Noms historiques ou en d’autres langues, avec, si vous le souhaitez, la période pendant laquelle ils ont eu cours.",
    edit: "Modifier le nom",
    editNamed: "Modifier «\u00A0{{name}}\u00A0»",
    empty: "Pas encore d’autres noms.",
    language: "Langue (p.\u00A0ex. la, pl)",
    name: "Nom",
    period: "Période (p.\u00A0ex. de 1350 à 1650)",
    removeNamed: "Retirer «\u00A0{{name}}\u00A0»",
    title: "Autres noms",
  },
  new: {
    action: "Nouveau lieu",
    description:
      "Vous pourrez ajouter ensuite les coordonnées, l’identifiant GOV et d’autres noms.",
    title: "Nouveau lieu",
  },
  noMatch: {
    description: "Aucun lieu ni nom historique ne correspond à la recherche.",
    title: "Aucun lieu trouvé",
  },
  search: "Rechercher des lieux",
  sections: {
    details: "Informations sur le lieu",
  },
  title: "Lieux",
  tree: {
    eventCount_one: "{{count}} événement (lieux contenus compris)",
    eventCount_other: "{{count}} événements (lieux contenus compris)",
    label: "Tous les lieux",
  },
  edit: {
    hint: "Les noms dans d’autres langues et d’autres époques se trouvent plus bas.",
  },
  page: {
    coordinates: "Coordonnées",
    within: "Lieux qu’il contient",
  },
} as const;
