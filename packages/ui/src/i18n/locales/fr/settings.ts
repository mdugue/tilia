export default {
  appearance: {
    dark: "Sombre",
    label: "Apparence",
    light: "Clair",
    system: "Automatique",
  },
  maps: {
    hint: "Les cartes chargent leurs tuiles depuis OpenFreeMap. Si vous les désactivez, Urahn n’établit aucune connexion pour cela.",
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
