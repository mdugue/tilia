/**
 * Paper for a poster: which size fits a layout and how readable the names
 * become on it, and how a poster is split onto sheets a home printer takes.
 * Everything in millimetres.
 */
export interface Paper {
  id: string;
  /** Short side, long side. */
  size: readonly [number, number];
  /** Printed at home (A4, A3) or at a print shop. */
  home: boolean;
}

export const PAPERS: readonly Paper[] = [
  { home: true, id: "A4", size: [210, 297] },
  { home: true, id: "A3", size: [297, 420] },
  { home: false, id: "A2", size: [420, 594] },
  { home: false, id: "50x70", size: [500, 700] },
  { home: false, id: "A1", size: [594, 841] },
  { home: false, id: "70x100", size: [700, 1000] },
  { home: false, id: "A0", size: [841, 1189] },
  { home: false, id: "2A0", size: [1189, 1682] },
];

/** Margin around the drawing on the poster. */
export const POSTER_MARGIN = 15;
/** Height of the title band at scale 1. */
export const TITLE_BAND = 30;
/** Height of a person's name at scale 1, in mm (about 10 pt). */
export const NAME_SIZE = 3.6;
const MM_PER_POINT = 0.3528;
const GOOD_POINTS = 8;
const SMALL_POINTS = 6;

export type Readability = "roomy" | "good" | "small" | "tooSmall";

export interface PaperFit {
  paper: Paper;
  landscape: boolean;
  /** Width and height of the sheet as it is used. */
  width: number;
  height: number;
  /** Scale of the drawing on it. */
  scale: number;
  /** Height of a name in points. */
  points: number;
  readability: Readability;
}

const MAX_SCALE = 1.6;

const readabilityOf = (points: number, capped: boolean): Readability => {
  if (capped) {
    return "roomy";
  }
  if (points >= GOOD_POINTS) {
    return "good";
  }
  return points >= SMALL_POINTS ? "small" : "tooSmall";
};

/** Scale of a drawing of `width` × `height` mm on a sheet, title band included. */
const scaleOn = (
  width: number,
  height: number,
  sheetW: number,
  sheetH: number
): number =>
  Math.min(
    (sheetW - 2 * POSTER_MARGIN) / width,
    (sheetH - 2 * POSTER_MARGIN) / (height + TITLE_BAND)
  );

/** How the drawing fits on each paper, in the better orientation. */
const paperFits = (
  width: number,
  height: number,
  nameSize: number
): PaperFit[] =>
  PAPERS.map((paper) => {
    const [short, long] = paper.size;
    const upright = scaleOn(width, height, short, long);
    const across = scaleOn(width, height, long, short);
    const landscape = across > upright;
    const fitted = landscape ? across : upright;
    const scale = Math.min(fitted, MAX_SCALE);
    const points = (nameSize * scale) / MM_PER_POINT;
    return {
      height: landscape ? short : long,
      landscape,
      paper,
      points,
      readability: readabilityOf(points, fitted > MAX_SCALE),
      scale,
      width: landscape ? long : short,
    };
  });

/** Id of the size at which names are readable, when no paper is enough. */
export const READABLE = "readable";

/**
 * A poster too large for every paper gets one more choice: the size at
 * which its names are well readable, to print on many sheets or at a shop
 * that prints from the roll.
 */
const readableFit = (
  width: number,
  height: number,
  nameSize: number
): PaperFit => {
  const scale = (GOOD_POINTS * MM_PER_POINT) / nameSize;
  const sheetW = width * scale + 2 * POSTER_MARGIN;
  const sheetH = (height + TITLE_BAND) * scale + 2 * POSTER_MARGIN;
  const short = Math.min(sheetW, sheetH);
  const long = Math.max(sheetW, sheetH);
  return {
    height: sheetH,
    landscape: sheetW > sheetH,
    paper: { home: false, id: READABLE, size: [short, long] },
    points: GOOD_POINTS,
    readability: "good",
    scale,
    width: sheetW,
  };
};

/**
 * The papers a drawing can go on, and the readable size where none is
 * enough; `nameSize` is its smallest name at scale 1.
 */
export const fitPapers = (
  width: number,
  height: number,
  nameSize: number = NAME_SIZE
): PaperFit[] => {
  const fits = paperFits(width, height, nameSize);
  const enough = fits.some(
    (fit) => fit.readability === "good" || fit.readability === "roomy"
  );
  return enough ? fits : [...fits, readableFit(width, height, nameSize)];
};

/**
 * The smallest paper on which names are well readable, else the largest
 * paper; the readable size is a choice, never the advice.
 */
export const recommendedPaper = (
  fits: readonly PaperFit[]
): PaperFit | undefined =>
  fits.find((fit) => fit.readability === "good" && fit.paper.id !== READABLE) ??
  fits.find((fit) => fit.readability === "roomy") ??
  fits.findLast((fit) => fit.paper.id !== READABLE);

export interface TilePlan {
  sheet: Paper;
  landscape: boolean;
  sheetWidth: number;
  sheetHeight: number;
  /** What a home printer leaves white at the edge. */
  margin: number;
  /** Strip each sheet shares with its neighbour, for glueing. */
  overlap: number;
  columns: number;
  rows: number;
  /** Distance from one sheet's drawing to the next. */
  stepX: number;
  stepY: number;
  /** Printable area of a sheet. */
  areaWidth: number;
  areaHeight: number;
}

export const TILE_MARGIN = 8;
export const TILE_OVERLAP = 10;

const planOn = (
  posterW: number,
  posterH: number,
  sheetW: number,
  sheetH: number
) => {
  const areaWidth = sheetW - 2 * TILE_MARGIN;
  const areaHeight = sheetH - 2 * TILE_MARGIN;
  const stepX = areaWidth - TILE_OVERLAP;
  const stepY = areaHeight - TILE_OVERLAP;
  return {
    areaHeight,
    areaWidth,
    columns: Math.max(1, Math.ceil((posterW - TILE_OVERLAP) / stepX)),
    rows: Math.max(1, Math.ceil((posterH - TILE_OVERLAP) / stepY)),
    stepX,
    stepY,
  };
};

/**
 * Splits a poster of `posterW` × `posterH` mm onto sheets of `sheet`, in
 * the orientation that needs fewer of them. Neighbouring sheets share a
 * strip of `TILE_OVERLAP` mm: the next sheet is cut at its marks and laid
 * over that strip.
 */
export const planTiles = (
  posterW: number,
  posterH: number,
  sheet: Paper
): TilePlan => {
  const [short, long] = sheet.size;
  const upright = planOn(posterW, posterH, short, long);
  const across = planOn(posterW, posterH, long, short);
  const landscape =
    across.columns * across.rows < upright.columns * upright.rows;
  const chosen = landscape ? across : upright;
  return {
    ...chosen,
    landscape,
    margin: TILE_MARGIN,
    overlap: TILE_OVERLAP,
    sheet,
    sheetHeight: landscape ? short : long,
    sheetWidth: landscape ? long : short,
  };
};

/** "A1", "B3": column letter, row number, as on a map. */
export const tileName = (column: number, row: number): string =>
  `${String.fromCodePoint(65 + (column % 26))}${row + 1}`;
