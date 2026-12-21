export default {
  actions: {
    compare: "Comparer",
    ignore: "Masquer",
    openFamily: "Afficher la famille",
    openMedia: "Afficher les médias",
    openPerson: "Afficher le profil",
    restore: "Afficher de nouveau",
  },
  allClear: {
    hint: "La vérification n’a rien relevé d’inhabituel.",
    ignoredHint_one:
      "Aucune remarque en attente. {{count}} remarque est masquée.",
    ignoredHint_other:
      "Aucune remarque en attente. {{count}} remarques sont masquées.",
    title: "Tout est cohérent",
  },
  fields: {
    check: "Contrôle",
    severity: "Importance",
  },
  filter: {
    duplicates: "Doublons possibles",
    missingSources: "Citations manquantes",
    person: "Filtrer par personne",
    showIgnored: "Afficher les remarques masquées ({{count}})",
  },
  group: {
    label: "Regrouper",
    noPerson: "Sans personne",
    person: "Par personne",
    severity: "Par importance",
  },
  kept: {
    detail:
      "Urahn les conserve dans le projet et les réécrit dans le fichier lors de l’export. Si vous n’en avez pas besoin, vous pouvez les supprimer.",
    keep: "Laisser tel quel",
    remove: "Supprimer",
    removeDescription_one:
      "La donnée est retirée du projet et n’est plus écrite lors de l’export. Tout ce qu’Urahn affiche reste.",
    removeDescription_other:
      "Les {{count}} données sont retirées du projet et ne sont plus écrites lors de l’export. Tout ce qu’Urahn affiche reste.",
    removeTitle: "Supprimer les données qu’Urahn n’affiche pas\u00A0?",
    removed: "Supprimé",
    title_one: "Urahn n’affiche pas une donnée de fichiers GEDCOM",
    title_other: "Urahn n’affiche pas {{count}} données de fichiers GEDCOM",
  },
  mergeFamilies: {
    action: "Fusionner",
    done: "Une seule famille : {{first}} et {{second}}",
  },
  merge: {
    action: "Fusionner",
    description:
      "Les deux fiches côte à côte. Là où elles diffèrent, vous choisissez ce qui passe en premier. Les proches mis en évidence sont fusionnés eux aussi.",
    different: "Personnes différentes",
    done: "Fusionné : {{name}}",
    doneWith_one: "Fusionné : {{name}} et {{count}} autre personne",
    doneWith_other: "Fusionné : {{name}} et {{count}} autres personnes",
    noTwin: "Absent de l’autre fiche",
    parentAndChild:
      "Ces deux personnes sont liées comme parent et enfant ; elles ne peuvent donc pas être fusionnées.",
    portraitOf: "Portrait de la fiche {{number}} : {{name}}",
    rows: {
      child: "Enfants",
      name: "Nom",
      parent: "Parents",
      partner: "Conjoints",
      portrait: "Portrait",
      sex: "Sexe",
    },
    summary:
      "Les deux fiches n’en forment plus qu’une. Les noms et les dates que vous ne choisissez pas sont conservés comme informations complémentaires, ainsi que toutes les citations, notes et médias.",
    title: "La même personne ?",
    twinOf: "Qui est {{name}} dans l’autre fiche ?",
  },
  noMatch: {
    hint: "Aucune remarque ne correspond aux filtres.",
    reset: "Réinitialiser les filtres",
    title: "Aucune remarque trouvée",
  },
  options: {
    button: "Options",
    decrease: "Diminuer",
    hint: "La vérification est relancée après chaque modification. Les seuils s’appliquent à tous les projets de cet appareil.",
    increase: "Augmenter",
    maxAge: "Âge maximal (années)",
    maxFatherAge: "Âge maximal du père à la naissance",
    maxMotherAge: "Âge maximal de la mère à la naissance",
    maxPartnerAgeGap: "Écart d’âge entre conjoints",
    minMarriageAge: "Âge minimal au mariage",
    minParentAge: "Âge minimal des parents à la naissance",
    reset: "Rétablir les valeurs par défaut",
    thresholds: "Seuils",
    title: "Options de vérification",
  },
  presets: {
    all: "Tous",
  },
  running: "Vérification des données…",
  severityTitle: {
    error: "Contradictions",
    info: "Suggestions",
    warning: "Anomalies",
  },
  subtitlePersons_one: "{{count}} personne",
  subtitlePersons_other: "{{count}} personnes",
  subtitle_one: "{{count}} remarque pour {{persons}}",
  subtitle_other: "{{count}} remarques pour {{persons}}",
  title: "Vérification",
} as const;
