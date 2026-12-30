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
    anyway: "Export anyway",
    excludeLiving: "Leave out living and private people",
    legacy: "Save for older programs",
    legacyHint: "GEDCOM 5.5.1 instead of 7.0, without media files.",
    other: {
      description:
        "As GEDCOM, the exchange format of family history. The change history stays in Urahn.",
      title: "For another program or a website",
    },
    question: "What do you need the file for?",
    telling_one: "One title still names someone who is left out:",
    telling_other:
      "{{count, number}} titles of pictures and sources still name people who are left out:",
    tellingMore_one: "One more",
    tellingMore_other: "{{count, number}} more",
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
    moveHint: "Shows the file’s folder",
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
    merge: "Import…",
    stay: "Keep working here",
    took: "Loaded the state from “{{name}}”",
  },
  merge: {
    action: "Import",
    title: "Import “{{name}}”",
    into: "Into “{{project}}”",
    fromFile: "In the file",
    here: "Here",
    summary: {
      new_one: "{{count, number}} new person will be added.",
      new_other: "{{count, number}} new people will be added.",
      changed_one: "{{count, number}} known person gets new details.",
      changed_other: "{{count, number}} known people get new details.",
      deleted_one:
        "{{count, number}} person will be removed because they were deleted in the file.",
      deleted_other:
        "{{count, number}} people will be removed because they were deleted in the file.",
      open_one: "{{count, number}} question is open.",
      open_other: "{{count, number}} questions are open.",
      nothing: "The file brings no new people or details.",
      nothingOnPersons: "The file brings nothing new about people.",
      differs_one: "{{count, number}} detail differs.",
      differs_other: "{{count, number}} details differ.",
      records_one: "One place, source or archive gets new details.",
      records_other:
        "{{count, number}} places, sources or archives get new details.",
      base: "The file grew from this tree as it was on {{date}}. What was changed only there since then is taken over, deletions included.",
      sources_one: "{{count, number}} source will be added.",
      sources_other: "{{count, number}} sources will be added.",
      stayDeleted_one:
        "{{count, number}} person who was deleted here won’t come back.",
      stayDeleted_other:
        "{{count, number}} people who were deleted here won’t come back.",
      familiesRemoved_one:
        "{{count, number}} family will be removed because it was deleted in the file.",
      familiesRemoved_other:
        "{{count, number}} families will be removed because they were deleted in the file.",
    },
    tabs: {
      label: "What the file brings",
      ask: "To clarify",
      differs: "Different",
      new: "New",
      changed: "Added to",
      deleted: "Deleted",
      same: "Unchanged",
    },
    ask: {
      lead: "Is this the same person? Anyone you leave open is added as a person of their own. You can still compare and merge the two after the import.",
      reason: {
        birth: "Much of it matches, but the birth differs.",
        death: "Much of it matches, but the death differs.",
        givenName: "Much of it matches, but one of them has more given names.",
        name: "So far only the name suggests it.",
        rival: "Someone else in the file could be this person, too.",
        several: "More than one person here could be meant.",
        surname: "Much of it matches, but the surname differs.",
      },
      same: "Same person",
      two: "Two people",
      noneOfThem: "None of them",
      all: "Choose “Same person” for all",
    },
    differs: {
      lead: "Only one of the two can be right here. If you choose nothing, it stays as it is here. The other one is kept in a note, a different place name as another name.",
      all: "Choose “In the file” for all",
      allHere: "Choose “Here” for all",
      note: "Not chosen when importing: {{value}}",
    },
    search: "Search people",
    assign: {
      action: "Match…",
      done: "Is {{name}} here",
      title: "Who is {{name}} here?",
      undo: "Undo the match",
    },
    facts: {
      parents: "Parents",
      partners: "Partners",
      children: "Children",
      more_one: "{{count, number}} more person",
      more_other: "{{count, number}} more people",
    },
    branch: {
      lead: "You can leave out what you don’t need. If someone is already here, match them.",
      persons_one: "{{count, number}} person",
      persons_other: "{{count, number}} people",
      taken: "{{taken, number}} of {{total, number}} people",
      leave: "Leave out",
      take: "Include after all",
      child_one: "Child of {{names}}",
      child_other: "Children of {{names}} and their families",
      parent_one: "Father or mother of {{names}}",
      parent_other: "Parents of {{names}} and their family",
      partner_one: "Partner of {{names}}",
      partner_other: "Family by marriage of {{names}}",
      apart_one: "Not connected to your tree",
      apart_other: "Not connected to your tree",
    },
    gains: {
      lead: "Where the two differ, both are kept. The one you select comes first.",
      added: "Added: {{items}}",
      removed: "Removed: {{items}}",
      relatives: "Now related to: {{names}}",
      citations_one: "{{count, number}} citation",
      citations_other: "{{count, number}} citations",
      notes_one: "{{count, number}} note",
      notes_other: "{{count, number}} notes",
      media_one: "{{count, number}} picture or document",
      media_other: "{{count, number}} pictures or documents",
      details: "personal details",
      first: "{{value}} that comes first: {{name}}",
      name: "Name",
      changedInFile: "Changed only in the file",
      changedOnBoth: "Changed here and in the file",
      keepHere: "Leave as it is here",
      takeChange: "Take the change",
      apart: "Two people",
      isApart: "Will be added as a person of their own.",
      same: "Same person after all",
    },
    basis: {
      chosen: "Matched by you",
      family: "Recognized by family",
      identity: "Recognized by identifier",
      reference: "Recognized by a shared number",
      similar: "Recognized by name and dates",
    },
    deleted: {
      lead: "These people were deleted in the file and haven’t changed here since. The import removes them unless you keep them.",
      keep: "Keep",
      remove: "Remove after all",
    },
    same: {
      lead: "The file has nothing new about these people.",
      onlyHere_one:
        "{{count, number}} more person is only in this tree and stays as they are.",
      onlyHere_other:
        "{{count, number}} more people are only in this tree and stay as they are.",
    },
    citeFile: "Add the file as a source",
    citeFileHint:
      "You’ll be able to see later what came from “{{name}}”. The sources in the file stay as they are.",
    fileSource: {
      program: "Written with {{program}}.",
      merged: "Imported on {{date}}.",
      written: "The file is from {{date}}.",
    },
    choice: {
      description:
        "You can open it as a project of its own or import it into “{{project}}”. When importing, you first see what it adds.",
      merge: "Import…",
      project: "Open as a separate project",
      title: "What should happen with “{{name}}”?",
    },
    done: {
      title: "“{{name}}” has been imported",
      new_one: "{{count, number}} new person was added.",
      new_other: "{{count, number}} new people were added.",
      changed_one: "{{count, number}} known person has new details.",
      changed_other: "{{count, number}} known people have new details.",
      records_one: "One place, source or archive has new details.",
      records_other:
        "{{count, number}} places, sources or archives have new details.",
      removed_one: "{{count, number}} person was removed.",
      removed_other: "{{count, number}} people were removed.",
      nothing: "The tree is up to date with the file.",
      undo: "Undo import",
      undone: "Import undone",
      later:
        "Something else was changed after the import. Undo those changes first.",
      close: "Done",
      open: "Still open",
      openLead:
        "These pairs could be the same person. Both are in the tree now.",
      compare: "Compare",
      newPersons: "Newly added",
      changedPersons: "Added to",
    },
  },
  report: {
    places_one:
      "Urahn can add coordinates and type to {{count, number}} place.",
    places_other:
      "Urahn can add coordinates and type to {{count, number}} places.",
    placesLink: "View places",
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
    fileSaving: "Saving to {{name}}…",
    local: "In this browser only",
    never: "Not saved as a file yet",
    safe: "Saved as a file {{when}}",
    unsaved_one: "{{count}} change only in the browser",
    unsaved_other: "{{count}} changes only in the browser",
    volatile: "Not stored permanently",
  },
  where: {
    account:
      "Kept in your account. For now, photos and documents are only in this browser.",
    browserRisk:
      "Saved as a file, the project stays safe even if the browser’s data is ever cleared.",
    browser:
      "Kept in this browser. Saved as a file, it stays safe even if the browser’s data is ever cleared.",
    desktop: "Kept as a folder on your computer.",
    evictable:
      "If storage runs low, the browser may also remove it on its own.",
    fileKept: "Urahn keeps the file up to date by itself.",
    memory:
      "This browser isn’t giving Urahn permanent storage right now. The project stays only until you close or reload the tab.",
    persisted: "The browser has promised not to remove it on its own.",
  },
} as const;
