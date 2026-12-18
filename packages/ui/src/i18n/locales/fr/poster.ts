export default {
  title: "Créer",
  empty: "Personne dans l’arbre pour l’instant",
  emptyHint:
    "Dès que l’arbre contient des personnes, vous pouvez concevoir ici des affiches et des cartes.",
  print: "Imprimer",
  moreWays: "Imprimer et autres formats",
  savePdf: "Enregistrer en PDF",
  smallest: "plus petit texte {{points}} pt",
  judged: "{{verdict}} · {{points}} pt",
  sheetSize: "{{width}} × {{height}} cm",
  shortNames: {
    label: "Seulement le prénom usuel et le nom",
    hint: "« Gottlieb Lindner » au lieu de « Johann Gottlieb Lindner », ainsi les noms sont plus grands. Sans prénom usuel, le premier prénom compte.",
  },
  aroundWhom: "Autour de",
  previewLabel: "Aperçu de l'affiche « {{title}} »",
  sections: {
    build: "Structure",
    who: "Qui y figure",
    about: "Guide",
    colours: "Couleurs",
    look: "Texte",
    paper: "Format du papier",
    print: "Impression",
  },
  highlight: "Mettre en valeur les ancêtres de",
  families: {
    label: "Enfants sous leurs deux parents",
    hint: "Un couple partage son anneau : le descendant à l'intérieur, son conjoint à l'extérieur, et leurs enfants en dessous.",
  },
  legendShown: "Afficher la légende des couleurs",
  credit: "« urahn.app » en petit dans le coin",
  generations: "Générations",
  generationCount_one: "{{count}} génération",
  generationCount_other: "{{count}} générations",
  natural_one:
    "{{count}} personne, environ {{width}} × {{height}} cm en taille réelle.",
  natural_other:
    "{{count}} personnes, environ {{width}} × {{height}} cm en taille réelle.",
  titleField: "Titre",
  theme: {
    label: "Fond",
    parchment: "Parchemin",
    white: "Blanc",
    sage: "Sauge",
    night: "Bleu nuit",
  },
  font: {
    label: "Police",
    classic: "Classique",
    modern: "Moderne",
    grotesque: "Grotesque",
    soft: "Douce",
    elegant: "Élégante",
  },
  subtitle_one: "{{count}} personne",
  subtitle_other: "{{count}} personnes",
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
  output: {
    label: "Sortie",
    sheet: "Une feuille en taille réelle",
    shop: "Pour un imprimeur, avec fond perdu",
    A4: "Répartir sur des feuilles A4",
    A3: "Répartir sur des feuilles A3",
  },
  readableInfo:
    "À cette taille ({{width}} × {{height}} cm), les noms se lisent bien. Répartissez l'affiche sur des feuilles A4 ou A3, ou demandez à un imprimeur une impression sur rouleau.",
  sheetInfo:
    "Un PDF au format {{paper}}, à imprimer chez vous ou dans une boutique de reprographie.",
  shopInfo:
    "Un PDF de {{width}} × {{height}} cm : {{bleed}} mm de plus sur chaque bord, où la couleur du papier continue. Ainsi, aucun liseré blanc ne reste après la coupe.",
  tilesInfo_one: "{{count}} feuille {{paper}}.",
  tilesInfo_other:
    "{{count}} feuilles {{paper}} ({{columns}} × {{rows}}), avec traits de coupe et 1 cm de collage. Une première page montre où va chaque feuille.",
  printHint:
    "Dans la boîte de dialogue d'impression, choisissez « Taille réelle » ou 100 %, sinon les dimensions seront fausses.",
  wall: {
    label: "Voir au mur",
    hint: "Encadré au-dessus d'un buffet de 1,60 m de large, pour voir la taille réelle de l'affiche. Seule l'affiche est enregistrée et imprimée.",
  },
  printHintShop:
    "En PDF vectoriel avec les polices intégrées : choisissez « Imprimer » dans le menu, puis « Enregistrer au format PDF » et les marges « Aucune ».",
  printHintTiles:
    "Le PDF contient chaque feuille avec ses traits de coupe, et en tête une page qui montre où va chacune. À l’impression, choisissez « Taille réelle » ou 100 %.",
  laying: "Un instant, l'affiche se met en place.",
  layingHint: "Pour une grande famille, cela prend une ou deux secondes.",
  previewHint:
    "Faites glisser pour déplacer l'affiche ; la molette ou deux doigts zooment.",
  kind: {
    label: "Type d'affiche",
    tree: "Arbre",
    fan: "Éventail",
    stems: "Souches",
    timeline: "Frise",
  },
  part: {
    label: "Qui figure sur l'affiche",
    ancestors: "Ancêtres",
    descendants: "Descendants",
    both: "Les deux",
    everyone: "Tous",
  },
  about: {
    tree: "Chaque personne dans une case, génération après génération. Avec « Les deux », les ancêtres sont en haut et les descendants en bas, reliés par la personne au centre.",
    fan: "Une personne au centre, ses ancêtres au-dessus, ses descendants en dessous. Chaque anneau est une génération.",
    stems:
      "Chaque souche forme son propre éventail : au centre son fondateur, vers l'extérieur les descendants. Les éventails sont serrés les uns contre les autres, si bien que toute la famille tient sur une feuille.",
    timeline:
      "Chaque vie est une barre de la naissance à la mort. Les enfants sont près de leurs parents, les couples côte à côte, et derrière défile l'époque qu'ils ont vécue. Quand une naissance ou un décès n'est qu'estimé, la barre s'estompe de ce côté ; qui peut être encore en vie va en couleur pleine jusqu'à aujourd'hui.",
  },
  colours: {
    tone: "Teinte",
    toneHint:
      "Les éventails et les souches pâlissent vers l’extérieur, comme des cimes vues d’en haut.",
    showAll: "Afficher les {{count}} groupes",
    palette: "Jeu de couleurs",
    palettes: {
      earth: "Tons terre",
      vivid: "Vives",
      cool: "Froides",
      warm: "Chaudes",
      mono: "Monochrome",
    },
    of: "Couleur de {{name}}",
    presets: "Suggestions",
    hex: "Valeur de la couleur",
    hint: "Cliquez sur un groupe pour lui donner sa propre couleur.",
    reset: "Rétablir les couleurs d'origine",
  },
  colouring: {
    label: "Couleurs selon",
    origin: "Lieu d'origine",
    stem: "Souche de naissance",
    lineage: "Lignée",
    surname: "Nom de famille",
    born: "Époque de naissance",
  },
  period: {
    label: "Périodes",
    auto: "Selon la famille",
    "100": "Siècles",
    "50": "Demi-siècles",
    "25": "Quarts de siècle",
    "10": "Décennies",
  },
  legend: {
    branch: "Descendants de {{name}}",
    century: "{{century}}e siècle",
    side: "Ancêtres de {{name}}",
    stem: "Souche {{name}}",
    unknown: "Non renseigné",
  },
  childOf: "Enfant de {{name}}",
  childrenApart_one: "{{count}} enfant dans son propre arbre",
  childrenApart_other: "{{count}} enfants dans leurs propres arbres",
  defaultTitle: {
    ancestors: "Les ancêtres de {{name}}",
    descendants: "Les descendants de {{name}}",
    both: "La famille de {{name}}",
    timeline: "{{name}} au fil du temps",
  },
  file: {
    ancestors: "Ancêtres de {{name}}",
    descendants: "Descendants de {{name}}",
    both: "Famille de {{name}}",
    card: "Carte",
    reach_one: "jusqu’au {{count}}er degré",
    reach_other: "jusqu’au {{count}}e degré",
    shop: "{{paper}} pour l’imprimeur",
    tiles_one: "{{paper}} sur {{count}} feuille {{sheet}}",
    tiles_other: "{{paper}} sur {{count}} feuilles {{sheet}}",
  },
  readability: {
    roomy: "spacieux",
    good: "bien lisible",
    partly: "{{percent}} % à 6 pt ou plus",
    tooSmall: "trop petit",
  },
  paperHint:
    "Le chiffre en pt est le plus petit nom de la feuille. Bien lisible signifie que presque tous les noms font au moins 6 pt. Presque toutes les imprimantes acceptent l'A4 et l'A3 ; pour les grands formats, il faut un imprimeur. Sur papier mat, les couleurs paraissent plus calmes.",
  alone: {
    ancestors:
      "Aucun ancêtre de cette personne n’a encore été saisi. Vous pouvez choisir quelqu’un d’autre dans le panneau latéral.",
    both: "Aucun parent de cette personne n’a encore été saisi. Vous pouvez choisir quelqu’un d’autre dans le panneau latéral.",
    descendants:
      "Aucun descendant de cette personne n’a encore été saisi. Vous pouvez choisir quelqu’un d’autre dans le panneau latéral.",
  },
  register: {
    about:
      "La liste de tous les noms de l’affiche, sur des pages à part à imprimer. Chaque nom est suivi de la case où il figure sur l’affiche.",
    grid: "Quadrillage sur l’affiche",
    howTo:
      "Les cases sont repérées sur le bord de l’affiche : des lettres en haut et en bas, des chiffres sur les côtés.",
    open: "Voir l’index des noms",
    section: "Index des noms",
    subtitle_one: "{{count}} nom, par nom de famille",
    subtitle_other: "{{count}} noms, par nom de famille",
    title: "Index des noms",
  },
  undated_one: "{{count}} personne manque, car aucune année ne la concerne.",
  undated_other:
    "{{count}} personnes manquent, car aucune année ne les concerne.",
  era: {
    thirtyYears: "Guerre de Trente Ans",
    sevenYears: "Guerre de Sept Ans",
    napoleon: "Guerres napoléoniennes",
    noSummer: "Année sans été",
    revolution: "Révolutions de 1848",
    worldWar1: "Première Guerre mondiale",
    worldWar2: "Seconde Guerre mondiale",
    wall: "Mur de Berlin",
  },
  export: {
    whole: "PDF d’un seul tenant",
    wholeHint: "L’affiche entière sur une page, comme l’imprimeur en a besoin",
    label: "Autres formats",
    svg: "SVG",
    png: "PNG",
    jpg: "JPEG",
    svgHint:
      "Graphique vectoriel à retravailler, par exemple dans Illustrator, Inkscape ou Affinity",
    pictureHint: "Image en taille réelle à {{dpi}} dpi",
    done: "Affiche exportée",
  },
  guide: {
    title: "Comment lire les souches",
    exampleLabel: "Exemple : la souche de {{name}}",
    founder:
      "Au centre se trouve {{name}}, la personne connue la plus ancienne de cette souche. Toute personne sans parents dans l'arbre fonde une souche et reçoit son propre éventail.",
    width:
      "Chaque anneau vers l'extérieur est une génération. Un champ est aussi large que le nombre de descendants qui en partent : {{name}} en a le plus.",
    rings:
      "Les petits-enfants sont dans le deuxième anneau, juste au-dessus de leurs parents. L'éventail omet le nom de la souche, déjà inscrit au centre.",
    married:
      "Pâle : {{name}} est entré dans la famille par mariage et se trouve à côté de son conjoint.",
    childrenFather:
      "Les enfants appartiennent à la souche du père, sans père à celle de la mère.",
    childrenMother:
      "Les enfants appartiennent à la souche de la mère, sans mère à celle du père.",
    strong: "En couleur vive : les ancêtres de {{name}}.",
    colour: {
      stem: "La couleur indique la souche dans laquelle chacun est né, en remontant la lignée choisie aussi loin que possible. Qui est entré par mariage porte la couleur de sa propre souche, on voit ainsi où deux souches se rejoignent.",
      origin:
        "La couleur indique d'où vient une souche : le lieu de naissance de la personne au centre. Les souches d'un même lieu sont proches.",
      lineage:
        "La couleur indique la lignée de chacun : la sienne ou celle d’un parent, par les fils comme par les filles. Ainsi chaque lignée garde sa couleur jusque dans les autres éventails.",
      surname:
        "La couleur indique le nom de famille. Qui est entré par mariage garde sa couleur, on voit ainsi quelles familles se sont unies.",
      born: "La couleur indique quand chacun est né, les anneaux deviennent ainsi une frise. La durée d’une période suit l’étendue de la famille et se change sous les couleurs.",
    },
  },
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
  dock: "Concevoir l’affiche",
  step: {
    label: "Étape",
    design: "Concevoir",
    print: "Exporter",
  },
  format: {
    label: "Que créer",
    poster: "Affiche",
    card: "Carte",
  },
  card: {
    christmas: "Joyeux Noël",
    greeting: "Bien chaleureusement",
    greetingField: "Message",
    lineField: "Ligne en dessous",
    credit: "« urahn.app » en petit au dos",
    fold: {
      section: "Carte",
      title: "Imprimer en carte pliée",
      front: "Recto",
      back: "Verso",
      marks: "Repères de pliage au bord",
      single:
        "Seul le recto est imprimé, sur une feuille A5, par exemple sur du papier cartonné.",
      across:
        "Une feuille A4 s’imprime en portrait. Pliée une fois au milieu, elle devient une carte A5 avec le pli en haut. L’intérieur reste libre pour vos mots.",
      upright:
        "Une feuille A4 s’imprime en paysage. Pliée une fois au milieu, elle devient une carte A5 avec le pli à gauche. L’intérieur reste libre pour vos mots.",
      paper:
        "Elle est plus belle sur un papier naturel mat (200 à 250 g/m²), imprimée à taille réelle (100 %).",
    },
    readability: {
      roomy: "Tous les noms se lisent bien ; le plus petit fait {{points}} pt.",
      good: "Tous les noms se lisent bien ; le plus petit fait {{points}} pt.",
      partly:
        "{{percent}} % des noms font 6 pt ou plus, le plus petit {{points}} pt. Avec moins de générations, ils deviennent plus grands.",
      tooSmall:
        "Seuls {{percent}} % des noms font 6 pt ou plus, le plus petit {{points}} pt. Avec moins de générations ou un autre type, la carte gagne en clarté.",
    },
    files: {
      picture: "Recto en image",
      pictureHint: "En PNG, à envoyer par message ou par e-mail.",
    },
  },
  pick: {
    hint: "Cliquez sur l’affiche pour la modifier sur place : sur un nom ou une souche pour sa couleur et la suite, sur la légende pour la couleur d’un groupe, sur le titre pour le réécrire.",
    previewHint:
      "Faites glisser pour déplacer l’affiche, utilisez la molette ou deux doigts pour zoomer. Cliquez sur un nom, la légende ou le titre pour le modifier.",
    setColour: "Couleur de la palette",
    defaultTitle: "Titre proposé",
    highlight: "Mettre en avant les ancêtres de {{name}}",
    descendants: "Mettre en valeur les descendants de {{name}}",
    around: "Affiche autour de {{name}}",
    asFan: "Afficher en éventail",
    colourOf: "Couleur du groupe « {{name}} »",
  },
  highlightLine: "Mettre une personne en valeur",
  highlightLineOf: "Ascendants et descendants de",
  highlightAncestors: "Mettre en valeur les ancêtres d’une personne",
  descent: {
    label: "Les souches suivent",
    father: "Lignée paternelle",
    mother: "Lignée maternelle",
    both: "Les deux",
    bothHint:
      "Aucun parent ne passe avant l’autre : chaque enfant se place entre ses parents et prend la couleur à mi-chemin entre les leurs.",
    timelineHint:
      "Toutes les personnes y figurent. Ce choix décide seulement sous quel parent se place un enfant et quelle souche il prolonge.",
  },
  arrangement: {
    label: "Disposition",
    fill: "Remplir la feuille",
    round: "Ronde",
    rows: "Rangées",
    islands: "Îles par couleur",
    time: "Frise chronologique",
    undated: "sans année",
    hint: {
      fill: "Les souches remplissent une feuille verticale.",
      round:
        "Les souches se serrent autour du centre, comme un tas de pierres rond.",
      rows: "Les souches sont rangées en lignes, les plus grandes en haut.",
      islands: "Chaque couleur forme une île, avec son nom au-dessus.",
      time: "Chaque souche se place à l’année de naissance de son fondateur, de gauche à droite.",
    },
  },
  ties: {
    label: "Montrer l’entourage",
    hint: "Des lignes pointillées relient parrains, témoins et autres liens qui unissent deux souches.",
  },
  bridges: {
    label: "Afficher les ponts",
    father:
      "Un trait fin mène d’une fille à l’éventail de son mari, où se trouvent ses enfants.",
    mother:
      "Un trait fin mène d’un fils à l’éventail de sa femme, où se trouvent ses enfants.",
  },
  treeForm: {
    label: "Disposition",
    classic: "Classique",
    staggered: "Décalée",
    sideways: "À l’horizontale",
    arc: "En arc",
    hint: {
      classic:
        "Chaque génération sur une ligne, les parents juste au-dessus de leurs enfants.",
      staggered:
        "Là où la place manque, un nom sur deux descend d’une demi-ligne. Les noms se rapprochent et l’arbre devient plus étroit.",
      sideways:
        "Les générations sont en colonnes côte à côte et se lisent comme une ligne de texte : ancêtres à gauche, descendants à droite. Idéal pour les feuilles larges.",
      arc: "Les générations sont disposées en demi-cercles autour de la personne, ancêtres en haut, descendants en bas.",
    },
  },
  boxStyle: {
    label: "Cases",
    filled: "Pleines",
    outlined: "Contour",
    text: "Texte seul",
    hint: {
      filled:
        "Chaque case dans la couleur de sa branche, plus claire vers l’extérieur.",
      outlined:
        "Des cases claires bordées de la couleur de leur branche. Moins d’encre, plus de légèreté.",
      text: "Les noms seuls, avec au-dessus un petit trait de la couleur de leur branche. Le plus sobre.",
    },
  },
  portraits: {
    label: "Afficher les portraits",
    hint: "Si une personne a une image principale, elle apparaît dans un cercle au-dessus de son nom.",
  },
  bands: {
    label: "Bandes de générations",
    hint: "Une génération sur deux repose sur une bande discrète : l’œil retrouve plus facilement les rangées.",
  },
  fanForm: {
    label: "Disposition",
    centred: "Centré",
    tight: "Resserré",
    side: "Pivoté",
    corner: "Depuis le coin",
    ancestorsOnly: "Pivoté et Depuis le coin sont proposés pour les ancêtres.",
    hint: {
      centred:
        "La personne est au milieu de la feuille, comme si le cercle était complet.",
      tight:
        "La feuille ne contient que ce qui est dessiné : l’éventail grandit, même quand un côté remonte plus loin.",
      side: "L’éventail pivote là où il devient le plus grand. Les lignées profondes ont plus de place, les parents gardent chacun la moitié et le titre se place du côté libre.",
      corner:
        "Un quart de cercle depuis le coin inférieur, le titre dans le coin libre en face.",
    },
  },
  sheet: {
    label: "Feuille",
    auto: "Au mieux",
    upright: "Portrait",
    across: "Paysage",
  },
  frame: "Fin cadre autour de la feuille",
  umfeld: {
    label: "Entourage en anneau",
    hint: "Parrains, témoins, amis et voisins de la personne au centre figurent sur un anneau autour de l’éventail, sans couleur, car ils ne sont pas de la famille.",
  },
  siblings: {
    label: "Frères et sœurs",
    none: "Aucun",
    full: "Germains",
    all: "Tous",
    hint: {
      none: "Personne de la génération de la personne ne se tient à côté d’elle.",
      full: "Les frères et sœurs qui ont les mêmes deux parents se tiennent à côté de la personne, les aînés à gauche, les cadets à droite.",
      all: "Aussi les demi-frères et demi-sœurs, plus loin, du côté du parent qu’ils partagent avec la personne, sur une ligne en tirets.",
    },
    otherParents: "Afficher leurs autres parents",
  },
  rows: {
    up1: "Parents",
    up2: "Grands-parents",
    up3: "Arrière-grands-parents",
    up4: "Arrière-arrière-grands-parents",
    upMore: "Génération {{generation}}",
    down1: "Enfants",
    down2: "Petits-enfants",
    down3: "Arrière-petits-enfants",
    down4: "Arrière-arrière-petits-enfants",
    downMore: "Génération {{generation}}",
  },
  include: {
    title: "Qui d’autre en fait partie",
    formerPartners: "Anciens partenaires sans enfants communs",
    inLawAncestors: "Ancêtres des personnes entrées par alliance",
    stepChildren: "Beaux-enfants et enfants placés",
    infants: "Enfants morts en bas âge",
    unnamed: "Personnes sans nom",
    livingDates: "Afficher les dates des vivants",
    hint: "Le nombre indique combien de personnes sont concernées. Sans dates, seuls les noms des vivants figurent, car une affiche est souvent visible de tous.",
  },
  reach: {
    label: "Étendue",
    all: "Tous les parents",
    d1: "1er degré : parents et enfants",
    d2: "2e degré : avec grands-parents, frères et sœurs, petits-enfants",
    d3: "3e degré : avec oncles, tantes, neveux, nièces",
    d4: "4e degré : avec cousins germains",
    d5: "5e degré : avec leurs enfants",
    d6: "6e degré : avec cousins issus de germains",
    left_one: "{{count}} parent plus éloigné est laissé de côté.",
    left_other: "{{count}} parents plus éloignés sont laissés de côté.",
    hint: "Les degrés comme les compte la loi : un pas par naissance entre les deux.",
  },
  cut: {
    branch: "Couper la branche ici",
    restore: "Réafficher la branche",
    notice_one: "{{count}} branche coupée",
    notice_other: "{{count}} branches coupées",
    clear: "Afficher toutes les branches",
    title: "Branches coupées",
    hint: "Touchez une personne sur l’affiche pour couper sa branche.",
  },
  mark: {
    notice: "Descendants de {{name}} mis en valeur",
    clear: "Retirer la mise en valeur",
  },
};
