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
      title: "No persons yet",
    },
    filter: {
      anySex: "Any sex",
      anySurname: "Any surname",
      life: "Life status",
      lifeOptions: {
        all: "Living and deceased",
        deceased: "Deceased",
        living: "Living",
      },
      phonetic: "Sounds like",
      phoneticHint:
        "Also finds names that sound alike (Cologne phonetics), e.g. Meier, Mayer, Meyr.",
      sex: "Sex",
      surname: "Surname",
      withoutSources: "Without citations",
    },
    new: "New person",
    noMatch: {
      description: "Change the search or reset the filters.",
      title: "No person found",
    },
    search: "Search names",
    title: "Persons",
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
