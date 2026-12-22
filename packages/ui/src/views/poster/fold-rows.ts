import { CREASE_ROOM } from "./fold";
import type { FoldFit } from "./fold";
import type { PosterLayout } from "./layout";
import type { Measure } from "./metrics";
import { frameOf, OPTICAL_MIDDLE } from "./register";
import {
  AXIS,
  GAP,
  NAME_PAD,
  ROW,
  stretchTimeline,
  TIMELINE_FONT,
  YEARS_GAP,
  YEARS_SHARE,
} from "./timeline";
import type { TimelineBar } from "./timeline";

/*
 * A timeline on a sheet to fold: its rows are set so that every crease
 * across runs between two of them, and a name that a crease down would
 * cut begins after it, further along its bar.
 */

/** Rows come this much closer than drawn otherwise, never more. */
const LEAST_PITCH = 0.92;

/** How wide a bar's name is with its years, in the drawing's millimetres. */
const nameWidth = ({ strong, text, years }: TimelineBar, measure: Measure) =>
  measure(text, strong) * TIMELINE_FONT +
  (years ? YEARS_GAP + measure(years) * TIMELINE_FONT * YEARS_SHARE : 0);

/** The first crease a text from `from` to `to` touches. */
const creaseIn = (
  creases: readonly number[],
  from: number,
  to: number,
  clear: number
): number | undefined =>
  creases.find((at) => at > from - clear && at < to + clear);

/** Where the bar after each begins in its row: a name may run on up to there. */
const nextInRow = (bars: readonly TimelineBar[]): Map<TimelineBar, number> => {
  const rows = new Map<number, TimelineBar[]>();
  for (const bar of bars) {
    const row = rows.get(bar.row);
    if (row) {
      row.push(bar);
    } else {
      rows.set(bar.row, [bar]);
    }
  }
  const next = new Map<TimelineBar, number>();
  for (const row of rows.values()) {
    const inOrder = row.toSorted((a, b) => a.x0 - b.x0);
    for (const [index, bar] of inOrder.entries()) {
      next.set(bar, inOrder[index + 1]?.x0 ?? Number.POSITIVE_INFINITY);
    }
  }
  return next;
};

/** The pitch at which a panel holds a whole number of rows, if it is near `pitch`. */
const pitchFor = (pitch: number, panel: number): number => {
  const fitted = panel / Math.ceil(panel / pitch);
  return fitted >= ROW * LEAST_PITCH ? fitted : pitch;
};

/** The timeline of `layout` on the sheet of `fit`, and how many names still lie on a crease. */
export const timelineOnFold = (
  layout: PosterLayout,
  fit: FoldFit,
  measure: Measure
): { layout: PosterLayout; crossed: number } => {
  const { height, left, panels, scale, width } = fit;
  if (!layout.timeline) {
    return {
      crossed: 0,
      layout: { ...layout, fold: { left, panels, top: fit.top } },
    };
  }
  const frame = frameOf(layout, width, height);
  const room = frame.room / scale;
  const stretched = stretchTimeline(layout.timeline, room);
  const { rows } = stretched;
  const pitch =
    panels.rows > 1
      ? pitchFor(stretched.pitch, height / panels.rows / scale)
      : stretched.pitch;
  const high = 2 * AXIS + rows * pitch;
  const above = (frame.margin + frame.head) / scale;
  const spare = Math.max(0, room - high);
  const middle = above + spare * OPTICAL_MIDDLE;
  // The rows count from the sheet's top edge, as the creases do: it is a
  // whole number of rows from there to the first one.
  const first = (Math.round((middle + AXIS) / pitch) * pitch - AXIS) * scale;
  const top = panels.rows > 1 ? first : middle * scale;
  const creases = Array.from(
    { length: panels.columns - 1 },
    (_, index) => (((index + 1) * width) / panels.columns - left) / scale
  );
  const clear = CREASE_ROOM / scale;
  const next = nextInRow(stretched.bars);
  let crossed = 0;
  const bars = stretched.bars.map((bar): TimelineBar => {
    const wide = nameWidth(bar, measure);
    const limit = Math.max(bar.x1, (next.get(bar) ?? 0) - GAP) - NAME_PAD;
    let from = bar.x0 + NAME_PAD;
    let crease = creaseIn(creases, from, from + wide, clear);
    while (crease !== undefined && crease + clear < bar.x1) {
      from = crease + clear;
      crease = creaseIn(creases, from + clear, from + wide, clear);
    }
    if (from === bar.x0 + NAME_PAD && crease === undefined) {
      return bar;
    }
    if (crease !== undefined || from + wide > limit) {
      crossed += 1;
      return bar;
    }
    return {
      ...bar,
      nameX: from,
      reach: Math.max(bar.x1, from + wide + NAME_PAD),
    };
  });
  return {
    crossed,
    layout: {
      ...layout,
      fold: { left, panels, top },
      height: high + (layout.foot ?? 0),
      timeline: { ...stretched, bars, height: high, pitch },
    },
  };
};
