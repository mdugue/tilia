export default {
  form: {
    reset: "Reset",
  },
  panels: {
    citations: "Citations",
    media: "Media",
    notes: "Notes",
  },
  persons: {
    columns: {
      age: "Age",
      born: "Born",
      children: "Children",
      citations: "Citations",
      died: "Died",
      name: "Name",
      relatives: "Parents / partner",
    },
    count: "{{shown}} of {{total}}",
    empty: {
      description: "Add the first person or import a GEDCOM file.",
      title: "No people yet",
    },
    filter: {
      anySex: "All sexes",
      anySurname: "All surnames",
      life: "Status",
      lifeOptions: {
        all: "Living and deceased",
        deceased: "Deceased",
        living: "Living",
      },
      phonetic: "Sounds similar",
      phoneticHint:
        "Also finds names that sound alike – for example Meier, Mayer and Meyr (Cologne phonetics).",
      sex: "Sex",
      surname: "Surname",
      withoutSources: "Without citations",
    },
    new: "New person",
    noMatch: {
      description: "Change the search or reset the filters.",
      title: "No one found",
    },
    search: "Search people",
    title: "People",
  },
  record: {
    eventOf: "{{event}} of {{who}}",
    missing: "This record no longer exists.",
  },
  table: {
    count_one: "{{count}} entry",
    count_other: "{{count}} entries",
    resetFilters: "Reset filters",
    reverse: "Reverse order",
    sortBy: "Sort by",
  },
} as const;
