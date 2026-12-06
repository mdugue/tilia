export default {
  title: "Affiche",
  empty: "Personne pour une affiche pour l'instant",
  emptyHint:
    "Dès que l'arbre contient des personnes, vous pouvez concevoir une affiche ici.",
  print: "Imprimer ou enregistrer en PDF",
  aroundWhom: "Autour de",
  previewLabel: "Aperçu de l'affiche « {{title}} »",
  sections: {
    what: "Ce que montre l'affiche",
    look: "Présentation",
    paper: "Format du papier",
    print: "Impression",
  },
  scope: {
    label: "Partie de l'arbre",
    ancestors: "Ancêtres",
    fan: "Ancêtres en éventail",
    descendants: "Descendants",
    all: "Toutes les personnes",
    lines: "Toutes les branches en éventail",
  },
  highlight: "Mettre en valeur les ancêtres de",
  linesHint:
    "Chaque branche est un éventail : au centre la personne qui l’a fondée, vers l’extérieur ses descendants. Quand le nom de la branche figure déjà au centre, l’éventail n’affiche que le prénom. En couleur soutenue : les ancêtres de {{name}}.",
  linesReadable: "Sur ce format, {{percent}} % des noms font au moins 6 pt.",
  laying: "Disposition des éventails…",
  layingHint:
    "Chaque branche reçoit un éventail, et tous sont rapprochés le plus possible. Pour une grande famille, cela prend une ou deux secondes.",
  generations: "Générations",
  generationCount_one: "{{count}} génération",
  generationCount_other: "{{count}} générations",
  natural_one:
    "{{count}} personne, environ {{width}} × {{height}} cm en taille réelle.",
  natural_other:
    "{{count}} personnes, environ {{width}} × {{height}} cm en taille réelle.",
  allLarge:
    "Avec toutes les personnes, l'affiche devient très grande. Sur les formats courants, les noms deviennent petits ; une partie de l'arbre ou une impression sur plusieurs feuilles aide.",
  titleField: "Titre",
  theme: {
    label: "Couleurs",
    parchment: "Parchemin",
    white: "Blanc",
    sage: "Sauge",
    night: "Bleu nuit",
  },
  font: {
    label: "Police",
    classic: "Classique",
    modern: "Moderne",
    typewriter: "Machine à écrire",
  },
  subtitle_one: "{{count}} personne",
  subtitle_other: "{{count}} personnes",
  defaultTitle: {
    ancestors: "Les ancêtres de {{name}}",
    fan: "Les ancêtres de {{name}}",
    descendants: "Les descendants de {{name}}",
  },
  paper: {
    A4: "A4",
    A3: "A3",
    A2: "A2",
    A1: "A1",
    A0: "A0",
    "2A0": "2A0",
    readable: "Taille lisible",
    "50x70": "50 × 70 cm",
    "70x100": "70 × 100 cm",
  },
  recommended: "Recommandé",
  readability: {
    roomy: "beaucoup de marge",
    good: "bien lisible ({{points}} pt)",
    small: "petit ({{points}} pt)",
    tooSmall: "trop petit ({{points}} pt)",
  },
  paperHint:
    "Bien lisible signifie des noms d'au moins 8 pt. Presque toutes les imprimantes acceptent l'A4 et l'A3 ; pour les grands formats, il faut un imprimeur.",
  output: {
    label: "Sortie",
    sheet: "Une feuille en taille réelle",
    A4: "Répartir sur des feuilles A4",
    A3: "Répartir sur des feuilles A3",
  },
  readableInfo:
    "À cette taille ({{width}} × {{height}} cm), les noms se lisent bien. Répartissez l'affiche sur des feuilles A4 ou A3, ou demandez à un imprimeur une impression sur rouleau.",
  sheetInfo: "Un PDF au format {{paper}}, tel qu'un imprimeur le demande.",
  tilesInfo_one: "{{count}} feuille {{paper}}.",
  tilesInfo_other:
    "{{count}} feuilles {{paper}} ({{columns}} × {{rows}}), avec traits de coupe et 1 cm de collage. Une première page montre où va chaque feuille.",
  printHint:
    "Dans la boîte de dialogue d'impression, choisissez « Taille réelle » ou 100 %, sinon les dimensions seront fausses.",
  tiles: {
    heading: "{{title}} : comment assembler l'affiche",
    step1:
      "Disposez les feuilles selon leur nom : les lettres de gauche à droite, les chiffres de haut en bas.",
    step2:
      "Sur chaque feuille sauf celles de gauche, coupez la marge gauche aux traits ; sur chaque feuille sous la rangée du haut, aussi la marge supérieure.",
    step3:
      "Posez chaque feuille {{overlap}} cm sur sa voisine jusqu'à ce que les traits pointillés soient sur le bord, puis collez-la.",
    label:
      "Feuille {{name}} · rangée {{row}} sur {{rows}}, colonne {{column}} sur {{columns}}",
  },
};
