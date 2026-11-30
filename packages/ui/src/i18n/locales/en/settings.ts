export default {
  appearance: {
    dark: "Dark",
    label: "Appearance",
    light: "Light",
    system: "Automatic",
  },
  maps: {
    hint: "Maps load their tiles from OpenFreeMap. Switched off, Tilia makes no connection for them.",
    label: "Maps",
    off: "Off",
    on: "On",
  },
  language: { de: "Deutsch", en: "English", label: "Language" },
  project: {
    homePerson: "Home person",
    homePersonHint: "The family tree and ancestors open with this person.",
    name: "Project name",
    rebuildSearch: "Rebuild search index",
    rebuildSearchDone: "Search index rebuilt",
    section: "Project",
  },
  section: "Display",
  storage: {
    folder: "Project folder on this device",
    memory: "In memory only – lost when you close",
    opfs: "Stored in the browser (OPFS)",
    section: "Storage",
  },
  title: "Settings",
} as const;
