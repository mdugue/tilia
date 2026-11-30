export default {
  citations: {
    count_one: "{{count}} citation",
    count_other: "{{count}} citations",
    empty: "No citation has been recorded from this source yet.",
    new: "New citation",
    noPage: "No page given",
    quality: "Quality",
    title: "Citations",
    unlinked: "Not linked to any record yet",
  },
  delete: {
    description_one:
      "{{count}} citation of this source is deleted with it. You can undo this.",
    description_other:
      "{{count}} citations of this source are deleted with it. You can undo this.",
    title: "Delete “{{title}}”?",
  },
  empty: {
    description:
      "Add the first source, e.g. a parish register or a family bible.",
    title: "No sources yet",
  },
  fields: {
    abbreviation: "Short title",
    author: "Author / creator",
    callNumber: "Call number",
    noRepository: "No archive",
    note: "Note",
    publication: "Publication",
    repository: "Archive",
    text: "Text / description",
    title: "Title",
    type: "Type",
  },
  list: {
    anyType: "All types",
    search: "Search sources",
    withoutRepository: "Without archive",
  },
  new: {
    action: "New source",
    description: "You can add more details and the citations afterwards.",
    title: "New source",
  },
  noMatch: {
    description: "Change the search or the filter.",
    title: "No source found",
  },
  pane: {
    label: "View",
    repositories: "Archives",
    sources: "Sources",
  },
  repositories: {
    count_one: "{{count}} archive",
    count_other: "{{count}} archives",
    delete: {
      description_one:
        "{{count}} source stays but loses its reference to this archive.",
      description_other:
        "{{count}} sources stay but lose their reference to this archive.",
      title: "Delete “{{name}}”?",
    },
    deleteNamed: "Delete “{{name}}”",
    description:
      "Where sources are kept: an archive, parish office, library or private collection.",
    edit: "Edit archive",
    editNamed: "Edit “{{name}}”",
    empty: {
      description:
        "Archives record where a source is kept and how to reach it.",
      title: "No archives yet",
    },
    fields: {
      address: "Address",
      email: "Email",
      name: "Name",
      note: "Note",
      phone: "Phone",
      url: "Website",
    },
    new: "New archive",
    sourceCount_one: "{{count}} source",
    sourceCount_other: "{{count}} sources",
  },
  sections: {
    details: "Source details",
  },
  select: {
    description: "Pick a source on the left to edit its details and citations.",
    title: "No source selected",
  },
  subtitle: "{{sources}} sources · {{citations}} citations",
  title: "Sources",
} as const;
