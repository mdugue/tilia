export default {
  export: {
    done: "Export finished",
    excludeLiving: "Leave out living and private people",
    gedcom551: {
      description: "For older programs (UTF-8, witnesses as _SHAR).",
      title: "GEDCOM 5.5.1 (.ged)",
    },
    gedcom7: {
      description: "Current standard, without media files.",
      title: "GEDCOM 7.0 (.ged)",
    },
    gedzip: {
      description: "GEDCOM 7.0 with media files in one archive.",
      title: "GEDZIP (.gdz)",
    },
    tilia: {
      description:
        "Complete, lossless project archive for Tilia on desktop, web and iPhone.",
      title: "Tilia archive (.tilia)",
    },
    title: "Export",
  },
  import: {
    action: "Import a file as a new project …",
    description:
      "Imports a .tilia archive, a GEDCOM file (5.5.1 or 7.0) or a GEDZIP as its own project.",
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
      repositories: "Repositories",
      sources: "Sources",
    },
    format: "GEDCOM {{version}} · {{encoding}}",
    preserved_one: "{{count}} unknown tag was preserved unchanged",
    preserved_other: "{{count}} unknown tags were preserved unchanged",
    title: "Import finished",
    warnings_one: "{{count}} note",
    warnings_other: "{{count}} notes",
  },
  title: "Import & export",
} as const;
