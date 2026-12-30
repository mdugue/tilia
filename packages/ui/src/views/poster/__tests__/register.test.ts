import { describe, expect, test } from "bun:test";

import { createDemoTree, loadSnapshot, openTreeStore } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { INCLUDE_ALL } from "../include";
import { layoutPoster } from "../layout";
import type { PosterLayout, PosterOptions } from "../layout";
import { POSTER_MARGIN } from "../paper";
import { drawingOrigin, posterGrid, registerOf, squareAt } from "../register";
import { UMFELD_ROLE } from "../umfeld";
import { WORDS } from "./words";

/** A fan of ancestors with the person's circle around it. */
const FAN: Omit<PosterOptions, "rootId"> = {
  across: false,
  arrangement: "fill",
  colouring: "origin",
  descent: "father",
  emptyFields: false,
  families: false,
  fanForm: "tight",
  generations: 4,
  gone: new Set<string>(),
  include: INCLUDE_ALL,
  kind: "fan",
  legend: false,
  livingYears: true,
  otherParents: false,
  part: "ancestors",
  period: "auto",
  reach: null,
  siblings: "none",
  treeForm: "classic",
  umfeld: true,
  words: WORDS,
};

const demoFamily = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store, {});
  return await loadSnapshot(store.db);
};

const box = (
  personId: string,
  x: number,
  y: number,
  partners: string[] = []
) => ({
  generation: 0,
  height: 17,
  key: personId,
  from: null,
  hue: -1,
  partners,
  personId,
  text: { name: personId, partners: [], years: "" },
  width: 48,
  x,
  y,
});

describe("name register", () => {
  test("a sheet is divided into about twelve squares along its long side", () => {
    const grid = posterGrid(841, 1189);
    expect(grid.rows).toBe(12);
    expect(grid.columns).toBe(8);
    expect(squareAt(grid, POSTER_MARGIN + 1, POSTER_MARGIN + 1)).toBe("A1");
    expect(squareAt(grid, 841, 1189)).toBe("H12");
  });

  test("every person is listed with the squares where their name stands", () => {
    const layout: PosterLayout = {
      boxes: [box("a", 0, 0, ["b"]), box("c", 500, 900)],
      groups: [],
      height: 1000,
      legend: [],
      lines: [],
      nameSizes: [3.6],
      shown: 3,
      width: 600,
    };
    const entries = registerOf(layout, 841, 1189, 1);
    const squares = new Map(
      entries.map((entry) => [entry.personId, entry.squares])
    );
    expect(squares.get("a")).toEqual(squares.get("b"));
    expect(squares.get("a")?.[0]?.startsWith("B")).toBe(true);
    expect(squares.get("c")?.[0]).not.toBe(squares.get("a")?.[0]);
  });

  test("the circle's ring moves the fan, and who stands on it is listed too", async () => {
    const snapshot = await demoFamily();
    const layouts = [...snapshot.persons.keys()].map((rootId) =>
      layoutPoster(snapshot, {
        ...FAN,
        rootId,
      })
    );
    const layout = layouts.find(
      ({ umfeld }) =>
        (umfeld?.shift.x ?? 0) > 0 &&
        umfeld?.entries.some(({ personId }) => personId !== null)
    );
    const { fan, umfeld } = layout ?? {};
    if (!(layout && fan && umfeld)) {
      throw new Error("The demo family has no one with a circle.");
    }
    const [width, height] = [841, 1189];
    const grid = posterGrid(width, height);
    const { left, top } = drawingOrigin(layout, width, height, 1);
    const squares = new Map(
      registerOf(layout, width, height, 1).map((entry) => [
        entry.personId,
        entry.squares,
      ])
    );
    const { x, y } = umfeld.shift;
    expect(squares.get(fan.centre.personId)).toEqual([
      squareAt(grid, left + fan.centre.x + x, top + fan.centre.y + y),
    ]);
    for (const { labelX, labelY, personId } of umfeld.entries) {
      if (personId) {
        expect(squares.get(personId)).toContain(
          squareAt(grid, left + labelX + x, top + labelY + y)
        );
      }
    }
  });

  test("the circle's ring runs outside every field, however tight the fan is held", async () => {
    const snapshot = await demoFamily();
    const crossed = [...snapshot.persons.keys()].filter((rootId) => {
      const { fan, umfeld } = layoutPoster(snapshot, {
        ...FAN,
        fanForm: "corner",
        generations: 7,
        rootId,
      });
      return fan?.segments.some(
        ({ sector }) => sector.outer > (umfeld?.radius ?? Infinity)
      );
    });
    expect(crossed).toEqual([]);
  });

  test("what someone was to the person stands on the sheet, however long", async () => {
    const snapshot = await demoFamily();
    const role = "Pate, Trauzeuge und Vormund nach dem Tod der Eltern";
    const long = WORDS.width(role) * UMFELD_ROLE;
    const words = { ...WORDS, name: () => "Ida", role: () => role };
    const rings = [...snapshot.persons.keys()].flatMap(
      (rootId) => layoutPoster(snapshot, { ...FAN, rootId, words }).umfeld ?? []
    );
    const beyond = rings.flatMap(({ entries, shift, width }) =>
      entries.filter(({ anchor, labelX }) => {
        const at = labelX + shift.x;
        const left = { end: at - long, middle: at - long / 2, start: at }[
          anchor
        ];
        return left < 0 || left + long > width;
      })
    );
    expect(rings.length).toBeGreaterThan(0);
    expect(beyond).toEqual([]);
  });
});
