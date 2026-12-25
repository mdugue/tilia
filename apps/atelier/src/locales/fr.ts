import type { Messages } from "@urahn/ui/extension";

export const fr: Messages = {
  account: {
    as: "Connecté en tant que {{email}}",
    section: "Compte",
    signOut: "Se déconnecter",
  },
  find: {
    adoptLabel: "Ajouter {{name}}",
    adopted: "{{name}} dans l’arbre",
    again: "Chercher à nouveau",
    agrees: "Ce qui concorde",
    clues: {
      hint: "Seule une partie concorde. Il peut aussi s’agir d’un homonyme.",
      title: "Pistes à vérifier",
    },
    complete: "Tous les proches de cette fiche sont déjà dans l’arbre.",
    confidence: {
      likely: "Probablement la même personne sur {{site}}",
      possible: "Peut-être la même personne sur {{site}}",
    },
    differs: "Ce qui diffère",
    doubt: {
      apart: "Ces deux personnes n’ont pas vécu à la même époque.",
      parent_age: "Le parent aurait été trop jeune à la naissance de l’enfant.",
      parent_dead: "L’enfant serait né après le décès du parent.",
    },
    failed: "La recherche est impossible pour le moment. Réessayez plus tard.",
    intro:
      "Compare l’arbre avec WikiTree, avec les journaux anciens du Deutsches Zeitungsportal et avec les dossiers d’archives allemandes de la Deutsche Digitale Bibliothek. Le nom, les dates et les proches parents sont envoyés à un modèle de langage, les mots cherchés aussi à ces sites.",
    key: {
      hint: "Vos recherches utilisent votre propre clé et vous sont facturées là-bas. Elle reste dans ce navigateur et n’est envoyée au serveur d’Atelier que pour une recherche ; il ne l’enregistre pas.",
      label: "Votre clé pour Vercel AI Gateway",
      noCredit: "Le crédit de votre clé ne suffit pas pour la recherche.",
      refused:
        "La clé n’a pas été acceptée. Retirez-la et saisissez-en une autre.",
      remove: "Retirer la clé",
      save: "Mémoriser la clé",
      where: "Où en obtenir une ?",
    },
    missing: "Proches qui manquent ici",
    noRelatives: "La fiche ne nomme aucun proche.",
    nothing: "Rien de correspondant trouvé.",
    notice: {
      adopt: "Ajouter comme citation",
      adoptLabel: "Ajouter {{issue}} comme citation",
      adopted: "Citation ajoutée",
      archive: {
        likely: "Probablement cette personne dans un dossier d’archives",
        possible: "Peut-être cette personne dans un dossier d’archives",
        wording:
          "C’est ainsi que les archives décrivent le dossier ({{site}}). Seul le dossier lui-même montre ce qu’il contient.",
      },
      check: "Ce qui permettrait de trancher",
      cited: "Cité pour cette personne.",
      contradicts: "Ce que journaux et dossiers disent autrement",
      newspaper: {
        likely: "Probablement cette personne dans le journal",
        possible: "Peut-être cette personne dans le journal",
        wording:
          "Texte lu par une machine ({{site}}). Vérifiez les mots sur l’image de la page.",
      },
      next: "Pour trancher : {{check}}",
      page: "p. {{page}}",
      relative: {
        adopt: "Citer pour {{name}}",
        cited: "Cité pour {{name}}.",
        likely: "Probablement {{name}} ({{relation}})",
        possible: "Peut-être {{name}} ({{relation}})",
      },
      supports: "Ce que journaux et dossiers confirment",
      unsettled:
        "Il n’est pas encore certain qu’il s’agisse de la même personne.",
    },
    objections: "Objections de la contre-vérification",
    relation: {
      child: "Enfant",
      child_F: "Fille",
      child_M: "Fils",
      parent: "Parent",
      parent_F: "Mère",
      parent_M: "Père",
      partner: "Partenaire",
      partner_F: "Partenaire",
      partner_M: "Partenaire",
      sibling: "Frère ou sœur",
      sibling_F: "Sœur",
      sibling_M: "Frère",
    },
    searching: "Recherche en cours… Cela peut prendre quelques minutes.",
    start: "Chercher des proches",
    state: {
      contradicts: "L’arbre indique ici",
      elsewhere: "Peut-être déjà dans l’arbre",
    },
    steps: {
      read: "Lit {{what}} sur {{site}}",
      review: "Contre-vérifie les résultats",
      search: "Cherche {{what}} sur {{site}}",
    },
    title: "Trouver des proches",
    unreachable:
      "{{site}} : pas de réponse. Il peut quand même y avoir quelque chose.",
  },
  leads: {
    columns: {
      clues: "Connu",
      missing: "Manque",
      name: "Personne",
      search: "Recherche",
    },
    empty: {
      description:
        "Cette liste réunit les personnes décédées dont il manque un parent et que l’on connaît assez bien.",
      title: "Aucune recherche prometteuse",
    },
    intro:
      "Estimé à partir de votre arbre seul. Seule la recherche montre si WikiTree connaît la personne.",
    missing: {
      both: "Les deux parents",
      father: "Père",
      mother: "Mère",
      one: "Un parent",
    },
    relatives_one: "{{count}} proche",
    relatives_other: "{{count}} proches",
    search: {
      failed: "Impossible",
      found_one: "{{count}} résultat",
      found_other: "{{count}} résultats",
      nothing: "Rien trouvé",
      searching: "Recherche en cours…",
    },
    title: "Recherches prometteuses",
  },
};
