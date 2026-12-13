export default {
  backup: {
    browser:
      "Save a backup regularly, ideally at the end of each session. It holds all data and media, and you can set the project up from it again at any time.",
    desktop:
      "For a backup, copy the project folder or save a backup file, for example to an external drive.",
    memory:
      "Save a backup before you close or reload the tab. Otherwise your project will be lost.",
  },
  data: {
    browser:
      "In this browser on this device, not in a cloud and not on your other devices. If you clear the browser’s site data, your projects are deleted too.",
    desktop:
      "On your computer. Each project is an ordinary folder with the database and your media. It’s in Documents › Urahn, or wherever you create it.",
    evictable:
      "If storage runs low, the browser may also remove them on its own.",
    fileTip:
      "In Chrome and Edge a project can live in a file on your computer instead, which Urahn keeps up to date after every change.",
    memory:
      "This browser isn’t giving Urahn any lasting storage right now, for example in a private window. Everything stays only until you close or reload the tab.",
    persisted: "The browser has agreed not to remove them on its own.",
  },
  kept: {
    line: "Everything stays on your device, with no account and no cloud.",
    memory:
      "This browser keeps nothing right now: save a backup before you close the tab.",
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
        "A GEDCOM file from Ancestry, MyHeritage or another program.",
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
