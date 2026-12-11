export default {
  explain: "What does “{{term}}” mean?",
  more: "More in the glossary",
  terms: {
    ahnenschwund: {
      text: "The same person appears more than once among the ancestors, usually because relatives married each other. The percentage says how many of the known places are taken by someone who already appears elsewhere.",
      title: "Pedigree collapse",
    },
    beleg: {
      text: "A citation says exactly where a fact comes from: which source, which page, which entry. That way anyone can check the fact later.",
      title: "Citations",
    },
    fanClub: {
      text: "A person's friends, neighbours, colleagues, godparents and witnesses. When an ancestor leads nowhere, these people often point to the next trail. Researchers call it the FAN method.",
      title: "Associates",
    },
    proband: {
      text: "The family tree and the ancestors open with this person, and Urahn calculates kinship from them. Genealogists call them the proband. Choosing someone else doesn't change any record.",
      title: "Home person",
    },
    stiefeltern: {
      text: "A parent's partner from another union that falls within the person's lifetime. Urahn finds them through the families; you don't need to enter them separately.",
      title: "Step-parents",
    },
    verwandtschaftsgrad: {
      text: "It counts the births that link two people. Parents and children are related in the first degree, siblings in the second, first cousins in the fourth.",
      title: "Degree of kinship",
    },
  },
} as const;
