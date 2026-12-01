export default {
  canvas: {
    home: "Zur Ausgangsperson",
    keyboardHint:
      "Tab führt in den Stammbaum, die Pfeiltasten gehen zur nächsten Person oder Partnerschaft. Enter macht eine Person zur Ausgangsperson, Pos1 führt zu ihr zurück.",
    label: "Stammbaum von {{name}}",
  },
  card: {
    add: "Hinzufügen",
    addChild: "Kind",
    addParent: "Elternteil",
    addPartner: "Partner",
    born: "Geboren",
    children: "Kinder",
    collapseChildren: "Kinder ausblenden",
    collapseParents: "Eltern ausblenden",
    died: "Gestorben",
    married: "Heirat",
    openFamily: "Familie anzeigen",
    openPerson: "Profil anzeigen",
    parents: "Eltern",
    partners: "Partner",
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
    title: "Details",
  },
  status: {
    computing: "Stammbaum wird aufgebaut …",
    failed: "Der Stammbaum lässt sich gerade nicht aufbauen",
    failedHint:
      "Die Berechnung im Hintergrund ist nicht erreichbar. Versuche es noch einmal. Alle anderen Ansichten funktionieren weiter.",
    retry: "Erneut versuchen",
  },
  toolbar: {
    options: "Ansicht",
    partners: "Alle Partner",
    reset: "Ansicht zurücksetzen",
    siblings: "Geschwister",
  },
} as const;
