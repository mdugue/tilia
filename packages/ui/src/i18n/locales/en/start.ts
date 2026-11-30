export default {
  begin: { title: "Start something new" },
  create: {
    action: "New project",
    defaultName: "My family",
    description: {
      browser: "An empty project, stored in this browser.",
      desktop: "An empty project as a folder in Documents › Tilia.",
      memory:
        "An empty project. It stays only until you close or reload the tab.",
    },
    nameLabel: "Project name",
    title: "New project",
  },
  delete: {
    confirm: "Delete project",
    description:
      "“{{name}}” will be deleted from this device with all its data and media. This can’t be undone.",
    forgetDescription:
      "“{{name}}” only disappears from this list. The folder on your device stays.",
    title: "Delete project?",
  },
  demo: {
    action: "Load demo project",
    actionLarge: "Load large family (3,000 people)",
    description:
      "Nine generations of the Lindner family – with remarriages, godparents, pedigree collapse and citations.",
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
      "A project file (.tilia), or data from another program as GEDCOM (.ged) or GEDZIP (.gdz). You can also drag the file here.",
    drop: "Drop file here",
    title: "Import a file",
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
      "Your projects live in this browser only. Save a project file regularly.",
    desktop:
      "Your projects are folders on this computer; new ones go to Documents › Tilia.",
    memory:
      "This browser isn’t storing anything permanently right now. Save your project as a project file before you close the tab.",
    more: "Learn more",
  },
  tagline: "Family history that stays with you.",
} as const;
