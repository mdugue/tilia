export default {
  appearance: {
    dark: "Dark",
    label: "Appearance",
    light: "Light",
    system: "Automatic",
  },
  maps: {
    hint: "Urahn loads map images from OpenFreeMap. With maps switched off, it makes no connection for them.",
    label: "Maps",
    off: "Off",
    on: "On",
  },
  language: { label: "Language" },
  project: {
    homePerson: "Home person",
    homePersonHint: "The family tree and ancestors open with this person.",
    name: "Project name",
    section: "Project",
  },
  section: "Display",
  storage: {
    folder:
      "In a folder on your device. Urahn writes the database and media straight into it.",
    section: "Storage and backup",
  },
  title: "Settings",
  welcome: {
    atStart: "Show the introduction at every start",
    section: "Introduction",
    show: "Show now",
  },
} as const;
