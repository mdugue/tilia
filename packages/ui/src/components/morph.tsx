import { ViewTransition } from "react";
import type { ReactNode } from "react";
import { create } from "zustand";

import { navigate } from "../state/router";

/*
 * Shared-element morphs (see docs/adr/009). A record keeps its identity
 * across pages: its portrait glides from where it was pressed to where it
 * stands on the next page, and back. Only the portrait travels; a name
 * changes size, weight and often its wording, so it fades with its page.
 *
 * A view transition name may exist once per page. The record's own page (the
 * `hero`) always carries it; of all the other places a record shows up, only
 * the one that was last pressed does, identified by its `slot`. A slot must
 * be unique per record on a page, so a list that can show a record twice puts
 * the row into the slot ("family:<id>").
 */
const useMorphSources = create<Record<string, string>>(() => ({}));

/** Call when a person is opened from `slot`, before navigating. */
export const markMorph = (personId: string, slot: string): void => {
  if (useMorphSources.getState()[personId] !== slot) {
    useMorphSources.setState({ [personId]: slot });
  }
};

/** Opens a person's page; the portrait in `slot` glides there. */
export const openPerson = (personId: string, slot: string): void => {
  markMorph(personId, slot);
  navigate({ id: personId, view: "person" });
};

/** The slot of a person box in the tree; a person can stand there twice. */
export const treeSlot = (nodeId: string): string => `tree:${nodeId}`;

interface MorphProps {
  personId: string;
  /** Where this instance sits; omit together with `hero` for no morph. */
  slot?: string;
  /** The record's own page: always the target of the morph. */
  hero?: boolean;
  /** One element; it must not be an inline box. */
  children: ReactNode;
}

export const Morph = ({ personId, slot, hero, children }: MorphProps) => {
  const isSource = useMorphSources(
    (sources) => slot !== undefined && sources[personId] === slot
  );
  return (
    <ViewTransition
      default="none"
      name={hero || isSource ? `avatar-person-${personId}` : undefined}
      share="morph"
    >
      {children}
    </ViewTransition>
  );
};

/**
 * A pane whose content is replaced. Give it the record as `key`: the old
 * pane fades and the new one settles in. The child is the pane's own
 * element; React only animates a boundary that has no DOM node around it
 * in the part of the page that changed.
 */
export const PaneSwap = ({ children }: { children: ReactNode }) => (
  <ViewTransition default="none" enter="page-lateral" exit="page-lateral">
    {children}
  </ViewTransition>
);
