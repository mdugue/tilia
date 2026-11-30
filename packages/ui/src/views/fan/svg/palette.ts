import type { Sex } from "@tilia/core";

export interface NodePaint {
  fill: string;
  stroke: string;
}

/** Every colour and font a chart needs, as plain SVG paint values. */
export interface ChartPalette {
  /** `null` leaves the canvas transparent. */
  background: string | null;
  /** Text on an accent fill (badges). */
  onAccent: string;
  foreground: string;
  mutedForeground: string;
  /** Connectors and the dashed outline of empty slots. */
  line: string;
  /** Pedigree-collapse hatch and badge. */
  accent: string;
  fontFamily: string;
  sex: Record<Sex, NodePaint>;
}

/** Resolved theme colours the palette is derived from. */
export interface ThemeTokens {
  background: string;
  foreground: string;
  mutedForeground: string;
  line: string;
  accent: string;
  sex: Record<Sex, string>;
}

export const TOKEN_VARIABLES = {
  accent: "--tilia-warning",
  background: "--ui-background",
  foreground: "--ui-foreground",
  line: "--ui-input",
  mutedForeground: "--ui-muted-foreground",
  sexF: "--tilia-sex-f",
  sexM: "--tilia-sex-m",
  sexU: "--tilia-sex-u",
  sexX: "--tilia-sex-x",
} as const;

export const EXPORT_FONT_FAMILY =
  "Inter, Helvetica Neue, Helvetica, Arial, sans-serif";

/** Share of the sex colour in a segment's fill. */
const TINT = 0.15;

type Rgb = [number, number, number];

const HEX_RADIX = 16;
const SHORT_HEX = 3;
const HEX_DIGIT = /./gu;
const HEX_PATTERN = /^#(?<digits>[\da-f]{3}|[\da-f]{6})$/iu;
const RGB_PATTERN =
  /^rgba?\(\s*(?<r>[\d.]+)[\s,]+(?<g>[\d.]+)[\s,]+(?<b>[\d.]+)/iu;

const parseHex = (digits: string): Rgb => {
  const full =
    digits.length === SHORT_HEX ? digits.replaceAll(HEX_DIGIT, "$&$&") : digits;
  const channel = (index: number): number =>
    Number.parseInt(full.slice(index * 2, index * 2 + 2), HEX_RADIX);
  return [channel(0), channel(1), channel(2)];
};

/** Reads `#rgb`, `#rrggbb`, `rgb()` and `rgba()`; `null` for anything else. */
export const parseColor = (value: string): Rgb | null => {
  const text = value.trim();
  const hex = HEX_PATTERN.exec(text)?.groups?.digits;
  if (hex) {
    return parseHex(hex);
  }
  const groups = RGB_PATTERN.exec(text)?.groups;
  return groups ? [Number(groups.r), Number(groups.g), Number(groups.b)] : null;
};

const HEX_PAD = 2;
const MAX_CHANNEL = 255;

const toHex = (rgb: Rgb): string =>
  `#${rgb
    .map((channel) =>
      Math.max(0, Math.min(MAX_CHANNEL, Math.round(channel)))
        .toString(HEX_RADIX)
        .padStart(HEX_PAD, "0")
    )
    .join("")}`;

/** `#rrggbb` when the colour is understood, otherwise the input. */
export const toHexColor = (value: string): string => {
  const rgb = parseColor(value);
  return rgb ? toHex(rgb) : value.trim();
};

/** `weight` of `color` over `base`, as `#rrggbb`. */
export const mixColors = (
  color: string,
  base: string,
  weight: number
): string => {
  const top = parseColor(color);
  const bottom = parseColor(base);
  if (!(top && bottom)) {
    return toHexColor(base);
  }
  const mixed = top.map(
    (channel, index) => channel * weight + (bottom[index] ?? 0) * (1 - weight)
  );
  return toHex([mixed[0] ?? 0, mixed[1] ?? 0, mixed[2] ?? 0]);
};

const sexPaints = (paint: (sex: Sex) => NodePaint): Record<Sex, NodePaint> => ({
  F: paint("F"),
  M: paint("M"),
  U: paint("U"),
  X: paint("X"),
});

/** Palette with concrete colours only, for standalone files. */
export const buildPalette = (tokens: ThemeTokens): ChartPalette => ({
  accent: toHexColor(tokens.accent),
  background: toHexColor(tokens.background),
  fontFamily: EXPORT_FONT_FAMILY,
  foreground: toHexColor(tokens.foreground),
  line: toHexColor(tokens.line),
  mutedForeground: toHexColor(tokens.mutedForeground),
  onAccent: toHexColor(tokens.background),
  sex: sexPaints((sex) => ({
    fill: mixColors(tokens.sex[sex], tokens.background, TINT),
    stroke: toHexColor(tokens.sex[sex]),
  })),
});
