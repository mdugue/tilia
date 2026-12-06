export default {
  title: "Poster",
  empty: "Noch niemand für ein Poster",
  emptyHint:
    "Sobald Personen im Stammbaum stehen, lässt sich hier ein Poster gestalten.",
  print: "Drucken oder als PDF sichern",
  aroundWhom: "Rund um",
  previewLabel: "Vorschau des Posters „{{title}}“",
  sections: {
    what: "Was aufs Poster kommt",
    look: "Gestaltung",
    paper: "Papierformat",
    print: "Druck",
  },
  scope: {
    label: "Ausschnitt",
    ancestors: "Vorfahren",
    fan: "Vorfahren als Fächer",
    descendants: "Nachkommen",
    all: "Alle Personen",
    lines: "Alle Linien als Fächer",
  },
  highlight: "Vorfahren hervorheben von",
  linesHint:
    "Jede Linie ist ein Fächer: in der Mitte, wer sie begründet, nach außen die Nachkommen. Steht der Nachname der Linie schon in der Mitte, zeigt der Fächer nur den Vornamen. Kräftig gefärbt: die Vorfahren von {{name}}.",
  linesReadable:
    "Auf diesem Format sind {{percent}} % der Namen mindestens 6 pt groß.",
  laying: "Die Fächer werden gelegt …",
  layingHint:
    "Jede Linie bekommt einen Fächer, und alle werden möglichst dicht zusammengeschoben. Das dauert bei großen Familien ein, zwei Sekunden.",
  generations: "Generationen",
  generationCount_one: "{{count}} Generation",
  generationCount_other: "{{count}} Generationen",
  natural_one:
    "{{count}} Person, in Originalgröße etwa {{width}} × {{height}} cm.",
  natural_other:
    "{{count}} Personen, in Originalgröße etwa {{width}} × {{height}} cm.",
  allLarge:
    "Mit allen Personen wird das Poster sehr groß. Auf den gängigen Formaten werden die Namen klein; ein Ausschnitt oder ein Druck auf mehreren Blättern hilft.",
  titleField: "Titel",
  theme: {
    label: "Farben",
    parchment: "Pergament",
    white: "Weiß",
    sage: "Salbei",
    night: "Nachtblau",
  },
  font: {
    label: "Schrift",
    classic: "Klassisch",
    modern: "Modern",
    typewriter: "Schreibmaschine",
  },
  subtitle_one: "{{count}} Person",
  subtitle_other: "{{count}} Personen",
  defaultTitle: {
    ancestors: "Die Vorfahren von {{name}}",
    fan: "Die Vorfahren von {{name}}",
    descendants: "Die Nachkommen von {{name}}",
  },
  paper: {
    A4: "A4",
    A3: "A3",
    A2: "A2",
    A1: "A1",
    A0: "A0",
    "2A0": "2A0",
    readable: "Lesbar groß",
    "50x70": "50 × 70 cm",
    "70x100": "70 × 100 cm",
  },
  recommended: "Empfehlung",
  readability: {
    roomy: "viel Rand",
    good: "gut lesbar ({{points}} pt)",
    small: "klein ({{points}} pt)",
    tooSmall: "zu klein ({{points}} pt)",
  },
  paperHint:
    "Lesbar heißt: Namen mindestens 8 pt groß. A4 und A3 druckt fast jeder Drucker, größere Formate eine Druckerei oder ein Copyshop.",
  output: {
    label: "Ausgabe",
    sheet: "Ein Blatt in voller Größe",
    A4: "Auf A4-Blätter verteilen",
    A3: "Auf A3-Blätter verteilen",
  },
  readableInfo:
    "In dieser Größe ({{width}} × {{height}} cm) sind die Namen gut lesbar. Verteile das Poster auf A4- oder A3-Blätter, oder frag eine Druckerei nach einem Druck von der Rolle.",
  sheetInfo: "Ein PDF im Format {{paper}}, so wie es eine Druckerei braucht.",
  tilesInfo_one: "{{count}} Blatt {{paper}}.",
  tilesInfo_other:
    "{{count}} Blätter {{paper}} ({{columns}} × {{rows}}), mit Schnittmarken und 1 cm Klebefläche. Vorne liegt eine Seite, die zeigt, welches Blatt wohin gehört.",
  printHint:
    "Im Druckdialog „Tatsächliche Größe“ bzw. 100 % wählen, sonst stimmen die Maße nicht.",
  tiles: {
    heading: "{{title}}: so setzen Sie das Poster zusammen",
    step1:
      "Legen Sie die Blätter nach ihren Namen aus: Buchstaben von links nach rechts, Zahlen von oben nach unten.",
    step2:
      "Schneiden Sie bei jedem Blatt außer denen ganz links den linken Rand an den Marken ab, bei jedem Blatt außer der obersten Reihe auch den oberen Rand.",
    step3:
      "Legen Sie jedes Blatt {{overlap}} cm über seinen Nachbarn, bis die gestrichelten Marken auf der Kante liegen, und kleben Sie es fest.",
    label:
      "Blatt {{name}} · Reihe {{row}} von {{rows}}, Spalte {{column}} von {{columns}}",
  },
};
