/** Ancestor table by Sosa / Kekulé number, as returned by `ahnentafel()`. */
export type AhnentafelSlots = readonly (string | null)[];

export type TextRole = "called" | "given" | "surname" | "name" | "years";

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
  /** Room taken by a face before the text: along the arc, or outwards. */
  shift: number;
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
  /** How large the text and the room around the slot are: 1 near the root. */
  scale: number;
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
  outerRadius: number;
  bounds: Bounds;
}

export interface PedigreeBox {
  sosa: number;
  personId: string | null;
  childId: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  /** How large the box is and all in it: 1 near the root. */
  scale: number;
  implex: ImplexMark | null;
}

/** The seam between two parents, or the foot of one: their family. */
export interface PedigreeUnion {
  /** The child whose parents it joins. */
  childSosa: number;
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
}

export interface PedigreeLink {
  /**
   * `partner`: from a parent to the union of both. `child`: from both down
   * to the child, whose slot it names.
   */
  kind: "child" | "partner";
  sosa: number;
  points: Point[];
  scale: number;
}

export interface PedigreeLayout {
  /** How many generations were asked for, whether or not all are known. */
  generations: number;
  boxes: PedigreeBox[];
  unions: PedigreeUnion[];
  links: PedigreeLink[];
  bounds: Bounds;
}
