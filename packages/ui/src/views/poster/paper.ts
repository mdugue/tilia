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

/** The long side of A4, the largest sheet a home printer takes. */
const HOME_LONG_SIDE = 297;

/** A sheet larger than A4: for the wall or a print shop, part of Urahn Plus. */
export const isLargePaper = (paper: Paper): boolean =>
  paper.size[1] > HOME_LONG_SIDE;

/** Margin around the drawing on the poster. */
export const POSTER_MARGIN = 15;
/**
 * What a print shop trims away on every side, in mm: the paper's colour
 * runs on that far, so no white edge is left where the knife strays.
 */
export const BLEED = 3;

/** A sheet's size with `bleed` mm added on every side. */
export const withBleed = (
  { width, height }: { width: number; height: number },
  bleed: number
): { width: number; height: number } => ({
  height: height + 2 * bleed,
  width: width + 2 * bleed,
});
/** Height of the title band at scale 1. */
export const TITLE_BAND = 30;
/** Height of a person's name at scale 1, in mm (about 10 pt). */
export const NAME_SIZE = 3.6;
const MM_PER_POINT = 0.3528;
/** A name this high can be read at arm's length. */
export const READABLE_POINTS = 6;
/** The readable size makes the smallest wanted names a little larger. */
const READABLE_MARGIN = 1.03;
/** Share of names that must be readable for a paper to be good. */
const GOOD_SHARE = 0.95;
const PARTLY_SHARE = 0.5;

type Readability = "roomy" | "good" | "partly" | "tooSmall";

/** The side a sheet stands on; "auto" takes the one that fits better. */
export const SHEET_SIDES = ["auto", "upright", "across"] as const;
export type SheetSide = (typeof SHEET_SIDES)[number];

export interface PaperFit {
  paper: Paper;
  landscape: boolean;
  /** Width and height of the sheet as it is used. */
  width: number;
  height: number;
  /** Scale of the drawing on it. */
  scale: number;
  /** Share of the names, 0 to 1, that are at least `READABLE_POINTS` high. */
  share: number;
  readability: Readability;
  /** Height of the smallest name drawn, in points; null without names. */
  smallest: number | null;
}

/** The smallest of `sizes` (mm at scale 1, smallest first) drawn, in points at `scale`. */
export const smallestPoints = (
  sizes: readonly number[],
  scale: number
): number | null => {
  const least = sizes.find((size) => size > 0);
  return least === undefined ? null : (least * scale) / MM_PER_POINT;
};

const MAX_SCALE = 1.6;

/** Share of `sizes` (mm at scale 1, smallest first) readable at `scale`. */
export const readableShare = (
  sizes: readonly number[],
  scale: number
): number => {
  if (sizes.length === 0) {
    return 1;
  }
  const least = (READABLE_POINTS * MM_PER_POINT) / scale;
  let low = 0;
  let high = sizes.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if ((sizes[middle] ?? 0) < least) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return (sizes.length - low) / sizes.length;
};

export const readabilityOf = (share: number, capped: boolean): Readability => {
  if (share >= GOOD_SHARE) {
    return capped ? "roomy" : "good";
  }
  return share >= PARTLY_SHARE ? "partly" : "tooSmall";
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

/** How the drawing fits on each paper, on the side asked for, else the better one. */
const paperFits = (
  width: number,
  height: number,
  sizes: readonly number[],
  side: SheetSide
): PaperFit[] =>
  PAPERS.map((paper) => {
    const [short, long] = paper.size;
    const upright = scaleOn(width, height, short, long);
    const across = scaleOn(width, height, long, short);
    const landscape = side === "auto" ? across > upright : side === "across";
    const fitted = landscape ? across : upright;
    const scale = Math.min(fitted, MAX_SCALE);
    const share = readableShare(sizes, scale);
    return {
      height: landscape ? short : long,
      landscape,
      paper,
      readability: readabilityOf(share, fitted > MAX_SCALE),
      scale,
      share,
      smallest: smallestPoints(sizes, scale),
      width: landscape ? long : short,
    };
  });

/** Id of the size at which names are readable, when no paper is enough. */
export const READABLE = "readable";

/**
 * A poster too large for every paper gets one more choice: the size at
 * which nearly all its names are comfortably readable, to print on many
 * sheets or at a shop that prints from the roll: the size at which
 * `GOOD_SHARE` of the names reach `READABLE_POINTS`.
 */
const readableFit = (
  width: number,
  height: number,
  sizes: readonly number[]
): PaperFit => {
  // Names too small to be drawn at all have no size to grow from.
  const drawn = sizes.filter((size) => size > 0);
  const small = drawn[Math.floor(drawn.length * (1 - GOOD_SHARE))] ?? NAME_SIZE;
  const scale = (READABLE_POINTS * MM_PER_POINT * READABLE_MARGIN) / small;
  const sheetW = width * scale + 2 * POSTER_MARGIN;
  const sheetH = (height + TITLE_BAND) * scale + 2 * POSTER_MARGIN;
  const short = Math.min(sheetW, sheetH);
  const long = Math.max(sheetW, sheetH);
  const share = readableShare(sizes, scale);
  return {
    height: sheetH,
    landscape: sheetW > sheetH,
    paper: { home: false, id: READABLE, size: [short, long] },
    readability: readabilityOf(share, false),
    scale,
    share,
    smallest: smallestPoints(sizes, scale),
    width: sheetW,
  };
};

/**
 * The papers a drawing can go on, and the readable size where none is
 * enough. `sizes` are the heights of its names at scale 1, smallest first.
 */
export const fitPapers = (
  width: number,
  height: number,
  sizes: readonly number[] = [NAME_SIZE],
  side: SheetSide = "auto"
): PaperFit[] => {
  const fits = paperFits(width, height, sizes, side);
  const enough = fits.some(
    (fit) => fit.readability === "good" || fit.readability === "roomy"
  );
  return enough ? fits : [...fits, readableFit(width, height, sizes)];
};

/**
 * The smallest paper on which the names are well readable; where no paper
 * is enough, the readable size, to print on several sheets or from the roll.
 */
export const recommendedPaper = (
  fits: readonly PaperFit[]
): PaperFit | undefined =>
  fits.find((fit) => fit.readability === "good") ??
  fits.find((fit) => fit.readability === "roomy") ??
  fits.find((fit) => fit.paper.id === READABLE) ??
  fits.at(-1);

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

const TILE_MARGIN = 8;
const TILE_OVERLAP = 10;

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
/** A column's letter: A, B, C … */
const LETTERS = 26;
const LETTER_A = 65;

/** A, B, … Z, then AA, AB, … as a spreadsheet names its columns. */
export const columnName = (column: number): string => {
  const letter = String.fromCodePoint(LETTER_A + (column % LETTERS));
  const before = Math.floor(column / LETTERS);
  return before > 0 ? `${columnName(before - 1)}${letter}` : letter;
};

export const tileName = (column: number, row: number): string =>
  `${columnName(column)}${row + 1}`;
