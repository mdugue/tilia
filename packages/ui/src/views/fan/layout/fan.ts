import {
  boundsOf,
  normalizeAngle,
  polar,
  QUARTER,
  toRadians,
} from "./geometry";
import { childSlot, computeImplex } from "./implex";
import type {
  AhnentafelSlots,
  Bounds,
  FanLayout,
  FanOptions,
  FanSegment,
  ImplexMark,
  Point,
  TextLine,
  TextPlacement,
  TextRole,
} from "./types";

export const FAN_DEFAULTS = {
  arcRingWidth: 54,
  centerRadius: 54,
  minArcLength: 64,
  radialRingWidth: 104,
} as const;

/** Room between two slots: each is a card of its own. */
export const FAN_GAP = 5;
/** A thin slot gives up at most this share of its width to the room. */
const GAP_SHARE = 0.25;

/** Room beside a slot whose arc is `arcLength` long at its middle. */
export const sideGap = (arcLength: number): number =>
  Math.min(FAN_GAP, arcLength * GAP_SHARE);

const NAME_FONT = 11;
const YEARS_FONT = 9;
const LINE_HEIGHT = 13;
const PADDING = 6;
const MARGIN = 8;
/** Share of the font size between the baseline and the visual middle. */
const BASELINE_SHIFT = 0.35;
const BADGE_MIN_ARC = 18;
const HALF = 2;
const MAX_LINES = 3;
const MIN_FONT = 5;
const TIGHT_FILL = 0.85;

const ROLES: Record<number, TextRole[]> = {
  1: ["name"],
  2: ["name", "years"],
  3: ["given", "surname", "years"],
};

const rolesFor = (lineCount: number): TextRole[] =>
  ROLES[Math.max(1, Math.min(lineCount, MAX_LINES))] ?? ["name"];

const fontOf = (role: TextRole): number =>
  role === "years" ? YEARS_FONT : NAME_FONT;

/** Offset of line `index` of `count` from the block's middle. */
const lineOffset = (index: number, count: number): number =>
  (index - (count - 1) / HALF) * LINE_HEIGHT;

const centerPlacement = (radius: number): TextPlacement => {
  const roles = rolesFor(MAX_LINES);
  return {
    flipped: false,
    lines: roles.map((role, index) => ({
      fontSize: fontOf(role),
      maxLength: radius * HALF - FAN_GAP - PADDING * HALF,
      position: lineOffset(index, roles.length) + fontOf(role) * BASELINE_SHIFT,
      role,
    })),
    mode: "center",
  };
};

interface Ring {
  index: number;
  innerRadius: number;
  outerRadius: number;
  mode: "arc" | "radial";
  /** Angle of one slot. */
  slotAngle: number;
}

/** Arc text flips on the lower half, i.e. beyond a quarter turn from 12. */
export const isArcFlipped = (midAngle: number): boolean =>
  Math.abs(normalizeAngle(midAngle)) > QUARTER;

/** Radial text flips on the left half. */
export const isRadialFlipped = (midAngle: number): boolean =>
  normalizeAngle(midAngle) < 0;

const arcPlacement = (ring: Ring, midAngle: number): TextPlacement => {
  const flipped = isArcFlipped(midAngle);
  const middle = (ring.innerRadius + ring.outerRadius) / HALF;
  const roles = rolesFor(
    Math.floor(
      (ring.outerRadius - ring.innerRadius - FAN_GAP - PADDING) / LINE_HEIGHT
    )
  );
  const gap = sideGap(ring.slotAngle * middle);
  const direction = flipped ? 1 : -1;
  const lines: TextLine[] = roles.map((role, index) => {
    const fontSize = fontOf(role);
    const position =
      middle +
      direction * (lineOffset(index, roles.length) + fontSize * BASELINE_SHIFT);
    return {
      fontSize,
      maxLength: Math.max(0, ring.slotAngle * position - gap - PADDING * HALF),
      position,
      role,
    };
  });
  return { flipped, lines, mode: "arc" };
};

const radialPlacement = (ring: Ring, midAngle: number): TextPlacement => {
  const middle = (ring.innerRadius + ring.outerRadius) / HALF;
  const fullLength = ring.slotAngle * middle;
  const arcLength = fullLength - sideGap(fullLength);
  const roles = rolesFor(Math.floor(arcLength / LINE_HEIGHT));
  // Very thin slots keep one line and shrink it instead of overlapping.
  const scale = Math.min(1, (arcLength * TIGHT_FILL) / NAME_FONT);
  return {
    flipped: isRadialFlipped(midAngle),
    lines: roles.map((role, index) => {
      const fontSize = Math.max(MIN_FONT, fontOf(role) * scale);
      return {
        fontSize,
        maxLength:
          ring.outerRadius - ring.innerRadius - FAN_GAP - PADDING * HALF,
        position: lineOffset(index, roles.length) + fontSize * BASELINE_SHIFT,
        role,
      };
    }),
    mode: "radial",
  };
};

type Sizes = Required<Omit<FanOptions, "generations" | "openingAngle">>;

const computeRings = (
  generations: number,
  opening: number,
  sizes: Sizes
): Ring[] => {
  const rings: Ring[] = [];
  let innerRadius = sizes.centerRadius;
  let radial = false;
  for (let index = 1; index <= generations; index += 1) {
    const slotAngle = opening / HALF ** index;
    const arcMiddle = innerRadius + sizes.arcRingWidth / HALF;
    radial ||= slotAngle * arcMiddle < sizes.minArcLength;
    const width = radial ? sizes.radialRingWidth : sizes.arcRingWidth;
    rings.push({
      index,
      innerRadius,
      mode: radial ? "radial" : "arc",
      outerRadius: innerRadius + width,
      slotAngle,
    });
    innerRadius += width;
  }
  return rings;
};

/** The badge straddles the outer edge, clear of the text block. */
const badgeFor = (
  ring: Ring,
  midAngle: number,
  mark: ImplexMark | null
): Point | null => {
  const arcLength = ring.slotAngle * ring.outerRadius;
  if (!mark?.primary || arcLength < BADGE_MIN_ARC) {
    return null;
  }
  return polar(ring.outerRadius, midAngle);
};

const ringSegments = (
  ring: Ring,
  slots: AhnentafelSlots,
  opening: number,
  implex: Map<number, ImplexMark>
): FanSegment[] => {
  const first = HALF ** ring.index;
  const segments: FanSegment[] = [];
  for (let offset = 0; offset < first; offset += 1) {
    const sosa = first + offset;
    const startAngle = -opening / HALF + offset * ring.slotAngle;
    const endAngle = startAngle + ring.slotAngle;
    const midAngle = (startAngle + endAngle) / HALF;
    const mark = implex.get(sosa) ?? null;
    segments.push({
      badge: badgeFor(ring, midAngle, mark),
      childId: slots[childSlot(sosa)] ?? null,
      endAngle,
      implex: mark,
      innerRadius: ring.innerRadius,
      outerRadius: ring.outerRadius,
      personId: slots[sosa] ?? null,
      ring: ring.index,
      sosa,
      startAngle,
      textPlacement:
        ring.mode === "arc"
          ? arcPlacement(ring, midAngle)
          : radialPlacement(ring, midAngle),
    });
  }
  return segments;
};

const rootSegment = (slots: AhnentafelSlots, radius: number): FanSegment => ({
  badge: null,
  childId: null,
  endAngle: Math.PI,
  implex: null,
  innerRadius: 0,
  outerRadius: radius,
  personId: slots[1] ?? null,
  ring: 0,
  sosa: 1,
  startAngle: -Math.PI,
  textPlacement: centerPlacement(radius),
});

const CARDINALS = [-HALF, -1, 0, 1, HALF].map((turn) => turn * QUARTER);

const fanBounds = (
  opening: number,
  outerRadius: number,
  centerRadius: number
): Bounds => {
  const half = opening / HALF;
  const angles = [-half, half, ...CARDINALS.filter((a) => Math.abs(a) <= half)];
  return boundsOf(
    [
      ...angles.map((angle) => polar(outerRadius, angle)),
      { x: -centerRadius, y: -centerRadius },
      { x: centerRadius, y: centerRadius },
    ],
    MARGIN
  );
};

/**
 * Pure fan chart geometry: one segment per ancestor slot (the root disc is
 * ring 0), father slots (even Sosa numbers) to the left of mother slots.
 * Inner rings carry text along the arc; once a slot's arc gets shorter than
 * `minArcLength` the remaining rings are wider and rotate text radially.
 */
export const computeFanLayout = (
  slots: AhnentafelSlots,
  options: FanOptions
): FanLayout => {
  const sizes: Sizes = { ...FAN_DEFAULTS, ...options };
  const opening = toRadians(options.openingAngle);
  const generations = Math.max(0, Math.floor(options.generations));
  const rings = computeRings(generations, opening, sizes);
  const implex = computeImplex(slots);
  const outerRadius = rings.at(-1)?.outerRadius ?? sizes.centerRadius;
  return {
    bounds: fanBounds(opening, outerRadius, sizes.centerRadius),
    generations,
    opening,
    outerRadius,
    segments: [
      rootSegment(slots, sizes.centerRadius),
      ...rings.flatMap((ring) => ringSegments(ring, slots, opening, implex)),
    ],
  };
};
