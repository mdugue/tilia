/** Ancestor table by Sosa / Kekulé number, as returned by `ahnentafel()`. */
export type AhnentafelSlots = readonly (string | null)[];

export type OpeningAngle = 180 | 240 | 300 | 360;

export interface FanOptions {
  /** Ancestor generations drawn as rings (1 = parents). */
  generations: number;
  /** Opening of the fan in degrees. */
  openingAngle: OpeningAngle;
  /** Radius of the root disc. */
  centerRadius?: number;
  /** Width of rings whose text runs along the arc. */
  arcRingWidth?: number;
  /** Width of rings whose text is rotated radially. */
  radialRingWidth?: number;
  /** Shortest arc that still carries text along the arc. */
  minArcLength?: number;
}

export type TextRole = "given" | "surname" | "name" | "years";

export interface TextLine {
  role: TextRole;
  /** Available length in px; longer text is truncated. */
  maxLength: number;
  /** Arc text: radius of the baseline. Other modes: offset of the baseline. */
  position: number;
  fontSize: number;
}

/**
 * - `center`: horizontal lines around the centre (root disc).
 * - `arc`: text follows the ring. `flipped` (lower half) reverses the
 *   direction so glyphs are never upside-down.
 * - `radial`: text runs along the radius. `flipped` (left half) reads
 *   towards the centre for the same reason.
 */
export interface TextPlacement {
  mode: "center" | "arc" | "radial";
  flipped: boolean;
  lines: TextLine[];
}

export interface ImplexMark {
  /** How often the person occurs in the table. */
  occurrences: number;
  /** Index of the collapse this slot belongs to (stable per person). */
  group: number;
  /**
   * The slot is where lines merge: its child slots hold different persons.
   * Ancestors of a primary slot repeat as a consequence.
   */
  primary: boolean;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * Angles are radians, 0 = 12 o'clock, clockwise positive (the d3-shape
 * convention); the chart centre is the origin.
 */
export interface FanSegment {
  sosa: number;
  /** Ring index: 0 = root disc, 1 = parents. */
  ring: number;
  personId: string | null;
  /** Person in the child slot; `null` when that slot is empty too. */
  childId: string | null;
  startAngle: number;
  endAngle: number;
  innerRadius: number;
  outerRadius: number;
  textPlacement: TextPlacement;
  implex: ImplexMark | null;
  /** Where the "2×" badge goes; `null` when it does not fit. */
  badge: Point | null;
}

export interface Bounds {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

export interface FanLayout {
  segments: FanSegment[];
  generations: number;
  /** Opening in radians. */
  opening: number;
  outerRadius: number;
  bounds: Bounds;
}

export interface PedigreeOptions {
  generations: number;
  boxWidth?: number;
  boxHeight?: number;
  columnGap?: number;
  rowGap?: number;
}

export interface PedigreeBox {
  sosa: number;
  generation: number;
  personId: string | null;
  childId: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  implex: ImplexMark | null;
}

export interface PedigreeLink {
  fromSosa: number;
  toSosa: number;
  /** Elbow connector: child's right edge to the parent's left edge. */
  points: [Point, Point, Point, Point];
}

export interface PedigreeLayout {
  boxes: PedigreeBox[];
  links: PedigreeLink[];
  generations: number;
  bounds: Bounds;
}
