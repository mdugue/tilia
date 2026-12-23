/*
 * How wide a text is set in the poster's font, so that a name is placed
 * where it fits: the width of every letter, read once from the font itself
 * on the page and handed to the layout as plain numbers (a layout may run
 * in a worker, which has no fonts of the page). Widths are in font heights
 * (em), at the two weights the poster sets names in.
 */

export interface FontMetrics {
  regular: Readonly<Record<string, number>>;
  bold: Readonly<Record<string, number>>;
  /** For a letter that was not measured. */
  average: number;
}

/** Width of `text` in font heights; `bold` for names set at weight 600. */
export type Measure = (text: string, bold?: boolean) => number;

/** Average letter of a proportional font, where nothing was measured. */
export const GUESSED_LETTER = 0.56;

/** Widths guessed from the number of letters, before a font is measured. */
export const GUESSED_METRICS: FontMetrics = {
  average: GUESSED_LETTER,
  bold: {},
  regular: {},
};

export const measureWith =
  (metrics: FontMetrics): Measure =>
  (text, bold = false) => {
    const widths = bold ? metrics.bold : metrics.regular;
    let width = 0;
    for (const letter of text) {
      width += widths[letter] ?? metrics.average;
    }
    return width;
  };

/** The size a line is set at: `largest`, or smaller where it would not fit `room`. */
export const fittedSize = (
  text: string,
  largest: number,
  room: number,
  measure: Measure,
  bold = false
): number => Math.min(largest, room / Math.max(measure(text, bold), 1));

/** Text broken at its spaces into lines no wider than `room`, as `measure` counts. */
export const wrappedTo = (
  text: string,
  room: number,
  measure: (line: string) => number
): string[] => {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && measure(`${last} ${word}`) <= room) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  return lines;
};

/**
 * A text in `count` lines, cut between words where the widest line is
 * narrowest; `null` where it has fewer words.
 */
export const narrowestSplit = (
  text: string,
  measure: (line: string) => number,
  count = 2
): { lines: string[]; width: number } | null => {
  if (count === 1) {
    return { lines: [text], width: measure(text) };
  }
  const words = text.split(" ");
  let best: { lines: string[]; width: number } | null = null;
  for (let cut = 1; cut < words.length; cut += 1) {
    const first = words.slice(0, cut).join(" ");
    const rest = narrowestSplit(words.slice(cut).join(" "), measure, count - 1);
    if (!rest) {
      break;
    }
    const width = Math.max(measure(first), rest.width);
    if (!best || width < best.width) {
      best = { lines: [first, ...rest.lines], width };
    }
  }
  return best;
};

/**
 * Size the letters are measured at, in px. Names on a poster are a few
 * millimetres high, and a font with an optical size axis (Bricolage
 * Grotesque, Fraunces) draws wider letters that small: measured at its
 * smallest optical size, the widths are those the poster prints.
 */
const SIZE = 8;
const BOLD = 600;
const REGULAR = 400;
/** Letters every poster may print: Latin with its accents, digits, signs. */
const COMMON = (() => {
  let letters = "";
  for (let code = 32; code < 0x2_80; code += 1) {
    // Not the control characters between ASCII and Latin-1.
    if (code < 0x7f || code > 0x9f) {
      letters += String.fromCodePoint(code);
    }
  }
  return `${letters}–—‘’‚“”„…†∞•·`;
})();

const known = new Map<string, Promise<FontMetrics>>();
const measured = new Map<string, FontMetrics>();

const measureNow = async (fontFamily: string): Promise<FontMetrics> => {
  try {
    await Promise.all([
      document.fonts.load(`${REGULAR} ${SIZE}px ${fontFamily}`),
      document.fonts.load(`${BOLD} ${SIZE}px ${fontFamily}`),
    ]);
    const context =
      typeof OffscreenCanvas === "undefined"
        ? document.createElement("canvas").getContext("2d")
        : new OffscreenCanvas(1, 1).getContext("2d");
    if (!context) {
      return GUESSED_METRICS;
    }
    // Letters by code point, as `measureWith` reads a text.
    const read = (weight: number): Record<string, number> => {
      context.font = `${weight} ${SIZE}px ${fontFamily}`;
      const widths: Record<string, number> = {};
      for (const letter of COMMON) {
        widths[letter] = context.measureText(letter).width / SIZE;
      }
      return widths;
    };
    const regular = read(REGULAR);
    const values = Object.values(regular);
    return {
      average: values.reduce((sum, value) => sum + value, 0) / values.length,
      bold: read(BOLD),
      regular,
    };
  } catch {
    // Where fonts cannot be measured, names keep the guessed widths.
    return GUESSED_METRICS;
  }
};

/** The widths of `fontFamily`, when they were measured before; else `undefined`. */
export const measuredMetrics = (fontFamily: string): FontMetrics | undefined =>
  measured.get(fontFamily);

/**
 * The widths of the letters of `fontFamily` (a CSS font list), once the
 * font has loaded. Remembered per font.
 */
export const fontMetrics = async (fontFamily: string): Promise<FontMetrics> => {
  let found = known.get(fontFamily);
  if (!found) {
    found = measureNow(fontFamily);
    known.set(fontFamily, found);
  }
  const metrics = await found;
  measured.set(fontFamily, metrics);
  return metrics;
};
