/*
 * What a press on the poster lands on. The drawing marks what can be
 * picked with data attributes, on the shape or on a group around it; the
 * names over a field are not marked and leave a press to the field.
 */

export type Pick =
  | { kind: "title" }
  | { kind: "group"; group: number }
  | {
      kind: "person";
      personId: string;
      group: number | null;
      /** Who else is named in the shape: a partner in one's box or disc. */
      named?: readonly string[];
    };

/**
 * Marks a person's shape: a press on it picks them, and their colour.
 * `named` are the partners whose names stand in it without a shape of their
 * own; the search leads to them there.
 */
export const personMark = (
  personId: string,
  group?: number,
  named: readonly string[] = []
): Record<string, string | undefined> => ({
  "data-group": group === undefined ? undefined : String(group),
  "data-named": named.length > 0 ? named.join(" ") : undefined,
  "data-person": personId,
  "data-pick": "person",
});

/** Marks an entry of the legend: a press on it picks its colour. */
export const groupMark = (group: number): Record<string, string> => ({
  "data-group": String(group),
  "data-pick": "group",
});

export const TITLE_MARK = { "data-pick": "title" } as const;

/** The marks of a shape, as its data attributes hold them. */
export interface PickMarks {
  pick?: string;
  group?: string;
  person?: string;
  named?: string;
}

/** What marks stand for. */
export const pickFromMarks = ({
  pick,
  group,
  person,
  named,
}: PickMarks): Pick | null => {
  if (!pick) {
    return null;
  }
  if (pick === "title") {
    return { kind: "title" };
  }
  const groupId = group === undefined ? null : Number(group);
  if (pick === "group" && groupId !== null) {
    return { group: groupId, kind: "group" };
  }
  return person
    ? {
        group: groupId,
        kind: "person",
        named: named?.split(" "),
        personId: person,
      }
    : null;
};

/** What the shape `el` stands for, if it is marked. */
const pickOf = (el: Element): Pick | null => {
  const marked = el.closest<SVGElement>("[data-pick]");
  return marked ? pickFromMarks(marked.dataset) : null;
};

/**
 * What a press at `at` on the screen picked: the shape pressed, or, where
 * that was a name over a field, the marked shape under it.
 */
export const pickAt = (
  target: Element,
  at: { x: number; y: number }
): Pick | null => {
  const direct = pickOf(target);
  const drawing = target.closest("svg");
  if (direct || !drawing) {
    return direct;
  }
  for (const el of document.elementsFromPoint(at.x, at.y)) {
    const found = drawing.contains(el) ? pickOf(el) : null;
    if (found) {
      return found;
    }
  }
  return null;
};
