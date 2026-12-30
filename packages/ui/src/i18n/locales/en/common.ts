export default {
  actions: {
    apply: "Apply",
    cancel: "Cancel",
    close: "Close",
    confirm: "Confirm",
    create: "Create",
    delete: "Delete",
    deleteAsk: "Delete…",
    newTab: "Open in new tab",
    more: "More actions",
    edit: "Edit",
    options: "Options",
    view: "View",
    remove: "Remove",
    save: "Save",
    undo: "Undo",
  },
  plus: {
    mark: "Plus",
    title: "Free during the beta, probably part of Urahn Plus later",
  },
  busy: {
    importing: "Reading the family tree…",
    opening: "Opening the project…",
    preparing: "Preparing the file…",
  },
  canvas: {
    fit: "Zoom to fit",
    fullView: "Show full screen",
    leaveFullView: "Leave full screen",
    pictureHint: "Zoom with + and −, show the original size with 0",
    zoom: "Zoom",
    zoomIn: "Zoom in",
    zoomLevel: "Zoom {{percent}}%",
    zoomOut: "Zoom out",
  },
  count: {
    families_one: "{{count, number}} family",
    families_other: "{{count, number}} families",
    persons_one: "{{count, number}} person",
    persons_other: "{{count, number}} people",
  },
  errors: {
    generic: "That didn’t work",
    notFound: "This record no longer exists.",
  },
  feedback: {
    deleted: "Deleted",
    saved: "Saved",
    undone: "Undone",
  },
  map: {
    failed: "The map could not be loaded.",
    journey: {
      goOn: "Continue",
      pause: "Pause",
      summary_one: "{{count, number}} place",
      summary_other:
        "{{count, number}} places · {{km, number}} km as the crow flies",
    },
    off: "Maps are switched off in the settings.",
    offline: "The map needs an internet connection.",
    unplaced_one: "{{count}} event is at a place without coordinates.",
    unplaced_other: "{{count}} events are at places without coordinates.",
  },
  outbound: {
    fields: {
      birthYear: "year of birth",
      coordinates: "coordinates",
      given: "given name",
      govId: "GOV ID",
      place: "place of birth",
      placeName: "place name",
      placeWithParents: "place name with the places it lies in",
      surname: "surname",
    },
    opens: "Opens {{host}} with: {{fields}}",
    sends: "Sends to {{host}}: {{fields}}",
  },
  problems: {
    "cannot-create": {
      text: "Urahn isn’t allowed to write to this location: {{folder}}",
      title: "A project can’t be created here",
    },
    crash: {
      text: "What was saved is still there. Reload Urahn to carry on.",
      title: "Something went wrong here",
    },
    details: "Details",
    "folder-missing": {
      text: "It may have been moved or renamed: {{folder}}",
      title: "The project folder is no longer there",
    },
    "library-denied": {
      text: "That’s where Urahn creates new projects. Allow access in your computer’s settings, or create the project as a folder somewhere else.",
      title: "Urahn isn’t allowed to use “Documents”",
    },
    "media-missing": {
      text: "Import it under “Media” or drop it there: Urahn recognises it by its file name.",
      title: "The original file is missing from the project",
    },
    "newer-version": {
      text: "This was saved with a newer version of Urahn. Update Urahn and it will open. Until then it stays as it is.",
      title: "This needs a newer Urahn",
    },
    "not-family-file": {
      text: "Urahn reads project files (.urahn) and GEDCOM files (.ged, .gdz).",
      title: "“{{name}}” isn’t a family tree file",
    },
    "not-project": {
      text: "A project folder ends in .urahn and contains the file tree.sqlite.",
      title: "“{{folder}}” isn’t an Urahn project",
    },
    "open-in-tab": {
      text: "Close it there, and it can be deleted.",
      title: "The project is open in another tab",
    },
    "own-file": {
      text: "Choose another file name so that both projects are kept.",
      title: "That file belongs to “{{project}}”",
    },
    "poster-changed": {
      text: "It was changed or closed while the file was being made. Save it again.",
      title: "The poster wasn’t saved",
    },
    "project-not-here": {
      text: "It was deleted, or it is kept in another browser or on another device. That is why you see a different project.",
      title: "The project this link leads to is not here",
    },
    "project-unavailable": {
      text: "Urahn opened another project instead. You can try again from “All projects…” in the project menu.",
      title: "“{{name}}” could not be opened",
    },
    reload: "Reload",
    stalled: {
      text: "This is taking much longer than usual. Reload Urahn: your family trees stay as they are.",
      title: "Urahn isn’t starting",
    },
    start: {
      text: "Reload Urahn. If that doesn’t help, send the details to hello@urahn.app.",
      title: "Urahn couldn’t start",
    },
    "tab-closed": {
      text: "Another tab with Urahn was closed just now. Check whether your change is there, and make it again if not.",
      title: "The change may not have been saved",
    },
    "changed-elsewhere": {
      text: "The latest version is loaded. Take a quick look, then save again.",
      title: "The project has been changed somewhere else",
    },
    "server-unreachable": {
      text: "Check your internet connection and try again.",
      title: "Your account can’t be reached right now",
    },
    "signed-out": {
      text: "Reload the page and sign in again.",
      title: "You’re no longer signed in",
    },
    "tab-unresponsive": {
      text: "Reload or close the other tabs with Urahn, then reload this one.",
      title: "Another tab with Urahn is not responding",
    },
    "storage-full": {
      text: "The change wasn’t saved. Free up some space and try again.",
      title: "This device has run out of space",
    },
    "unreadable-file": {
      text: "The file is damaged or incomplete. Your projects haven’t changed.",
      title: "“{{name}}” can’t be read",
    },
  },
  personPicker: {
    asName: "Enter “{{name}}” as a name only",
    create: "Create “{{name}}”",
    all: "All people",
    childOf: "Child of",
    choose: "Choose a person…",
    found_one: "{{count}} match",
    found_other: "{{count}} matches",
    home: "Home person",
    keys: { close: "close", move: "move", pick: "choose" },
    more: "{{shown}} of {{total}} matches. Keep typing to narrow them down.",
    noMatch: "Nobody matches “{{query}}”.",
    nobody: "No people in this project yet.",
    opened: "Recently viewed",
    partnerOf: "⚭",
    picked: "Recently chosen",
    placeholder: "Surname, given name or call name…",
    soundsAlike: "Similar spelling",
    suggested: "Suggestion",
  },
  sortable: {
    cancel: "{{name}} put back.",
    drop: "{{name}} dropped, position {{position}} of {{total}}.",
    grab: "{{name}} picked up, position {{position}} of {{total}}.",
    hint: "Space picks up, arrow keys move, Space drops, Escape cancels.",
    move: "{{name}}, position {{position}} of {{total}}.",
  },
  unnamed: "Unnamed",
  /** A person without a name. */
  unnamedPerson: "Unnamed",
} as const;
