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

/**
 * Forgets that the record was opened from the page at `from`. Called when
 * that page is itself opened out of the record's page: the way there is
 * then a way on, and no longer the way back.
 */
export const forgetMorphSource = (key: string, from: string): void => {
  const { [key]: known, ...rest } = useMorphSources.getState();
  if (known?.from === from) {
    useMorphSources.setState(rest, true);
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

/*
 * A figure that leads into a register narrowed to what it counts (the
 * figures page, the overview). The figure's row is the place the register
 * opens from: it becomes the chip of the filter it set, and the way back
 * shrinks the chip into the row again. One at a time.
 */
interface DrillMark {
  /** The figure's place on the page it stands on. */
  slot: string;
  /** The address of that page. */
  from: string;
  /** The address of the register it leads to. */
  to: string;
  /** The filter field it set there; none when it shows all. */
  field: string | null;
  /**
   * Set once the way back has been taken: the figure still stands named
   * for the motion that lands in it, but no later change is a drill.
   */
  spent?: boolean;
}

export const useDrill = create<{ mark: DrillMark | null }>(() => ({
  mark: null,
}));

export const setDrill = (mark: DrillMark | null): void => {
  useDrill.setState({ mark });
};

export type DrillKind = "drill-open" | "drill-close";

/** Whether a route change follows a figure into its register or comes back. */
export const drillKind = (from: string, to: string): DrillKind | null => {
  const { mark } = useDrill.getState();
  if (!mark || mark.spent) {
    return null;
  }
  if (mark.from === from && mark.to === to) {
    return "drill-open";
  }
  if (mark.to === from && mark.from === to) {
    return "drill-close";
  }
  return null;
};

/** The way back has been taken; the next change forgets the figure. */
export const spendDrill = (): void => {
  const { mark } = useDrill.getState();
  if (mark) {
    setDrill({ ...mark, spent: true });
  }
};

/** Any other way away from the figure's page or its register forgets it. */
export const leaveDrill = (from: string): void => {
  const { mark } = useDrill.getState();
  if (mark && (from === mark.from || from === mark.to)) {
    setDrill(null);
  }
};
