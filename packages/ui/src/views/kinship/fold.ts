import type { PathDiagram } from "@urahn/core";

/** A run of generations that stand straight under one another, folded. */
export interface Fold {
  column: number;
  /** The first and last folded row. */
  fromRow: number;
  toRow: number;
}

/** Shorter runs stay as they are: folding them would hide too little. */
const MIN_RUN = 4;

/**
 * Rows a long straight line can do without: where one person after the
 * other stands in the same column, linked only to their parent above and
 * their child below, the run keeps its first and last person and folds the
 * rest. A row with a couple, a bend or A or B in it is never folded.
 */
export const findFolds = (diagram: PathDiagram): Fold[] => {
  const coupled = new Set(
    diagram.links.flatMap((link) =>
      link.kind === "couple" ? [link.fromId, link.toId] : []
    )
  );
  const straightTo = new Set<string>();
  const straightFrom = new Map<string, number>();
  const column = new Map(
    diagram.persons.map((person) => [person.personId, person.column])
  );
  for (const link of diagram.links) {
    if (link.kind !== "parent" || link.parentIds.length !== 1) {
      continue;
    }
    const [parentId = ""] = link.parentIds;
    // An adoption or a foster link keeps its badge in sight: never folded.
    if (!link.relation && column.get(link.childId) === link.from.column) {
      straightTo.add(link.childId);
      straightFrom.set(parentId, (straightFrom.get(parentId) ?? 0) + 1);
    }
  }
  const byRow = new Map<number, PathDiagram["persons"]>();
  for (const person of diagram.persons) {
    const row = byRow.get(person.row);
    if (row) {
      row.push(person);
    } else {
      byRow.set(person.row, [person]);
    }
  }
  const foldable = (row: number): number | null => {
    const persons = byRow.get(row) ?? [];
    const [person] = persons;
    const single = persons.length === 1 && person?.role === "link";
    if (
      !(single && straightTo.has(person.personId)) ||
      straightFrom.get(person.personId) !== 1 ||
      coupled.has(person.personId)
    ) {
      return null;
    }
    return person.column;
  };

  const folds: Fold[] = [];
  let start = 0;
  while (start < diagram.rows) {
    const runColumn = foldable(start);
    if (runColumn === null) {
      start += 1;
      continue;
    }
    let end = start;
    while (end + 1 < diagram.rows && foldable(end + 1) === runColumn) {
      end += 1;
    }
    if (end - start + 1 >= MIN_RUN) {
      folds.push({ column: runColumn, fromRow: start + 1, toRow: end - 1 });
    }
    start = end + 1;
  }
  return folds;
};
