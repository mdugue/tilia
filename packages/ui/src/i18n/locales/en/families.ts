export default {
  detail: {
    addChild: "Add child",
    addEvent: "Add event",
    children: "Children",
    delete: {
      description: "The family’s events are deleted with it. The people stay.",
      title: "Delete this family?",
    },
    frame: {
      addEnd: "Add end",
      addStart: "Add start",
      death: "Death of {{name}}",
      end: "End",
      start: "Start",
      title: "Start and end",
    },
    move: "Move {{name}}",
    relationTo: "Relation of {{child}} to {{parent}}",
    removeChild: {
      label: "Remove {{name}} from the family",
    },
    swapPartners: "Swap places",
    type: "Type of partnership",
  },
  link: {
    description:
      "Search the project for the person, or create them from their name.",
    person: "Person",
    placeholder: "Search people…",
    merged:
      "{{first}} and {{second}} already had a family together. All the children are in it now.",
    refused: {
      "couple-exists": "These two already have a family together.",
      "already-linked": "These two are already linked.",
      "family-full": "This family already has two partners.",
      self: "A person can’t be linked to themselves.",
    },
    submit: "Link",
    title: {
      child: "Add child",
      parent: "Add parent",
      partner: "Add partner",
      sibling: "Add sibling",
    },
  },
  new: {
    coupleExists:
      "{{first}} and {{second}} already have a family together. Here it is.",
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
      until: {
        civil: {
          annulment: "in a civil union until the annulment",
          death: "in a civil union until {{name}} died",
          divorce: "in a civil union until its dissolution",
          separation: "in a civil union until the separation",
        },
        married: {
          annulment: "married until the annulment",
          death: "married until {{name}} died",
          divorce: "married until the divorce",
          separation: "married until the separation",
        },
        together: {
          annulment: "together until the annulment",
          death: "together until {{name}} died",
          divorce: "together until the divorce",
          separation: "together until the separation",
        },
      },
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
    ways: {
      birth: "Birth of {{name}}",
      label: "The paths of {{names}}",
      play: "Play both paths",
      title: "Two paths that meet",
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
  ties: {
    action: "Merge",
    description:
      "The two records of this family say different things about these children. What you choose is kept.",
    inMerge: "The records disagree about these children",
    question: "{{child}} as a child of {{parent}}",
    title: "Which is right?",
  },
  title: "Families",
  unknownPartner: "unknown",
} as const;
