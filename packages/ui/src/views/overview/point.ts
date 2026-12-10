import type { FigureSpan } from "@urahn/core";
import { create } from "zustand";

/**
 * The years of the figure pointed at, which the band marks. A store of its
 * own, so that pointing redraws the band and not the page around it.
 */
export const usePointedSpan = create<FigureSpan | null>(() => null);

const point = (span: FigureSpan | null) => {
  usePointedSpan.setState(span, true);
};

/** What makes an element mark `span` on the band while pointed at or focused. */
export const pointHandlers = (span: FigureSpan | null) => ({
  onBlur: () => {
    point(null);
  },
  onFocus: () => {
    point(span);
  },
  onPointerEnter: () => {
    point(span);
  },
  onPointerLeave: () => {
    point(null);
  },
});

/** Forgets the mark, for a band that leaves the page. */
export const clearPointedSpan = () => {
  point(null);
};
