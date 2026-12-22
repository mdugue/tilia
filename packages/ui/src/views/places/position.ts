/*
 * Where a place lies, as one text: "51.016, 13.65". The field takes what a
 * map elsewhere gives to copy: decimals with a point or a comma, degrees
 * with minutes and seconds, and the address of a map.
 */

export interface Position {
  lat: number;
  lng: number;
}

export type PositionResult =
  | { ok: true; value: Position | null }
  | { ok: false };

const MAX_LAT = 90;
const MAX_LNG = 180;
const MINUTES = 60;
const SECONDS = 3600;
/** About ten centimetres: more says nothing about a place. */
const DIGITS = 6;

const DECIMAL = String.raw`[+-]?\d+\.\d+`;

/** The point an address of a map names, the pin before the view's middle. */
const MAP_ADDRESSES: readonly RegExp[] = [
  new RegExp(`!3d(?<lat>${DECIMAL})!4d(?<lng>${DECIMAL})`, "u"),
  new RegExp(`mlat=(?<lat>${DECIMAL})&mlon=(?<lng>${DECIMAL})`, "u"),
  new RegExp(
    `[?&](?:q|ll|query)=(?<lat>${DECIMAL})(?:,|%2C)(?<lng>${DECIMAL})`,
    "iu"
  ),
  new RegExp(`@(?<lat>${DECIMAL}),(?<lng>${DECIMAL})`, "u"),
  new RegExp(
    String.raw`#map=[\d.]+/(?<lat>${DECIMAL})/(?<lng>${DECIMAL})`,
    "u"
  ),
  new RegExp(`^geo:(?<lat>${DECIMAL}),(?<lng>${DECIMAL})`, "iu"),
];
const ADDRESS = /^(?:https?:\/\/|geo:)/iu;

const NUMBER = String.raw`\d+(?:[.,]\d+)?`;
/** Where the letter of a half stands: "N 51.03", or "51° 1′ 48″ N". */
type LetterAt = "front" | "end";
/** One of the two: "51,03" and "-98.6" too; a letter stands only once. */
const half = (name: string, letterAt: LetterAt): string =>
  (letterAt === "front"
    ? `(?<${name}Before>[NSEW])`
    : `(?<${name}Before>[+-])?`) +
  String.raw`\s*(?<${name}Deg>${NUMBER})\s*°?\s*` +
  String.raw`(?:(?<${name}Min>${NUMBER})\s*['′’]\s*)?` +
  String.raw`(?:(?<${name}Sec>${NUMBER})\s*(?:["″”]|'')\s*)?` +
  (letterAt === "end" ? `(?<${name}After>[NSEW])?` : "");
const pairOf = (first: LetterAt, second: LetterAt): RegExp =>
  new RegExp(
    String.raw`^${half("a", first)}(?:\s*[,;/]\s*|\s+)${half("b", second)}$`,
    "iu"
  );
/** Both halves written alike come first: "N 51 E 13" is not "N 51 E" and 13. */
const PAIRS: readonly RegExp[] = [
  pairOf("front", "front"),
  pairOf("end", "end"),
  pairOf("front", "end"),
  pairOf("end", "front"),
];
const pairGroups = (
  typed: string
): Record<string, string | undefined> | undefined => {
  for (const pair of PAIRS) {
    const found = pair.exec(typed)?.groups;
    if (found) {
      return found;
    }
  }
  return undefined;
};

const WHOLE_NUMBERS = /^\d+,\d+$/u;

const numberOf = (text: string | undefined): number =>
  text === undefined ? 0 : Number(text.replace(",", "."));

interface Half {
  value: number;
  /** N and S name a latitude, E and W a longitude; null for neither. */
  axis: "lat" | "lng" | null;
}

const axisOf = (letter: string): Half["axis"] => {
  if (letter === "") {
    return null;
  }
  return "NS".includes(letter) ? "lat" : "lng";
};

const readHalf = (
  groups: Record<string, string | undefined>,
  name: string
): Half | null => {
  const before = (groups[`${name}Before`] ?? "").toUpperCase();
  const after = (groups[`${name}After`] ?? "").toUpperCase();
  const isSigned = before === "+" || before === "-";
  const letter = (isSigned ? "" : before) || after;
  const minutes = numberOf(groups[`${name}Min`]);
  const seconds = numberOf(groups[`${name}Sec`]);
  if (minutes >= MINUTES || seconds >= MINUTES) {
    return null;
  }
  const size =
    numberOf(groups[`${name}Deg`]) + minutes / MINUTES + seconds / SECONDS;
  const isNegative = before === "-" || letter === "S" || letter === "W";
  return { axis: axisOf(letter), value: isNegative ? -size : size };
};

const checked = (lat: number, lng: number): PositionResult =>
  Math.abs(lat) <= MAX_LAT && Math.abs(lng) <= MAX_LNG
    ? {
        ok: true,
        value: {
          lat: Number(lat.toFixed(DIGITS)),
          lng: Number(lng.toFixed(DIGITS)),
        },
      }
    : { ok: false };

/** Reads what stands in the field; empty means "not recorded". */
export const parsePosition = (text: string): PositionResult => {
  const typed = text.trim();
  if (typed === "") {
    return { ok: true, value: null };
  }
  if (ADDRESS.test(typed)) {
    for (const address of MAP_ADDRESSES) {
      const found = address.exec(typed)?.groups;
      if (found) {
        return checked(Number(found.lat), Number(found.lng));
      }
    }
    return { ok: false };
  }
  // "51,03" is one number with a comma, not 51 and 3.
  const groups = WHOLE_NUMBERS.test(typed) ? undefined : pairGroups(typed);
  if (!groups) {
    return { ok: false };
  }
  const first = readHalf(groups, "a");
  const second = readHalf(groups, "b");
  if (!(first && second)) {
    return { ok: false };
  }
  const isSwapped = first.axis === "lng" || second.axis === "lat";
  if (isSwapped && (first.axis === "lat" || second.axis === "lng")) {
    return { ok: false };
  }
  return isSwapped
    ? checked(second.value, first.value)
    : checked(first.value, second.value);
};

/** The text of the field for a place; `""` when it has no position. */
export const positionText = (lat: number | null, lng: number | null): string =>
  lat !== null && lng !== null ? `${lat}, ${lng}` : "";

/** The position the field names; null for none and for text that is none. */
export const positionOf = (text: string): Position | null => {
  const read = parsePosition(text);
  return read.ok ? read.value : null;
};

/** About a metre: a pin or the middle of a town is no more exact. */
const FOUND_DIGITS = 5;

/** The text of the field for a spot found on a map, not typed. */
export const foundPositionText = ({ lat, lng }: Position): string =>
  positionText(
    Number(lat.toFixed(FOUND_DIGITS)),
    Number(lng.toFixed(FOUND_DIGITS))
  );
