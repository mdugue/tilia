const NARROW = new Set("iljtfrI.,:;'|! ()[]-–");
const WIDE = new Set("mwMW@%—…");

const NARROW_WIDTH = 0.32;
const WIDE_WIDTH = 0.88;
const UPPER_WIDTH = 0.68;
const DEFAULT_WIDTH = 0.56;

const charWidth = (char: string): number => {
  if (NARROW.has(char)) {
    return NARROW_WIDTH;
  }
  if (WIDE.has(char)) {
    return WIDE_WIDTH;
  }
  const isUpper = char !== char.toLowerCase();
  return isUpper ? UPPER_WIDTH : DEFAULT_WIDTH;
};

/**
 * Width of `text` in px for a humanist sans-serif. An estimate on purpose:
 * it needs no DOM, so the screen chart and the exported SVG truncate alike.
 */
export const estimateTextWidth = (text: string, fontSize: number): number => {
  let units = 0;
  for (const char of text) {
    units += charWidth(char);
  }
  return units * fontSize;
};

const ELLIPSIS = "…";
// Whole graphemes, so a cut never splits a combined character.
const GRAPHEMES = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** Truncates with an ellipsis; "" when not even one character fits. */
export const fitText = (
  text: string,
  maxLength: number,
  fontSize: number
): string => {
  if (estimateTextWidth(text, fontSize) <= maxLength) {
    return text;
  }
  const chars = Array.from(GRAPHEMES.segment(text), (part) => part.segment);
  while (chars.length > 0) {
    chars.pop();
    const candidate = `${chars.join("").trimEnd()}${ELLIPSIS}`;
    if (
      chars.length > 0 &&
      estimateTextWidth(candidate, fontSize) <= maxLength
    ) {
      return candidate;
    }
  }
  return "";
};
