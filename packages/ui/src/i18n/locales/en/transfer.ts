export default {
  backup: {
    action: "Save a backup",
    description:
      "One file with all data, media and the change history. It restores the project at any time, on another device too.",
    done: "Backup saved",
    last: "Last backup",
    never: "None yet",
    remindAction: "Back up",
    remind_one: "{{count}} change isn’t backed up yet.",
    remind_other: "{{count}} changes aren’t backed up yet.",
    since: "Since then",
    title: "Backup",
  },
  changes_one: "{{count}} change",
  changes_other: "{{count}} changes",
  desktopApp: {
    hint: "Kept on your computer",
    label: "Urahn for Mac and Windows",
  },
  export: {
    action: "Export",
    excludeLiving: "Leave out living and private people",
    legacy: "Save for older programs",
    legacyHint: "GEDCOM 5.5.1 instead of 7.0, without media files.",
    other: {
      description:
        "As GEDCOM, the exchange format of family history. The change history stays in Urahn.",
      title: "For another program or a website",
    },
    question: "What do you need the file for?",
    title: "Export",
    urahn: {
      description:
        "As a project file with all data, media and the change history. Also for relatives who use Urahn.",
      title: "For Urahn on another device",
    },
    withMedia: "Include media files",
    withMediaHint: "Makes a GEDZIP (.gdz), which not every program reads.",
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
  status: {
    local: "In this browser only",
    never: "No backup yet",
    safe: "Backed up {{when}}",
    unsaved_one: "{{count}} change not backed up",
    unsaved_other: "{{count}} changes not backed up",
    volatile: "Not stored permanently",
  },
  where: {
    browser:
      "Kept in this browser on this device. If you clear the browser’s data, the project is deleted too.",
    desktop: "Kept as a folder on your computer.",
    evictable:
      "If storage runs low, the browser may also remove it on its own.",
    folder: "Kept in a folder on your computer.",
    memory:
      "This browser isn’t giving Urahn permanent storage right now. The project stays only until you close or reload the tab.",
    persisted: "The browser has promised not to remove it on its own.",
  },
} as const;
