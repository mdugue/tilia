export default {
  plus: {
    section: "Urahn Plus",
    text: "Urahn reste gratuit. Urahn Plus viendra sans doute plus tard, par exemple pour les grandes affiches. Tout est gratuit pendant la bêta.",
    free: {
      title: "Toujours gratuit",
      records:
        "Personnes, familles, lieux, sources et médias, autant que vous voulez",
      views: "Toutes les vues de votre arbre",
      files:
        "Ouvrir et partager des fichiers GEDCOM, enregistrer votre projet dans un fichier",
      posters:
        "Créer des affiches et des cartes, les enregistrer ou les imprimer jusqu’au A4",
    },
    paid: {
      title: "Sans doute dans Plus, par la suite",
      large:
        "Affiches à partir du A3, sur plusieurs feuilles ou pour un imprimeur",
      credit: "Affiches et cartes sans « urahn.app »",
      register: "Quadrillage et index des noms",
    },
    promise:
      "Ce que vous utilisez aujourd’hui sans la mention « Plus » reste gratuit, même si Urahn Plus arrive. Des nouveautés pourront en faire partie, mais rien de gratuit ne deviendra payant.",
  },
  beta: {
    feedback: "Dites-nous ce que vous remarquez :",
    section: "Bêta",
    text: "Urahn est encore en bêta. Certaines choses vont changer et des erreurs sont possibles. Enregistrez votre projet comme fichier de temps en temps.",
  },
  about: {
    credits:
      "Les portraits historiques des familles d’exemple sont des œuvres du domaine public ou publiées sous CC0, issues du Rijksmuseum d’Amsterdam, du Metropolitan Museum of Art et de la State Library of New South Wales. Ils ne représentent pas les personnes inventées auxquelles ils sont associés. Toutes les autres images d’exemple sont des illustrations.",
    follow: "Actualités, guides et vidéos",
    licenses: "Licences des logiciels utilisés",
    licensesFailed: "Les textes des licences n’ont pas pu être chargés.",
    maps: "Données cartographiques : © les contributeurs d’OpenStreetMap. Fonds de carte : OpenFreeMap. Recherche de lieux : Nominatim. Répertoire des lieux\u00A0: GeoNames, abrégé (CC BY 4.0).",
    support:
      "Urahn vous plaît\u00A0? Vous pouvez nous offrir un café sur Ko-fi.",
    supportLink: "Nous offrir un café",
    section: "À propos d’Urahn",
    website: "Site web",
    whatsNew: "Nouveautés",
    version: "Version",
    builtOn: "du {{day}}",
    copyVersion: "Copier la version",
    versionCopied: "Copiée",
  },
  appearance: {
    dark: "Sombre",
    label: "Apparence",
    light: "Clair",
    system: "Automatique",
  },
  errorReports: {
    hint: "Anonymes, en cas de problème. Ils ne contiennent rien de votre arbre généalogique.",
    label: "Rapports d’erreur",
  },
  maps: {
    hint: "Les images des cartes viennent d’OpenFreeMap.",
    label: "Cartes",
  },
  nameScript: {
    "as-entered": "Tels que saisis",
    hint: "Par exemple le pinyin au lieu des caractères chinois.",
    label: "Noms dans d’autres écritures",
    latin: "En écriture latine",
  },
  keys: {
    label: "Raccourcis à une seule touche",
    hint: "Par exemple E pour modifier. Les raccourcis avec {{key}} restent toujours actifs.",
    overview: "Tous les raccourcis clavier",
  },
  language: { label: "Langue" },
  project: {
    homePerson: "Personne principale",
    homePersonHint: "L’arbre et la parenté s’ouvrent sur cette personne.",
    name: "Nom du projet",
    section: "Projet",
  },
  tint: {
    hint: "S’applique à Arbre, Carte, Temps, Éventail et Ascendance.",
    label: "Couleurs dans les vues de la famille",
    sex: "Sexe",
    surname: "Nom",
  },
  scroll: {
    auto: "Automatique",
    hint: "Votre souris déplace l’image au lieu de zoomer ? Choisissez alors « Zoomer ».",
    label: "Défilement dans les arbres",
    pan: "Déplacer",
    zoom: "Zoomer",
  },
  section: "Affichage",
  storage: { section: "Emplacement et sauvegarde" },
  title: "Paramètres",
  preview: {
    features: {},
    hint: "Essayez ce sur quoi nous travaillons encore. Cela peut changer ou disparaître à nouveau. Ce que vous activez ne vaut que sur cet appareil.",
    section: "Fonctions en avant-première",
  },
  switch: {
    off: "Non",
    on: "Oui",
  },
  welcome: {
    section: "Accueil",
    show: "Afficher maintenant",
  },
} as const;
