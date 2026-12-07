import type { PosterLayout } from "./layout";
import { POSTER_MARGIN, TITLE_BAND, tileName } from "./paper";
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

export interface PosterGrid {
  /** Where the squares begin and end on the sheet. */
  left: number;
  top: number;
  columns: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
}

/** Where the drawing of `layout` stands on a sheet of `width` × `height`. */
export const drawingOrigin = (
  layout: Pick<PosterLayout, "width" | "height">,
  width: number,
  height: number,
  scale: number
): { left: number; top: number } => ({
  left: (width - layout.width * scale) / 2,
  top: Math.max(
    POSTER_MARGIN,
    (height - (layout.height + TITLE_BAND) * scale) / 2
  ),
});

/** The squares of a sheet of `width` × `height`, inside its margin. */
export const posterGrid = (width: number, height: number): PosterGrid => {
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
export const placesOf = (layout: PosterLayout): Place[] => {
  const places: Place[] = [];
  for (const box of layout.boxes) {
    places.push([box.personId, box.x, box.y + box.height / 2]);
    for (const partner of box.partners) {
      places.push([partner, box.x, box.y + box.height / 2]);
    }
  }
  if (layout.fan) {
    const { centre, segments } = layout.fan;
    places.push([centre.personId, centre.x, centre.y]);
    if (centre.partnerId) {
      places.push([centre.partnerId, centre.x, centre.y]);
    }
    for (const segment of segments) {
      places.push([segment.personId, segment.x, segment.y]);
    }
  }
  for (const fan of layout.sun?.fans ?? []) {
    places.push([fan.founderId, fan.x, fan.y]);
    for (const partner of fan.partnerIds) {
      places.push([partner, fan.x, fan.y]);
    }
    for (const segment of fan.segments) {
      places.push([segment.personId, segment.x, segment.y]);
    }
  }
  const { timeline } = layout;
  if (timeline) {
    for (const bar of timeline.bars) {
      places.push([bar.personId, bar.x0, rowY(bar.row, timeline.pitch)]);
    }
  }
  return places;
};

export interface RegisterEntry {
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
  const grid = posterGrid(width, height);
  const { left, top } = drawingOrigin(layout, width, height, scale);
  const squares = new Map<string, Set<string>>();
  for (const [personId, x, y] of placesOf(layout)) {
    const square = squareAt(
      grid,
      left + x * scale,
      top + (y + TITLE_BAND) * scale
    );
    const found = squares.get(personId) ?? new Set<string>();
    found.add(square);
    squares.set(personId, found);
  }
  return [...squares].map(([personId, found]) => ({
    personId,
    squares: [...found].toSorted(byReading),
  }));
};
