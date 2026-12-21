export default {
  actions: {
    compare: "Compare",
    ignore: "Hide",
    openFamily: "View family",
    openMedia: "View media",
    openPerson: "View profile",
    restore: "Show again",
  },
  allClear: {
    hint: "The checks found nothing unusual.",
    ignoredHint_one: "No open findings. {{count}} finding is hidden.",
    ignoredHint_other: "No open findings. {{count}} findings are hidden.",
    title: "Everything adds up",
  },
  fields: {
    check: "Check",
    severity: "Importance",
  },
  filter: {
    duplicates: "Possible duplicates",
    missingSources: "Missing citations",
    person: "Filter by person",
    showIgnored: "Show hidden ({{count}})",
  },
  group: {
    label: "Group",
    noPerson: "No person",
    person: "By person",
    severity: "By importance",
  },
  kept: {
    detail:
      "Urahn keeps them in the project and writes them back into the file when you export. If you don’t need them, you can remove them.",
    keep: "Leave as is",
    remove: "Remove",
    removeDescription_one:
      "The detail is removed from the project and no longer written when you export. Everything Urahn shows stays.",
    removeDescription_other:
      "The {{count}} details are removed from the project and no longer written when you export. Everything Urahn shows stays.",
    removeTitle: "Remove the details Urahn doesn’t show?",
    removed: "Removed",
    title_one: "One detail from GEDCOM files is not shown in Urahn",
    title_other: "{{count}} details from GEDCOM files are not shown in Urahn",
  },
  mergeFamilies: {
    action: "Merge",
    done: "One family: {{first}} and {{second}}",
  },
  merge: {
    action: "Merge",
    description:
      "Both records side by side. Where they differ, you choose what comes first. Highlighted relatives are merged along with them.",
    different: "Different people",
    done: "Merged: {{name}}",
    doneWith_one: "Merged: {{name}} and {{count}} more person",
    doneWith_other: "Merged: {{name}} and {{count}} more people",
    noTwin: "Not listed there",
    parentAndChild:
      "The two are linked as parent and child, so they cannot be merged.",
    portraitOf: "Portrait from record {{number}}: {{name}}",
    rows: {
      child: "Children",
      name: "Name",
      parent: "Parents",
      partner: "Partners",
      portrait: "Portrait",
      sex: "Sex",
    },
    summary:
      "The two records become one. Names and dates you do not choose are kept as further entries, along with all citations, notes and media.",
    title: "The same person?",
    twinOf: "Who is {{name}} in the other record?",
  },
  noMatch: {
    hint: "No finding matches the filters.",
    reset: "Reset filters",
    title: "No matching findings",
  },
  options: {
    button: "Options",
    decrease: "Decrease",
    hint: "The checks run again after every change. The thresholds apply to all projects on this device.",
    increase: "Increase",
    maxAge: "Maximum age (years)",
    maxFatherAge: "Maximum age of the father at birth",
    maxMotherAge: "Maximum age of the mother at birth",
    maxPartnerAgeGap: "Age gap between partners",
    minMarriageAge: "Minimum age at marriage",
    minParentAge: "Minimum age of parents at birth",
    reset: "Reset to defaults",
    thresholds: "Thresholds",
    title: "Check options",
  },
  presets: {
    all: "All",
  },
  running: "Checking your data…",
  severityTitle: {
    error: "Conflicts",
    info: "Suggestions",
    warning: "Anomalies",
  },
  subtitlePersons_one: "{{count}} person",
  subtitlePersons_other: "{{count}} people",
  subtitle_one: "{{count}} finding for {{persons}}",
  subtitle_other: "{{count}} findings for {{persons}}",
  title: "Checks",
} as const;
