import type { FigureSpan } from "@urahn/core";
import { create } from "zustand";

/** What the band marks for the figure pointed at. */
export interface BandMark {
  /** The years the figure belongs to, shaded. */
  span: FigureSpan | null;
  /** The persons it is about, whose births are fine ticks. */
  personIds: readonly string[];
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

/** A figure as the band marks it; nothing for one without years or persons. */
export const markOf = (figure: {
  span: FigureSpan | null;
  marked: readonly string[];
}): BandMark | null =>
  figure.span || figure.marked.length > 0
    ? { personIds: figure.marked, span: figure.span }
    : null;

/** One life: its years shaded, its birth ticked. */
export const lifeMark = (life: {
  personId: string;
  span: FigureSpan;
}): BandMark => ({ personIds: [life.personId], span: life.span });
