// Everything the video "How are two people related?" shows and says, per language.
import type { Lang } from "../parts/lang";
import type { TutorialCopy } from "../parts/tutorial";

export type StepId = "open" | "pick" | "result" | "further";

export const COPY: Partial<Record<Lang, TutorialCopy<StepId>>> = {
  en: {
    chips: ["Second cousin", "Great-uncle", "Brother-in-law"],
    gains: [
      "The right word, at once",
      "Every path between them",
      "Blood, marriage or step",
      "All on your own device",
    ],
    lead: "Urahn finds the word for it:",
    question: ["How exactly are", "you two related?"],
    say: {
      gains:
        "You get the right word at once, and every path between them: by blood, by marriage or as step relatives. All of it on your own device.",
      question:
        "Second cousin, great-uncle, brother-in-law? Urahn finds the word for it.",
      title: "Find out how two people are related.",
    },
    steps: {
      further: {
        caption: "Even eight generations apart",
        say: "Even across eight generations, and every way two people are related.",
      },
      open: {
        caption: "Open Kinship",
        say: "Open Kinship. Your home person is already set.",
      },
      pick: {
        caption: "Choose a second person",
        say: "Choose a second person.",
      },
      result: {
        caption: "See how they're related",
        say: "Urahn names the relationship and shows the path that connects them.",
      },
    },
    subline: "in two clicks",
    thumb: { lines: ["How are we", "related?"], tag: "Find out in two clicks" },
    title: "Kinship",
  },
};
