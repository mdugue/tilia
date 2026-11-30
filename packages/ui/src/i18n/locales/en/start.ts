export default {
  create: {
    action: "New project",
    defaultName: "My family",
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
    actionLarge: "Load large family (3,000 people)",
    loading: "Creating the demo project…",
    action: "Load demo project",
    description:
      "Nine generations of the Lindner family – with remarriages, godparents, pedigree collapse and citations.",
    title: "Try it out",
  },
  folder: {
    create: "New project folder…",
    open: "Open project folder…",
  },
  import: {
    action: "Import file",
    description: ".tilia file, GEDCOM (.ged) or GEDZIP (.gdz)",
    drop: "Drop file here",
  },
  location: { folder: "Folder", opfs: "Stored in the browser" },
  opening: "Opening project…",
  projects: {
    empty: "No projects on this device yet.",
    title: "Your projects",
  },
  tagline: "Family history that stays with you.",
} as const;
