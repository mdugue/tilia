export default {
  backup: {
    action: "Save project file",
    description:
      "Everything in one file: all data, all media and the change history. It restores the project in Urahn completely, on another device too.",
    done: "Saved",
    last: "Last saved {{when}}",
    never: "Never saved from this device",
    title: "Back up",
  },
  export: {
    description:
      "GEDCOM is the exchange format of family history. For your own backup, use the project file.",
    excludeLiving: "Leave out living and private people",
    gedcom551: {
      description:
        "For older programs that can’t read 7.0. Without media files.",
      title: "GEDCOM 5.5.1 (.ged)",
    },
    gedcom7: {
      description: "The current standard. Data only, without media files.",
      title: "GEDCOM 7.0 (.ged)",
    },
    gedzip: {
      description: "Data and media files together in a single file.",
      title: "GEDZIP (.gdz)",
    },
    title: "Export for other programs",
  },
  import: {
    action: "Choose file…",
    description:
      "A project file (.urahn), a GEDCOM file (.ged) or a GEDZIP (.gdz) becomes a new project. The open project stays as it is.",
    title: "Import",
  },
  report: {
    counts: {
      citations: "Citations",
      events: "Events",
      families: "Families",
      media: "Media",
      notes: "Notes",
      persons: "People",
      places: "Places",
      repositories: "Archives",
      sources: "Sources",
    },
    format: "GEDCOM {{version}} · {{encoding}}",
    preserved_one: "{{count}} unknown tag kept unchanged",
    preserved_other: "{{count}} unknown tags kept unchanged",
    title: "Import complete",
    warnings_one: "{{count}} warning",
    warnings_other: "{{count}} warnings",
  },
  title: "Back up, export, import",
} as const;
