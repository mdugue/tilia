import { ViewTransition } from "react";
import type { ReactNode } from "react";
import { create } from "zustand";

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
export type MorphKind = "person" | "media";
export type MorphPart = "avatar" | "image";

const useMorphSources = create<Record<string, string>>(() => ({}));

const keyOf = (kind: MorphKind, id: string): string => `${kind}-${id}`;

/** Call when a record is opened from `slot`, before navigating. */
export const markMorph = (kind: MorphKind, id: string, slot: string): void => {
  const key = keyOf(kind, id);
  if (useMorphSources.getState()[key] !== slot) {
    useMorphSources.setState({ [key]: slot });
  }
};

/** The slot of a person box in the tree; a person can stand there twice. */
export const treeSlot = (nodeId: string): string => `tree:${nodeId}`;

const SHARE_CLASS: Record<MorphPart, string> = {
  avatar: "morph",
  image: "morph",
};

interface MorphProps {
  kind: MorphKind;
  id: string;
  part: MorphPart;
  /** Where this instance sits; omit together with `hero` for no morph. */
  slot?: string;
  /** The record's own page: always the target of the morph. */
  hero?: boolean;
  /** One element; it must not be an inline box. */
  children: ReactNode;
}

export const Morph = ({ kind, id, part, slot, hero, children }: MorphProps) => {
  const key = keyOf(kind, id);
  const isSource = useMorphSources(
    (sources) => slot !== undefined && sources[key] === slot
  );
  return (
    <ViewTransition
      default="none"
      name={hero || isSource ? `${part}-${key}` : undefined}
      share={SHARE_CLASS[part]}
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
