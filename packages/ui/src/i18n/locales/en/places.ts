export default {
  count_one: "{{count}} place",
  count_other: "{{count}} places",
  delete: {
    description:
      "Places below it ({{children}}) move up one level, {{events}} events lose their place. You can undo this.",
    title: "Delete “{{name}}”?",
  },
  empty: {
    description: "Add the first place, e.g. a country or a village.",
    title: "No places yet",
  },
  events: {
    empty: "No event is recorded at this place yet.",
    more_one: "Show {{count}} more",
    more_other: "Show {{count}} more",
    title: "Events",
  },
  fields: {
    events: "Events",
    govId: "GOV id",
    lat: "Latitude",
    latInvalid: "Number between −90 and 90",
    lng: "Longitude",
    lngInvalid: "Number between −180 and 180",
    name: "Name",
    parent: "Parent place",
    parentNone: "None (top level)",
    type: "Type",
  },
  links: {
    gov: "Open in GOV",
    osm: "Open in OpenStreetMap",
  },
  matches_one: "{{count}} match",
  matches_other: "{{count}} matches",
  mode: {
    label: "Layout",
    list: "List",
    tree: "Tree",
  },
  names: {
    add: "Add name",
    description:
      "Historical or foreign-language names, optionally with the period they were in use.",
    edit: "Edit name",
    editNamed: "Edit “{{name}}”",
    empty: "No other names recorded.",
    language: "Language (e.g. la, pl)",
    name: "Name",
    period: "Valid (e.g. from 1350 to 1650)",
    removeNamed: "Remove “{{name}}”",
    title: "Historical and other names",
  },
  new: {
    action: "New place",
    description:
      "You can add coordinates, a GOV id and other names afterwards.",
    title: "New place",
  },
  noMatch: {
    description: "No place and no historical name matches the search.",
    title: "No place found",
  },
  search: "Search places",
  sections: {
    details: "Details",
  },
  select: {
    description:
      "Pick a place on the left to see its names, coordinates and events.",
    title: "No place selected",
  },
  title: "Places",
  tree: {
    eventCount_one: "{{count}} event (including places below)",
    eventCount_other: "{{count}} events (including places below)",
    label: "Place register",
  },
} as const;
