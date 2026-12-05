// Everything the video "Back up and take it along" shows and says, per language.
import type { Lang } from "../parts/lang";
import type { TutorialCopy } from "../parts/tutorial";

export type StepId =
  | "where"
  | "backup"
  | "export"
  | "media"
  | "private"
  | "done";

export const COPY: Partial<Record<Lang, TutorialCopy<StepId>>> = {
  en: {
    gains: [
      "One file with everything",
      "Restores on any device",
      "GEDCOM, photos included",
      "Living people can stay private",
    ],
    lead: "Your tree, safe and free to move:",
    chips: ["Backup", "GEDCOM", "Another device"],
    question: ["Is your family tree", "safe, and can it leave?"],
    say: {
      gains:
        "One file restores everything, on any device. GEDCOM takes your photos along. And if you like, living people stay private.",
      question:
        "Your tree lives on your device. Here's how to keep a copy and take it anywhere.",
      title: "Back up your family tree and take it along.",
    },
    steps: {
      backup: {
        caption: "Save a backup",
        say: "One click saves a backup, with every picture and the whole history.",
      },
      done: {
        caption: "Backed up, and ready to share",
        say: "Backed up, and ready to take along.",
      },
      export: {
        caption: "Export as GEDCOM",
        say: "To use your tree elsewhere, export it as GEDCOM.",
      },
      media: {
        caption: "Include photos and documents",
        say: "Include the media files, so your photos come along. Leaving them out saves space, but drops the pictures.",
      },
      private: {
        caption: "Optional: leave out living people",
        say: "Optional: leave out living people, for example before you share the file.",
      },
      where: {
        caption: "See where your project is kept",
        say: "The status at the bottom shows where your project is kept.",
      },
    },
    subline: "one file, every program",
    thumb: { lines: ["Back up", "your tree"], tag: "One file · any program" },
    title: "Back up and take it along",
  },
};
