export default {
  title: "Erinnerungen einsammeln",
  questions: {
    childhood: "Wo und wie ist {{about}} aufgewachsen?",
    family: "Was weißt du über die Eltern und Geschwister von {{about}}?",
    work: "Welchen Beruf hatte {{about}}, und wie sah ein gewöhnlicher Tag aus?",
    partner:
      "Wie haben sich {{about}} und der Partner oder die Partnerin kennengelernt?",
    places:
      "Wo hat {{about}} überall gelebt? Gab es Umzüge oder sogar eine Auswanderung?",
    character: "Wie war {{about}} als Mensch? Was war typisch?",
    story:
      "Welche Geschichte über {{about}} wird in der Familie immer wieder erzählt?",
    names: "Hatte {{about}} einen Rufnamen oder Spitznamen?",
    traditions:
      "Welche Rezepte, Lieder oder Bräuche erinnern dich an {{about}}?",
    memory: "Was ist deine schönste Erinnerung an {{about}}?",
    dates: "Kennst du Daten, die uns noch fehlen: Geburt, Hochzeit, Tod, Grab?",
    photos:
      "Gibt es Fotos oder Dokumente von {{about}}? Du kannst sie unten anhängen.",
  },
  compose: {
    about: "Erinnerungen an",
    lead: "Stellen Sie einem Verwandten ein paar Fragen zu {{about}}. Er oder sie antwortet in Ruhe im Browser, ohne Konto und ohne Urahn, und schickt Ihnen die Antworten als Datei zurück.",
    to: "Wer bekommt die Fragen?",
    toPlaceholder: "Tante Hilde",
    from: "Ihr Name",
    fromPlaceholder: "So wie Sie in der Familie heißen",
    questions: "Fragen",
    own: "Eigene Fragen",
    ownPlaceholder: "Eine Frage pro Zeile",
    create: "Link erstellen",
    link: "Link zum Fragebogen",
    copy: "Kopieren",
    copied: "Link kopiert",
    share: "Teilen …",
    mail: "Per E-Mail",
    shareText: "Ein paar Fragen zu {{about}}",
    mailSubject: "Ein paar Fragen zu {{about}}",
    mailBody:
      "Liebe/r {{to}},\n\nich sammle Erinnerungen an {{about}} für unsere Familiengeschichte. Magst du mir ein paar Fragen beantworten? Es geht im Browser, ohne Anmeldung:\n\n{{link}}\n\nAm Ende speicherst du eine Datei und schickst sie mir zurück.\n\nDanke!\n{{from}}",
    linkHint:
      "Die Fragen stecken im Link selbst ({{count}} Zeichen). Wer den Link hat, kann sie lesen; schicken Sie ihn nur an die Person, die antworten soll.",
    private:
      "Kein Server speichert Fragen oder Antworten. Der Teil hinter „#“ wird vom Browser nie verschickt, und die Antworten kommen als Datei zu Ihnen.",
    step1: "Link erstellen und verschicken, etwa per E-Mail oder Messenger.",
    step2: "Die Antworten kommen als Datei zurück.",
    step3:
      "„Antworten öffnen“ zeigt sie als Entwurf: Sie wählen, was in den Stammbaum kommt.",
    openAnswers: "Antworten öffnen",
    notAnswers: "Diese Datei enthält keine Antworten auf einen Fragebogen.",
  },
  answers: {
    title: "Antworten von {{name}}",
    person: "Zuordnen zu",
    lead_one:
      "{{name}} hat {{count}} Frage zu {{about}} beantwortet. Wählen Sie, was in den Stammbaum kommt.",
    lead_other:
      "{{name}} hat {{count}} Fragen zu {{about}} beantwortet. Wählen Sie, was in den Stammbaum kommt.",
    take: "Als Notiz übernehmen",
    photos_one: "{{count}} Foto",
    photos_other: "{{count}} Fotos",
    takePhotos: "Fotos übernehmen",
    photosTaken: "Fotos übernommen",
    sourceTitle: "Fragebogen, beantwortet von {{name}} ({{date}})",
    saveHint:
      "Sichern legt jede gewählte Antwort als Notiz an und die Quelle „{{source}}“ mit dem ganzen Text als Beleg.",
    none: "Keine Antworten geöffnet",
    noneHint: "Öffnen Sie unter „Erinnerungen einsammeln“ eine Antwortdatei.",
  },
  answer: {
    kicker: "Fragen von {{from}}",
    title: "Erinnerungen an {{about}}",
    intro:
      "{{from}} sammelt Erinnerungen an {{about}} für die Familiengeschichte. Beantworte, was du weißt. Jede Antwort hilft, auch eine kurze, und Fragen ohne Antwort kannst du einfach leer lassen.",
    private:
      "Deine Antworten bleiben auf diesem Gerät, bis du die Datei selbst an {{from}} schickst. Nichts geht an einen Server.",
    yourName: "Dein Name",
    photos: "Fotos und Dokumente",
    photosHint:
      "Fotos werden verkleinert, damit die Datei sich gut verschicken lässt.",
    addPhotos: "Fotos hinzufügen",
    removePhoto: "{{name}} entfernen",
    finish: "Antworten speichern",
    finishHint:
      "Danach schickst du die Datei an {{from}}, zum Beispiel per E-Mail oder Messenger.",
    done: {
      shared: "Danke! Die Antworten sind unterwegs zu {{from}}.",
      saved:
        "Danke! Die Datei liegt jetzt in deinen Downloads. Schicke sie an {{from}}.",
    },
    fileName: "Antworten von {{name}}",
    unreadable: "Dieser Link ist unvollständig",
    unreadableHint:
      "Vielleicht wurde er beim Kopieren abgeschnitten. Bitte lass ihn dir noch einmal schicken.",
  },
};
