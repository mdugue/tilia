import type { Part, PersonPart, TreeLine, TreePicture } from "../types";
import { personKey } from "../types";

/** Persons and lines without anything that has to be drawn. */
export const person = (
  personId: string,
  x: number,
  y: number,
  more: Partial<PersonPart> = {}
): PersonPart => ({
  facts: "",
  height: 48,
  isRoot: false,
  key: personKey(personId),
  kind: "person",
  label: personId,
  name: personId,
  personId,
  scale: 1,
  sex: "U",
  width: 170,
  x,
  y,
  ...more,
});

export const line = (
  from: string,
  to: string,
  points: TreeLine["points"]
): TreeLine => ({ from, id: `${from}>${to}`, points, to });

const NO_TRAIL: ReadonlySet<string> = new Set();

export const picture = (
  parts: Part[],
  lines: TreeLine[] = [],
  more: Partial<TreePicture> = {}
): TreePicture => ({
  editing: false,
  kind: "graph",
  lines,
  parts,
  rootId: null,
  trail: () => NO_TRAIL,
  view: {
    bounds: { bottom: 0, left: 0, right: 0, top: 0 },
    fitMaxZoom: 1,
    label: "",
    maxZoom: 1,
    minZoom: 1,
  },
  ...more,
});
