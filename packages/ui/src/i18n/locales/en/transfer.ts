export default {
  backup: {
    action: "Save as file…",
    description:
      "One file with all data, media and the change history. You can open the project from it at any time, on another device too.",
    descriptionInPlace:
      "You choose once where the file goes. After that, Urahn keeps it up to date by itself, and you can open it on another device too.",
    done: "Saved as a file",
    last: "Last saved as a file",
    never: "Never",
    remindAction: "Save",
    remind_one: "{{count}} change is only in this browser so far.",
    remind_other: "{{count}} changes are only in this browser so far.",
    since: "Since then",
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
        "As a project file with all data and media, also for relatives who use Urahn. Deleted entries and the change history stay here.",
      title: "For Urahn on another device",
    },
    withMedia: "Include media files",
    withMediaHint: "Makes a GEDZIP (.gdz), which not every program reads.",
  },
  file: {
    saved: "Saved to {{name}}",
    linked: "Urahn now keeps “{{name}}” up to date",
    leftBehind:
      "The previous file “{{name}}” stays where it is but is no longer updated.",
    readIn: "“{{name}}” is open",
    readInHint:
      "Anything you change now is in this browser only, not in the file yet.",
    nameKept: "The file is still called “{{name}}”.",
    problem: {
      "changed-outside": {
        action: "Overwrite file",
        line: "File changed outside Urahn",
        load: "Load the file’s state",
        text: "“{{name}}” was changed outside Urahn, perhaps on another device. You can load its state, or overwrite the file with what this browser holds.",
      },
      failed: {
        action: "Try again",
        line: "File not saved",
        text: "Urahn couldn’t write “{{name}}”. Another program may be using the file, or the drive may be full. Urahn will try again by itself with your next change.",
      },
      missing: {
        action: "Choose a new location…",
        line: "File can’t be reached",
        text: "Urahn can no longer write “{{name}}”. The file may have been moved or deleted.",
      },
      "not-allowed": {
        action: "Allow access",
        line: "Allow access to the file",
        text: "After the browser restarts, Urahn needs your permission to keep writing “{{name}}”. Until then, new changes stay in the browser only.",
      },
    },
  },
  fileState: {
    apart: {
      text: "The file belongs to the project “{{project}}”. Since the two parted, each was changed on its own, the file last on {{date}}.",
      textUndated:
        "The file belongs to the project “{{project}}”. Since the two parted, each was changed on its own.",
      title: "“{{name}}” went its own way",
    },
    older:
      "“{{name}}” is older than the project here. Urahn opened the newer state.",
    openOld: "Open the old state as a separate project",
    copy: "Open as a separate project",
    merge: "Merge…",
    stay: "Keep working here",
    took: "Loaded the state from “{{name}}”",
  },
  folder: {
    problem: {
      failed: {
        action: "Try again",
        line: "Folder not saved",
        text: "Urahn couldn’t write the latest changes to the project folder. They only last while this tab stays open. Urahn will try again by itself with your next change.",
      },
      missing: {
        action: "Try again",
        line: "Folder can’t be reached",
        text: "Urahn can no longer find the project folder. It may have been moved or deleted, or the drive isn’t connected. The latest changes only last while this tab stays open.",
      },
      "not-allowed": {
        action: "Allow access",
        line: "Allow access to the folder",
        text: "Urahn isn’t allowed to write to the project folder right now. The latest changes only last while this tab stays open.",
      },
    },
  },
  merge: {
    action: "Merge",
    added: "New from the file: {{items}}",
    apart: "Different people",
    base: "The file grew from a version of this tree dated {{date}}. Whatever changed on one side only since then is taken over, deletions included.",
    basis: {
      family: "Found through the family",
      identity: "Same identifier",
      reference: "Same number in the same list",
      similar: "Same name, matching dates",
    },
    changedInFile: "Changed only in the file",
    choice: {
      description:
        "You can make it a project of its own or merge it into the open tree. When merging, you first see what will be added.",
      merge: "Merge into this tree",
      project: "Open as a new project",
      title: "How should “{{name}}” be opened?",
    },
    citeFile: "Add the file as a source",
    citeFileHint:
      "Everything the file adds is cited with a source “{{name}}”. The sources in the file stay as they are.",
    deletedInFile_one: "Deleted in the file ({{count}})",
    deletedInFile_other: "Deleted in the file ({{count}})",
    deletedInFileHint:
      "These people were deleted in the file and haven’t changed here since. Merging removes them unless you keep them.",
    done: "“{{name}}” has been merged",
    familiesRemoved_one:
      "{{count}} family deleted in the file will be removed.",
    familiesRemoved_other:
      "{{count}} families deleted in the file will be removed.",
    fileSource: {
      merged: "Merged on {{date}}.",
      program: "Written with {{program}}.",
      written: "The file is dated {{date}}.",
    },
    keepHere: "Leave it as it is here",
    keepPerson: "Keep",
    known_one: "{{count}} person is already here",
    known_other: "{{count}} people are already here",
    knownNothing: "The file adds nothing new about them.",
    knownWithNew_one: "New details about {{count}} known person",
    knownWithNew_other: "New details about {{count}} known people",
    likely_one: "Probably the same person ({{count}})",
    likely_other: "Probably the same people ({{count}})",
    likelyHint:
      "Urahn recognised these people only by name, dates and family. Anyone who doesn’t match is added as a person of their own.",
    new_one: "New in this tree ({{count}})",
    new_other: "New in this tree ({{count}})",
    newNone: "The file brings no new people.",
    onlyHere_one:
      "{{count}} person exists only in this tree. They stay as they are.",
    onlyHere_other:
      "{{count}} people exist only in this tree. They stay as they are.",
    removed: "Dropped: {{items}}",
    removePerson: "Remove after all",
    same: "The same person after all",
    sameAs: "is here",
    sourcesAdded_one: "{{count}} source from the file will be added.",
    sourcesAdded_other: "{{count}} sources from the file will be added.",
    sourcesKnown_one: "{{count}} source from the file is already here.",
    sourcesKnown_other: "{{count}} sources from the file are already here.",
    stayDeleted_one: "{{count}} person deleted here won’t come back.",
    stayDeleted_other: "{{count}} people deleted here won’t come back.",
    takeChange: "Take the change",
    title: "Merge with {{name}}",
  },
  report: {
    keptHere: "The project is now in this browser.",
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
    kept: {
      groups: {
        contact: "Addresses and contact details: {{count}}",
        languages: "Translations and language details: {{count}}",
        ordinances:
          "Ordinances of The Church of Jesus Christ of Latter-day Saints: {{count}}",
        other: "Other GEDCOM details: {{count}}",
        programs: "Details of other programs: {{count}}",
        submitter: "Submitter of the file: {{count}}",
      },
      hint: "Urahn keeps them in the project and writes them back into the file when you export. You can remove them under “Checks”.",
      summary_one: "One detail from the file is not shown in Urahn",
      summary_other: "{{count}} details from the file are not shown in Urahn",
    },
    format: "GEDCOM {{version}} · {{encoding}}",
    missingMedia_one:
      "One media item is listed without its file. You can add it later under Media.",
    missingMedia_other:
      "{{count}} media items are listed without their files. You can add them later under Media.",
    surnamePrefixes: {
      hint_one:
        "In one name, “von”, “zu” or “van der” is now a prefix: “von Siemens” is filed under S.",
      hint_other:
        "In {{count}} names, “von”, “zu” or “van der” is now a prefix: “von Siemens” is filed under S.",
      label: "Separate surname prefixes from the surname",
    },
    title: "Import complete",
    warnings_one: "{{count}} warning",
    warnings_other: "{{count}} warnings",
  },
  status: {
    file: "Saved to {{name}}",
    fileKept: "Saved to file",
    saving: "Saving…",
    fileSaving: "Saving to {{name}}…",
    local: "In this browser only",
    never: "Not saved as a file yet",
    safe: "Saved as a file {{when}}",
    unsaved_one: "{{count}} change only in the browser",
    unsaved_other: "{{count}} changes only in the browser",
    volatile: "Not stored permanently",
  },
  where: {
    browserRisk:
      "Saved as a file, the project stays safe even if the browser’s data is ever cleared.",
    browser:
      "Kept in this browser. Saved as a file, it stays safe even if the browser’s data is ever cleared.",
    desktop: "Kept as a folder on your computer.",
    evictable:
      "If storage runs low, the browser may also remove it on its own.",
    file: "Safe in the file “{{name}}”. Urahn keeps it up to date by itself.",
    fileKept: "Urahn keeps the file up to date by itself.",
    folder: "Kept in a folder on your computer.",
    memory:
      "This browser isn’t giving Urahn permanent storage right now. The project stays only until you close or reload the tab.",
    persisted: "The browser has promised not to remove it on its own.",
  },
} as const;
