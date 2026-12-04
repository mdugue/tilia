// Everything the video "Open a GEDCOM file" shows and says, per language.
import type { Lang } from "../parts/lang";

export interface Copy {
  title: string;
  subline: string;
  question: [string, string];
  sourcesLead: string;
  /** Programs the viewer may know their file from. */
  sources: string[];
  /** The file dragged in; its name is also the one the recording imports. */
  file: { name: string; detail: string };
  captions: {
    open: string;
    drag: string;
    summary: string;
    done: string;
    tree: string;
  };
  gains: string[];
  claim: string;
  /** The spoken lines, by the id of their voice file. */
  say: {
    title: string;
    question: string;
    open: string;
    drag: string;
    summary: string;
    done: string;
    tree: string;
    gains: string;
    /** The name alone, on the beat the logo comes in. */
    brand: string;
    /** The claim, slower, a moment later. */
    claim: string;
  };
}

export const COPY: Record<Lang, Copy> = {
  de: {
    captions: {
      done: "Dein Projekt ist fertig",
      drag: "Zieh deine Datei ins Fenster",
      open: "Öffne Urahn im Browser",
      summary: "Alles ist angekommen",
      tree: "Stöbere in deiner Familie",
    },
    claim: "Familienforschung, die bei dir bleibt.",
    file: { detail: "34 Personen", name: "Familie Lindner.ged" },
    gains: [
      "Kein Konto, kein Abo",
      "Deine Daten bleiben bei dir",
      "Nichts geht verloren",
      "Alles jederzeit wieder mitnehmen",
    ],
    question: ["Dein Stammbaum liegt", "in einer GEDCOM-Datei?"],
    say: {
      brand: "Urahn.",
      claim: "Familienforschung, die bei dir bleibt.",
      done: "Schon ist dein Projekt angelegt.",
      drag: "Zieh die Datei einfach ins Fenster.",
      gains:
        "Du brauchst kein Konto und kein Abo. Deine Daten bleiben bei dir. Und alles kannst du jederzeit wieder mitnehmen.",
      open: "Öffne Urahn im Browser.",
      question:
        "Viele Programme wie Ancestry, MyHeritage oder Ahnenblatt geben deinen Stammbaum so heraus.",
      summary:
        "Urahn zeigt dir, was angekommen ist. Auch Unbekanntes bleibt erhalten.",
      title: "So öffnest du eine GEDCOM-Datei, kostenlos und ohne Anmeldung.",
      tree: "Und da ist deine Familie. Klapp Zweige auf und stöbere in Ruhe.",
    },
    sources: [
      "Ancestry",
      "MyHeritage",
      "Ahnenblatt",
      "Gramps",
      "Family Tree Maker",
    ],
    sourcesLead: "So geben ihn viele Programme heraus:",
    subline: "kostenlos und ohne Anmeldung",
    title: "GEDCOM-Datei öffnen",
  },
  en: {
    captions: {
      done: "Your project is ready",
      drag: "Drag your file into the window",
      open: "Open Urahn in your browser",
      summary: "Everything came through",
      tree: "Explore your family",
    },
    claim: "Family history that stays with you.",
    file: { detail: "34 people", name: "Lindner family.ged" },
    gains: [
      "No account, no subscription",
      "Your data stays with you",
      "Nothing gets lost",
      "Take it all with you, any time",
    ],
    question: ["Is your family tree", "in a GEDCOM file?"],
    say: {
      brand: "Urahn.",
      claim: "Family history that stays with you.",
      done: "And your project is ready.",
      drag: "Just drag the file into the window.",
      gains:
        "You don't need an account or a subscription. Your data stays with you. And you can take it all with you, any time.",
      open: "Open Urahn in your browser.",
      question:
        "Programs like Ancestry, MyHeritage or RootsMagic export your family tree this way.",
      summary:
        "Urahn shows you what came through. Even what it doesn't know is kept.",
      title: "Here's how to open a GEDCOM file, free and without signing up.",
      tree: "There's your family. Open up branches and take your time.",
    },
    sources: [
      "Ancestry",
      "MyHeritage",
      "RootsMagic",
      "Family Tree Maker",
      "Gramps",
    ],
    sourcesLead: "Many programs export it this way:",
    subline: "free, no sign-up",
    title: "Open a GEDCOM file",
  },
};
