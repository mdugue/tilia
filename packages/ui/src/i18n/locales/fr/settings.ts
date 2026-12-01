export default {
  appearance: {
    dark: "Sombre",
    label: "Apparence",
    light: "Clair",
    system: "Automatique",
  },
  maps: {
    hint: "Urahn charge les images des cartes depuis OpenFreeMap. Si vous désactivez les cartes, aucune connexion n’est établie pour cela.",
    label: "Cartes",
    off: "Non",
    on: "Oui",
  },
  language: { label: "Langue" },
  project: {
    homePerson: "Personne principale",
    homePersonHint: "L’arbre et les ancêtres s’ouvrent sur elle.",
    name: "Nom du projet",
    section: "Projet",
  },
  section: "Affichage",
  storage: {
    folder:
      "Dans un dossier de votre appareil. Urahn y écrit directement la base de données et les médias.",
    section: "Emplacement et sauvegarde",
  },
  title: "Paramètres",
  welcome: {
    atStart: "Afficher la présentation à chaque démarrage",
    section: "Présentation",
    show: "Afficher maintenant",
  },
} as const;
