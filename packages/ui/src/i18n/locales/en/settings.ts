export default {
  appearance: {
    dark: "Dark",
    label: "Appearance",
    light: "Light",
    system: "System",
  },
  language: { de: "Deutsch", en: "English", label: "Language" },
  project: {
    homePerson: "Home person",
    homePersonHint: "Used as the focus when the project is opened.",
    name: "Project name",
    rebuildSearch: "Rebuild search index",
    rebuildSearchDone: "The search index was rebuilt",
    section: "Project",
  },
  section: "Display",
  storage: {
    folder: "Project folder on this device",
    memory: "In memory only (not persistent)",
    opfs: "Browser storage (OPFS)",
    section: "Storage",
  },
  title: "Settings",
} as const;
