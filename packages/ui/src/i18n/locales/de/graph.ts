export default {
  canvas: {
    home: "Zur Ausgangsperson",
    keyboardHint:
      "Tab führt in den Stammbaum, die Pfeiltasten gehen zur nächsten Person oder Partnerschaft. Enter macht eine Person zur Ausgangsperson, Pos1 führt zu ihr zurück.",
    label: "Stammbaum von {{name}}",
  },
  card: {
    born: "Geboren",
    collapseChildren: "Kinder ausblenden",
    collapseParents: "Eltern ausblenden",
    died: "Gestorben",
    editFamily: "Familie bearbeiten",
    married: "Heirat",
  },
  circle: {
    empty:
      "Für diese Person nennen die Einträge noch niemanden außerhalb der Familie: Paten, Trauzeugen und Nachbarn erscheinen hier, sobald sie eingetragen sind.",
    label: "Umfeld von {{name}}",
    often: "{{relation}}, {{count}}×",
    size_one: "Umfeld: {{count}} Mensch",
    size_other: "Umfeld: {{count}} Menschen",
    thread: "{{who}}: {{relation}} von {{of}}",
  },
  edge: {
    relation: "Verhältnis zu den Eltern: {{relation}}",
    relationFor: "Verhältnis zu {{name}}: {{relation}}",
  },
  legend: {
    title: "Legende",
  },
  node: {
    collapseChildren: "Kinder von {{name}} ausblenden",
    collapseParents: "Eltern von {{name}} ausblenden",
    expandChildren: "Kinder von {{name}} einblenden",
    expandParents: "Eltern von {{name}} einblenden",
    focusSuffix: "Ausgangsperson",
    showChildren_one: "{{count}} Kind einblenden",
    showChildren_other: "{{count}} Kinder einblenden",
    showParents_one: "{{count}} Elternteil einblenden",
    showParents_other: "{{count}} Eltern einblenden",
    unionLabel: "{{type}}: {{partners}}",
    unionLabelYear: "{{type}} {{year}}: {{partners}}",
    unknownPartner: "unbekannt",
  },
  panel: {
    editAfterSave:
      "Das Profil kannst du bearbeiten, sobald der Stammbaum gespeichert ist.",
    editProfile: "Profil bearbeiten",
    title: "Details",
  },
  slot: {
    child: "Kind",
    childOf: "Kind von {{name}} hinzufügen",
    parent: "Elternteil",
    parentOf: "Elternteil von {{name}} hinzufügen",
    partner: "Partner",
    partnerOf: "Partner von {{name}} hinzufügen",
    sibling: "Geschwister",
    siblingOf: "Geschwister von {{name}} hinzufügen",
  },
  status: {
    computing: "Stammbaum wird aufgebaut …",
    failed: "Der Stammbaum lässt sich gerade nicht aufbauen",
    failedHint:
      "Die Berechnung im Hintergrund ist nicht erreichbar. Versuche es noch einmal. Alle anderen Ansichten funktionieren weiter.",
    retry: "Erneut versuchen",
  },
  toolbar: {
    circle: "Umfeld",
    options: "Ansicht",
    partners: "Alle Partner",
    reset: "Ansicht zurücksetzen",
    siblings: "Geschwister",
  },
} as const;
