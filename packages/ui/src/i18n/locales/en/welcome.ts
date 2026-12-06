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
    folderTip:
      "With a project folder you work directly in a folder on your disk instead.",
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
  lead: "What would you like to start with?",
  reopen: "Show introduction",
  tasks: {
    demo: {
      description: "Nine generations of the Lindner family to try things out.",
      title: "Look at an example family",
    },
    import: {
      description:
        "A GEDCOM file from Ancestry, MyHeritage, Gramps or any other program, or an Urahn project file.",
      title: "Bring a tree from another program",
    },
    own: {
      description: "You add yourself, then your parents and grandparents.",
      title: "Start with my family",
    },
  },
  title: "Welcome to Urahn",
  videos: {
    consent: "A click loads the video from YouTube.",
    items: {
      addRelatives: "Add relatives",
      backup: "Back up your tree",
      kinship: "How are we related?",
      openGedcom: "Open a GEDCOM file",
      views: "Tree, fan or pedigree",
    },
    language: "In English, with subtitles.",
    play: "Play video:",
    title: "Explained in a minute",
    watchOnYoutube: "Watch on YouTube",
  },
} as const;
