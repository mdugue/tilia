export default {
  actions: {
    load: "Charger",
    saveCopy: "Enregistrer une copie",
  },
  count_one: "{{count}} média",
  count_other: "{{count}} médias",
  delete: {
    description_one: "Le média est lié à une fiche et en sera retiré.",
    description_other: "Le média est lié à {{count}} fiches et en sera retiré.",
    pruned_one: "{{count}} fichier inutilisé supprimé",
    pruned_other: "{{count}} fichiers inutilisés supprimés",
    title: "Supprimer «\u00A0{{title}}\u00A0»\u00A0?",
  },
  empty: {
    description:
      "Ajoutez des photos, des numérisations, des vidéos, des enregistrements sonores et des documents. Cliquez sur «\u00A0Importer\u00A0» ou déposez les fichiers ici.",
    title: "Pas encore de médias",
  },
  facts: {
    dimensions: "Dimensions",
    imported: "Importé le",
    originalName: "Nom du fichier",
    originalPath: "Chemin d’origine",
    sha256: "SHA-256",
    size: "Taille",
    type: "Type de fichier",
  },
  fields: {
    date: "Date de prise de vue",
    description: "Description",
    title: "Titre",
    transcription: "Transcription",
    transcriptionStatus: "État de la transcription",
  },
  filter: {
    file: "Fichier dans le projet",
    kind: {
      all: "Tous",
      audio: "Audio",
      documents: "Documents",
      images: "Images",
      label: "Type",
      videos: "Vidéos",
    },
    link: {
      all: "Tous les médias",
      label: "Lien",
      linked: "Liés",
      missing: "Sans fichier",
      unlinked: "Non liés",
    },
  },
  gallery: {
    count: "{{shown}} sur {{total}}",
    label: "Médias",
    search: "Rechercher des médias",
  },
  import: {
    action: "Importer",
    busy: "Importation…",
    dropHint: "Déposez les fichiers ici pour les importer",
    duplicates_one: "{{count}} fichier était déjà présent",
    duplicates_other: "{{count}} fichiers étaient déjà présents",
    failed_one: "{{count}} fichier illisible",
    failed_other: "{{count}} fichiers illisibles",
    imported_one: "{{count}} fichier importé",
    imported_other: "{{count}} fichiers importés",
    supplied_one: "{{count}} fichier manquant ajouté",
    supplied_other: "{{count}} fichiers manquants ajoutés",
    unsupported: {
      description:
        "Ce type de fichier n’est pas pris en charge ({{types}})\u00A0: {{names}}. Urahn importe des images, des vidéos, de l’audio et des documents, par exemple JPG, PNG, MOV, MP4, MP3 et PDF. Les fichiers ZIP doivent d’abord être décompressés.",
      pickAgain:
        "Rien n’a été importé de cette sélection. Sélectionnez de nouveau les autres fichiers.",
      title_one: "{{count}} fichier non importé",
      title_other: "{{count}} fichiers non importés",
    },
  },
  kind: {
    audio: "Audio",
    file: "Fichier",
    image: "Image",
    pdf: "PDF",
    text: "Texte",
    video: "Vidéo",
  },
  links: {
    unlinkNamed: "Retirer le lien avec {{name}}",
    person: "Lier à une personne",
    title: "Lié à",
  },
  missing: {
    badge: "Fichier manquant",
    banner_one:
      "Le fichier d’un média manque. Importez-le ou déposez-le ici : Urahn le reconnaît à son nom de fichier.",
    banner_other:
      "Les fichiers de {{count}} médias manquent. Importez-les ou déposez-les ici : Urahn les reconnaît à leur nom de fichier.",
    preview:
      "Le fichier « {{name}} » n’accompagnait pas l’importation. Ajoutez-le dans Médias : Urahn le reconnaît à son nom de fichier.",
    show: "Afficher",
  },
  noMatch: {
    description: "Modifiez la recherche ou les filtres.",
    title: "Aucun média trouvé",
  },
  playback: {
    background_one: "Création de la copie de lecture pour {{count}} vidéo…",
    background_other: "Création des copies de lecture pour {{count}} vidéos…",
    badge: "Copie de lecture · original intact",
    create: "Créer une copie de lecture",
    creating: "Création de la copie de lecture…",
    done_one: "{{count}} copie de lecture créée",
    done_other: "{{count}} copies de lecture créées",
    failed: "Impossible de créer la copie de lecture. L’original est intact.",
    hint: "Urahn peut créer une copie de lecture (H.264/AAC, MP4) lisible partout. L’original reste intact.",
    saveOriginal: "Enregistrer l’original",
    unavailable: {
      desktop:
        "Il manque un convertisseur sur cet ordinateur (macOS\u00A0: avconvert\u00A0; ailleurs, ffmpeg dans le PATH).",
      web: "Dans ce navigateur, Urahn ne peut pas créer de copie de lecture.",
    },
  },
  preview: {
    audioOnly:
      "Seul le son de cette vidéo peut être lu ici, pas l’image. Le fichier lui-même est intact.",
    cannotPlay: {
      desktop:
        "L’application ne peut pas lire ce format. Le fichier lui-même est intact.",
      web: "Ce navigateur ne peut pas lire ce format. Le fichier lui-même est intact.",
    },
    cannotPlayHint: {
      apple:
        "Les vidéos MOV et MP4 en H.264 ou HEVC sont lisibles dans Safari et dans l’application Urahn pour macOS. Vous pouvez aussi enregistrer une copie et l’ouvrir dans un lecteur vidéo.",
      generic:
        "Enregistrez une copie pour ouvrir le fichier dans un autre programme.",
    },
    large:
      "Ce fichier pèse {{size}}\u00A0: il n’est donc pas chargé automatiquement.",
    loading: "Chargement de l’original…",
    missing: "Le fichier original est absent du projet.",
    pdf: {
      fallback: "Le PDF ne s’affiche pas\u00A0?",
      open: "Ouvrir dans un nouvel onglet",
    },
    textTruncated: "Seul le début du fichier est affiché ({{size}}).",
    unavailable:
      "Il n’y a pas d’aperçu pour les fichiers {{type}}. Enregistrez une copie pour ouvrir le fichier.",
  },
  regions: {
    add: "Cadrage",
    dragHint:
      "Déplacez le cadre ou tirez sur ses bords. Les touches fléchées fonctionnent aussi.",
    handle: {
      e: "Bord droit",
      n: "Bord supérieur",
      ne: "Coin supérieur droit",
      nw: "Coin supérieur gauche",
      s: "Bord inférieur",
      se: "Coin inférieur droit",
      sw: "Coin inférieur gauche",
      w: "Bord gauche",
    },
    height: "Hauteur\u00A0%",
    hint: "Cadre en pourcentage de la taille de l’image, mesuré depuis le coin supérieur gauche.",
    invalid:
      "Saisissez des valeurs de 0 à 100. Le cadre doit rester à l’intérieur de l’image.",
    markOnPicture: "Tracer sur l’image",
    remove: "Retirer le cadrage",
    save: "Appliquer le cadrage",
    selection: "Cadre",
    typeValues: "Saisir les valeurs",
    width: "Largeur\u00A0%",
    x: "Gauche\u00A0%",
    y: "Haut\u00A0%",
  },
  sections: {
    details: "Description et transcription",
    file: "Fichier",
  },
  title: "Médias",
} as const;
