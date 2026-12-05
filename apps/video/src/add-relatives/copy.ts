// Everything the video "Add relatives" shows and says, per language.
import type { Lang } from "../parts/lang";
import type { TutorialCopy } from "../parts/tutorial";

export type StepId = "tree" | "edit" | "partner" | "child" | "save" | "done";

export const COPY: Record<Lang, TutorialCopy<StepId>> = {
  de: {
    chips: ["Eltern", "Partner", "Kinder", "Geschwister"],
    gains: [
      "Genau an der richtigen Stelle",
      "Neu oder schon im Stammbaum",
      "Gespeichert in einem Schritt",
      "Auch im Profil möglich",
    ],
    lead: "Jeder kommt dorthin, wo er hingehört:",
    question: ["Jemand Neues", "für deinen Stammbaum?"],
    say: {
      gains:
        "Du trägst jeden genau dort ein, wo er hingehört, neu oder schon im Stammbaum. Gespeichert wird in einem Schritt, und rückgängig machen kannst du ihn jederzeit.",
      question:
        "Eltern, Partner, Kinder oder Geschwister: Jeder kommt dorthin, wo er hingehört.",
      title: "Eine Möglichkeit, Verwandte hinzuzufügen.",
    },
    steps: {
      child: {
        caption: "Ein Kind genauso",
        say: "Ein Kind kommt genauso dazu.",
      },
      done: {
        caption: "Deine Familie ist gewachsen",
        say: "Deine Familie ist gewachsen. Auch im Profil kannst du Verwandte hinzufügen.",
      },
      edit: {
        caption: "Wechsle zum Bearbeiten",
        say: "Klick auf Bearbeiten. Freie Plätze zeigen, wo jemand dazukommen kann.",
      },
      partner: {
        caption: "Namen tippen, Enter drücken",
        say: "Wähl einen Platz, tipp einen Namen und drück Enter.",
      },
      save: {
        caption: "Alles auf einmal speichern",
        say: "Dann speichern, und alles ist in einem Schritt übernommen.",
      },
      tree: {
        caption: "Öffne den Stammbaum",
        say: "Öffne den Stammbaum.",
      },
    },
    subline: "direkt im Stammbaum",
    thumb: { lines: ["Verwandte", "hinzufügen"], tag: "Direkt im Stammbaum" },
    title: "Verwandte hinzufügen",
  },
  en: {
    chips: ["Parents", "Partners", "Children", "Siblings"],
    gains: [
      "Right where they belong",
      "New or already in your tree",
      "Saved in one step",
      "Also from any profile",
    ],
    lead: "Each one goes right where they belong:",
    question: ["Found someone new", "for your family tree?"],
    say: {
      gains:
        "Add people right where they belong, new or already in your tree. Everything is saved in one step, and you can undo it any time.",
      question:
        "Parents, partners, children or siblings: each one goes right where they belong.",
      title: "Here's one way to add relatives.",
    },
    steps: {
      child: {
        caption: "A child, the same way",
        say: "A child works the same way.",
      },
      done: {
        caption: "Your family has grown",
        say: "Your family has grown. You can also add relatives on a profile.",
      },
      edit: {
        caption: "Switch to editing",
        say: "Click Edit. Empty places show where someone can go.",
      },
      partner: {
        caption: "Type a name, press Enter",
        say: "Pick a place, type a name and press Enter.",
      },
      save: {
        caption: "Save it all at once",
        say: "Then save, and it's all stored in one step.",
      },
      tree: {
        caption: "Open the family tree",
        say: "Open the family tree.",
      },
    },
    subline: "right in the family tree",
    thumb: { lines: ["Add", "relatives"], tag: "Right in the tree" },
    title: "Add relatives",
  },
};
