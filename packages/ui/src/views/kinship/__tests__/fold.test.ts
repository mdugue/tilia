import { describe, expect, test } from "bun:test";

import type { DiagramLink, DiagramPerson, PathDiagram } from "@urahn/core";

import { findFolds } from "../fold";

type Role = DiagramPerson["role"];

/** A path straight down one column, from `ego` (row 0) to `alter`. */
const line = (length: number): PathDiagram => {
  const ids = Array.from({ length }, (_, index) => `p${index}`);
  const persons = ids.map((personId, row): DiagramPerson => {
    let role: Role = "link";
    if (row === 0) {
      role = "ego";
    } else if (row === length - 1) {
      role = "alter";
    }
    return {
      column: 0,
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the path is not read here
      path: {} as DiagramPerson["path"],
      personId,
      role,
      row,
    };
  });
  const links: DiagramLink[] = ids.slice(1).map((childId, index) => ({
    childId,
    from: { column: 0, row: index },
    kind: "parent",
    parentIds: [ids[index] ?? ""],
    relation: null,
  }));
  return {
    columns: 1,
    fromId: "p0",
    links,
    persons,
    rows: length,
    toId: ids.at(-1) ?? "",
  };
};

describe("findFolds", () => {
  test("a short line stays as it is", () => {
    expect(findFolds(line(5))).toEqual([]);
  });

  test("a long line keeps the first and last person of its run", () => {
    // p1 … p6 stand alone in their rows: p2 … p5 fold.
    expect(findFolds(line(8))).toEqual([{ column: 0, fromRow: 2, toRow: 5 }]);
  });

  test("a couple on the way breaks the run", () => {
    const diagram = line(8);
    diagram.links.push({
      dissolved: false,
      fromId: "p3",
      kind: "couple",
      toId: "x",
    });
    expect(findFolds(diagram)).toEqual([]);
  });

  test("an adoption on the way stays in sight", () => {
    const diagram = line(14);
    const adopted = diagram.links.find(
      (link) => link.kind === "parent" && link.childId === "p7"
    );
    if (adopted?.kind === "parent") {
      adopted.relation = "adopted";
    }
    const folds = findFolds(diagram);
    expect(folds.length).toBeGreaterThan(0);
    for (const fold of folds) {
      expect(fold.toRow < 6 || fold.fromRow > 7).toBe(true);
    }
  });
});
