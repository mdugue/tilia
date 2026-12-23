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
 * The mark for 16 px slots and their multiples (browser tab, sidebar), set
 * by hand on a 16 unit grid. The thin outer ring keeps both gaps open; its
 * 1.5 px are three whole pixels on a high-density screen, and at 16 px the
 * softer inner edge closes the breaks a one-pixel circle has.
 */
export const MARK_PIXEL: MarkGeometry = {
  center: 8,
  core: { cy: 12, radius: 2 },
  diameter: 16,
  rings: [
    { cy: 8, radius: 8, stroke: 1.5 },
    { cy: 10, radius: 5, stroke: 2 },
  ],
};

/** How a length of the mark falls on a drawing whose outer radius is `radius`. */
const fitted = (length: number, radius: number): number =>
  Math.round((length * radius) / OUTER_RADIUS);

/** The gap above the core that keeps it apart from the middle ring. */
const CORE_GAP = 2;

/**
 * The mark for small sizes: `radius` whole pixels large (at least 6), with
 * every edge on a whole pixel, so that nothing blurs. The rings keep the
 * places of `MARK` as closely as the grid allows; where it does not, the
 * middle ring gives way first, then the core sinks, so that both gaps stay
 * open and a pixel of each ring shows below the one inside it.
 */
export const fitMark = (radius: number): MarkGeometry => {
  if (radius === MARK_PIXEL.center) {
    return MARK_PIXEL;
  }
  const [, middle] = MARK_RINGS;
  const middleRadius = fitted(middle?.radius ?? 0, radius);
  const middleDrop = Math.min(
    fitted((middle?.cy ?? MARK_CENTER) - MARK_CENTER, radius),
    radius - middleRadius - 1
  );
  const coreRadius = fitted(CORE_RADIUS, radius);
  const coreDrop = Math.min(
    Math.ceil(((CORE_CY - MARK_CENTER) * radius) / OUTER_RADIUS),
    middleDrop + middleRadius - coreRadius - 1
  );
  const roomAboveCore = coreDrop - coreRadius - (middleDrop - middleRadius);
  const middleStroke = Math.min(
    fitted(MARK_STROKE, radius),
    roomAboveCore - CORE_GAP
  );
  const outerStroke = Math.max(
    1,
    Math.min(fitted(OUTER_STROKE, radius), middleStroke - 1)
  );
  return {
    center: radius,
    core: { cy: radius + coreDrop, radius: coreRadius },
    diameter: radius * 2,
    rings: [
      { cy: radius, radius, stroke: outerStroke },
      { cy: radius + middleDrop, radius: middleRadius, stroke: middleStroke },
    ],
  };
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
  /** How bright the light catches the upper cut edges of a layer. */
  edge: number;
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
  edge: 0.42,
  ground: "#ebe4d8",
  ink: "#2e2b27",
  shadow: "#2b2116",
  shadowOpacity: [0.15, 0.24],
  top: "#f8f5ef",
};
export const PAPER_DARK: PaperScheme = {
  edge: 0.2,
  ground: "#24221e",
  ink: "#e6ddcd",
  shadow: "#000000",
  shadowOpacity: [0.18, 0.28],
  top: "#36322c",
};

export interface PlateIconOptions {
  /** Corner radius as a share of the edge; 0 leaves a full-bleed square. */
  corner: number;
  /** The drawing of the mark; small plates get one from `fitMark`. */
  geometry?: MarkGeometry;
  /**
   * Each layer casts a soft shadow and catches light on its cut edges, as a
   * thin sheet of paper does. Meant for 64 px and up; smaller plates stay
   * flat.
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

/**
 * One corner of Apple's continuous rounded rectangle, in corner radii from
 * the corner itself: two end points of the straight edges and three curves
 * between them. The curve starts earlier than a circle's and has no visible
 * joint with the edge.
 */
const CORNER_START = 1.5287;
const CORNER_CURVES = [
  [1.0885, 0, 0.8684, 0, 0.6315, 0.0749],
  [0.3728, 0.1691, 0.1691, 0.3728, 0.0749, 0.6315],
  [0, 0.8684, 0, 1.0885, 0, CORNER_START],
] as const;

/** The outline of the plate, `inset` units inside its edge. */
export const platePath = (corner: number, inset = 0): string => {
  const near = inset;
  const far = PLATE_EDGE - inset;
  if (corner === 0) {
    return `M ${near} ${near} H ${far} V ${far} H ${near} Z`;
  }
  const radius = PLATE_EDGE * corner - inset;
  /** Turns "along the edge we come from, along the next one" into x and y. */
  const corners: ((back: number, on: number) => [number, number])[] = [
    (back, on) => [far - back, near + on],
    (back, on) => [far - on, far - back],
    (back, on) => [near + back, far - on],
    (back, on) => [near + on, near + back],
  ];
  const parts = corners.map((place) => {
    const point = (back: number, on: number): string =>
      place(back * radius, on * radius)
        .map(round)
        .join(" ");
    const curves = CORNER_CURVES.map(
      ([x1, y1, x2, y2, x, y]) =>
        `C ${point(x1, y1)} ${point(x2, y2)} ${point(x, y)}`
    );
    return `L ${point(CORNER_START, 0)} ${curves.join(" ")}`;
  });
  return `M${parts.join(" ").slice(1)} Z`;
};

/** Shadow sizes in mark units: a wide soft one and a contact shadow. */
const LAYER_SHADOW = { long: [0.6, 0.7], short: [0.14, 0.12] } as const;
/** How thick the lit and the shaded cut edge of a layer are, in mark units. */
const CUT_EDGE = 0.16;
const SHADED_EDGE = 0.14;

/** The part of a shape's edge that faces up (`dy` > 0) or down, coloured. */
const cut = (name: string, dy: number, color: string, opacity: number) =>
  `<feOffset in="SourceAlpha" dy="${dy}" result="${name}-moved" /><feComposite in="SourceAlpha" in2="${name}-moved" operator="out" result="${name}-line" /><feFlood flood-color="${color}" flood-opacity="${opacity}" /><feComposite in2="${name}-line" operator="in" result="${name}" />`;

/**
 * A sheet of paper: a line of light where the cut faces up, a line of shade
 * where it faces down, and two shadows on what lies below.
 */
const paperFilter = (scheme: PaperScheme): string => {
  const [longY, longBlur] = LAYER_SHADOW.long;
  const [shortY, shortBlur] = LAYER_SHADOW.short;
  const [longOpacity, shortOpacity] = scheme.shadowOpacity;
  const shadow = (name: string, dy: number, blur: number, opacity: number) =>
    `<feGaussianBlur in="SourceAlpha" stdDeviation="${blur}" /><feOffset dy="${dy}" result="${name}-shape" /><feFlood flood-color="${scheme.shadow}" flood-opacity="${opacity}" /><feComposite in2="${name}-shape" operator="in" result="${name}" />`;
  const merged = ["long", "short", "SourceGraphic", "shade", "lit"]
    .map((name) => `<feMergeNode in="${name}" />`)
    .join("");
  return `<filter id="paper" x="-30%" y="-30%" width="160%" height="170%" color-interpolation-filters="sRGB">${shadow("long", longY, longBlur, longOpacity)}${shadow("short", shortY, shortBlur, shortOpacity)}${cut("lit", CUT_EDGE, "#ffffff", scheme.edge)}${cut("shade", -CUT_EDGE, scheme.shadow, SHADED_EDGE)}<feMerge>${merged}</feMerge></filter>`;
};

/** Light from above lifts a layer's top this far; its bottom is its tone. */
const LAYER_LIGHT = 0.12;
const WARM_LIGHT = "#fff4e2";
/** A hairline that keeps the plate's edge visible on a white ground. */
const RIM = { opacity: 0.1, width: 4 } as const;

/** The app icon: the mark in tones of ink on a plate of paper. */
export const plateIconSvg = ({
  corner,
  geometry = MARK,
  layered,
  markScale,
  scheme,
  tones,
}: PlateIconOptions): string => {
  const defs = [
    `<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${scheme.top}" /><stop offset="1" stop-color="${scheme.ground}" /></linearGradient>`,
  ];
  if (layered) {
    defs.push(paperFilter(scheme));
  }
  const layers = markLayerPaths(geometry).map((path, index) => {
    const color = mixHex(scheme.ink, scheme.ground, tones[index] ?? 1);
    if (!layered) {
      return `<path d="${path}" fill="${color}" fill-rule="evenodd" />`;
    }
    const id = `layer-${index}`;
    defs.push(
      `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mixHex(WARM_LIGHT, color, LAYER_LIGHT)}" /><stop offset="1" stop-color="${color}" /></linearGradient>`
    );
    return `<path d="${path}" fill="url(#${id})" fill-rule="evenodd" filter="url(#paper)" />`;
  });
  const rim =
    layered && corner > 0
      ? `<path d="${platePath(corner, RIM.width / 2)}" fill="none" stroke="${scheme.shadow}" stroke-opacity="${RIM.opacity}" stroke-width="${RIM.width}" />`
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PLATE_EDGE} ${PLATE_EDGE}"><defs>${defs.join("")}</defs><path d="${platePath(corner)}" fill="url(#ground)" />${rim}<g transform="${markTransform(PLATE_EDGE, markScale, geometry)}">${layers.join("")}</g></svg>`;
};

/** Below this edge the layers' shadows would only blur the mark. */
const LAYERED_EDGE = 64;
/** Up to this edge the mark is larger, stronger and drawn on whole pixels. */
const SMALL_EDGE = 50;
const PLATE_MARK_SCALE = 0.6;
const SMALL_MARK_SCALE = 0.7;
/** Smaller than this the core and the middle ring run into each other. */
const SMALLEST_RADIUS = 6;

/** The light plate drawn for exactly `size` pixels, as every icon shows it. */
export const plateIconFor = (size: number, corner: number): string => {
  if (size > SMALL_EDGE) {
    return plateIconSvg({
      corner,
      layered: size >= LAYERED_EDGE,
      markScale: PLATE_MARK_SCALE,
      scheme: PAPER_LIGHT,
      tones: MARK_TONES,
    });
  }
  const radius = Math.max(
    SMALLEST_RADIUS,
    Math.round((size * SMALL_MARK_SCALE) / 2)
  );
  const geometry = fitMark(radius);
  return plateIconSvg({
    corner,
    geometry,
    layered: false,
    markScale: geometry.diameter / size,
    scheme: PAPER_LIGHT,
    tones: MARK_TONES_SMALL,
  });
};

/**
 * The mark alone on a transparent square, one colour, tones as opacity. A
 * layer is cut out of the ones below it, so no seam shows where they meet.
 */
export const bareMarkSvg = (
  color: string,
  markScale: number,
  tones: readonly number[]
): string => {
  const { core, rings } = MARK;
  const [, middle] = rings;
  const upper = [middle, core].filter((shape) => shape !== undefined);
  const masks = upper.map(
    ({ cy, radius }, index) =>
      `<mask id="below-${index}" maskUnits="userSpaceOnUse" x="0" y="0" width="${MARK_VIEW_BOX}" height="${MARK_VIEW_BOX}"><rect width="${MARK_VIEW_BOX}" height="${MARK_VIEW_BOX}" fill="#fff" /><circle cx="${MARK_CENTER}" cy="${cy}" r="${radius}" fill="#000" /></mask>`
  );
  const layers = markLayerPaths().map((path, index) => {
    const mask = index < upper.length ? ` mask="url(#below-${index})"` : "";
    return `<path d="${path}" fill="${color}" fill-opacity="${tones[index] ?? 1}" fill-rule="evenodd"${mask} />`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PLATE_EDGE} ${PLATE_EDGE}"><defs>${masks.join("")}</defs><g transform="${markTransform(PLATE_EDGE, markScale)}">${layers.join("")}</g></svg>`;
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

/** The mark by itself in opaque tones, edge to edge, for print and large sizes. */
export const markSvg = (scheme: SchemeColors): string => {
  const inset = MARK_CENTER - OUTER_RADIUS;
  const circles = markCircles(
    MARK_TONES.map((tone) => ({
      color: mixHex(scheme.foreground, scheme.background, tone),
    }))
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${inset} ${inset} ${MARK_DIAMETER} ${MARK_DIAMETER}">${circles}</svg>\n`;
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
