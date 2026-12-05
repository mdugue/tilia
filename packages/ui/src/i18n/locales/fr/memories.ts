export default {
  title: "Recueillir des souvenirs",
  questions: {
    childhood: "Où et comment {{about}} a-t-il ou a-t-elle grandi ?",
    family: "Que savez-vous des parents et des frères et sœurs de {{about}} ?",
    work: "Quel métier exerçait {{about}}, et à quoi ressemblait une journée ordinaire ?",
    partner: "Comment {{about}} a-t-il ou a-t-elle rencontré son conjoint ?",
    places:
      "Où {{about}} a-t-il ou a-t-elle vécu ? Y a-t-il eu des déménagements, voire une émigration ?",
    character:
      "Quel genre de personne était {{about}} ? Qu'est-ce qui était typique ?",
    story:
      "Quelle histoire sur {{about}} raconte-t-on sans cesse dans la famille ?",
    names:
      "{{about}} avait-il ou avait-elle un surnom ou un autre prénom d'usage ?",
    traditions:
      "Quelles recettes, chansons ou coutumes vous rappellent {{about}} ?",
    memory: "Quel est votre plus beau souvenir de {{about}} ?",
    dates:
      "Connaissez-vous des dates qui nous manquent : naissance, mariage, décès, sépulture ?",
    photos:
      "Existe-t-il des photos ou des documents de {{about}} ? Vous pouvez les joindre ci-dessous.",
  },
  compose: {
    about: "Souvenirs de",
    lead: "Posez quelques questions sur {{about}} à un proche. Il ou elle répond tranquillement dans le navigateur, sans compte et sans Urahn, et vous renvoie les réponses dans un fichier.",
    to: "Qui reçoit les questions ?",
    toPlaceholder: "Tante Hilde",
    from: "Votre nom",
    fromPlaceholder: "Tel que la famille vous connaît",
    questions: "Questions",
    own: "Vos propres questions",
    ownPlaceholder: "Une question par ligne",
    create: "Créer le lien",
    link: "Lien vers les questions",
    copy: "Copier",
    copied: "Lien copié",
    share: "Partager…",
    mail: "Par e-mail",
    shareText: "Quelques questions sur {{about}}",
    mailSubject: "Quelques questions sur {{about}}",
    mailBody:
      "Bonjour {{to}},\n\nJe recueille des souvenirs de {{about}} pour notre histoire familiale. Accepteriez-vous de répondre à quelques questions ? Cela se fait dans le navigateur, sans inscription :\n\n{{link}}\n\nÀ la fin, vous enregistrez un fichier et me le renvoyez.\n\nMerci !\n{{from}}",
    linkHint:
      "Les questions se trouvent dans le lien lui-même ({{count}} caractères). Toute personne qui a le lien peut les lire ; ne l'envoyez qu'à la personne qui doit répondre.",
    private:
      "Aucun serveur ne conserve les questions ni les réponses. Le navigateur n'envoie jamais la partie après « # », et les réponses vous parviennent sous forme de fichier.",
    step1: "Créez le lien et envoyez-le, par e-mail ou messagerie.",
    step2: "Les réponses reviennent dans un fichier.",
    step3:
      "« Ouvrir des réponses » les affiche comme brouillon : vous choisissez ce qui entre dans l'arbre.",
    openAnswers: "Ouvrir des réponses",
    notAnswers: "Ce fichier ne contient pas de réponses à un questionnaire.",
  },
  answers: {
    title: "Réponses de {{name}}",
    person: "Attribuer à",
    lead_one:
      "{{name}} a répondu à {{count}} question sur {{about}}. Choisissez ce qui entre dans l'arbre.",
    lead_other:
      "{{name}} a répondu à {{count}} questions sur {{about}}. Choisissez ce qui entre dans l'arbre.",
    take: "Ajouter comme note",
    photos_one: "{{count}} photo",
    photos_other: "{{count}} photos",
    takePhotos: "Ajouter les photos",
    photosTaken: "Photos ajoutées",
    sourceTitle: "Questionnaire rempli par {{name}} ({{date}})",
    saveHint:
      "Enregistrer ajoute chaque réponse choisie comme note, et la source « {{source}} » avec le texte complet comme citation.",
    none: "Aucune réponse ouverte",
    noneHint:
      "Ouvrez un fichier de réponses depuis « Recueillir des souvenirs ».",
  },
  answer: {
    kicker: "Questions de {{from}}",
    title: "Souvenirs de {{about}}",
    intro:
      "{{from}} recueille des souvenirs de {{about}} pour l'histoire familiale. Répondez à ce que vous savez. Chaque réponse aide, même courte, et vous pouvez laisser des questions vides.",
    private:
      "Vos réponses restent sur cet appareil jusqu'à ce que vous envoyiez vous-même le fichier à {{from}}. Rien ne part vers un serveur.",
    yourName: "Votre nom",
    photos: "Photos et documents",
    photosHint:
      "Les photos sont réduites pour que le fichier s'envoie facilement.",
    addPhotos: "Ajouter des photos",
    removePhoto: "Retirer {{name}}",
    finish: "Enregistrer les réponses",
    finishHint:
      "Ensuite, envoyez le fichier à {{from}}, par exemple par e-mail ou messagerie.",
    done: {
      shared: "Merci ! Les réponses sont en route vers {{from}}.",
      saved:
        "Merci ! Le fichier se trouve dans vos téléchargements. Envoyez-le à {{from}}.",
    },
    fileName: "Réponses de {{name}}",
    unreadable: "Ce lien est incomplet",
    unreadableHint:
      "Il a peut-être été coupé lors de la copie. Demandez qu'on vous le renvoie.",
  },
};
