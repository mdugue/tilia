export default {
  detail: {
    addChild: "Add child",
    addEvent: "Add event",
    addPartner: "Add",
    children: "Children",
    delete: {
      description: "The family’s events are deleted with it. The people stay.",
      title: "Delete this family?",
    },
    events: "Family events",
    moveDown: "Move {{name}} down",
    moveUp: "Move {{name}} up",
    noChildren: "No children yet.",
    noEvents: "No events yet. Add the marriage or the banns, for example.",
    partnerActions: "Actions for {{name}}",
    partners: "Partners",
    relationTo: "Relation of {{child}} to {{parent}}",
    removeChild: {
      description:
        "The person stays. Only their link to this family is removed.",
      label: "Remove {{name}} from the family",
      title: "Remove {{name}} from this family?",
    },
    removePartner: {
      description: "The person stays. Their place in this family becomes free.",
      title: "Remove {{name}} from this family?",
    },
    replacePartner: "Replace with another person",
    swapPartners: "Swap places",
    type: "Type of partnership",
  },
  edit: {
    childrenHint:
      "Set the order with the arrows. Every change is saved at once.",
    partnersHint:
      "Removing someone here doesn’t delete the person. Only their place in this family becomes free.",
  },
  link: {
    description:
      "Search the project for the person, or create them from their name.",
    existingPerson: "Link existing person…",
    newPerson: "New person…",
    person: "Person",
    placeholder: "Search people…",
    refused: {
      "already-linked": "These two are already linked.",
      "family-full": "This family already has two partners.",
      self: "A person can’t be linked to themselves.",
    },
    submit: "Link",
    title: {
      child: "Add child",
      parent: "Add parent",
      partner: "Add partner",
    },
  },
  new: {
    action: "New family",
    description:
      "Choose the partners who already exist. Anyone missing can be added in the family afterwards.",
    partner1: "First person",
    partner2: "Second person",
    title: "New family",
  },
  page: {
    elsewhere: "You change this on the page of the family concerned.",
    figures: {
      ages: "Ages at marriage",
      and: "and",
      children_one: "{{count}} child",
      children_other: "{{count}} children",
      diedYoung_one: "one died in childhood",
      diedYoung_other: "{{count}} died in childhood",
      inFamily: "in this family",
      span: "between first and last child",
      untilDeath: "married until {{name}} died",
      untilDivorce: "married until the divorce",
      years_one: "{{count}} year",
      years_other: "{{count}} years",
    },
    generations: {
      openFamily: "View family",
      title: "Parents",
      unknownParents: "Parents unknown",
    },
    otherUnions: "Other unions",
    showInTree: "Show in family tree",
    story: {
      foreign:
        "Greyed-out entries belong to a person. You change them on that person's page.",
      child_birth: "{{name}} is born",
      child_death: "{{name}} dies",
      empty:
        "No events yet. Add a marriage or the children’s births, and their years together appear here.",
      partner_death: "{{name}} dies",
      title: "Their time together",
      yearsIn_one: "after {{count}} year",
      yearsIn_other: "after {{count}} years",
    },
  },
  register: {
    children: "Children",
    empty: "No families yet",
    emptyHint:
      "Families appear on their own as soon as you link parents, partners or children. You can also start one here.",
    marriage: "Marriage",
    noMatch: "No family matches your search.",
    partners: "Partners",
    place: "Place",
    search: "Search families",
    type: "Type",
  },
  title: "Families",
  unknownPartner: "unknown",
} as const;
