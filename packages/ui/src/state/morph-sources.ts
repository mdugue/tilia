import { create } from "zustand";

/*
 * Where a record's page was opened from (docs/adr/009). A record shows up
 * small in many places; the one that was pressed last is its `slot`, and
 * `from` is the address of the page that slot stands on. Kept apart from the
 * router, which asks it what a route change means.
 */
interface MorphMark {
  slot: string;
  /** The address of the page the slot is on. */
  from: string;
}

export const morphKey = (section: string, id: string): string =>
  `${section}-${id}`;

export const useMorphSources = create<Record<string, MorphMark>>(() => ({}));

export const setMorphSource = (key: string, mark: MorphMark): void => {
  const known = useMorphSources.getState()[key];
  if (known?.slot !== mark.slot || known.from !== mark.from) {
    useMorphSources.setState({ [key]: mark });
  }
};

/** A page as the morph sees it: its address and, for a record, its key. */
export interface MorphPage {
  address: string;
  /** `morphKey` of the record whose reading page this is. */
  record: string | null;
}

export type MorphKind = "record-open" | "record-close";

/**
 * Whether a route change opens a record out of the place it was pressed
 * in, or closes it back into that place. Anything else is a page change.
 */
export const morphKind = (from: MorphPage, to: MorphPage): MorphKind | null => {
  const sources = useMorphSources.getState();
  if (to.record && sources[to.record]?.from === from.address) {
    return "record-open";
  }
  if (from.record && sources[from.record]?.from === to.address) {
    return "record-close";
  }
  return null;
};
