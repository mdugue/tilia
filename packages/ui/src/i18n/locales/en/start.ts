export default {
  beta: {
    label: "Beta",
    note: "Urahn is still in beta: things are changing, and bugs are possible.",
  },
  begin: { title: "Start something new" },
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
    action: "Load demo project",
    actionLarge: "Load large family (3,000 people)",
    description:
      "Nine generations of the Lindner family, with remarriages, godparents, pedigree collapse and citations.",
    loading: "Creating the demo project…",
    title: "See a demo",
  },
  folder: {
    create: "New project folder…",
    open: "Open project folder…",
  },
  import: {
    action: "Choose file…",
    description:
      "A project file (.urahn), or data from another program as GEDCOM (.ged) or GEDZIP (.gdz). You can also drag the file here.",
    drop: "Drop file here",
    title: "Import a file",
  },
  native: {
    cannotCreate: "A project folder can’t be created here: {{folder}}",
    createFolderTitle: "Create a new project folder",
    kindGedcom: "GEDCOM file",
    kindGedzip: "GEDZIP archive",
    kindProject: "Urahn project file",
    kindTree: "Family tree data",
    missing:
      "The project folder wasn’t found. It may have been moved or renamed: {{folder}}",
    notProject:
      "“{{folder}}” isn’t an Urahn project. A project folder ends in .urahn and contains the file tree.sqlite.",
    openFolderTitle: "Open project folder",
  },
  location: { folder: "Folder", opfs: "In this browser" },
  opening: "Opening project…",
  projects: {
    empty: "No projects on this device yet.",
    emptyHint: "Begin with a new project, a file or the demo.",
    title: "Open a project",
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
