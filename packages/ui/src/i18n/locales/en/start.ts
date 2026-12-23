export default {
  beta: {
    label: "Beta",
  },
  create: {
    action: "New project",
    defaultName: "My family",
    description: {
      browser:
        "An empty project in this browser. You can save it as a file on your computer whenever you like.",
      desktop: "An empty project as a folder in Documents › Urahn.",
      memory:
        "An empty project. It stays only until you close or reload the tab.",
    },
    choosePlace: "Choose location…",
    inBrowserHint:
      "The project will be in this browser. You can save it as a file later, too.",
    inFile: "Save to a file on your computer",
    inFileHint:
      "Next, you choose where it goes. After that, Urahn keeps it up to date by itself.",
    nameLabel: "Project name",
    title: "New project",
  },
  delete: {
    confirm: "Delete project",
    description:
      "The project is deleted from this device with all its data and media. Without a backup it can’t be restored.",
    forgetConfirm: "Remove",
    forgetDescription:
      "The project folder stays on your device. You can open it again at any time.",
    forgetTitle: "Remove “{{name}}” from the list?",
    title: "Delete “{{name}}”?",
  },
  demo: {
    large: "Large family",
    actionLarge: "Load large family (3,000 people)",
    loading: "Creating the example family…",
    title: "Look at an example family",
  },
  folder: {
    create: "New project folder…",
    open: "Open project folder…",
  },
  import: {
    action: "Open a file…",
    drop: "Drop file here",
  },
  native: {
    createFolderTitle: "Create a new project folder",
    kindGedcom: "GEDCOM file",
    kindGedzip: "GEDZIP archive",
    kindProject: "Urahn project file",
    kindTree: "Family tree data",
    openFolderTitle: "Open project folder",
    updateAvailable: "Urahn {{version}} is here",
    updateAvailableText:
      "You’re using version {{current}}. Urahn downloads the new version and then restarts. Your projects stay where they are.",
    updateFailed: "The new version couldn’t be installed",
    updateFailedText:
      "You can also download it from urahn.app and install it over the old one.",
    updateLater: "Later",
    updateNone: "Urahn is up to date",
    updateNoneText: "You’re using version {{current}}.",
    updateNow: "Update Now",
    updateOk: "OK",
    updateUnknown: "Checking for a new version failed",
    updateUnknownText: "Check your internet connection and try again later.",
  },
  location: {
    folder: "Folder",
    folderNamed: "Folder “{{name}}”",
    file: "{{name}}",
    opfs: "In this browser",
  },
  projects: {
    current: "Open",
    title: "Your projects",
  },
  storage: {
    browser:
      "Your projects live in this browser. Save them as files so they’re safe on your computer too.",
    desktop:
      "Your projects are folders on this computer. New ones go to Documents › Urahn.",
    memory:
      "This browser isn’t storing anything permanently right now. Save your project as a file before you close the tab.",
    more: "Learn more",
  },
} as const;
