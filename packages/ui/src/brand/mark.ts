/**
 * The Urahn mark: two growth rings and a core. The outer ring is centred,
 * the core sits raised inside it, and the ring between them
 * is halfway from one to the other in both size and position. The outer
 * ring is drawn thinner: the mark grows lighter towards the outside, like
 * generations further back.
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

/** A ring: its outer edge and how far it reaches inwards. */
export interface MarkRing extends MarkShape {
  stroke: number;
}

/** Either a colour or a CSS class that sets the stroke (core: the fill). */
export interface MarkPaint {
  className?: string;
  color?: string;
  opacity?: number;
}

export const MARK_VIEW_BOX = 64;
export const MARK_CENTER = MARK_VIEW_BOX / 2;
/** Stroke of the middle ring. */
export const MARK_STROKE = 8;
/** The outer ring is about two thirds as strong as the middle one. */
const OUTER_STROKE = 5.5;

const OUTER_RADIUS = 25.5;
const CORE_RADIUS = 7.5;
/**
 * The core sits as far below the centre as the middle ring sits below the
 * outer one, so the shapes step evenly at the top and at the bottom.
 */
const CORE_CY = 42;
const RING_COUNT = 2;
const RING_STROKES = [OUTER_STROKE, MARK_STROKE];

const step = (index: number): MarkShape => {
  const share = index / RING_COUNT;
  return {
    cy: MARK_CENTER + (CORE_CY - MARK_CENTER) * share,
    radius: OUTER_RADIUS - (OUTER_RADIUS - CORE_RADIUS) * share,
  };
};

/** Outermost ring first. */
export const MARK_RINGS: readonly MarkRing[] = RING_STROKES.map(
  (stroke, index) => ({ ...step(index), stroke })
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
  rings: readonly MarkRing[];
}

export const MARK: MarkGeometry = {
  center: MARK_CENTER,
  core: MARK_CORE,
  diameter: MARK_DIAMETER,
  rings: MARK_RINGS,
};

/**
 * The mark for 16 px slots and their multiples, drawn on a 16 unit grid so
 * that every edge falls on a whole pixel. Same construction as `MARK`, with
 * a one-pixel outer ring and a smaller core to keep both gaps open.
 */
export const MARK_PIXEL: MarkGeometry = {
  center: 8,
  core: { cy: 12, radius: 2 },
  diameter: 16,
  rings: [
    { cy: 8, radius: 8, stroke: 1 },
    { cy: 10, radius: 5, stroke: 2 },
  ],
};

/**
 * How strong each layer is, outermost ring first, the core last: the share
 * of the ink mixed into the ground. Even steps, and the core stays a touch
 * softer than full ink.
 */
export const MARK_TONES = [0.36, 0.6, 0.84] as const;
/** Stronger steps where the mark is 48 px or smaller. */
export const MARK_TONES_SMALL = [0.48, 0.68, 0.9] as const;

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
  { center, core, rings }: MarkGeometry = MARK
): string => {
  const circles = rings.map((ring, index) => {
    const paint = paints[index];
    if (!paint) {
      throw new Error(`The mark needs a paint for ring ${index}`);
    }
    return `<circle cx="${center}" cy="${round(ring.cy)}" r="${round(ring.radius - ring.stroke / 2)}" fill="none"${paintAttribute("stroke", paint)} stroke-width="${ring.stroke}"${opacityAttribute("stroke-opacity", paint.opacity)} />`;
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

/** The two grounds of the app icon: paper by day, warm anthracite at night. */
export interface PaperScheme {
  /** Ground at the bottom of the plate. */
  ground: string;
  /** Colour the tones mix towards: dark ink on paper, light ink at night. */
  ink: string;
  /** Colour of the layers' shadows. */
  shadow: string;
  /** Opacity of the long and the short shadow. */
  shadowOpacity: readonly [number, number];
  /** Ground at the top of the plate: light falls from above. */
  top: string;
}

export const PAPER_LIGHT: PaperScheme = {
  ground: "#ebe4d8",
  ink: "#2e2b27",
  shadow: "#5a4a32",
  shadowOpacity: [0.2, 0.25],
  top: "#f8f5ef",
};
export const PAPER_DARK: PaperScheme = {
  ground: "#24221e",
  ink: "#e6ddcd",
  shadow: "#000000",
  shadowOpacity: [0.5, 0.55],
  top: "#36322c",
};

export interface PlateIconOptions {
  /** Corner radius as a share of the edge; 0 leaves a full-bleed square. */
  corner: number;
  /**
   * Each layer casts a soft shadow and catches light at its top, as if cut
   * from paper. Meant for 64 px and up; smaller plates stay flat.
   */
  layered: boolean;
  /** Share of the edge the mark's diameter covers. */
  markScale: number;
  scheme: PaperScheme;
  /** Share of the ink in each layer, outermost ring first. */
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

/** A full circle as path data, so rings can be cut out with even-odd. */
const circlePath = (cx: number, cy: number, radius: number): string =>
  `M ${round(cx - radius)} ${round(cy)} a ${round(radius)} ${round(radius)} 0 1 0 ${round(radius * 2)} 0 a ${round(radius)} ${round(radius)} 0 1 0 ${round(-radius * 2)} 0 Z`;

/** Every layer of the mark as filled path data, outermost ring first. */
export const markLayerPaths = ({
  center,
  core,
  rings,
}: MarkGeometry = MARK): string[] => [
  ...rings.map(
    (ring) =>
      `${circlePath(center, ring.cy, ring.radius)} ${circlePath(center, ring.cy, ring.radius - ring.stroke)}`
  ),
  circlePath(center, core.cy, core.radius),
];

/** Shadow sizes in mark units: a long soft one and a short one underneath. */
const LAYER_SHADOW = { long: [0.75, 0.6], short: [0.17, 0.13] } as const;

/** The app icon: the mark in tones of ink on a plate of paper. */
export const plateIconSvg = ({
  corner,
  layered,
  markScale,
  scheme,
  tones,
}: PlateIconOptions): string => {
  const radius = round(PLATE_EDGE * corner);
  const [longOpacity, shortOpacity] = scheme.shadowOpacity;
  const defs = [
    `<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${scheme.top}" /><stop offset="1" stop-color="${scheme.ground}" /></linearGradient>`,
  ];
  if (layered) {
    const [longY, longBlur] = LAYER_SHADOW.long;
    const [shortY, shortBlur] = LAYER_SHADOW.short;
    defs.push(
      `<filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="${longY}" stdDeviation="${longBlur}" flood-color="${scheme.shadow}" flood-opacity="${longOpacity}" /><feDropShadow dx="0" dy="${shortY}" stdDeviation="${shortBlur}" flood-color="${scheme.shadow}" flood-opacity="${shortOpacity}" /></filter>`,
      `<linearGradient id="light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.22" /><stop offset="0.5" stop-color="#ffffff" stop-opacity="0" /><stop offset="1" stop-color="#000000" stop-opacity="0.06" /></linearGradient>`
    );
  }
  const layers = markLayerPaths().map((path, index) => {
    const color = mixHex(scheme.ink, scheme.ground, tones[index] ?? 1);
    const shape = `<path d="${path}" fill="${color}" fill-rule="evenodd" />`;
    return layered
      ? `<g filter="url(#shadow)">${shape}<path d="${path}" fill="url(#light)" fill-rule="evenodd" /></g>`
      : shape;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PLATE_EDGE} ${PLATE_EDGE}"><defs>${defs.join("")}</defs><rect width="${PLATE_EDGE}" height="${PLATE_EDGE}" rx="${radius}" fill="url(#ground)" /><g transform="${markTransform(PLATE_EDGE, markScale)}">${layers.join("")}</g></svg>`;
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
 * The browser tab icon: the bare mark in opaque tones of the text colour
 * (the stronger small steps),
 * switching with the colour scheme. Drawn on the pixel grid and edge to
 * edge, so it is sharp at 16 px and at 32 px on high-density screens.
 */
export const faviconSvg = (light: SchemeColors, dark: SchemeColors): string => {
  const { diameter, rings } = MARK_PIXEL;
  const classes = ["a", "b", "c"];
  const rules = (scheme: SchemeColors): string =>
    MARK_TONES_SMALL.map((tone, index) => {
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
