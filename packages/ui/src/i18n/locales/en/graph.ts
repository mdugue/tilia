export default {
  canvas: {
    home: "Go to the root person",
    keyboardHint:
      "Tab enters the family tree, the arrow keys go to the nearest person or union. Enter makes a person the root person, Home goes back to them.",
    label: "Family tree of {{name}}",
  },
  card: {
    born: "Born",
    collapseChildren: "Hide children",
    collapseParents: "Hide parents",
    died: "Died",
    editFamily: "Edit family",
    married: "Marriage",
  },
  circle: {
    empty:
      "The entries name nobody outside the family for this person yet: godparents, witnesses and neighbors appear here once they are recorded.",
    label: "Associates of {{name}}",
    often: "{{relation}}, {{count}}×",
    size_one: "Associates: {{count}} person",
    size_other: "Associates: {{count}} people",
    thread: "{{who}}: {{relation}} of {{of}}",
  },
  edge: {
    relation: "Relation to parents: {{relation}}",
    relationFor: "Relation to {{name}}: {{relation}}",
  },
  legend: {
    title: "Legend",
  },
  node: {
    collapseChildren: "Hide the children of {{name}}",
    collapseParents: "Hide the parents of {{name}}",
    expandChildren: "Show the children of {{name}}",
    expandParents: "Show the parents of {{name}}",
    focusSuffix: "root person",
    showChildren_one: "Show {{count}} child",
    showChildren_other: "Show {{count}} children",
    showParents_one: "Show {{count}} parent",
    showParents_other: "Show {{count}} parents",
    unionLabel: "{{type}}: {{partners}}",
    unionLabelYear: "{{type}} {{year}}: {{partners}}",
    unknownPartner: "unknown",
  },
  panel: {
    editAfterSave: "You can edit the profile once the tree is saved.",
    editProfile: "Edit profile",
    title: "Details",
  },
  slot: {
    child: "Child",
    childOf: "Add a child of {{name}}",
    parent: "Parent",
    parentOf: "Add a parent of {{name}}",
    partner: "Partner",
    partnerOf: "Add a partner of {{name}}",
    sibling: "Sibling",
    siblingOf: "Add a sibling of {{name}}",
  },
  status: {
    computing: "Building the family tree…",
    failed: "The family tree can’t be built right now",
    failedHint:
      "The background calculation isn’t available. Try again. All other views keep working.",
    retry: "Try again",
  },
  toolbar: {
    circle: "Associates",
    options: "View",
    partners: "All partners",
    reset: "Reset view",
    siblings: "Siblings",
  },
} as const;
