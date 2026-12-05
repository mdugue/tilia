// Everything the video "Three views of your family" shows and says, per language.
import type { Lang } from "../parts/lang";
import type { TutorialCopy } from "../parts/tutorial";

export type StepId =
  | "tree"
  | "fan"
  | "pedigree"
  | "generations"
  | "root"
  | "back";

export const COPY: Partial<Record<Lang, TutorialCopy<StepId>>> = {
  en: {
    chips: ["Tree", "Fan chart", "Pedigree"],
    gains: [
      "Three views, one click apart",
      "Anyone can be at the center",
      "Every view keeps its place",
      "Free, in your browser",
    ],
    lead: "Urahn shows it three ways:",
    question: ["See your family", "from every side"],
    say: {
      gains:
        "Three views, one click apart. Anyone can be at the center, and every view keeps its place. Free, right in your browser.",
      question:
        "A family tree, a fan chart or a pedigree: Urahn shows your family all three ways.",
      title: "Three ways to see your family.",
    },
    steps: {
      back: {
        caption: "Back to the tree",
        say: "And back to the tree, now around her.",
      },
      fan: {
        caption: "Ancestors as a fan",
        say: "The fan chart shows all ancestors at a glance.",
      },
      generations: {
        caption: "Choose how many generations",
        say: "Pick how many generations to show.",
      },
      pedigree: {
        caption: "The pedigree",
        say: "The pedigree lines them up, generation by generation.",
      },
      root: {
        caption: "Click someone to put them at the center",
        say: "Click someone, and they move to the center.",
      },
      tree: {
        caption: "The family tree",
        say: "The tree shows parents, partners and children.",
      },
    },
    subline: "tree, fan chart and pedigree",
    thumb: {
      lines: ["Tree, fan", "& pedigree"],
      tag: "Three views, one click",
    },
    title: "Three views of your family",
  },
};
