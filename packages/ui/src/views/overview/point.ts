import type { FigureSpan } from "@urahn/core";
import { create } from "zustand";

/** What the band marks for the figure pointed at. */
export interface BandMark {
  /** The years the figure belongs to, shaded. */
  span: FigureSpan | null;
  /** Years of birth of the persons it is about, each a fine tick. */
  births: readonly number[];
}

/**
 * The mark of the figure pointed at. A store of its own, so that pointing
 * redraws the band and not the page around it.
 */
export const usePointedMark = create<BandMark | null>(() => null);

const point = (mark: BandMark | null) => {
  usePointedMark.setState(mark, true);
};

/** What makes an element mark its figure on the band while pointed at or focused. */
export const pointHandlers = (mark: BandMark | null) => ({
  onBlur: () => {
    point(null);
  },
  onFocus: () => {
    point(mark);
  },
  onPointerEnter: () => {
    point(mark);
  },
  onPointerLeave: () => {
    point(null);
  },
});

/** Forgets the mark, for a band that leaves the page. */
export const clearPointedMark = () => {
  point(null);
};
