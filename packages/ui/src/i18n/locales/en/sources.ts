export default {
  citations: {
    count_one: "{{count}} citation",
    count_other: "{{count}} citations",
    empty: "No citations from this source yet.",
    new: "New citation",
    noPage: "No page or entry",
    quality: "Reliability",
    title: "Citations",
    unlinked: "Not evidence for anything yet",
  },
  delete: {
    description_one: "One citation from this source is deleted with it.",
    description_other:
      "{{count}} citations from this source are deleted with it.",
    title: "Delete “{{title}}”?",
  },
  empty: {
    description:
      "Add the first source – for example a parish register or a family bible. You record individual entries from it as citations later.",
    title: "No sources yet",
  },
  fields: {
    abbreviation: "Short title",
    author: "Author",
    callNumber: "Call number",
    noRepository: "No archive",
    note: "Note",
    publication: "Published",
    repository: "Archive",
    text: "Text or description",
    title: "Title",
    type: "Type",
  },
  list: {
    anyType: "All types",
    search: "Search sources",
    withoutRepository: "No archive",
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
  repositories: {
    delete: {
      description_one:
        "One source is kept in this archive. It stays, but is no longer assigned to an archive.",
      description_other:
        "{{count}} sources are kept in this archive. They stay, but are no longer assigned to an archive.",
      title: "Delete “{{name}}”?",
    },
    description:
      "Where sources are kept: an archive, parish office, library or private collection.",
    edit: "Edit archive",
    fields: {
      address: "Address",
      email: "Email",
      name: "Name",
      note: "Note",
      phone: "Phone",
      url: "Website",
    },
    new: "New archive",
  },
  sections: {
    details: "Source details",
  },
  select: {
    description: "Choose a source to edit its details and citations.",
    title: "No source selected",
  },
  subtitle: "{{sources}} sources · {{citations}} citations",
  title: "Sources",
} as const;
