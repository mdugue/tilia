export default {
  beta: {
    label: "Beta",
    note: "Urahn is still in beta: things are changing, and bugs are possible.",
  },
  begin: { action: "Get started" },
  create: {
    action: "New project",
    browserOnly: "Create in the browser only",
    chooseFile: "Choose location…",
    defaultName: "My family",
    description: {
      browser: "An empty project, stored in this browser.",
      desktop: "An empty project as a folder in Documents › Urahn.",
      file: "An empty project as a file on your computer.",
      memory:
        "An empty project. It stays only until you close or reload the tab.",
    },
    fileHint:
      "You choose where it goes next, and Urahn keeps the file up to date from then on.",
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
    action: "Import a file…",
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
  location: { folder: "Folder", opfs: "In this browser" },
  opening: "Opening project…",
  projects: {
    empty: "No projects on this device yet.",
    emptyHint:
      "The introduction shows you the ways in: with your own family, with a file from another program or with the example family.",
    title: "Your projects",
  },
  storage: {
    browser:
      "Your projects live in this browser only. Save a backup regularly.",
    desktop:
      "Your projects are folders on this computer. New ones go to Documents › Urahn.",
    memory:
      "This browser isn’t storing anything permanently right now. Save a backup before you close the tab.",
    more: "Learn more",
  },
  tagline: "Family history that stays with you.",
} as const;
