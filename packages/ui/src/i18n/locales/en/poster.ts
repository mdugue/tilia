export default {
  title: "Poster",
  empty: "No one for a poster yet",
  emptyHint: "Once there are people in the tree, you can design a poster here.",
  print: "Print or save as PDF",
  aroundWhom: "Around",
  previewLabel: "Preview of the poster “{{title}}”",
  sections: {
    what: "What goes on the poster",
    look: "Design",
    paper: "Paper size",
    print: "Printing",
  },
  scope: {
    label: "Part of the tree",
    ancestors: "Ancestors",
    fan: "Ancestors as a fan",
    descendants: "Descendants",
    all: "Everyone",
    lines: "Every branch as a fan",
  },
  highlight: "Highlight the ancestors of",
  linesHint:
    "Each branch is a fan: its founder in the middle, the descendants outwards. Where the branch's surname already stands in the middle, the fan shows only the given name. In strong colour: the ancestors of {{name}}.",
  linesReadable:
    "On this size, {{percent}} % of the names are at least 6 pt high.",
  laying: "Laying out the fans…",
  layingHint:
    "Every branch gets a fan, and all of them are pushed together as tightly as possible. For a large family this takes a second or two.",
  generations: "Generations",
  generationCount_one: "{{count}} generation",
  generationCount_other: "{{count}} generations",
  natural_one:
    "{{count}} person, about {{width}} × {{height}} cm at full size.",
  natural_other:
    "{{count}} people, about {{width}} × {{height}} cm at full size.",
  allLarge:
    "With everyone, the poster gets very large. On common sizes the names become small; a part of the tree or printing on several sheets helps.",
  titleField: "Title",
  theme: {
    label: "Colours",
    parchment: "Parchment",
    white: "White",
    sage: "Sage",
    night: "Midnight",
  },
  font: {
    label: "Font",
    classic: "Classic",
    modern: "Modern",
    typewriter: "Typewriter",
  },
  subtitle_one: "{{count}} person",
  subtitle_other: "{{count}} people",
  defaultTitle: {
    ancestors: "The ancestors of {{name}}",
    fan: "The ancestors of {{name}}",
    descendants: "The descendants of {{name}}",
  },
  paper: {
    A4: "A4",
    A3: "A3",
    A2: "A2",
    A1: "A1",
    A0: "A0",
    "2A0": "2A0",
    readable: "Readable size",
    "50x70": "50 × 70 cm",
    "70x100": "70 × 100 cm",
  },
  recommended: "Recommended",
  readability: {
    roomy: "lots of space",
    good: "easy to read ({{points}} pt)",
    small: "small ({{points}} pt)",
    tooSmall: "too small ({{points}} pt)",
  },
  paperHint:
    "Easy to read means names of at least 8 pt. Almost any printer takes A4 and A3; larger sizes need a print shop.",
  output: {
    label: "Output",
    sheet: "One sheet at full size",
    A4: "Split onto A4 sheets",
    A3: "Split onto A3 sheets",
  },
  readableInfo:
    "At this size ({{width}} × {{height}} cm) the names are easy to read. Split the poster onto A4 or A3 sheets, or ask a print shop for a print from the roll.",
  sheetInfo: "One PDF in {{paper}}, the way a print shop needs it.",
  tilesInfo_one: "{{count}} sheet of {{paper}}.",
  tilesInfo_other:
    "{{count}} sheets of {{paper}} ({{columns}} × {{rows}}), with crop marks and a 1 cm strip for glueing. A first page shows where each sheet goes.",
  printHint:
    "In the print dialog choose “Actual size” or 100 %, or the measurements will be off.",
  tiles: {
    heading: "{{title}}: how to put the poster together",
    step1:
      "Lay the sheets out by their names: letters from left to right, numbers from top to bottom.",
    step2:
      "On every sheet except those on the far left, cut off the left margin at the marks; on every sheet below the top row, the top margin too.",
    step3:
      "Lay each sheet {{overlap}} cm over its neighbour until the dashed marks sit on the edge, and glue it down.",
    label:
      "Sheet {{name}} · row {{row}} of {{rows}}, column {{column}} of {{columns}}",
  },
};
