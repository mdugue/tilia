/*
 * What a press on the poster lands on. The drawing marks what can be
 * picked, on the shape or on a group around it. The names over a field are
 * not marked and leave a press to the field, except a partner's: it picks them. `draw/pick.ts` finds the shape.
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
 * `named` are the partners whose names stand in it: the search leads to them
 * there and frames the whole shape.
 */
export const personMark = (
  personId: string,
  group: number | null = null,
  named: readonly string[] = []
): { pick: Pick } => ({
  pick: {
    group,
    kind: "person",
    named: named.length > 0 ? named : undefined,
    personId,
  },
});

/** Marks an entry of the legend: a press on it picks its colour. */
export const groupMark = (group: number): { pick: Pick } => ({
  pick: { group, kind: "group" },
});

export const TITLE_MARK = { pick: { kind: "title" } } as const;
