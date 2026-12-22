/*
 * What joins the boxes of a tree. A line says which boxes it runs between,
 * so whoever moves a box, shortens a line or colours it asks the line and
 * never looks for boxes near its ends (D-155).
 */

export type Point = [number, number];

/**
 * What a place in the drawing hangs on: a box, the middle between or beside
 * two boxes, or another line it branches off. Boxes by their `key`, lines
 * by their `id`.
 */
export type Anchor =
  | { boxes: readonly [string] | readonly [string, string] }
  | { line: string };

/** A line between two partners, or from a parent or a couple to one child. */
export interface JoinLine {
  id: string;
  /** Its corners, in mm; it runs from `from` to the box `to`. */
  points: Point[];
  from: Anchor;
  to: string;
  /** To half brothers and sisters, or to a child born to neither partner. */
  dashed: boolean;
  /** The end is a short piece from the rail a pile of children hangs on. */
  rail: boolean;
  /** A tree of everyone: the colour group of the family; else null. */
  hue: number | null;
}

/** A line between two boxes as most are. */
export const joinLine = (
  line: Pick<JoinLine, "from" | "id" | "points" | "to"> & Partial<JoinLine>
): JoinLine => ({ dashed: false, hue: null, rail: false, ...line });

/** The box a line begins at; none where it begins between two or branches off a line. */
export const startBox = ({ from }: JoinLine): string | null =>
  "boxes" in from && from.boxes.length === 1 ? from.boxes[0] : null;

/** The same lines with their points somewhere else. */
export const withPoints = (
  lines: readonly JoinLine[],
  to: (line: JoinLine) => Point[]
): JoinLine[] => lines.map((line) => ({ ...line, points: to(line) }));
