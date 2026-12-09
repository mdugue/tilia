import { openPerson, TREE_ROOT_SLOT } from "../../components/morph";
import {
  PERSON_ATTRIBUTE,
  personCard,
  previewHeld,
} from "../../components/person-card";
import { useCommand, useCommandHint } from "../../keys/commands";
import type { StripCommand } from "../../keys/key-strip";
import { navigate } from "../../state/router";

/**
 * What the tree names in a quiet line at its foot while the keyboard is on
 * it: the few keys that make sense of the arrows, then where all others are.
 */
export const TREE_STRIP_KEYS = [
  "tree.move",
  "tree.root",
  "tree.preview",
  "app.shortcuts",
] as const satisfies readonly StripCommand[];

/** The person whose box or slot on the tree has focus. */
const focusedPerson = (): { element: Element; id: string } | null => {
  const element = document.activeElement?.closest(`[${PERSON_ATTRIBUTE}]`);
  const id = element?.getAttribute(PERSON_ATTRIBUTE);
  return element && id ? { element, id } : null;
};

/**
 * The keys of every tree variant: Space shows or hides the preview of the
 * person in focus, P opens their profile (the root person's when nobody
 * has focus). The arrows, Enter, zoom and Home belong to the canvas; they
 * are named here for the overview.
 */
export const TreeKeys = ({ rootId }: { rootId: string }) => {
  useCommandHint("tree.move");
  useCommandHint("tree.root");
  useCommandHint("tree.zoomIn");
  useCommandHint("tree.zoomOut");
  useCommandHint("tree.fit");
  useCommandHint("tree.home");
  useCommand(
    "tree.preview",
    () => {
      const person = focusedPerson();
      if (!person) {
        return;
      }
      if (personCard.isOpen()) {
        personCard.close();
        return;
      }
      previewHeld(person.element);
    },
    { when: () => focusedPerson() !== null }
  );
  useCommand("tree.profile", () => {
    const person = focusedPerson();
    if (!person || person.id === rootId) {
      openPerson(rootId, TREE_ROOT_SLOT);
      return;
    }
    navigate({ id: person.id, view: "person" });
  });
  return null;
};
