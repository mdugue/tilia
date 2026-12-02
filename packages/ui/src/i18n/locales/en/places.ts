export default {
  problems: {
    name: "A place needs a name.",
    emptyName:
      "One of the further names is empty. Enter the name or remove the row.",
  },
  count_one: "{{count}} place",
  count_other: "{{count}} places",
  delete: {
    children_one: "The place below it moves up one level.",
    children_other: "The {{count}} places below it move up one level.",
    events_one: "One event loses its place.",
    events_other: "{{count}} events lose their place.",
    title: "Delete “{{name}}”?",
  },
  edit: {
    hint: "Names in other languages and from earlier times follow further down.",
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
    events: "Events",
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
    hint: "Asks OpenStreetMap (Nominatim) for the place name.",
    none: "No place with this name was found.",
    results: "Matches",
    search: "Look up coordinates",
  },
  links: {
    gov: "Open in GOV",
    osm: "Open in OpenStreetMap",
  },
  map: {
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
    edit: "Edit name",
    editNamed: "Edit “{{name}}”",
    empty: "No other names yet.",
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
    coordinates: "Coordinates",
    within: "Places within",
  },
  search: "Search places",
  sections: {
    details: "Place details",
  },
  title: "Places",
  tree: {
    eventCount_one: "{{count}} event (including places below)",
    eventCount_other: "{{count}} events (including places below)",
    label: "All places",
  },
} as const;
