export default {
  list: {
    all: "All",
    count: "{{shown, number}} of {{total, number}}",
    located: "With coordinates",
    locatedNo: "No coordinates, not on the map",
    locatedShort: "Map",
    locatedYes: "Has coordinates and appears on the map",
    unlocated: "No coordinates",
  },
  picker: {
    create: "Add “{{name}}” as a new place",
    within: "in {{place}}",
  },
  problems: {
    position:
      "These coordinates can’t be read. Enter latitude and longitude, for example “51.016, 13.65”.",
    name: "A place needs a name.",
    emptyName:
      "One of the further names is empty. Enter the name or remove the row.",
  },
  count_one: "{{count, number}} place",
  count_other: "{{count, number}} places",
  delete: {
    children_one: "The place below it moves up one level.",
    children_other: "The {{count}} places below it move up one level.",
    events_one: "One event loses its place.",
    events_other: "{{count}} events lose their place.",
    title: "Delete “{{name}}”?",
  },
  empty: {
    description: "Add the first place, for example a country or a village.",
    title: "No places yet",
  },
  events: {
    note: "You change events on the page of the person or the family.",
    empty: "No event has taken place here yet.",
    more_one: "Show {{count}} more",
    more_other: "Show {{count}} more",
    title: "Events",
  },
  fields: {
    persons: "Persons",
    place: "Place",
    years: "Years",
    govId: "GOV ID",
    position: "Coordinates",
    positionHint: "51.016, 13.65",
    name: "Name",
    parent: "Located in",
    parentNone: "Top level",
    type: "Type",
  },
  geocode: {
    credit: "Data from OpenStreetMap",
    differs: "The match says something else here:",
    failed: "The lookup didn’t work. Are you online?",
    moved:
      "Places are now looked up at {{host}}. Click again if the place name may go there.",
    none: "No place with this name was found.",
    off: "Places can’t be looked up at the moment. Please try again later.",
    results: "Matches",
    search: "Look up place",
    take: "Use this",
    takeNamed: "Use this for {{field}}",
  },
  map: {
    all: "Map of the places",
    regions: "Part of the map",
    approximate:
      "Approximate position: this place has no coordinates of its own, so the enclosing place is shown.",
    label: "Map of {{name}}",
    move: "Is the place somewhere else? Drag the dot to the right spot.",
    put: "Click the map to put the place there.",
  },
  matches_one: "{{count}} match",
  matches_other: "{{count}} matches",
  mode: {
    label: "View",
    list: "List",
    tree: "Tree",
  },
  names: {
    languageShort: "Language",
    add: "Add name",
    description:
      "Historical or foreign-language names, with the period they were in use if you like.",
    language: "Language (e.g. la, pl)",
    name: "Name",
    period: "Period (e.g. from 1350 to 1650)",
    removeNamed: "Remove “{{name}}”",
    title: "Other names",
  },
  new: {
    action: "New place",
    around: "Will be created too: {{places}}",
    description:
      "“Look up place” fills in the type, location and other names. You can also add them later.",
    title: "New place",
  },
  noMatch: {
    description: "No place and no historical name matches the search.",
    title: "No place found",
  },
  moves: {
    from: "Came from",
    label: "Where people came to {{place}} from, and where they went",
    title: "From and to",
    to: "Went to",
  },
  page: {
    withinNote:
      "What lies in this place is set on the page of each of those places.",
    within: "Places within",
  },
  research: {
    gov: "Search GOV",
    govEntry: "Open in GOV",
    matricula: "Church books at Matricula",
    osm: "Open in OpenStreetMap",
    title: "Search elsewhere",
  },
  search: "Search places",
  sections: {
    details: "Place details",
  },
  title: "Places",
  tree: {
    label: "All places",
  },
} as const;
