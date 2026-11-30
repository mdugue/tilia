export default {
  create: {
    action: "New project",
    defaultName: "My family",
    nameLabel: "Project name",
    title: "Create a new project",
  },
  delete: {
    confirm: "Delete project",
    description:
      "“{{name}}” will be removed from this device with all its data and media. This cannot be undone.",
    forgetDescription:
      "“{{name}}” will be removed from the list. The folder on disk is kept.",
    title: "Delete project?",
  },
  demo: {
    action: "Load demo project",
    description:
      "Nine generations of the Lindner family – with remarriages, godparents, pedigree collapse and source citations.",
  },
  folder: {
    create: "Create project folder …",
    open: "Open project folder …",
  },
  import: {
    action: "Import a file",
    description: ".tilia archive, GEDCOM (.ged) or GEDZIP (.gdz)",
    drop: "Drop the file here",
  },
  location: { folder: "Folder", opfs: "Stored in the browser" },
  opening: "Opening project …",
  projects: {
    empty: "No projects on this device yet.",
    title: "Your projects",
  },
  tagline: "Family history, local and precise.",
} as const;
