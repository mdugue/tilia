export default {
  title: "Collect memories",
  questions: {
    childhood: "Where and how did {{about}} grow up?",
    family: "What do you know about the parents and siblings of {{about}}?",
    work: "What did {{about}} do for a living, and what was an ordinary day like?",
    partner: "How did {{about}} and their partner meet?",
    places:
      "Where did {{about}} live? Were there moves, or even an emigration?",
    character: "What was {{about}} like as a person? What was typical?",
    story: "Which story about {{about}} is told again and again in the family?",
    names: "Did {{about}} go by a nickname or a different first name?",
    traditions: "Which recipes, songs or customs remind you of {{about}}?",
    memory: "What is your fondest memory of {{about}}?",
    dates:
      "Do you know dates we're still missing: birth, wedding, death, grave?",
    photos:
      "Are there photos or documents of {{about}}? You can attach them below.",
  },
  compose: {
    about: "Memories of",
    lead: "Ask a relative a few questions about {{about}}. They answer at their own pace in the browser, without an account and without Urahn, and send the answers back to you as a file.",
    to: "Who gets the questions?",
    toPlaceholder: "Aunt Hilda",
    from: "Your name",
    fromPlaceholder: "As the family knows you",
    questions: "Questions",
    own: "Your own questions",
    ownPlaceholder: "One question per line",
    create: "Create link",
    link: "Link to the questions",
    copy: "Copy",
    copied: "Link copied",
    share: "Share…",
    mail: "By email",
    shareText: "A few questions about {{about}}",
    mailSubject: "A few questions about {{about}}",
    mailBody:
      "Dear {{to}},\n\nI'm collecting memories of {{about}} for our family history. Would you answer a few questions? It works in the browser, no sign-up needed:\n\n{{link}}\n\nAt the end you save a file and send it back to me.\n\nThank you!\n{{from}}",
    linkHint:
      "The questions are inside the link itself ({{count}} characters). Anyone with the link can read them, so send it only to the person who should answer.",
    private:
      "No server stores the questions or the answers. Browsers never send the part after “#”, and the answers reach you as a file.",
    step1: "Create the link and send it, by email or messenger.",
    step2: "The answers come back as a file.",
    step3:
      "“Open answers” shows them as a draft: you choose what goes into the tree.",
    openAnswers: "Open answers",
    notAnswers: "This file doesn't contain answers to a question sheet.",
  },
  answers: {
    title: "Answers from {{name}}",
    person: "Assign to",
    lead_one:
      "{{name}} answered {{count}} question about {{about}}. Choose what goes into the tree.",
    lead_other:
      "{{name}} answered {{count}} questions about {{about}}. Choose what goes into the tree.",
    take: "Add as a note",
    photos_one: "{{count}} photo",
    photos_other: "{{count}} photos",
    takePhotos: "Add photos",
    photosTaken: "Photos added",
    sourceTitle: "Questions answered by {{name}} ({{date}})",
    saveHint:
      "Save adds every chosen answer as a note, and the source “{{source}}” with the whole text as a citation.",
    none: "No answers open",
    noneHint: "Open an answers file from “Collect memories”.",
  },
  answer: {
    kicker: "Questions from {{from}}",
    title: "Memories of {{about}}",
    intro:
      "{{from}} is collecting memories of {{about}} for the family history. Answer whatever you know. Every answer helps, even a short one, and you can simply leave questions blank.",
    private:
      "Your answers stay on this device until you send the file to {{from}} yourself. Nothing goes to a server.",
    yourName: "Your name",
    photos: "Photos and documents",
    photosHint: "Photos are made smaller so the file is easy to send.",
    addPhotos: "Add photos",
    removePhoto: "Remove {{name}}",
    finish: "Save answers",
    finishHint:
      "Then send the file to {{from}}, for example by email or messenger.",
    done: {
      shared: "Thank you! The answers are on their way to {{from}}.",
      saved:
        "Thank you! The file is now in your downloads. Send it to {{from}}.",
    },
    fileName: "Answers from {{name}}",
    unreadable: "This link is incomplete",
    unreadableHint:
      "It may have been cut off while copying. Please ask for it again.",
  },
};
