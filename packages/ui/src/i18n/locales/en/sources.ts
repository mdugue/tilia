export default {
  scan: {
    label: "Scans of the source",
    add: "Add scan",
    remove: "Remove scan",
    previous: "Previous scan",
    next: "Next scan",
    position: "{{current}} of {{total}}",
    closer: "Zoom in",
    fit: "Show all",
  },
  problems: {
    title: "A source needs a title.",
  },
  citations: {
    add: "Add citation",
    proves: "Proves",
    more: "More details",
    unlink: "Unlink {{name}}",
    count_one: "{{count}} citation",
    count_other: "{{count}} citations",
    empty: "No citations from this source yet.",
    new: "New citation",
    noPage: "No page or entry",
    quality: "Reliability",
    title: "Citations",
    unlinked: "Not used as evidence yet",
  },
  delete: {
    description_one: "One citation from this source is deleted with it.",
    description_other:
      "{{count}} citations from this source are deleted with it.",
    title: "Delete “{{title}}”?",
  },
  edit: {
    hint: "Title, author and location of the source. Its citations are managed on the source page.",
  },
  empty: {
    description:
      "Add the first source, for example a parish register or a family bible. You record individual entries from it as citations later.",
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
    facts: "Details",
    details: "Source details",
  },
  subtitle: "{{sources}} sources · {{citations}} citations",
  title: "Sources",
} as const;
