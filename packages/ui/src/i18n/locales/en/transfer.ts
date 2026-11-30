export default {
  export: {
    done: "Exported",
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
      description: "GEDCOM 7.0 with media files in a single file.",
      title: "GEDZIP (.gdz)",
    },
    tilia: {
      description:
        "Your whole project, lossless – for Tilia on desktop, web and iPhone.",
      title: "Tilia project file (.tilia)",
    },
    title: "Export",
  },
  import: {
    action: "Import file as a new project…",
    description:
      "A .tilia file, a GEDCOM file (5.5.1 or 7.0) or a GEDZIP becomes a project of its own.",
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
    warnings_one: "{{count}} note",
    warnings_other: "{{count}} notes",
  },
  title: "Import & export",
} as const;
