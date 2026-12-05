export default {
  actions: {
    showInTree: "Afficher dans l’arbre",
  },
  empty: {
    noPersons: "Pas encore de personnes",
    noPersonsHint:
      "Dès qu’il y aura des personnes, vous pourrez voir ici quel lien de parenté les unit.",
    pickHint:
      "Choisissez la personne A et la personne B. Urahn indique alors leur lien de parenté et le chemin qui les relie.",
    sameHint:
      "C’est deux fois la même personne. Choisissez-en une autre pour A ou B.",
  },
  facts: {
    commonAncestors: "Ancêtres communs",
    half: "Demi-parenté\u00A0: un seul ancêtre commun.",
    kind: {
      blood: "Parenté par le sang",
      "in-law": "Parenté par alliance",
      partner: "Union",
      step: "Famille recomposée",
      other: "Lien éloigné",
    },
    nonBiological:
      "Le chemin passe par des liens non biologiques (adoption, accueil familial, famille recomposée ou tutelle).",
    share: "Ascendance commune",
  },
  figures: {
    degree: "Degré {{degree}}",
    degreeLabel: "Degré de parenté selon le droit civil",
    down: "en descendant jusqu’à {{name}}",
    generations_one: "{{count}} génération",
    generations_other: "{{count}} générations",
    up: "en remontant depuis {{name}}",
  },
  headline: "{{b}} par rapport à {{a}}\u00A0: {{term}}",
  notRelated: {
    description:
      "Aucun lien ne relie ces deux personnes en {{count}} étapes au plus.",
    hint: "S’il manque des liens vers des parents, des enfants ou des conjoints, une parenté peut passer inaperçue.",
    title: "Aucune parenté trouvée",
  },
  path: {
    fold: "Afficher moins",
    folded_one: "{{count}} génération de plus",
    folded_other: "{{count}} générations de plus",
    label: "Chemin entre {{a}} et {{b}}",
    partnerLink: "conjoint de",
    step: {
      child: "Enfant",
      daughter: "Fille",
      father: "Père",
      husband: "Époux",
      mother: "Mère",
      parent: "Parent",
      partner: "Conjoint",
      son: "Fils",
      wife: "Épouse",
    },
    title: "Voici leur lien de parenté",
  },
  choose: "Choisir une personne",
  personA: "Personne A",
  personB: "Personne B",
  relationships: {
    label: "Choisissez la parenté à afficher",
    title_one: "{{count}} lien de parenté",
    title_other: "{{count}} liens de parenté",
    via: "par {{name}}",
  },
  subtitle: "Quel lien de parenté unit deux personnes\u00A0?",
  swap: "Intervertir les personnes",
  title: "Parenté",
} as const;
