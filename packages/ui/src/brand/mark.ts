/**
 * The Urahn mark: two growth rings and a core. The outer ring is centred,
 * the core sits raised inside it, and the ring between them
 * is halfway from one to the other in both size and position.
 *
 * Pure geometry and SVG strings, shared by the `Logo` component and the icon
 * scripts of both apps, so every platform draws the same shapes.
 */

export interface MarkShape {
  /** Vertical centre in view box units. */
  cy: number;
  /** Outer radius in view box units. */
  radius: number;
}

/** Either a colour or a CSS class that sets the stroke (core: the fill). */
export interface MarkPaint {
  className?: string;
  color?: string;
  opacity?: number;
}

export const MARK_VIEW_BOX = 64;
export const MARK_CENTER = MARK_VIEW_BOX / 2;
export const MARK_STROKE = 8;

const OUTER_RADIUS = 25.5;
const CORE_RADIUS = 7.5;
/**
 * The core rests on the inner edge of the outer ring. With the middle ring
 * halfway, every shape covers half the stroke of the one around it.
 */
const CORE_CY = 42;
const RING_COUNT = 2;

const step = (index: number): MarkShape => {
  const share = index / RING_COUNT;
  return {
    cy: MARK_CENTER + (CORE_CY - MARK_CENTER) * share,
    radius: OUTER_RADIUS - (OUTER_RADIUS - CORE_RADIUS) * share,
  };
};

/** Outermost ring first. */
export const MARK_RINGS: readonly MarkShape[] = Array.from(
  { length: RING_COUNT },
  (_, index) => step(index)
);
export const MARK_CORE: MarkShape = step(RING_COUNT);
/** Width and height of the whole mark in view box units. */
export const MARK_DIAMETER = OUTER_RADIUS * 2;

/**
 * How strong each layer is, outermost ring first, the core last: the share
 * of the text colour for the bare mark.
 */
export const MARK_TONES = [0.4, 0.7, 1] as const;
/** Opacity of the white mark on the background picture. */
export const MARK_TONES_PLATE = [0.5, 0.75, 1] as const;
/** Stronger steps for plates of 48 px and below. */
export const MARK_TONES_PLATE_SMALL = [0.6, 0.8, 1] as const;

const DECIMALS = 3;
const round = (value: number): string =>
  String(Number(value.toFixed(DECIMALS)));

const opacityAttribute = (name: string, opacity: number | undefined): string =>
  opacity === undefined || opacity === 1 ? "" : ` ${name}="${opacity}"`;

const paintAttribute = (name: string, paint: MarkPaint): string =>
  paint.className === undefined
    ? ` ${name}="${paint.color ?? "currentColor"}"`
    : ` class="${paint.className}"`;

/** The mark as SVG circles in its 64 unit view box, one paint per layer. */
export const markCircles = (paints: readonly MarkPaint[]): string => {
  const rings = MARK_RINGS.map((ring, index) => {
    const paint = paints[index];
    if (!paint) {
      throw new Error(`The mark needs a paint for ring ${index}`);
    }
    return `<circle cx="${MARK_CENTER}" cy="${round(ring.cy)}" r="${round(ring.radius - MARK_STROKE / 2)}" fill="none"${paintAttribute("stroke", paint)} stroke-width="${MARK_STROKE}"${opacityAttribute("stroke-opacity", paint.opacity)} />`;
  });
  const corePaint = paints[MARK_RINGS.length];
  if (!corePaint) {
    throw new Error("The mark needs a paint for the core");
  }
  const core = `<circle cx="${MARK_CENTER}" cy="${round(MARK_CORE.cy)}" r="${MARK_CORE.radius}"${paintAttribute("fill", corePaint)}${opacityAttribute("fill-opacity", corePaint.opacity)} />`;
  return [...rings, core].join("");
};

export interface PlateIconOptions {
  /** URL of the square background picture, usually a data URL. */
  background: string;
  /** Corner radius as a share of the edge; 0 leaves a full-bleed square. */
  corner: number;
  /** Share of the edge the mark's diameter covers. */
  markScale: number;
  /** Opacity of each white layer, outermost ring first. */
  tones: readonly number[];
}

const PLATE_EDGE = 1024;

const markTransform = (edge: number, markScale: number): string => {
  const scale = (edge * markScale) / MARK_DIAMETER;
  const middle = edge / 2;
  return `translate(${middle} ${middle}) scale(${round(scale)}) translate(${-MARK_CENTER} ${-MARK_CENTER})`;
};

/** The flat app icon: white mark on the background picture. */
export const plateIconSvg = ({
  background,
  corner,
  markScale,
  tones,
}: PlateIconOptions): string => {
  const radius = round(PLATE_EDGE * corner);
  const paints = tones.map((opacity) => ({ color: "#ffffff", opacity }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PLATE_EDGE} ${PLATE_EDGE}"><clipPath id="plate"><rect width="${PLATE_EDGE}" height="${PLATE_EDGE}" rx="${radius}" /></clipPath><image href="${background}" width="${PLATE_EDGE}" height="${PLATE_EDGE}" preserveAspectRatio="xMidYMid slice" clip-path="url(#plate)" /><g transform="${markTransform(PLATE_EDGE, markScale)}">${markCircles(paints)}</g></svg>`;
};

/** The mark alone on a transparent square, one colour, tones as opacity. */
export const bareMarkSvg = (
  color: string,
  markScale: number,
  tones: readonly number[]
): string => {
  const paints = tones.map((opacity) => ({ color, opacity }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PLATE_EDGE} ${PLATE_EDGE}"><g transform="${markTransform(PLATE_EDGE, markScale)}">${markCircles(paints)}</g></svg>`;
};

/**
 * The mark alone, cut out of the background picture: for places that show
 * free-form icons on a surface of unknown colour (Windows, legacy favicons).
 */
export const pictureMarkSvg = (
  background: string,
  markScale: number,
  tones: readonly number[]
): string => {
  // Opaque greys, so an inner ring covers the one below it in the mask.
  const paints = tones.map((tone) => ({
    color: mixHex("#ffffff", "#000000", tone),
  }));
  const edge = round(PLATE_EDGE * markScale);
  const origin = round((PLATE_EDGE * (1 - markScale)) / 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PLATE_EDGE} ${PLATE_EDGE}"><mask id="mark"><g transform="${markTransform(PLATE_EDGE, markScale)}">${markCircles(paints)}</g></mask><image href="${background}" x="${origin}" y="${origin}" width="${edge}" height="${edge}" preserveAspectRatio="xMidYMid slice" mask="url(#mark)" /></svg>`;
};

const HEX_RADIX = 16;
const HEX_PAIRS = /[\da-f]{2}/giu;

const channels = (hex: string): number[] =>
  (hex.match(HEX_PAIRS) ?? []).map((pair) => Number.parseInt(pair, HEX_RADIX));

/** Opaque mix of two `#rrggbb` colours; `share` is the amount of `color`. */
export const mixHex = (color: string, base: string, share: number): string => {
  const from = channels(base);
  const mixed = channels(color).map((value, index) => {
    const start = from[index] ?? 0;
    return Math.round(start + (value - start) * share)
      .toString(HEX_RADIX)
      .padStart(2, "0");
  });
  return `#${mixed.join("")}`;
};

export interface SchemeColors {
  background: string;
  foreground: string;
}

/**
 * The browser tab icon: the bare mark in opaque tones of the text colour,
 * switching with the colour scheme. Cropped close, so the rings stay as wide
 * as 16 px allow.
 */
export const faviconSvg = (light: SchemeColors, dark: SchemeColors): string => {
  const margin = 0.5;
  const edge = MARK_DIAMETER + margin * 2;
  const origin = MARK_CENTER - edge / 2;
  const classes = ["a", "b", "c"];
  const rules = (scheme: SchemeColors): string =>
    MARK_TONES.map((tone, index) => {
      const color = mixHex(scheme.foreground, scheme.background, tone);
      const property = index < MARK_RINGS.length ? "stroke" : "fill";
      return `.${classes[index]}{${property}:${color}}`;
    }).join("");
  const circles = markCircles(classes.map((className) => ({ className })));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${origin} ${origin} ${edge} ${edge}"><style>${rules(light)}@media (prefers-color-scheme:dark){${rules(dark)}}</style>${circles}</svg>\n`;
};
