export default {
  backup: {
    action: "Enregistrer comme fichier…",
    description:
      "Un fichier avec toutes les données, les médias et l’historique des modifications. Il vous permet de rouvrir le projet à tout moment, y compris sur un autre appareil.",
    descriptionInPlace:
      "Vous choisissez une fois l’emplacement du fichier. Ensuite, Urahn le tient à jour de lui-même, et vous pouvez aussi l’ouvrir sur un autre appareil.",
    done: "Enregistré comme fichier",
    last: "Dernier enregistrement comme fichier",
    never: "Jamais",
    remindAction: "Enregistrer",
    remind_one:
      "{{count}} modification se trouve pour l’instant uniquement dans ce navigateur.",
    remind_other:
      "{{count}} modifications se trouvent pour l’instant uniquement dans ce navigateur.",
    since: "Depuis",
  },
  changes_one: "{{count}} modification",
  changes_other: "{{count}} modifications",
  desktopApp: {
    hint: "Durablement sur l’ordinateur",
    label: "Urahn pour Mac et Windows",
  },
  export: {
    action: "Exporter",
    excludeLiving: "Exclure les personnes en vie et les personnes privées",
    legacy: "Enregistrer pour les logiciels plus anciens",
    legacyHint: "GEDCOM 5.5.1 au lieu de 7.0, sans fichiers de médias.",
    other: {
      description:
        "Au format GEDCOM, le format d’échange de la généalogie. L’historique des modifications reste dans Urahn.",
      title: "Pour un autre logiciel ou un site",
    },
    question: "À quoi le fichier doit-il servir\u00A0?",
    title: "Exporter",
    urahn: {
      description:
        "Dans un fichier de projet avec toutes les données et les médias, aussi pour les proches qui utilisent Urahn. Les entrées supprimées et l’historique des modifications restent ici.",
      title: "Pour Urahn sur un autre appareil",
    },
    withMedia: "Joindre les fichiers de médias",
    withMediaHint:
      "Le résultat est un GEDZIP (.gdz), que tous les logiciels ne lisent pas.",
  },
  file: {
    saved: "Enregistré dans {{name}}",
    linked: "Urahn tient désormais «\u00A0{{name}}\u00A0» à jour",
    leftBehind:
      "L’ancien fichier «\u00A0{{name}}\u00A0» reste à sa place, mais n’est plus mis à jour.",
    readIn: "«\u00A0{{name}}\u00A0» est ouvert",
    readInHint:
      "Ce que vous modifiez à présent est dans ce navigateur, pas encore dans le fichier.",
    nameKept: "Le fichier s’appelle toujours «\u00A0{{name}}\u00A0».",
    problem: {
      "changed-outside": {
        action: "Remplacer le fichier",
        line: "Fichier modifié hors d’Urahn",
        load: "Charger l’état du fichier",
        text: "«\u00A0{{name}}\u00A0» a été modifié en dehors d’Urahn, peut-être sur un autre appareil. Vous pouvez charger son état ou remplacer le fichier par ce que contient ce navigateur.",
      },
      failed: {
        action: "Réessayer",
        line: "Fichier non enregistré",
        text: "Urahn n’a pas pu écrire «\u00A0{{name}}\u00A0». Un autre programme utilise peut-être le fichier, ou le disque est plein. Urahn réessaiera de lui-même à la prochaine modification.",
      },
      missing: {
        action: "Choisir un autre emplacement…",
        line: "Fichier inaccessible",
        text: "Urahn ne peut plus écrire «\u00A0{{name}}\u00A0». Le fichier a peut-être été déplacé ou supprimé.",
      },
      "not-allowed": {
        action: "Autoriser l’accès",
        line: "Autoriser l’accès au fichier",
        text: "Après un redémarrage du navigateur, Urahn a besoin de votre autorisation pour continuer à écrire «\u00A0{{name}}\u00A0». D’ici là, les nouvelles modifications restent uniquement dans le navigateur.",
      },
    },
  },
  fileState: {
    apart: {
      text: "Le fichier appartient au projet «\u00A0{{project}}\u00A0». Depuis leur séparation, chacun a été modifié de son côté, le fichier pour la dernière fois le {{date}}.",
      textUndated:
        "Le fichier appartient au projet «\u00A0{{project}}\u00A0». Depuis leur séparation, chacun a été modifié de son côté.",
      title: "«\u00A0{{name}}\u00A0» a évolué de son côté",
    },
    older:
      "«\u00A0{{name}}\u00A0» est plus ancien que le projet d’ici. Urahn a ouvert l’état le plus récent.",
    openOld: "Ouvrir l’ancien état comme projet distinct",
    copy: "Ouvrir comme projet distinct",
    merge: "Fusionner…",
    stay: "Continuer ici",
    took: "État chargé depuis «\u00A0{{name}}\u00A0»",
  },
  folder: {
    problem: {
      failed: {
        action: "Réessayer",
        line: "Dossier non enregistré",
        text: "Urahn n’a pas pu écrire les dernières modifications dans le dossier du projet. Elles ne sont conservées que tant que cet onglet reste ouvert. Urahn réessaiera de lui-même à la prochaine modification.",
      },
      missing: {
        action: "Réessayer",
        line: "Dossier inaccessible",
        text: "Urahn ne trouve plus le dossier du projet. Il a peut-être été déplacé ou supprimé, ou le disque n’est pas connecté. Les dernières modifications ne sont conservées que tant que cet onglet reste ouvert.",
      },
      "not-allowed": {
        action: "Autoriser l’accès",
        line: "Autoriser l’accès au dossier",
        text: "Urahn n’a pas le droit d’écrire dans le dossier du projet pour le moment. Les dernières modifications ne sont conservées que tant que cet onglet reste ouvert.",
      },
    },
  },
  merge: {
    action: "Fusionner",
    added: "Nouveau dans le fichier : {{items}}",
    apart: "Personnes différentes",
    base: "Le fichier provient d’une version de cet arbre du {{date}}. Ce qui n’a changé que d’un côté depuis est repris, suppressions comprises.",
    basis: {
      family: "Trouvée par la famille",
      identity: "Même identifiant",
      reference: "Même numéro dans la même liste",
      similar: "Même nom, dates concordantes",
    },
    changedInFile: "Modifiée seulement dans le fichier",
    choice: {
      description:
        "Vous pouvez en faire un projet à part ou le fusionner avec l’arbre ouvert. Avant de fusionner, vous voyez ce qui s’ajoute.",
      merge: "Fusionner avec cet arbre",
      project: "Ouvrir comme nouveau projet",
      title: "Comment ouvrir « {{name}} » ?",
    },
    citeFile: "Ajouter le fichier comme source",
    citeFileHint:
      "Tout ce que le fichier ajoute est attesté par une source « {{name}} ». Les sources du fichier restent telles quelles.",
    deletedInFile_one: "Supprimée dans le fichier ({{count}})",
    deletedInFile_other: "Supprimées dans le fichier ({{count}})",
    deletedInFileHint:
      "Ces personnes ont été supprimées dans le fichier et n’ont pas changé ici depuis. La fusion les retire, sauf si vous les gardez.",
    done: "« {{name}} » a été fusionné",
    familiesRemoved_one:
      "{{count}} famille supprimée dans le fichier sera retirée.",
    familiesRemoved_other:
      "{{count}} familles supprimées dans le fichier seront retirées.",
    fileSource: {
      merged: "Fusionné le {{date}}.",
      program: "Écrit avec {{program}}.",
      written: "Le fichier date du {{date}}.",
    },
    keepHere: "Laisser comme ici",
    keepPerson: "Garder",
    known_one: "{{count}} personne est déjà ici",
    known_other: "{{count}} personnes sont déjà ici",
    knownNothing: "Le fichier n’apporte rien de nouveau à leur sujet.",
    knownWithNew_one: "Nouvelles informations sur {{count}} personne connue",
    knownWithNew_other:
      "Nouvelles informations sur {{count}} personnes connues",
    likely_one: "Probablement la même personne ({{count}})",
    likely_other: "Probablement les mêmes personnes ({{count}})",
    likelyHint:
      "Urahn a reconnu ces personnes uniquement par leur nom, leurs dates et leur famille. Celles qui ne correspondent pas sont ajoutées comme personnes à part.",
    new_one: "Nouveau dans cet arbre ({{count}})",
    new_other: "Nouveaux dans cet arbre ({{count}})",
    newNone: "Le fichier n’apporte aucune nouvelle personne.",
    onlyHere_one:
      "{{count}} personne n’existe que dans cet arbre. Elle reste telle quelle.",
    onlyHere_other:
      "{{count}} personnes n’existent que dans cet arbre. Elles restent telles quelles.",
    removed: "Retiré : {{items}}",
    removePerson: "Retirer quand même",
    same: "C’est bien la même personne",
    sameAs: "est ici",
    sourcesAdded_one: "{{count}} source du fichier s’ajoute.",
    sourcesAdded_other: "{{count}} sources du fichier s’ajoutent.",
    sourcesKnown_one: "{{count}} source du fichier existe déjà ici.",
    sourcesKnown_other: "{{count}} sources du fichier existent déjà ici.",
    stayDeleted_one: "{{count}} personne supprimée ici ne revient pas.",
    stayDeleted_other: "{{count}} personnes supprimées ici ne reviennent pas.",
    takeChange: "Reprendre la modification",
    title: "Fusionner avec {{name}}",
  },
  report: {
    keptHere: "Le projet est maintenant dans ce navigateur.",
    counts: {
      citations: "Citations",
      events: "Événements",
      families: "Familles",
      media: "Médias",
      notes: "Notes",
      persons: "Personnes",
      places: "Lieux",
      repositories: "Dépôts",
      sources: "Sources",
    },
    kept: {
      groups: {
        contact: "Adresses et coordonnées : {{count}}",
        languages: "Traductions et indications de langue : {{count}}",
        ordinances:
          "Ordonnances de l’Église de Jésus-Christ des Saints des Derniers Jours : {{count}}",
        other: "Autres données GEDCOM : {{count}}",
        programs: "Données propres à d’autres logiciels : {{count}}",
        submitter: "Expéditeur du fichier : {{count}}",
      },
      hint: "Urahn les conserve dans le projet et les réécrit dans le fichier lors de l’export. Vous pouvez les supprimer dans «\u00A0Vérification\u00A0».",
      summary_one: "Urahn n’affiche pas une donnée du fichier",
      summary_other: "Urahn n’affiche pas {{count}} données du fichier",
    },
    format: "GEDCOM {{version}} · {{encoding}}",
    missingMedia_one:
      "Un média est enregistré sans son fichier. Vous pourrez l’ajouter plus tard dans Médias.",
    missingMedia_other:
      "{{count}} médias sont enregistrés sans leurs fichiers. Vous pourrez les ajouter plus tard dans Médias.",
    surnamePrefixes: {
      hint_one:
        "Dans un nom, « von », « zu » ou « van der » est désormais une particule : « von Siemens » est classé à S.",
      hint_other:
        "Dans {{count}} noms, « von », « zu » ou « van der » est désormais une particule : « von Siemens » est classé à S.",
      label: "Séparer les particules du nom de famille",
    },
    title: "Importation terminée",
    warnings_one: "{{count}} remarque",
    warnings_other: "{{count}} remarques",
  },
  status: {
    file: "Enregistré dans {{name}}",
    fileKept: "Enregistré dans un fichier",
    saving: "Enregistrement…",
    fileSaving: "Enregistrement dans {{name}}…",
    local: "Dans ce navigateur uniquement",
    never: "Pas encore enregistré comme fichier",
    safe: "Enregistré comme fichier {{when}}",
    unsaved_one: "{{count}} modification uniquement dans le navigateur",
    unsaved_other: "{{count}} modifications uniquement dans le navigateur",
    volatile: "Rien n’est conservé durablement",
  },
  where: {
    browserRisk:
      "Enregistré comme fichier, le projet est conservé même si les données du navigateur sont un jour effacées.",
    browser:
      "Se trouve dans ce navigateur. Enregistré comme fichier, il est conservé même si les données du navigateur sont un jour effacées.",
    desktop: "C’est un dossier de votre ordinateur.",
    evictable:
      "Si l’espace vient à manquer, le navigateur peut aussi le supprimer de lui-même.",
    file: "À l’abri dans le fichier «\u00A0{{name}}\u00A0». Urahn le tient à jour de lui-même.",
    fileKept: "Urahn tient le fichier à jour de lui-même.",
    folder: "Se trouve dans un dossier de votre ordinateur.",
    memory:
      "Ce navigateur n’accorde pour l’instant aucun stockage durable à Urahn. Le projet n’est conservé que jusqu’à la fermeture ou au rechargement de l’onglet.",
    persisted: "Le navigateur s’est engagé à ne pas le supprimer de lui-même.",
  },
} as const;
