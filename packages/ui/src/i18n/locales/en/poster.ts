export default {
  plusPapers:
    "A3 and up: free during the beta, probably part of Urahn Plus later",
  plusNote:
    "What is marked “Plus” is free during the beta. It will probably be part of Urahn Plus later.",
  start: {
    plus: "Gestalten is free for everyone during the beta. Some of it, such as posters from A3 up, will probably be part of Urahn Plus later, which is why it carries the “Plus” mark.",
    around: "You start with {{name}}.",
    intro:
      "Your family tree becomes a poster or a card to hang up, give away and print. Pick a form. Person, scope, colours and format can all be set afterwards, at your own pace.",
    kind: {
      fan: "The ancestors as a half circle around one person. Stays compact even with many generations.",
      stems:
        "The whole family on one sheet, each stem as a fan of its own. A large family makes a large poster.",
      timeline: "Lifetimes on a time axis: who lived when, and who knew whom?",
      tree: "The classic: generation by generation, with names and dates.",
    },
    large:
      "With {{persons}} persons, not everything fits legibly on one sheet. So every form starts with a part around this person, which you widen under “Scope”.",
    title: "What would you like to make?",
  },
  title: "Create",
  empty: "No one in the tree yet",
  emptyHint:
    "Once there are people in the tree, you can design posters and cards here.",
  print: "Print",
  moreWays: "Print and other formats",
  savePdf: "Save as PDF",
  smallest: "smallest text {{points}} pt",
  judged: "{{verdict}} · {{points}} pt",
  sheetSize: "{{width}} × {{height}} cm",
  shortNames: {
    label: "Only call name and surname",
  },
  aroundWhom: "Around",
  previewLabel: "Preview of the poster “{{title}}”",
  sections: {
    scope: "Scope",
    build: "Layout",
    who: "Who is on it",
    about: "Guide",
    colours: "Colours",
    look: "Text",
    paper: "Format",
  },
  highlight: "Highlight the ancestors of",
  families: {
    label: "Children under both parents",
  },
  legendShown: "Show the colour legend",
  emptyFields: "Show missing ancestors as empty fields",
  credit: "“urahn.app” small in the corner",
  generations: "Generations",
  generationCount_one: "{{count}} generation",
  generationCount_other: "{{count}} generations",
  natural_one:
    "{{count}} person, about {{width}} × {{height}} cm at full size.",
  natural_other:
    "{{count}} people, about {{width}} × {{height}} cm at full size.",
  titleField: "Title",
  theme: {
    label: "Background",
    parchment: "Parchment",
    white: "White",
    sage: "Sage",
    night: "Midnight",
  },
  font: {
    label: "Font",
    classic: "Classic",
    modern: "Modern",
    grotesque: "Grotesque",
    soft: "Soft",
    elegant: "Elegant",
  },
  subtitle_one: "{{count}} person",
  subtitle_other: "{{count}} people",
  paper: {
    A4: "A4",
    A3: "A3",
    A2: "A2",
    A1: "A1",
    A0: "A0",
    "2A0": "2A0",
    readable: "Readable size",
    "30x40": "30 × 40 cm",
    "40x50": "40 × 50 cm",
    "50x50": "50 × 50 cm",
    "50x70": "50 × 70 cm",
    "61x91": "61 × 91.5 cm",
    "70x100": "70 × 100 cm",
  },
  recommended: "Recommended",
  output: {
    label: "Output",
    sheet: "One sheet at full size",
    shop: "For a print shop, with bleed",
    A4: "Split onto A4 sheets",
    A3: "Split onto A3 sheets",
  },
  readableInfo:
    "At this size ({{width}} × {{height}} cm) the names are easy to read. Split the poster onto A4 or A3 sheets, or ask a print shop for a print from the roll.",
  sheetInfo: "One PDF in {{paper}}, to print at home or at a copy shop.",
  shopInfo:
    "A PDF of {{width}} × {{height}} cm: {{bleed}} mm more on every side, where the paper's colour runs on. So no white edge is left after trimming.",
  tilesInfo_one: "{{count}} sheet of {{paper}}.",
  tilesInfo_other:
    "{{count}} sheets of {{paper}} ({{columns}} × {{rows}}), with crop marks and a 1 cm strip for glueing. A first page shows where each sheet goes.",
  printHint:
    "In the print dialog choose “Actual size” or 100 %, or the measurements will be off.",
  updating: "Redrawing…",
  wall: {
    label: "Show on a wall",
  },
  printHintShop:
    "As a vector PDF with embedded fonts: choose “Print” in the menu, then “Save as PDF” and margins “None”.",
  printHintTiles:
    "The PDF holds every sheet with crop marks, and a first page that shows where each one goes. When printing, choose “Actual size” or 100 %.",
  laying: "One moment, laying out the poster.",
  layingHint: "For a large family this takes a second or two.",
  previewHint:
    "Drag to move the poster, use the mouse wheel or two fingers to zoom.",
  kind: {
    label: "Kind of poster",
    tree: "Family tree",
    fan: "Fan",
    stems: "Stems",
    timeline: "Timeline",
  },
  part: {
    label: "Who goes on the poster",
    ancestors: "Ancestors",
    descendants: "Descendants",
    both: "Both",
    everyone: "Everyone",
  },
  about: {
    tree: "Every person in a box, generation by generation. With “Both”, the ancestors stand above and the descendants below, joined by the person in the middle.",
    fan: "One person in the middle, their ancestors above, their descendants below. Every ring is a generation.",
    stems:
      "Every stem is a fan of its own: its founder in the middle, the descendants outwards. The fans lie close together, so the whole family fits on one sheet.",
    timeline:
      "Every life is a bar from birth to death. Children stand near their parents, couples side by side, and behind them runs the time they lived through. Where a birth or death is only estimated, the bar fades out at that end; anyone who may still be alive runs solid up to today.",
  },
  colours: {
    tone: "Colour",
    toneHint:
      "Fans and stems grow paler outwards, like treetops seen from above.",
    showAll: "Show all {{count}} groups",
    palette: "Colour set",
    palettes: {
      earth: "Earth tones",
      vivid: "Vivid",
      cool: "Cool",
      warm: "Warm",
      mono: "One colour",
    },
    of: "Colour for {{name}}",
    presets: "Suggestions",
    hex: "Colour value",
    hint: "Click a group to give it a colour of its own.",
    reset: "Reset own colours",
  },
  colouring: {
    label: "Colour by",
    origin: "Place of origin",
    stem: "Stem by birth",
    lineage: "Line",
    surname: "Surname",
    born: "Time of birth",
  },
  period: {
    label: "Periods",
    auto: "To suit the family",
    "100": "Centuries",
    "50": "Half centuries",
    "25": "Quarter centuries",
    "10": "Decades",
  },
  legend: {
    branch: "Descendants of {{name}}",
    century: "{{century}}th century",
    side: "Ancestors of {{name}}",
    stem: "The {{name}} stem",
    unknown: "Not recorded",
  },
  childOf: "Child of {{name}}",
  childrenApart_one: "{{count}} child in a tree of its own",
  childrenApart_other: "{{count}} children in trees of their own",
  defaultTitle: {
    ancestors: "The ancestors of {{name}}",
    descendants: "The descendants of {{name}}",
    both: "The family of {{name}}",
    timeline: "{{name}} through the years",
  },
  file: {
    ancestors: "Ancestors of {{name}}",
    descendants: "Descendants of {{name}}",
    both: "Family of {{name}}",
    card: "Card",
    reach_one: "within {{count}} degree",
    reach_other: "within {{count}} degrees",
    shop: "{{paper}} for the print shop",
    tiles_one: "{{paper}} on {{count}} {{sheet}} sheet",
    tiles_other: "{{paper}} on {{count}} {{sheet}} sheets",
  },
  readability: {
    roomy: "roomy",
    good: "easy to read",
    partly: "{{percent}} % at 6 pt or more",
    tooSmall: "too small",
  },
  alone: {
    ancestors:
      "No ancestors of this person have been entered yet. You can pick someone else in the side panel.",
    both: "No relatives of this person have been entered yet. You can pick someone else in the side panel.",
    descendants:
      "No descendants of this person have been entered yet. You can pick someone else in the side panel.",
  },
  register: {
    grid: "Grid squares on the poster",
    howTo:
      "The grid squares are marked around the edge of the poster: letters along the top and bottom, numbers down the sides.",
    open: "View name index",
    subtitle_one: "{{count}} name, by surname",
    subtitle_other: "{{count}} names, by surname",
    title: "Name index",
  },
  undated_one:
    "{{count}} person is missing because no year of theirs is known.",
  undated_other:
    "{{count}} people are missing because no year of theirs is known.",
  era: {
    thirtyYears: "Thirty Years' War",
    sevenYears: "Seven Years' War",
    napoleon: "Napoleonic Wars",
    noSummer: "Year without a summer",
    revolution: "Revolutions of 1848",
    worldWar1: "First World War",
    worldWar2: "Second World War",
    wall: "Berlin Wall",
  },
  export: {
    whole: "PDF in one piece",
    wholeHint: "The whole poster on one page, as a print shop needs it",
    svg: "SVG",
    png: "PNG",
    jpg: "JPEG",
    svgHint:
      "Vector graphic to edit further, in Illustrator, Inkscape or Affinity",
    pictureHint: "Full-size picture at {{dpi}} dpi",
    done: "Poster exported",
    making: "Making the file…",
  },
  guide: {
    title: "How to read the stems",
    exampleLabel: "Example: the stem of {{name}}",
    founder:
      "In the middle stands {{name}}, the earliest known person of this stem. Whoever has no parents in the tree founds a stem and gets a fan of their own.",
    width:
      "Each ring outwards is a generation. A field is as wide as the number of descendants it leads to: {{name}} has the most.",
    rings:
      "The grandchildren stand in the second ring, right above their parents. The fan leaves out the stem's surname, since it already stands in the middle.",
    married:
      "Pale: {{name}} married into the family and stands next to their partner.",
    childrenFather:
      "Children belong to their father's stem, without a father to their mother's.",
    childrenMother:
      "Children belong to their mother's stem, without a mother to their father's.",
    strong: "In strong colour: the ancestors of {{name}}.",
    colour: {
      stem: "The colour shows the stem someone was born into, followed up the chosen line as far as it goes. Whoever married in wears the colour of their own stem, so you can see where two stems meet.",
      origin:
        "The colour shows where a stem comes from: the birthplace of the person in the middle. Stems from the same place lie close together.",
      lineage:
        "The colour shows the line someone belongs to: their own or a parent's, through sons and daughters alike. So every line keeps its colour in other fans too.",
      surname:
        "The colour shows the surname. Whoever married in keeps their colour, so you can see which families joined.",
      born: "The colour shows when someone was born, which turns the rings into a timeline. How long a period is follows the span of the family and can be changed under the colours.",
    },
  },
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
  plan: {
    anyForm: "To suit the sheet",
    anyFormShort: "Placement to suit",
    panels: "{{columns}} × {{rows}} panels",
    paper: {
      "A3-across": "A3 landscape",
      "A3-upright": "A3 portrait",
      "A4-across": "A4 landscape",
      "A4-upright": "A4 portrait",
    },
    side: { label: "View", front: "Front", back: "Back", folded: "Folded" },
    text: {
      label: "Text size",
      compact: "Compact",
      easy: "Comfortable",
      large: "Large",
    },
    cover: "Cover with the title",
    clear: "No name lies on a fold.",
    crossed_one: "{{count}} name lies on a fold.",
    crossed_other: "{{count}} names lie on a fold.",
    back: "The back",
    leftOut_one: "{{count}} name no longer fits in the index.",
    leftOut_other: "{{count}} names no longer fit in the index.",
    tooSmall: "With fewer people the names get larger.",
    howTo: "Letter and number name the panel on the front.",
    printHint:
      "Print on both sides and choose “Actual size” or 100% in the print dialog.",
    unfold: {
      label: "Fold and unfold",
      preview: "Folded: {{title}}",
      closed: "Closed",
      strip: "Pulled apart",
      open: "Open",
      back: "Back",
    },
    motif: {
      label: "Motif",
      lines: "Lines",
      letter: "Initial",
      none: "None",
    },
    ground: {
      label: "Colour of the cover",
      deep: "Dark",
      colour: "Bold",
      paper: "Paper",
    },
    dedication: {
      label: "Dedication",
      example: "For Leonie",
      hint: "Printed on the cover. Several lines make several copies in one PDF, each with its own dedication.",
      most_one:
        "One PDF holds up to {{most}} copies. The last line is left out.",
      most_other:
        "One PDF holds up to {{most}} copies. The last {{count}} lines are left out.",
    },
    bent: "Names set around a ring cross a fold in some places. They stay readable.",
    gaps: {
      title: "Blank spots",
      howTo:
        "People whose parents are still missing. If you know more, write it in here.",
      father: "Father",
      mother: "Mother",
      parent: "Parent",
    },
    lives: {
      title: "Life stories",
      children_one: "{{count}} child",
      children_other: "{{count}} children",
    },
    notes: "Room for notes",
    held_one: "{{held}} of {{count}} person fits on the back.",
    held_other: "{{held}} of {{count}} people fit on the back.",
    nobody: "Nobody on this sheet belongs here.",
    full: "No panel is left for this on the back.",
    blank: "The back stays blank.",
    steps: {
      title: "How to fold it",
      printShort: "Print on both sides, flipped on the short edge.",
      printLong: "Print on both sides, flipped on the long edge.",
      cut: "The map fits on a sheet of {{paper}}. Trim it to size.",
      cutRoll: "The map is printed from the roll. Have it trimmed to size.",
      rows: "Front side up. Fold the sheet upwards at the top horizontal crease, back down at the next one, and so on in a zigzag.",
      columns:
        "Fold the strip to the left at the left crease, to the right at the next one, in a zigzag to the end.",
      turn: "Turn it over. The cover is now in front.",
    },
  },
  format: {
    label: "What to make",
    poster: "Poster",
    plan: "Folding map",
    card: "Card",
  },
  card: {
    summary: {
      folded: "Folded card A5",
      single: "Card A5",
    },
    christmas: "Merry Christmas",
    greeting: "Warm wishes",
    greetingField: "Greeting",
    lineField: "Line below",
    credit: "“urahn.app” small on the back",
    fold: {
      title: "Print as a folded card",
      front: "Front",
      back: "Back",
      marks: "Fold marks at the edge",
    },
    readability: {
      roomy: "Every name is easy to read; the smallest is {{points}} pt.",
      good: "Every name is easy to read; the smallest is {{points}} pt.",
      partly:
        "{{percent}}% of the names are 6 pt or more, the smallest {{points}} pt. Fewer generations make them larger.",
      tooSmall:
        "Only {{percent}}% of the names are 6 pt or more, the smallest {{points}} pt. Fewer generations or another kind make the card clearer.",
    },
    files: {
      picture: "Front as a picture",
      pictureHint: "As a PNG, to send in a message or by email.",
    },
  },
  pick: {
    hint: "Click the poster to change it in place: a name or stem for its colour and where to go from there, the legend for the colour of a group, the title to rewrite it.",
    previewHint:
      "Drag to move the poster, scroll or use two fingers to zoom. Click a name, the legend or the title to change it.",
    setColour: "Colour from the set",
    defaultTitle: "Suggested title",
    highlight: "Highlight the ancestors of {{name}}",
    descendants: "Highlight the descendants of {{name}}",
    around: "Poster around {{name}}",
    asFan: "Show as a fan",
    colourOf: "Colour of the group “{{name}}”",
  },
  highlightLine: "Highlight one person",
  highlightLineOf: "Ancestors and descendants of",
  highlightAncestors: "Highlight someone's ancestors",
  descent: {
    label: "Stems follow",
    father: "Father's line",
    mother: "Mother's line",
    both: "Both",
  },
  arrangement: {
    label: "Arrangement",
    fill: "Fill the sheet",
    round: "Round",
    rows: "Rows",
    islands: "Islands by colour",
    time: "Timeline",
    undated: "no year",
  },
  ties: {
    label: "Show associates",
  },
  bridges: {
    label: "Show bridges",
  },
  treeForm: {
    label: "Placement",
    classic: "Classic",
    staggered: "Staggered",
    sideways: "Sideways",
    arc: "Arc",
  },
  boxStyle: {
    label: "Boxes",
    filled: "Filled",
    outlined: "Outlined",
    text: "Text only",
  },
  portraits: {
    label: "Show portraits",
  },
  bands: {
    label: "Generation bands",
  },
  fanForm: {
    label: "Placement",
    centred: "Centred",
    tight: "Close fit",
    side: "Turned",
    corner: "From the corner",
  },
  sheet: {
    label: "Sheet",
    auto: "Best fit",
    upright: "Portrait",
    across: "Landscape",
  },
  frame: "Fine frame around the sheet",
  umfeld: {
    label: "Associates as a ring",
  },
  siblings: {
    label: "Siblings",
    none: "None",
    full: "Full siblings",
    all: "All",
    otherParents: "Show their other parents",
  },
  rows: {
    up1: "Parents",
    up2: "Grandparents",
    up3: "Great-grandparents",
    up4: "2× great-grandparents",
    upMore: "{{count}}× great-grandparents",
    down1: "Children",
    down2: "Grandchildren",
    down3: "Great-grandchildren",
    down4: "2× great-grandchildren",
    downMore: "{{count}}× great-grandchildren",
  },
  include: {
    title: "Who else belongs",
    formerPartners: "Earlier partners without shared children",
    inLawAncestors: "Forebears of those who married in",
    stepChildren: "Step and foster children",
    infants: "Children who died as infants",
    unnamed: "Persons without a name",
    livingDates: "Show dates of the living",
  },
  reach: {
    label: "Degree of kinship",
    all: "All relatives",
    first: "To begin with, relatives {{reach}}",
    d1: "1st degree: parents and children",
    d2: "2nd degree: plus grandparents, siblings, grandchildren",
    d3: "3rd degree: plus uncles, aunts, nieces, nephews",
    d4: "4th degree: plus first cousins",
    d5: "5th degree: plus their children",
    d6: "6th degree: plus second cousins",
    left_one: "{{count}} more distant relative is left out.",
    left_other: "{{count}} more distant relatives are left out.",
  },
  cut: {
    branch: "Cut the branch here",
    restore: "Show the branch again",
    notice_one: "{{count}} branch cut",
    notice_other: "{{count}} branches cut",
    clear: "Show all branches",
    title: "Cut branches",
    hint: "Tap a person on the poster to cut their branch.",
  },
  mark: {
    notice: "Descendants of {{name}} highlighted",
    clear: "Remove highlight",
  },
};
