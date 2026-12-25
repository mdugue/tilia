export default {
  backup: {
    account:
      "Save your project as a file now and then, so you have a copy without your account too.",
    browser:
      "Save your project as a file on your computer. In Chrome and Edge, Urahn then keeps that file up to date by itself; in other browsers, save it again at the end of each session.",
    desktop:
      "For a backup, copy the project folder or save the project as a file, for example to an external drive.",
    memory:
      "Save your project as a file before you close or reload the tab. Otherwise it will be lost.",
  },
  data: {
    account:
      "New projects are kept in your account. For now, photos and documents stay on the device you add them on.",
    browser:
      "In this browser on this device, not in a cloud and not on your other devices. If you clear the browser’s site data, your projects are deleted too.",
    desktop:
      "On your computer. Each project is an ordinary folder with the database and your media. It’s in Documents › Urahn, or wherever you create it.",
    evictable:
      "If storage runs low, the browser may also remove them on its own.",
    fileTip:
      "In Chrome and Edge a project can live in a file on your computer instead, which Urahn keeps up to date by itself.",
    memory:
      "This browser isn’t giving Urahn any lasting storage right now, for example in a private window. Everything stays only until you close or reload the tab.",
    persisted: "The browser has agreed not to remove them on its own.",
  },
  kept: {
    account: "Your projects are kept in your account.",
    line: "Everything stays on your device, with no account and no cloud.",
    memory:
      "This browser keeps nothing right now: save your project as a file before you close the tab.",
    more: "Where exactly?",
  },
  language: "Language",
  lead: "This is where your family tree grows, one generation at a time. Where would you like to start?",
  tasks: {
    demo: {
      description: "Eleven generations of the Lindner family.",
    },
    import: {
      description:
        "An Urahn file or a GEDCOM file from Ancestry, MyHeritage or another program.",
      title: "Bring your family tree",
    },
    own: {
      description: "First you, then your parents and grandparents.",
      title: "Start with my family",
    },
  },
  title: "Good to have you here",
  videos: {
    consent: "The videos come from YouTube, but only once you click one.",
    items: {
      addRelatives: "Add relatives",
      backup: "Back up your tree",
      kinship: "How are we related?",
      openGedcom: "Open a GEDCOM file",
      views: "Tree, fan or pedigree",
    },
    language: "In English, with subtitles.",
    play: "Play video:",
    title: "Rather watch first?",
    watchOnYoutube: "Watch on YouTube",
  },
} as const;
