import { boundsOf, polar, QUARTER, toRadians } from "./geometry";
import { childSlot, computeImplex } from "./implex";
import type {
  AhnentafelSlots,
  Bounds,
  FanLayout,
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

const OPENING_DEGREES = 240;
/** The fan opens two thirds of a circle: wide rings, room for the root. */
export const FAN_OPENING = toRadians(OPENING_DEGREES);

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

/**
 * How the text of a slot is set. From afar as large as the slot allows; once
 * that is large on screen, smaller, so that whole names and a face fit in.
 */
interface Setting {
  /** What stands there, whatever there is room for. */
  roles?: TextRole[];
  /** The size of letters and lines: 1, or less close up. */
  unit: number;
  /** The width of a face beside the text, or none. */
  face: number;
}

const FAR: Setting = { face: 0, unit: 1 };
/** Letters close up, as a share of those from afar. */
const CLOSE_UNIT = 0.6;
/** Room between a face and the text beside it. */
const FACE_GAP = 6;
/** The largest face of a slot, and that of the root above their name. */
const FACE = 36;
const ROOT_FACE = 38;

const centerPlacement = (
  radius: number,
  { face, roles = rolesFor(MAX_LINES), unit }: Setting
): TextPlacement => {
  const down = face === 0 ? 0 : (face + FACE_GAP) / HALF;
  return {
    flipped: false,
    lines: roles.map((role, index) => ({
      fontSize: fontOf(role) * unit,
      maxLength: radius * HALF - FAN_GAP - PADDING * HALF - down,
      position:
        down +
        lineOffset(index, roles.length) * unit +
        fontOf(role) * unit * BASELINE_SHIFT,
      role,
    })),
    mode: "center",
    shift: 0,
  };
};

interface Ring {
  index: number;
  /** How large its text and the room around it are: 1 near the root. */
  scale: number;
  innerRadius: number;
  outerRadius: number;
  mode: "arc" | "radial";
  /** Angle of one slot. */
  slotAngle: number;
}

/** Arc text flips on the lower half, i.e. beyond a quarter turn from 12. */
export const isArcFlipped = (midAngle: number): boolean =>
  Math.abs(midAngle) > QUARTER;

/** Radial text flips on the left half. */
export const isRadialFlipped = (midAngle: number): boolean => midAngle < 0;

/** What of a ring its text goes by. */
type Room = Pick<Ring, "innerRadius" | "outerRadius" | "scale" | "slotAngle">;

const arcPlacement = (
  ring: Room,
  midAngle: number,
  { face, roles: only, unit }: Setting
): TextPlacement => {
  const flipped = isArcFlipped(midAngle);
  const middle = (ring.innerRadius + ring.outerRadius) / HALF;
  const roles =
    only ??
    rolesFor(
      Math.floor(
        (ring.outerRadius - ring.innerRadius - FAN_GAP - PADDING) /
          (LINE_HEIGHT * unit)
      )
    );
  const gap = sideGap(ring.slotAngle * middle);
  const direction = flipped ? 1 : -1;
  const beside = face === 0 ? 0 : face + FACE_GAP;
  const lines: TextLine[] = roles.map((role, index) => {
    const fontSize = fontOf(role) * unit;
    const position =
      middle +
      direction *
        (lineOffset(index, roles.length) * unit + fontSize * BASELINE_SHIFT);
    return {
      fontSize,
      maxLength: Math.max(
        0,
        ring.slotAngle * position - gap - PADDING * HALF - beside
      ),
      position,
      role,
    };
  });
  return { flipped, lines, mode: "arc", shift: beside };
};

const radialPlacement = (
  ring: Room,
  midAngle: number,
  { face, roles: only, unit }: Setting
): TextPlacement => {
  const middle = (ring.innerRadius + ring.outerRadius) / HALF;
  const fullLength = ring.slotAngle * middle;
  const arcLength = fullLength - sideGap(fullLength);
  const scale = ring.scale * unit;
  const roles = only ?? rolesFor(Math.floor(arcLength / (LINE_HEIGHT * scale)));
  const beside = face === 0 ? 0 : face + FACE_GAP * ring.scale;
  return {
    flipped: isRadialFlipped(midAngle),
    lines: roles.map((role, index) => {
      const fontSize = fontOf(role) * scale;
      return {
        fontSize,
        maxLength:
          ring.outerRadius -
          ring.innerRadius -
          (FAN_GAP + PADDING * HALF) * ring.scale -
          beside,
        position:
          lineOffset(index, roles.length) * scale + fontSize * BASELINE_SHIFT,
        role,
      };
    }),
    mode: "radial",
    shift: beside,
  };
};

const segmentRoom = (segment: FanSegment): Room => ({
  innerRadius: segment.innerRadius,
  outerRadius: segment.outerRadius,
  scale: segment.scale,
  slotAngle: segment.endAngle - segment.startAngle,
});

/** The name they are called by, from afar: larger than all other letters. */
const CALLED_UNIT = 2;

/** A slot from afar: one name, as large as there is room for it. */
export const fromAfar = (
  segment: FanSegment,
  /** How long the name is in letters of one unit. */
  length: number
): TextPlacement => {
  const { endAngle, startAngle } = segment;
  const { mode } = segment.textPlacement;
  const midAngle = (startAngle + endAngle) / HALF;
  const place = (unit: number): TextPlacement => {
    const setting: Setting = { face: 0, roles: ["called"], unit };
    if (mode === "center") {
      return centerPlacement(segment.outerRadius, setting);
    }
    return mode === "arc"
      ? arcPlacement(segmentRoom(segment), midAngle, setting)
      : radialPlacement(segmentRoom(segment), midAngle, setting);
  };
  const [line] = place(1).lines;
  const wide = line ? line.maxLength / (length * line.fontSize) : 1;
  const across =
    mode === "radial"
      ? ((endAngle - startAngle) * segment.innerRadius * TIGHT_FILL) /
        (NAME_FONT * segment.scale)
      : CALLED_UNIT;
  return place(Math.max(1, Math.min(CALLED_UNIT, wide, across)));
};

/** A slot close up: its text set smaller, and a face where there is one. */
export const closeUp = (
  segment: FanSegment,
  hasFace: boolean
): { face: (Point & { size: number }) | null; placement: TextPlacement } => {
  const { endAngle, innerRadius, outerRadius, scale, startAngle } = segment;
  const { mode } = segment.textPlacement;
  const unit = CLOSE_UNIT;
  if (mode === "center") {
    const size = hasFace ? ROOT_FACE : 0;
    const placement = centerPlacement(outerRadius, { face: size, unit });
    // Face and name together stand in the middle of the disc.
    const y = -(LINE_HEIGHT * unit * MAX_LINES + FACE_GAP) / HALF;
    return { face: hasFace ? { size, x: 0, y } : null, placement };
  }
  const midAngle = (startAngle + endAngle) / HALF;
  const middle = (innerRadius + outerRadius) / HALF;
  const slotAngle = endAngle - startAngle;
  const inside = (FAN_GAP / HALF + PADDING) * scale;
  if (mode === "arc") {
    const face = hasFace ? FACE : 0;
    const placement = arcPlacement(segmentRoom(segment), midAngle, {
      face,
      unit,
    });
    const away = (inside + face / HALF) / middle;
    // Before the name as it is read, which below the middle is backwards.
    const angle = placement.flipped ? endAngle - away : startAngle + away;
    return {
      face: hasFace ? { size: face, ...polar(middle, angle) } : null,
      placement,
    };
  }
  const across = slotAngle * innerRadius;
  const face = hasFace
    ? Math.min(FACE * scale, across - sideGap(across) - PADDING * scale)
    : 0;
  return {
    face: hasFace
      ? { size: face, ...polar(innerRadius + inside + face / HALF, midAngle) }
      : null,
    placement: radialPlacement(segmentRoom(segment), midAngle, { face, unit }),
  };
};

const computeRings = (generations: number): Ring[] => {
  const sizes = FAN_DEFAULTS;
  const rings: Ring[] = [];
  let innerRadius = sizes.centerRadius;
  let radial = false;
  for (let index = 1; index <= generations; index += 1) {
    const slotAngle = FAN_OPENING / HALF ** index;
    const arcMiddle = innerRadius + sizes.arcRingWidth / HALF;
    radial ||= slotAngle * arcMiddle < sizes.minArcLength;
    // A thin slot keeps one line and shrinks it, and the ring with it: each
    // generation can be read from as near as it is small, and all the outer
    // ones together take little more room than one.
    const arcLength = slotAngle * innerRadius;
    const scale = radial
      ? Math.min(1, ((arcLength - sideGap(arcLength)) * TIGHT_FILL) / NAME_FONT)
      : 1;
    const width = radial ? sizes.radialRingWidth * scale : sizes.arcRingWidth;
    rings.push({
      index,
      innerRadius,
      mode: radial ? "radial" : "arc",
      outerRadius: innerRadius + width,
      scale,
      slotAngle,
    });
    innerRadius += width;
  }
  return rings;
};

/** The size of the letters of a slot that is one unit large, for the zoom. */
export const LETTERS = NAME_FONT;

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
  implex: Map<number, ImplexMark>
): FanSegment[] => {
  const first = HALF ** ring.index;
  const segments: FanSegment[] = [];
  for (let offset = 0; offset < first; offset += 1) {
    const sosa = first + offset;
    const startAngle = -FAN_OPENING / HALF + offset * ring.slotAngle;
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
      scale: ring.scale,
      sosa,
      startAngle,
      textPlacement:
        ring.mode === "arc"
          ? arcPlacement(ring, midAngle, FAR)
          : radialPlacement(ring, midAngle, FAR),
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
  scale: 1,
  sosa: 1,
  startAngle: -Math.PI,
  textPlacement: centerPlacement(radius, FAR),
});

const CARDINALS = [-HALF, -1, 0, 1, HALF].map((turn) => turn * QUARTER);

const fanBounds = (outerRadius: number, centerRadius: number): Bounds => {
  const half = FAN_OPENING / HALF;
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
 * `minArcLength` the remaining rings are wider and rotate text radially, and
 * the thinner the slots get, the smaller is everything in them.
 */
export const computeFanLayout = (
  slots: AhnentafelSlots,
  generations: number
): FanLayout => {
  const { centerRadius } = FAN_DEFAULTS;
  const rings = computeRings(generations);
  const implex = computeImplex(slots);
  const outerRadius = rings.at(-1)?.outerRadius ?? centerRadius;
  return {
    bounds: fanBounds(outerRadius, centerRadius),
    outerRadius,
    segments: [
      rootSegment(slots, centerRadius),
      ...rings.flatMap((ring) => ringSegments(ring, slots, implex)),
    ],
  };
};
