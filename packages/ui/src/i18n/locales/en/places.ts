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
    lat: "Latitude",
    latInvalid: "A number from −90 to 90",
    lng: "Longitude",
    lngInvalid: "A number from −180 to 180",
    name: "Name",
    parent: "Located in",
    parentNone: "Top level",
    type: "Type",
  },
  geocode: {
    failed: "The lookup didn’t work. Are you online?",
    none: "No place with this name was found.",
    results: "Matches",
    search: "Look up coordinates",
  },
  map: {
    all: "Map of the places",
    regions: "Part of the map",
    approximate:
      "Approximate position: this place has no coordinates of its own, so the enclosing place is shown.",
    label: "Map of {{name}}",
    none: "No coordinates yet. Enter them below or look them up by the place name.",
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
    description:
      "You can add coordinates, a GOV ID and other names afterwards.",
    title: "New place",
  },
  noMatch: {
    description: "No place and no historical name matches the search.",
    title: "No place found",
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
