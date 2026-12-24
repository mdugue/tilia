export default {
  actions: {
    apply: "Appliquer",
    cancel: "Annuler",
    close: "Fermer",
    confirm: "Confirmer",
    create: "Créer",
    delete: "Supprimer",
    more: "Autres actions",
    edit: "Modifier",
    open: "Ouvrir",
    options: "Options",
    view: "Afficher",
    remove: "Retirer",
    save: "Enregistrer",
    undo: "Annuler",
    deleteAsk: "Supprimer…",
    newTab: "Ouvrir dans un nouvel onglet",
  },
  plus: {
    mark: "Plus",
    title:
      "Gratuit pendant la bêta, sans doute réservé à Urahn Plus par la suite",
  },
  busy: {
    importing: "Lecture de l’arbre…",
    opening: "Ouverture du projet…",
    preparing: "Préparation du fichier…",
  },
  canvas: {
    fit: "Ajuster à la fenêtre",
    fullView: "Afficher en plein écran",
    leaveFullView: "Quitter le plein écran",
    pictureHint: "Zoomez avec + et −, affichez la taille réelle avec 0",
    zoom: "Zoom",
    zoomIn: "Zoom avant",
    zoomLevel: "Zoom {{percent}}\u00A0%",
    zoomOut: "Zoom arrière",
  },
  count: {
    families_one: "{{count, number}} famille",
    families_other: "{{count, number}} familles",
    persons_one: "{{count, number}} personne",
    persons_other: "{{count, number}} personnes",
  },
  errors: {
    generic: "Une erreur s’est produite",
    notFound: "Cette fiche n’existe plus.",
  },
  feedback: {
    deleted: "Supprimé",
    saved: "Enregistré",
    undone: "Annulé",
  },
  map: {
    failed: "Impossible de charger la carte.",
    journey: {
      goOn: "Reprendre",
      pause: "Mettre en pause",
      summary_one: "{{count, number}} lieu",
      summary_other:
        "{{count, number}} lieux · {{km, number}} km à vol d’oiseau",
    },
    off: "Les cartes sont désactivées dans les paramètres.",
    offline: "La carte a besoin d’une connexion internet.",
    unplaced_one: "{{count}} événement se situe dans un lieu sans coordonnées.",
    unplaced_other:
      "{{count}} événements se situent dans des lieux sans coordonnées.",
  },
  outbound: {
    fields: {
      birthYear: "année de naissance",
      coordinates: "coordonnées",
      given: "prénom",
      govId: "identifiant GOV",
      place: "lieu de naissance",
      placeName: "nom du lieu",
      placeWithParents: "nom du lieu avec les lieux dont il fait partie",
      surname: "nom de famille",
    },
    opens: "Ouvre {{host}} avec : {{fields}}",
    sends: "Envoie à {{host}} : {{fields}}",
  },
  none: "–",
  optional: "facultatif",
  problems: {
    "cannot-create": {
      text: "Urahn n’a pas le droit d’écrire à cet emplacement\u00A0: {{folder}}",
      title: "Impossible de créer un projet ici",
    },
    crash: {
      text: "Ce qui était enregistré est toujours là. Rechargez Urahn pour continuer.",
      title: "Un problème est survenu ici",
    },
    details: "Détails",
    "folder-missing": {
      text: "Il a peut-être été déplacé ou renommé\u00A0: {{folder}}",
      title: "Le dossier du projet n’est plus là",
    },
    "library-denied": {
      text: "C’est là qu’Urahn crée les nouveaux projets. Autorisez l’accès dans les réglages de votre ordinateur, ou créez le projet sous forme de dossier à un autre emplacement.",
      title: "Urahn n’a pas accès à «\u00A0Documents\u00A0»",
    },
    "media-missing": {
      text: "Importez-le dans «\u00A0Médias\u00A0» ou déposez-le là\u00A0: Urahn le reconnaît à son nom de fichier.",
      title: "Le fichier original est absent du projet",
    },
    "newer-version": {
      text: "Ces données ont été enregistrées avec une version plus récente d’Urahn. Mettez Urahn à jour et elles s’ouvriront. D’ici là, rien n’est modifié.",
      title: "Une version plus récente d’Urahn est nécessaire",
    },
    "not-family-file": {
      text: "Urahn lit les fichiers de projet (.urahn) et les fichiers GEDCOM (.ged, .gdz).",
      title: "«\u00A0{{name}}\u00A0» n’est pas un fichier d’arbre généalogique",
    },
    "not-project": {
      text: "Un dossier de projet se termine par .urahn et contient le fichier tree.sqlite.",
      title: "«\u00A0{{folder}}\u00A0» n’est pas un projet Urahn",
    },
    "open-in-tab": {
      text: "Fermez-le là-bas, et vous pourrez le supprimer.",
      title: "Le projet est ouvert dans un autre onglet",
    },
    "own-file": {
      text: "Choisissez un autre nom de fichier pour conserver les deux projets.",
      title: "C’est le fichier de «\u00A0{{project}}\u00A0»",
    },
    "poster-changed": {
      text: "Elle a été modifiée ou fermée pendant la création du fichier. Enregistrez-la à nouveau.",
      title: "L’affiche n’a pas été enregistrée",
    },
    "project-not-here": {
      text: "Il a été supprimé, ou il se trouve dans un autre navigateur ou sur un autre appareil. C’est pourquoi un autre projet est affiché.",
      title: "Le projet de ce lien ne se trouve pas ici",
    },
    "project-unavailable": {
      text: "Urahn a ouvert un autre projet à la place. Vous pouvez réessayer depuis «\u00A0Tous les projets…\u00A0» dans le menu du projet.",
      title: "Impossible d’ouvrir «\u00A0{{name}}\u00A0»",
    },
    reload: "Recharger",
    stalled: {
      text: "Cela prend bien plus de temps que d’habitude. Rechargez Urahn : vos arbres généalogiques restent tels quels.",
      title: "Urahn ne démarre pas",
    },
    start: {
      text: "Rechargez Urahn. Si cela ne suffit pas, envoyez-nous les détails à hello@urahn.app.",
      title: "Urahn n’a pas pu démarrer",
    },
    "tab-closed": {
      text: "Un autre onglet avec Urahn vient d’être fermé. Vérifiez si votre modification est là, et sinon refaites-la.",
      title: "La modification n’a peut-être pas été enregistrée",
    },
    "changed-elsewhere": {
      text: "La dernière version est chargée. Jetez-y un œil, puis enregistrez de nouveau.",
      title: "Le projet a été modifié ailleurs entre-temps",
    },
    "server-unreachable": {
      text: "Vérifiez votre connexion internet, puis réessayez.",
      title: "Votre compte est injoignable pour le moment",
    },
    "signed-out": {
      text: "Rechargez la page et reconnectez-vous.",
      title: "Vous n’êtes plus connecté",
    },
    "tab-unresponsive": {
      text: "Rechargez ou fermez les autres onglets avec Urahn, puis rechargez celui-ci.",
      title: "Un autre onglet avec Urahn ne répond pas",
    },
    "storage-full": {
      text: "La modification n’a pas été enregistrée. Libérez de l’espace, puis réessayez.",
      title: "Il n’y a plus de place sur cet appareil",
    },
    "unreadable-file": {
      text: "Le fichier est endommagé ou incomplet. Vos projets n’ont pas changé.",
      title: "Impossible de lire «\u00A0{{name}}\u00A0»",
    },
  },
  personPicker: {
    asName: "Noter «\u00A0{{name}}\u00A0» comme simple nom",
    create: "Créer «\u00A0{{name}}\u00A0»",
    all: "Toutes les personnes",
    childOf: "Parents\u00A0:",
    choose: "Choisir une personne…",
    found_one: "{{count}} résultat",
    found_other: "{{count}} résultats",
    home: "Personne principale",
    keys: {
      close: "fermer",
      move: "naviguer",
      pick: "choisir",
    },
    more: "{{shown}} résultats sur {{total}}. Continuez à saisir pour affiner la recherche.",
    noMatch: "Personne ne correspond à «\u00A0{{query}}\u00A0».",
    nobody: "Le projet ne contient encore personne.",
    opened: "Consultées récemment",
    partnerOf: "⚭",
    picked: "Choisies récemment",
    placeholder: "Nom, prénom ou prénom usuel…",
    soundsAlike: "Graphie proche",
    suggested: "Suggestion",
  },
  sortable: {
    cancel: "{{name}} remis à sa place.",
    drop: "{{name}} déposé, position {{position}} sur {{total}}.",
    grab: "{{name}} saisi, position {{position}} sur {{total}}.",
    hint: "Espace pour saisir, flèches pour déplacer, Espace pour déposer, Échap pour annuler.",
    move: "{{name}}, position {{position}} sur {{total}}.",
  },
  unknown: "Inconnu",
  unnamed: "Sans nom",
  /** A person without a name. */
  unnamedPerson: "Sans nom",
} as const;
