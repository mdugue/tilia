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

/**
 * From small to large, so the first sheet that is large enough is the
 * smallest. Between the A sizes stand the sizes ready-made frames have; A3
 * comes before the frame of nearly its size, as the sheet more printers take.
 */
export const PAPERS: readonly Paper[] = [
  { home: true, id: "A4", size: [210, 297] },
  { home: true, id: "A3", size: [297, 420] },
  { home: false, id: "30x40", size: [300, 400] },
  { home: false, id: "40x50", size: [400, 500] },
  { home: false, id: "A2", size: [420, 594] },
  { home: false, id: "50x50", size: [500, 500] },
  { home: false, id: "50x70", size: [500, 700] },
  { home: false, id: "A1", size: [594, 841] },
  { home: false, id: "61x91", size: [610, 915] },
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
/** Height of a person's name at scale 1, in mm (about 10 pt). */
export const NAME_SIZE = 3.6;
const MM_PER_POINT = 0.3528;
/** A name this high can be read at arm's length. */
export const READABLE_POINTS = 6;
/** The readable size makes the smallest wanted names a little larger. */
const READABLE_MARGIN = 1.03;
/** Share of names that must be readable for a paper to be good. */
export const GOOD_SHARE = 0.95;
const PARTLY_SHARE = 0.5;

type Readability = "roomy" | "good" | "partly" | "tooSmall";

/** How a poster is printed: on one sheet, for a print shop, on small sheets. */
export const OUTPUTS = ["sheet", "shop", "A4", "A3"] as const;
export type Output = (typeof OUTPUTS)[number];

/** The side a sheet stands on; "auto" takes the one that fits better. */
export const SHEET_SIDES = ["auto", "upright", "across"] as const;
export type SheetSide = (typeof SHEET_SIDES)[number];

/** The panels a sheet is folded into, edge to edge. */
export interface Panels {
  columns: number;
  rows: number;
}

/** One panel of a sheet folded into `panels`. */
export const panelSize = (
  { columns, rows }: Panels,
  { width, height }: { width: number; height: number }
): { width: number; height: number } => ({
  height: height / rows,
  width: width / columns,
});

/**
 * Where the creases between `count` panels run along a side of `size` mm;
 * `from` and `scale` give them in the measure of a drawing that begins there.
 */
export const creasesOf = (
  count: number,
  size: number,
  from = 0,
  scale = 1
): number[] =>
  Array.from(
    { length: count - 1 },
    (_, index) => (((index + 1) * size) / count - from) / scale
  );

/** A part of the sheet, in millimetres. */
export interface SheetBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PaperFit {
  paper: Paper;
  /** A sheet to fold ("Faltplan"): its panels. */
  panels?: Panels;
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

/** A height in mm, drawn at `scale`, in points. */
export const pointsOf = (size: number, scale: number): number =>
  (size * scale) / MM_PER_POINT;

/** The size that `GOOD_SHARE` of `sizes` (mm at scale 1, smallest first) reach. */
export const goodSize = (sizes: readonly number[]): number =>
  sizes[Math.floor(sizes.length * (1 - GOOD_SHARE))] ?? NAME_SIZE;

/** The smallest of `sizes` (mm at scale 1, smallest first) drawn, in points at `scale`. */
export const smallestPoints = (
  sizes: readonly number[],
  scale: number
): number | null => {
  const least = sizes.find((size) => size > 0);
  return least === undefined ? null : pointsOf(least, scale);
};

export const MAX_SCALE = 1.6;

/** Share of `sizes` (mm at scale 1, smallest first) at least `points` high at `scale`. */
export const readableShare = (
  sizes: readonly number[],
  scale: number,
  points = READABLE_POINTS
): number => {
  if (sizes.length === 0) {
    return 1;
  }
  const least = (points * MM_PER_POINT) / scale;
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

/** A title this high, in mm, on the smallest sheet; it grows with the sheet. */
const TITLE_LEAST = 9;
/** The title's height as a share of the sheet's short side. */
const TITLE_SHARE = 0.046;
/** Legend and foot line: never below this, in mm (about 8 pt). */
const FOOT_TEXT_LEAST = 2.8;
const FOOT_TEXT_SHARE = 0.0105;
/** The margin grows with the sheet, so a large poster is not set to its edge. */
const MARGIN_SHARE = 0.05;
/** Head: the title, its subtitle and the air under them, in title heights. */
const HEAD_ROOM = 2.3;
/** A row of the legend and the air above the legend, in text heights. */
export const FOOT_ROW = 1.9;
const FOOT_AIR = 2.4;
/** Room between two entries of the legend, in text heights. */
export const FOOT_GAP = 2.2;
/** The dot before an entry, with its gap, in text heights. */
export const FOOT_DOT = 1.6;

/** What stands on a sheet around its drawing. */
export interface SheetWords {
  /** Widths of the entries of a legend at the foot, in text heights; none without one. */
  legend?: readonly number[];
  /** The title is left out, and its room goes to the drawing. */
  untitled?: boolean;
}

/**
 * How a sheet is divided: the title stands at its head and the legend at
 * its foot, both sized by the sheet and not by the drawing, so they read
 * the same on a small family's sheet as on a large one's; the drawing takes
 * what lies between.
 */
export interface SheetFrame {
  /** White around everything, in mm. */
  margin: number;
  /** Room of title and subtitle under the upper margin. */
  head: number;
  /** Room of the legend above the lower margin; 0 without one. */
  foot: number;
  /** Height of the title's letters. */
  title: number;
  /** Height of the legend's letters. */
  text: number;
  /** What is left between head and foot, for the drawing. */
  room: number;
  /** The legend's entries in rows, each by its place among them. */
  rows: number[][];
}

/**
 * Things of these widths set side by side, `gap` apart, in rows no wider
 * than `room`: each row lists their places in `widths`.
 */
export const flowRows = (
  widths: readonly number[],
  gap: number,
  room: number
): number[][] => {
  const rows: number[][] = [];
  let used = 0;
  for (const [index, width] of widths.entries()) {
    const row = rows.at(-1);
    if (row && used + gap + width <= room) {
      row.push(index);
      used += gap + width;
    } else {
      rows.push([index]);
      used = width;
    }
  }
  return rows;
};

/**
 * The frame of a sheet of `sheetW` × `sheetH` mm with these words around
 * its drawing.
 */
export const sheetFrame = (
  sheetW: number,
  sheetH: number,
  { legend = [], untitled = false }: SheetWords = {}
): SheetFrame => {
  const short = Math.min(sheetW, sheetH);
  const margin = Math.max(POSTER_MARGIN, short * MARGIN_SHARE);
  const title = Math.max(TITLE_LEAST, short * TITLE_SHARE);
  const text = Math.max(FOOT_TEXT_LEAST, short * FOOT_TEXT_SHARE);
  const rows = flowRows(
    legend.map((width) => (width + FOOT_DOT) * text),
    FOOT_GAP * text,
    sheetW - 2 * margin
  );
  const head = untitled ? 0 : title * HEAD_ROOM;
  const foot =
    rows.length === 0 ? 0 : (rows.length * FOOT_ROW + FOOT_AIR) * text;
  return {
    foot,
    head,
    margin,
    room: sheetH - 2 * margin - head - foot,
    rows,
    text,
    title,
  };
};

/** The short side of a paper between its margins, in mm. */
export const shortRoom = (id: string): number => {
  const [short = 0, long = 0] =
    PAPERS.find((paper) => paper.id === id)?.size ?? [];
  return short - 2 * sheetFrame(short, long).margin;
};

/** Scale of a drawing of `width` × `height` mm between head and foot of a sheet. */
const scaleOn = (
  width: number,
  height: number,
  sheetW: number,
  sheetH: number,
  words: SheetWords
): number => {
  const frame = sheetFrame(sheetW, sheetH, words);
  return Math.min((sheetW - 2 * frame.margin) / width, frame.room / height);
};

/** How the drawing fits on each paper, on the side asked for, else the better one. */
const paperFits = (
  width: number,
  height: number,
  sizes: readonly number[],
  side: SheetSide,
  words: SheetWords
): PaperFit[] =>
  PAPERS.map((paper) => {
    const [short, long] = paper.size;
    const upright = scaleOn(width, height, short, long, words);
    const across = scaleOn(width, height, long, short, words);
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

const FRAME_ROUNDS = 6;

/** The sheet a drawing of `width` × `height` mm needs around it at `scale`. */
export const sheetAround = (
  width: number,
  height: number,
  scale: number,
  words: SheetWords
): { width: number; height: number } => {
  let sheetW = width * scale + 2 * POSTER_MARGIN;
  let sheetH = height * scale + 2 * POSTER_MARGIN;
  // The frame depends on the sheet and the sheet on the frame: a few
  // rounds settle it.
  for (let round = 0; round < FRAME_ROUNDS; round += 1) {
    const frame = sheetFrame(sheetW, sheetH, words);
    sheetW = width * scale + 2 * frame.margin;
    sheetH = height * scale + 2 * frame.margin + frame.head + frame.foot;
  }
  return { height: sheetH, width: sheetW };
};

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
  sizes: readonly number[],
  words: SheetWords
): PaperFit => {
  // Names too small to be drawn at all have no size to grow from.
  const small = goodSize(sizes.filter((size) => size > 0));
  const scale = (READABLE_POINTS * MM_PER_POINT * READABLE_MARGIN) / small;
  const { width: sheetW, height: sheetH } = sheetAround(
    width,
    height,
    scale,
    words
  );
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

/** Whether nearly all names on a paper are large enough to read. */
export const isReadable = ({
  readability,
}: Pick<PaperFit, "readability">): boolean =>
  readability === "good" || readability === "roomy";

/**
 * The papers a drawing can go on, and the readable size where none is
 * enough. `sizes` are the heights of its names at scale 1, smallest first.
 */
export const fitPapers = (
  width: number,
  height: number,
  sizes: readonly number[] = [NAME_SIZE],
  side: SheetSide = "auto",
  words: SheetWords = {}
): PaperFit[] => {
  const fits = paperFits(width, height, sizes, side, words);
  return fits.some(isReadable)
    ? fits
    : [...fits, readableFit(width, height, sizes, words)];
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
