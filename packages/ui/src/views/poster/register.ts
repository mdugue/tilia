import { entryWidth } from "./colours";
import type { LegendEntry } from "./colours";
import { namesIn } from "./layout";
import type { PosterLayout } from "./layout";
import { panelSize, POSTER_MARGIN, sheetFrame, tileName } from "./paper";
import type { Panels, SheetFrame, SheetWords } from "./paper";
import { rowY } from "./timeline";

/*
 * The name register of a poster: the sheet is divided into squares named
 * like a map (columns A, B, C …, rows 1, 2, 3 …), and every person drawn
 * is listed with the squares where their name stands. Everything in mm on
 * the sheet.
 */

/** About this many squares along the long side of the sheet. */
const ALONG_LONG_SIDE = 12;
/** No more columns than letters. */
const MOST_COLUMNS = 26;

interface PosterGrid {
  /** Where the squares begin and end on the sheet. */
  left: number;
  top: number;
  columns: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
}

/** Where the drawing stands in the room it does not fill: a little above the middle. */
export const OPTICAL_MIDDLE = 0.46;

/** What says which words stand around a drawing. */
type Framed = Pick<PosterLayout, "legend" | "foot" | "footLegend" | "untitled">;

/** The entries of a legend that stands under the drawing, else none. */
export const footLegend = (
  layout: Pick<PosterLayout, "legend" | "foot" | "footLegend">
): readonly LegendEntry[] => {
  if ((layout.foot ?? 0) <= 0) {
    return [];
  }
  return layout.footLegend ?? layout.legend;
};

/** What stands on the sheet around the drawing of `layout`. */
export const wordsAround = (layout: Framed): SheetWords => ({
  legend: footLegend(layout).map(entryWidth),
  untitled: layout.untitled,
});

/** The frame of the sheet a layout goes on, for its title and its legend. */
export const frameOf = (
  layout: Framed,
  width: number,
  height: number
): SheetFrame => sheetFrame(width, height, wordsAround(layout));

/** Height of the drawing alone: a legend under it goes to the sheet's foot. */
export const drawingHeight = (
  layout: Pick<PosterLayout, "height" | "foot">
): number => layout.height - (layout.foot ?? 0);

/**
 * Where the drawing of `layout` stands on a sheet of `width` × `height`:
 * between the title at the head and the legend at the foot, in the middle
 * of the width.
 */
export const drawingOrigin = (
  layout: Framed & Pick<PosterLayout, "width" | "height" | "fold">,
  width: number,
  height: number,
  scale: number
): { left: number; top: number; frame: SheetFrame } => {
  const frame = frameOf(layout, width, height);
  if (layout.fold) {
    // A sheet to fold: the drawing stands where the creases miss its names.
    return { frame, left: layout.fold.left, top: layout.fold.top };
  }
  const spare = Math.max(0, frame.room - drawingHeight(layout) * scale);
  return {
    frame,
    left: (width - layout.width * scale) / 2,
    top: frame.margin + frame.head + spare * OPTICAL_MIDDLE,
  };
};

/**
 * The squares of a sheet of `width` × `height`, inside its margin; on a
 * sheet to fold they are its panels, so a square is found without
 * unfolding everything.
 */
export const posterGrid = (
  width: number,
  height: number,
  panels?: Panels
): PosterGrid => {
  if (panels) {
    const panel = panelSize(panels, { height, width });
    return {
      ...panels,
      cellHeight: panel.height,
      cellWidth: panel.width,
      left: 0,
      top: 0,
    };
  }
  const innerWidth = width - 2 * POSTER_MARGIN;
  const innerHeight = height - 2 * POSTER_MARGIN;
  const side = Math.max(innerWidth, innerHeight) / ALONG_LONG_SIDE;
  const columns = Math.min(
    MOST_COLUMNS,
    Math.max(1, Math.round(innerWidth / side))
  );
  const rows = Math.max(1, Math.round(innerHeight / side));
  return {
    cellHeight: innerHeight / rows,
    cellWidth: innerWidth / columns,
    columns,
    left: POSTER_MARGIN,
    rows,
    top: POSTER_MARGIN,
  };
};

/** The name of the square at (x, y) on the sheet. */
export const squareAt = (grid: PosterGrid, x: number, y: number): string => {
  const column = Math.min(
    grid.columns - 1,
    Math.max(0, Math.floor((x - grid.left) / grid.cellWidth))
  );
  const row = Math.min(
    grid.rows - 1,
    Math.max(0, Math.floor((y - grid.top) / grid.cellHeight))
  );
  return tileName(column, row);
};

type Place = readonly [string, number, number];

/** Where each person's name stands in the drawing, at scale 1. */
const placesOf = (layout: PosterLayout): Place[] => {
  const places: Place[] = [];
  for (const box of layout.boxes) {
    places.push(...namesIn(box));
  }
  if (layout.fan) {
    const { centre, segments } = layout.fan;
    // The fan moves aside for the ring of who stood by the person.
    const { entries = [], shift = { x: 0, y: 0 } } = layout.umfeld ?? {};
    const at = (personId: string, x: number, y: number) => {
      places.push([personId, x + shift.x, y + shift.y]);
    };
    at(centre.personId, centre.x, centre.y);
    if (centre.partnerId) {
      at(centre.partnerId, centre.x, centre.y);
    }
    for (const segment of segments) {
      at(segment.personId, segment.x, segment.y);
    }
    for (const { labelX, labelY, personId } of entries) {
      if (personId) {
        at(personId, labelX, labelY);
      }
    }
  }
  for (const fan of layout.sun?.fans ?? []) {
    places.push([fan.founderId, fan.x, fan.y]);
    // Of a founder's partners the disc names only the first.
    for (const partner of fan.partnerIds.slice(0, 1)) {
      places.push([partner, fan.x, fan.y]);
    }
    for (const segment of fan.segments) {
      places.push([segment.personId, segment.x, segment.y]);
    }
  }
  const { timeline } = layout;
  if (timeline) {
    for (const bar of timeline.bars) {
      places.push([
        bar.personId,
        bar.nameX ?? bar.x0,
        rowY(bar.row, timeline.pitch),
      ]);
    }
  }
  return places;
};

interface RegisterEntry {
  personId: string;
  /** The squares the name stands in, in reading order. */
  squares: string[];
}

const byReading = (a: string, b: string): number =>
  a.localeCompare(b, "en", { numeric: true });

/**
 * Every person on the poster with the squares of their name, as the poster
 * stands on a sheet of `width` × `height` at `scale`.
 */
export const registerOf = (
  layout: PosterLayout,
  width: number,
  height: number,
  scale: number
): RegisterEntry[] => {
  const grid = posterGrid(width, height, layout.fold?.panels);
  const { left, top } = drawingOrigin(layout, width, height, scale);
  const squares = new Map<string, Set<string>>();
  for (const [personId, x, y] of placesOf(layout)) {
    const square = squareAt(grid, left + x * scale, top + y * scale);
    const found = squares.get(personId) ?? new Set<string>();
    found.add(square);
    squares.set(personId, found);
  }
  return [...squares].map(([personId, found]) => ({
    personId,
    squares: [...found].toSorted(byReading),
  }));
};
