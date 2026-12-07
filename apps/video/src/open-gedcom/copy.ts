// Everything the video "Open a GEDCOM file" shows and says, per language.
import type { Lang } from "../parts/lang";
import type { TutorialCopy } from "../parts/tutorial";

export type StepId = "open" | "drag" | "summary" | "done" | "tree";

export const COPY: Record<Lang, TutorialCopy<StepId>> = {
  de: {
    chips: [
      "Ancestry",
      "MyHeritage",
      "Ahnenblatt",
      "Gramps",
      "Family Tree Maker",
    ],
    file: { detail: "34 Personen", name: "Familie Lindner.ged" },
    gains: [
      "Kein Konto, kein Abo",
      "Deine Daten bleiben bei dir",
      "Nichts geht verloren",
      "Alles jederzeit wieder mitnehmen",
    ],
    lead: "So geben ihn viele Programme heraus:",
    question: ["Dein Stammbaum liegt", "in einer GEDCOM-Datei?"],
    say: {
      gains:
        "Du brauchst kein Konto und kein Abo. Deine Daten bleiben bei dir. Und alles kannst du jederzeit wieder mitnehmen.",
      question:
        "Viele Programme wie Ancestry, MyHeritage oder Ahnenblatt geben deinen Stammbaum so heraus.",
      title: "So öffnest du eine GEDCOM-Datei, kostenlos und ohne Anmeldung.",
    },
    steps: {
      done: {
        caption: "Dein Projekt ist fertig",
        say: "Schon ist dein Projekt angelegt.",
      },
      drag: {
        caption: "Zieh deine Datei hinein",
        say: "Zieh die Datei einfach hinein. „Datei wählen“ geht auch.",
      },
      open: {
        caption: "Öffne Urahn im Browser",
        say: "Öffne Urahn im Browser.",
      },
      summary: {
        caption: "Alles ist angekommen",
        say: "Urahn zeigt dir, was angekommen ist. Auch Unbekanntes bleibt erhalten.",
      },
      tree: {
        caption: "Stöbere in deiner Familie",
        say: "Und da ist deine Familie. Klapp Zweige auf und stöbere in Ruhe.",
      },
    },
    subline: "kostenlos und ohne Anmeldung",
    thumb: { lines: ["GEDCOM-Datei", "öffnen"], tag: "Kostenlos · ohne Konto" },
    title: "GEDCOM-Datei öffnen",
  },
  en: {
    chips: [
      "Ancestry",
      "MyHeritage",
      "RootsMagic",
      "Family Tree Maker",
      "Gramps",
    ],
    file: { detail: "34 people", name: "Lindner family.ged" },
    gains: [
      "No account, no subscription",
      "Your data stays with you",
      "Nothing gets lost",
      "Take it all with you, any time",
    ],
    lead: "Many programs export it this way:",
    question: ["Is your family tree", "in a GEDCOM file?"],
    say: {
      gains:
        "You don't need an account or a subscription. Your data stays with you. And you can take it all with you, any time.",
      question:
        "Programs like Ancestry, MyHeritage or RootsMagic export your family tree this way.",
      title: "Here's how to open a GEDCOM file, free and without signing up.",
    },
    steps: {
      done: {
        caption: "Your project is ready",
        say: "And your project is ready.",
      },
      drag: {
        caption: "Drag your file in",
        say: "Just drag the file in, or use Choose a file.",
      },
      open: {
        caption: "Open Urahn in your browser",
        say: "Open Urahn in your browser.",
      },
      summary: {
        caption: "Everything came through",
        say: "Urahn shows you what came through. Even what it doesn't know is kept.",
      },
      tree: {
        caption: "Explore your family",
        say: "There's your family. Open up branches and take your time.",
      },
    },
    subline: "free, no sign-up",
    thumb: { lines: ["Open a", "GEDCOM file"], tag: "Free · no account" },
    title: "Open a GEDCOM file",
  },
};
