export default {
  actions: {
    open: "Ouvrir {{name}}",
    showInGraph: "Afficher {{name}} dans l’arbre",
  },
  empty: {
    noPersons: "Pas encore de personnes",
    noPersonsHint:
      "Dès qu’il y aura des personnes, vous pourrez voir ici quel lien de parenté les unit.",
    pick: "Choisissez deux personnes",
    pickHint:
      "Choisissez la personne A et la personne B\u00A0: Urahn indique leur lien de parenté, avec le chemin exact qui les relie.",
    same: "Deux fois la même personne",
    sameHint: "Choisissez une autre personne dans l’un des deux champs.",
  },
  facts: {
    commonAncestors: "Ancêtres communs",
    degree: "Degré de parenté (droit civil)",
    down: "Générations descendantes",
    half: "Demi-parenté\u00A0: un seul ancêtre commun.",
    kind: {
      blood: "Parenté par le sang",
      "in-law": "Parenté par alliance",
      partner: "Union",
      self: "La même personne",
      step: "Famille recomposée",
    },
    nonBiological:
      "Le chemin passe par des liens non biologiques (adoption, accueil familial, famille recomposée ou tutelle).",
    share: "Ascendance commune",
    title: "En chiffres",
    type: "Type",
    up: "Générations ascendantes",
  },
  headline: "{{b}} par rapport à {{a}}\u00A0: {{term}}",
  notRelated: {
    description:
      "Sur {{count}} générations, aucun lien de parenté ne relie ces deux personnes.",
    hint: "S’il manque des liens vers des parents, des enfants ou des conjoints, une parenté peut passer inaperçue.",
    title: "Aucune parenté trouvée",
  },
  path: {
    branch: "Lignée\u00A0: {{name}}",
    parentLink: "Enfant de",
    partner: "Conjoint",
    partnerLink: "Conjoint de",
    title: "Voici leur lien de parenté",
  },
  personA: "Personne A",
  personB: "Personne B",
  relationships: {
    distance: "{{up}} ↑ / {{down}} ↓",
    label: "Choisissez la parenté à afficher",
    title_one: "{{count}} lien de parenté",
    title_other: "{{count}} liens de parenté",
  },
  subtitle: "Quel lien de parenté unit deux personnes\u00A0?",
  swap: "Intervertir les personnes",
  title: "Parenté",
} as const;
