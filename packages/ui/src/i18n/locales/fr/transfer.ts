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
    anyway: "Exporter quand même",
    excludeLiving: "Exclure les personnes en vie et les personnes privées",
    legacy: "Enregistrer pour les logiciels plus anciens",
    legacyHint: "GEDCOM 5.5.1 au lieu de 7.0, sans fichiers de médias.",
    other: {
      description:
        "Au format GEDCOM, le format d’échange de la généalogie. L’historique des modifications reste dans Urahn.",
      title: "Pour un autre logiciel ou un site",
    },
    question: "À quoi le fichier doit-il servir\u00A0?",
    telling_one: "Un titre nomme encore une personne exclue\u00A0:",
    telling_other:
      "{{count, number}} titres d’images et de sources nomment encore des personnes exclues\u00A0:",
    tellingMore_one: "Un autre",
    tellingMore_other: "{{count, number}} autres",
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
    moveHint: "Affiche le dossier du fichier",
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
    merge: "Importer…",
    stay: "Continuer ici",
    took: "État chargé depuis «\u00A0{{name}}\u00A0»",
  },
  merge: {
    action: "Importer",
    title: "Importer «\u00A0{{name}}\u00A0»",
    into: "Dans «\u00A0{{project}}\u00A0»",
    fromFile: "Dans le fichier",
    here: "Ici",
    summary: {
      new_one: "{{count, number}} nouvelle personne s’ajoute.",
      new_other: "{{count, number}} nouvelles personnes s’ajoutent.",
      changed_one:
        "{{count, number}} personne connue reçoit de nouvelles informations.",
      changed_other:
        "{{count, number}} personnes connues reçoivent de nouvelles informations.",
      deleted_one:
        "{{count, number}} personne est retirée, car elle a été supprimée dans le fichier.",
      deleted_other:
        "{{count, number}} personnes sont retirées, car elles ont été supprimées dans le fichier.",
      open_one: "{{count, number}} question reste ouverte.",
      open_other: "{{count, number}} questions restent ouvertes.",
      nothing:
        "Le fichier n’apporte ni nouvelle personne ni nouvelle information.",
      nothingOnPersons:
        "Le fichier n’apporte rien de nouveau sur les personnes.",
      differs_one: "{{count, number}} information diffère.",
      differs_other: "{{count, number}} informations diffèrent.",
      records_one: "Un lieu, une source ou un dépôt est complété.",
      records_other:
        "{{count, number}} lieux, sources ou dépôts sont complétés.",
      base: "Le fichier est issu de cet arbre dans son état du {{date}}. Ce qui n’a été modifié que là-bas depuis est repris, suppressions comprises.",
      sources_one: "{{count, number}} source s’ajoute.",
      sources_other: "{{count, number}} sources s’ajoutent.",
      stayDeleted_one:
        "{{count, number}} personne supprimée ici ne revient pas.",
      stayDeleted_other:
        "{{count, number}} personnes supprimées ici ne reviennent pas.",
      familiesRemoved_one:
        "{{count, number}} famille est retirée, car elle a été supprimée dans le fichier.",
      familiesRemoved_other:
        "{{count, number}} familles sont retirées, car elles ont été supprimées dans le fichier.",
    },
    tabs: {
      label: "Ce que le fichier apporte",
      ask: "À clarifier",
      differs: "Différentes",
      new: "Nouvelles",
      changed: "Complétées",
      deleted: "Supprimées",
      same: "Inchangées",
    },
    ask: {
      lead: "Est-ce la même personne\u00A0? Ce que vous laissez ouvert s’ajoute comme personne distincte. Après l’importation, vous pourrez encore comparer et fusionner les deux.",
      reason: {
        birth: "Beaucoup de choses concordent, mais la naissance diffère.",
        death: "Beaucoup de choses concordent, mais le décès diffère.",
        givenName:
          "Beaucoup de choses concordent, mais l’une des deux a plus de prénoms.",
        name: "Pour l’instant, seul le nom le laisse penser.",
        rival: "Une autre personne du fichier pourrait aussi correspondre.",
        several: "Plusieurs personnes sont possibles ici.",
        surname:
          "Beaucoup de choses concordent, mais le nom de famille diffère.",
      },
      same: "La même personne",
      two: "Deux personnes",
      noneOfThem: "Aucune d’elles",
      all: "Choisir partout «\u00A0La même personne\u00A0»",
    },
    differs: {
      lead: "Ici, une seule des deux informations peut être valable. Sans choix de votre part, tout reste comme ici. L’autre est conservée dans une note, un nom de lieu différent comme autre nom.",
      all: "Choisir partout «\u00A0Dans le fichier\u00A0»",
      allHere: "Choisir partout «\u00A0Ici\u00A0»",
      note: "Non retenu lors de l’importation\u00A0: {{value}}",
    },
    search: "Rechercher des personnes",
    assign: {
      action: "Associer…",
      done: "Correspond ici à {{name}}",
      title: "Qui est {{name}} ici\u00A0?",
      undo: "Annuler l’association",
    },
    facts: {
      parents: "Parents",
      partners: "Partenaires",
      children: "Enfants",
      more_one: "{{count, number}} autre personne",
      more_other: "{{count, number}} autres personnes",
    },
    branch: {
      lead: "Vous pouvez laisser de côté ce dont vous n’avez pas besoin. Si quelqu’un est déjà ici, associez la personne.",
      persons_one: "{{count, number}} personne",
      persons_other: "{{count, number}} personnes",
      taken: "{{taken, number}} personnes sur {{total, number}}",
      leave: "Laisser de côté",
      take: "Reprendre quand même",
      child_one: "Enfant de {{names}}",
      child_other: "Enfants de {{names}} et leurs familles",
      parent_one: "Père ou mère de {{names}}",
      parent_other: "Parents de {{names}} et leur famille",
      partner_one: "Partenaire de {{names}}",
      partner_other: "Famille par alliance de {{names}}",
      apart_one: "Sans lien avec votre arbre",
      apart_other: "Sans lien avec votre arbre",
    },
    gains: {
      lead: "Lorsque les deux diffèrent, tout est conservé. Ce que vous choisissez vient en premier.",
      added: "Ajouté\u00A0: {{items}}",
      removed: "Retiré\u00A0: {{items}}",
      relatives: "Désormais lié à\u00A0: {{names}}",
      citations_one: "{{count, number}} référence",
      citations_other: "{{count, number}} références",
      notes_one: "{{count, number}} note",
      notes_other: "{{count, number}} notes",
      media_one: "{{count, number}} image ou document",
      media_other: "{{count, number}} images ou documents",
      details: "informations sur la personne",
      first: "{{value}} en premier\u00A0: {{name}}",
      name: "Nom",
      changedInFile: "Modifié uniquement dans le fichier",
      changedOnBoth: "Modifié ici et dans le fichier",
      keepHere: "Laisser comme ici",
      takeChange: "Reprendre la modification",
      apart: "Deux personnes",
      isApart: "S’ajoute comme personne distincte.",
      same: "Finalement la même personne",
    },
    basis: {
      chosen: "Associée par vous",
      family: "Reconnue par la famille",
      identity: "Reconnue par l’identifiant",
      reference: "Reconnue par un numéro commun",
      similar: "Reconnue par le nom et les dates",
    },
    deleted: {
      lead: "Ces personnes ont été supprimées dans le fichier et n’ont pas changé ici depuis. L’importation les retire, sauf si vous les gardez.",
      keep: "Garder",
      remove: "Retirer quand même",
    },
    same: {
      lead: "Le fichier n’apporte rien de nouveau sur ces personnes.",
      onlyHere_one:
        "{{count, number}} autre personne n’existe qu’ici. Elle reste telle quelle.",
      onlyHere_other:
        "{{count, number}} autres personnes n’existent qu’ici. Elles restent telles quelles.",
    },
    citeFile: "Ajouter le fichier comme source",
    citeFileHint:
      "Vous verrez ainsi plus tard ce qui vient de «\u00A0{{name}}\u00A0». Les sources du fichier restent telles quelles.",
    fileSource: {
      program: "Écrit avec {{program}}.",
      merged: "Importé le {{date}}.",
      written: "Le fichier date du {{date}}.",
    },
    choice: {
      description:
        "Vous pouvez l’ouvrir comme projet distinct ou l’importer dans «\u00A0{{project}}\u00A0». Avant l’importation, vous voyez ce qui s’ajoute.",
      merge: "Importer…",
      project: "Ouvrir comme projet distinct",
      title: "Que faire de «\u00A0{{name}}\u00A0»\u00A0?",
    },
    done: {
      title: "«\u00A0{{name}}\u00A0» est importé",
      new_one: "{{count, number}} nouvelle personne a été ajoutée.",
      new_other: "{{count, number}} nouvelles personnes ont été ajoutées.",
      changed_one:
        "{{count, number}} personne connue a de nouvelles informations.",
      changed_other:
        "{{count, number}} personnes connues ont de nouvelles informations.",
      records_one: "Un lieu, une source ou un dépôt est complété.",
      records_other:
        "{{count, number}} lieux, sources ou dépôts sont complétés.",
      removed_one: "{{count, number}} personne a été retirée.",
      removed_other: "{{count, number}} personnes ont été retirées.",
      nothing: "L’arbre est au même état que le fichier.",
      undo: "Annuler l’importation",
      undone: "Importation annulée",
      later:
        "Autre chose a été modifié depuis l’importation. Annulez d’abord ces modifications.",
      close: "Terminé",
      open: "Encore à clarifier",
      openLead:
        "Ces paires pourraient être la même personne. Les deux sont maintenant dans l’arbre.",
      compare: "Comparer",
      newPersons: "Nouvellement ajoutées",
      changedPersons: "Complétées",
    },
  },
  report: {
    places_one:
      "Urahn peut ajouter les coordonnées et le type de {{count, number}} lieu.",
    places_other:
      "Urahn peut ajouter les coordonnées et le type de {{count, number}} lieux.",
    placesLink: "Voir les lieux",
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
    fileSaving: "Enregistrement dans {{name}}…",
    local: "Dans le navigateur seulement",
    never: "Pas encore enregistré comme fichier",
    safe: "Enregistré comme fichier {{when}}",
    unsaved_one: "{{count}} modification uniquement dans le navigateur",
    unsaved_other: "{{count}} modifications uniquement dans le navigateur",
    volatile: "Rien n’est conservé durablement",
  },
  where: {
    account:
      "Se trouve dans votre compte. Pour l’instant, les photos et les documents ne sont que dans ce navigateur.",
    browserRisk:
      "Enregistré comme fichier, le projet est conservé même si les données du navigateur sont un jour effacées.",
    browser:
      "Se trouve dans ce navigateur. Enregistré comme fichier, il est conservé même si les données du navigateur sont un jour effacées.",
    desktop: "C’est un dossier de votre ordinateur.",
    evictable:
      "Si l’espace vient à manquer, le navigateur peut aussi le supprimer de lui-même.",
    fileKept: "Urahn tient le fichier à jour de lui-même.",
    memory:
      "Ce navigateur n’accorde pour l’instant aucun stockage durable à Urahn. Le projet n’est conservé que jusqu’à la fermeture ou au rechargement de l’onglet.",
    persisted: "Le navigateur s’est engagé à ne pas le supprimer de lui-même.",
  },
} as const;
