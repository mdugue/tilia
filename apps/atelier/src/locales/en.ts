import type { Messages } from "@urahn/ui/extension";

export const en: Messages = {
  account: {
    as: "Signed in as {{email}}",
    section: "Account",
    signOut: "Sign out",
  },
  find: {
    adoptLabel: "Add {{name}}",
    adopted: "{{name}} added",
    again: "Search again",
    agrees: "What matches",
    clues: {
      hint: "Only part of this fits. It may be someone else of the same name.",
      title: "Clues to check",
    },
    complete: "All relatives in this entry are already in the tree.",
    confidence: {
      likely: "Probably the same person at {{site}}",
      possible: "Perhaps the same person at {{site}}",
    },
    differs: "What differs",
    doubt: {
      apart: "The two did not live at the same time.",
      parent_age:
        "The parent would have been too young when the child was born.",
      parent_dead: "The child would be born after the parent’s death.",
    },
    failed: "The search is not possible right now. Try again later.",
    intro:
      "Compares the tree with WikiTree, with old newspapers in the Deutsches Zeitungsportal and with files of German archives in the Deutsche Digitale Bibliothek. The name, life dates and closest relatives go to a language model, the search words also to these sites.",
    key: {
      hint: "Your searches run on your own key and are billed to you there. It stays in this browser and goes to the Atelier server only for a search; the server does not store it.",
      label: "Your key for the Vercel AI Gateway",
      noCredit: "The credit on your key is not enough for the search.",
      refused: "The key was not accepted. Remove it and enter another one.",
      remove: "Remove key",
      save: "Remember key",
      where: "Where do I get one?",
    },
    missing: "Relatives missing here",
    noRelatives: "The entry names no relatives.",
    nothing: "Nothing suitable found.",
    notice: {
      adopt: "Cite this",
      adoptLabel: "Cite {{issue}}",
      adopted: "Citation added",
      archive: {
        likely: "Probably this person in an archive file",
        possible: "Perhaps this person in an archive file",
        wording:
          "This is how the archive describes the file ({{site}}). Only the file itself shows what is in it.",
      },
      check: "What would settle it",
      cited: "Cited on this person.",
      contradicts: "What newspapers and files say differently",
      newspaper: {
        likely: "Probably this person in the newspaper",
        possible: "Perhaps this person in the newspaper",
        wording:
          "Text read by machine ({{site}}). Check the wording against the picture of the page.",
      },
      next: "This would settle it: {{check}}",
      page: "p. {{page}}",
      relative: {
        adopt: "Cite on {{name}}",
        cited: "Cited on {{name}}.",
        likely: "Probably {{name}} ({{relation}})",
        possible: "Perhaps {{name}} ({{relation}})",
      },
      supports: "What newspapers and files confirm",
      unsettled: "Not yet certain that this is the same person.",
    },
    objections: "Objections from the second check",
    relation: {
      child: "Child",
      child_F: "Daughter",
      child_M: "Son",
      parent: "Parent",
      parent_F: "Mother",
      parent_M: "Father",
      partner: "Partner",
      partner_F: "Partner",
      partner_M: "Partner",
      sibling: "Sibling",
      sibling_F: "Sister",
      sibling_M: "Brother",
    },
    searching: "Searching… This can take a few minutes.",
    start: "Search for relatives",
    state: {
      contradicts: "The tree has here",
      elsewhere: "Perhaps already in the tree",
    },
    steps: {
      read: "Reading {{what}} at {{site}}",
      review: "Double-checking the matches",
      search: "Searching {{site}} for {{what}}",
    },
    title: "Find relatives",
    unreachable: "{{site}}: no answer. There may still be something there.",
  },
  leads: {
    columns: {
      clues: "Known",
      missing: "Missing",
      name: "Person",
      search: "Search",
    },
    empty: {
      description:
        "This lists deceased persons whose parents are missing and about whom enough is known.",
      title: "No worthwhile search",
    },
    intro:
      "Estimated from your tree alone. Only the search shows whether WikiTree knows the person.",
    missing: {
      both: "Both parents",
      father: "Father",
      mother: "Mother",
      one: "One parent",
    },
    relatives_one: "{{count}} relative",
    relatives_other: "{{count}} relatives",
    search: {
      failed: "Not possible",
      found_one: "{{count}} find",
      found_other: "{{count}} finds",
      nothing: "Nothing found",
      searching: "Searching…",
    },
    title: "Worthwhile searches",
  },
};
