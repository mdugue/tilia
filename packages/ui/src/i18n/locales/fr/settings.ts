export default {
  plus: {
    section: "Urahn Plus",
    text: "Urahn reste gratuit. Plus tard viendra sans doute Urahn Plus, pour ce qui fait de votre arbre quelque chose de plus grand, comme une affiche pour le mur. Tant qu’Urahn est en bêta, vous pouvez tout utiliser gratuitement, y compris ce qui porte la mention « Plus ».",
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
    feedback: "Tout ce que vous remarquez nous aide. Écrivez à",
    section: "Bêta",
    text: "Urahn est encore en bêta. Les bases sont là, mais certaines choses vont changer et des erreurs sont possibles. Vos données restent malgré tout sur votre appareil\u00A0; enregistrez quand même votre projet comme fichier de temps en temps.",
  },
  about: {
    credits:
      "Les portraits historiques des familles d’exemple sont des œuvres du domaine public ou publiées sous CC0, issues du Rijksmuseum d’Amsterdam, du Metropolitan Museum of Art et de la State Library of New South Wales. Ils ne représentent pas les personnes inventées auxquelles ils sont associés. Toutes les autres images d’exemple sont des illustrations.",
    follow: "Actualités, guides et vidéos",
    licenses: "Licences des logiciels utilisés",
    licensesFailed: "Les textes des licences n’ont pas pu être chargés.",
    maps: "Données cartographiques : © les contributeurs d’OpenStreetMap. Fonds de carte : OpenFreeMap. Recherche de lieux : Nominatim.",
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
    versionWeb:
      "L’application web est toujours à jour et se met à jour d’elle-même. Les caractères après le numéro indiquent la version précise. Si vous nous écrivez au sujet d’un problème, copiez simplement la version dans votre message.",
  },
  appearance: {
    dark: "Sombre",
    label: "Apparence",
    light: "Clair",
    system: "Automatique",
  },
  errorReports: {
    hint: "En cas de problème, Urahn envoie un rapport d’erreur anonyme afin que le défaut puisse être corrigé. Il indique l’endroit du programme, la version d’Urahn, le navigateur et le système d’exploitation, mais rien de votre arbre généalogique.",
    label: "Rapports d’erreur",
  },
  maps: {
    hint: "Urahn charge les images des cartes depuis OpenFreeMap. Si vous désactivez les cartes, aucune connexion n’est établie pour cela.",
    label: "Cartes",
  },
  nameScript: {
    "as-entered": "Tels que saisis",
    hint: "Si un nom est saisi, par exemple, en caractères chinois et aussi en pinyin, les arbres, listes et diagrammes peuvent afficher la forme latine. La page de la personne affiche toujours les deux.",
    label: "Noms dans d’autres écritures",
    latin: "En écriture latine",
  },
  keys: {
    label: "Raccourcis à une seule touche",
    hint: "Des touches comme E ou N agissent à elles seules. Avec la commande vocale ou une main peu sûre, mieux vaut les désactiver ; les raccourcis avec {{key}} restent actifs.",
    overview: "Tous les raccourcis clavier",
  },
  language: { label: "Langue" },
  project: {
    homePerson: "Personne principale",
    homePersonHint:
      "L’arbre et les ancêtres s’ouvrent sur cette personne, et la parenté se calcule à partir d’elle. Elle ne change rien aux données.",
    name: "Nom du projet",
    section: "Projet",
  },
  scroll: {
    auto: "Automatique",
    hint: "En automatique, la molette de la souris zoome et deux doigts sur le trackpad déplacent la vue. Si Urahn prend votre souris pour un trackpad, une Magic Mouse par exemple, choisissez «\u00A0Zoomer\u00A0». Faire défiler en maintenant {{key}} ou pincer zoome toujours.",
    label: "Défilement dans les arbres",
    pan: "Déplacer",
    zoom: "Zoomer",
  },
  section: "Affichage",
  storage: { section: "Emplacement et sauvegarde" },
  title: "Paramètres",
  preview: {
    features: {
      zusammenfuehren: {
        label: "Fusionner des arbres",
        hint: "Fusionnez un fichier GEDCOM avec l’arbre ouvert au lieu d’en faire un nouveau projet.",
      },
    },
    hint: "Essayez ce sur quoi nous travaillons encore. Cela peut changer ou disparaître à nouveau. Ce que vous activez ne vaut que sur cet appareil.",
    section: "Fonctions en avant-première",
  },
  switch: {
    off: "Non",
    on: "Oui",
  },
  welcome: {
    hint: "Les trois façons de commencer, de courtes vidéos et l’endroit où vos données sont conservées.",
    section: "Accueil",
    show: "Afficher maintenant",
  },
} as const;
