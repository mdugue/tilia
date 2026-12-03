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

/** One drawing of the mark, in its own units. */
export interface MarkGeometry {
  /** Centre of the outer ring on both axes. */
  center: number;
  core: MarkShape;
  /** Width and height of the whole mark. */
  diameter: number;
  /** Outermost ring first. */
  rings: readonly MarkShape[];
  stroke: number;
}

export const MARK: MarkGeometry = {
  center: MARK_CENTER,
  core: MARK_CORE,
  diameter: MARK_DIAMETER,
  rings: MARK_RINGS,
  stroke: MARK_STROKE,
};

/**
 * The mark for 16 px slots and their multiples, drawn on a 16 unit grid so
 * that every edge falls on a whole pixel. Same construction as `MARK` (the
 * core rests on the outer ring's inner edge, each shape covers half the
 * stroke of the one around it), with a thinner stroke and a smaller core to
 * keep both gaps open.
 */
export const MARK_PIXEL: MarkGeometry = {
  center: 8,
  core: { cy: 12, radius: 2 },
  diameter: 16,
  rings: [
    { cy: 8, radius: 8 },
    { cy: 10, radius: 5 },
  ],
  stroke: 2,
};

/**
 * How strong each layer is, outermost ring first, the core last: the share
 * of the text colour for the bare mark.
 */
export const MARK_TONES = [0.4, 0.7, 1] as const;
/** Opacity of the white mark on the background picture. */
export const MARK_TONES_PLATE = [0.5, 0.75, 1] as const;
/** Stronger steps for plates of 48 px and below. */
export const MARK_TONES_PLATE_SMALL = [0.6, 0.8, 1] as const;
/**
 * The bare mark cut out of a picture fades by transparency, so on a dark
 * surface a faint ring sinks away: the steps start higher.
 */
export const MARK_TONES_PICTURE = [0.65, 0.85, 1] as const;

const DECIMALS = 3;
const round = (value: number): string =>
  String(Number(value.toFixed(DECIMALS)));

const opacityAttribute = (name: string, opacity: number | undefined): string =>
  opacity === undefined || opacity === 1 ? "" : ` ${name}="${opacity}"`;

const paintAttribute = (name: string, paint: MarkPaint): string =>
  paint.className === undefined
    ? ` ${name}="${paint.color ?? "currentColor"}"`
    : ` class="${paint.className}"`;

/** The mark as SVG circles in the geometry's own units, one paint per layer. */
export const markCircles = (
  paints: readonly MarkPaint[],
  { center, core, rings, stroke }: MarkGeometry = MARK
): string => {
  const circles = rings.map((ring, index) => {
    const paint = paints[index];
    if (!paint) {
      throw new Error(`The mark needs a paint for ring ${index}`);
    }
    return `<circle cx="${center}" cy="${round(ring.cy)}" r="${round(ring.radius - stroke / 2)}" fill="none"${paintAttribute("stroke", paint)} stroke-width="${stroke}"${opacityAttribute("stroke-opacity", paint.opacity)} />`;
  });
  const corePaint = paints[rings.length];
  if (!corePaint) {
    throw new Error("The mark needs a paint for the core");
  }
  circles.push(
    `<circle cx="${center}" cy="${round(core.cy)}" r="${core.radius}"${paintAttribute("fill", corePaint)}${opacityAttribute("fill-opacity", corePaint.opacity)} />`
  );
  return circles.join("");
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

const markTransform = (
  edge: number,
  markScale: number,
  { center, diameter }: MarkGeometry = MARK
): string => {
  const scale = (edge * markScale) / diameter;
  const middle = edge / 2;
  return `translate(${middle} ${middle}) scale(${round(scale)}) translate(${-center} ${-center})`;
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
  tones: readonly number[],
  geometry: MarkGeometry = MARK
): string => {
  // Opaque greys, so an inner ring covers the one below it in the mask.
  const paints = tones.map((tone) => ({
    color: mixHex("#ffffff", "#000000", tone),
  }));
  const edge = round(PLATE_EDGE * markScale);
  const origin = round((PLATE_EDGE * (1 - markScale)) / 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PLATE_EDGE} ${PLATE_EDGE}"><mask id="mark"><g transform="${markTransform(PLATE_EDGE, markScale, geometry)}">${markCircles(paints, geometry)}</g></mask><image href="${background}" x="${origin}" y="${origin}" width="${edge}" height="${edge}" preserveAspectRatio="xMidYMid slice" mask="url(#mark)" /></svg>`;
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

/** `--ui-background` / `--ui-foreground` of `styles.css`, for what is drawn without it. */
export const LIGHT_SCHEME: SchemeColors = {
  background: "#ffffff",
  foreground: "#1d1c1a",
};
export const DARK_SCHEME: SchemeColors = {
  background: "#171716",
  foreground: "#ecebe7",
};

/**
 * The browser tab icon: the bare mark in opaque tones of the text colour,
 * switching with the colour scheme. Drawn on the pixel grid and edge to
 * edge, so it is sharp at 16 px and at 32 px on high-density screens.
 */
export const faviconSvg = (light: SchemeColors, dark: SchemeColors): string => {
  const { diameter, rings } = MARK_PIXEL;
  const classes = ["a", "b", "c"];
  const rules = (scheme: SchemeColors): string =>
    MARK_TONES.map((tone, index) => {
      const color = mixHex(scheme.foreground, scheme.background, tone);
      const property = index < rings.length ? "stroke" : "fill";
      return `.${classes[index]}{${property}:${color}}`;
    }).join("");
  const circles = markCircles(
    classes.map((className) => ({ className })),
    MARK_PIXEL
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${diameter} ${diameter}"><style>${rules(light)}@media (prefers-color-scheme:dark){${rules(dark)}}</style>${circles}</svg>\n`;
};
