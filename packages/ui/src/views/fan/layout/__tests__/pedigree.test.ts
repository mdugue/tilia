import { describe, expect, test } from "bun:test";

import { childSlot } from "../implex";
import { moveSlot, slotGeneration } from "../nav";
import { computePedigreeLayout, PEDIGREE_DEFAULTS } from "../pedigree";
import type { PedigreeBox } from "../types";

const fullSlots = (generations: number): (string | null)[] =>
  Array.from({ length: 2 ** (generations + 1) }, (_unused, sosa) =>
    sosa === 0 ? null : `p${sosa}`
  );

/** Persons at the given slots, nobody elsewhere. */
const sparse = (generations: number, known: number[]): (string | null)[] =>
  Array.from({ length: 2 ** (generations + 1) }, (_unused, sosa) =>
    known.includes(sosa) ? `p${sosa}` : null
  );

const centreOf = (box: PedigreeBox | undefined): number =>
  box ? box.x + box.width / 2 : Number.NaN;

const boxesOf = (
  slots: (string | null)[],
  generations: number
): Map<number, PedigreeBox> =>
  new Map(
    computePedigreeLayout(slots, generations, false).boxes.map((box) => [
      box.sosa,
      box,
    ])
  );

/** Nobody of a generation lies on somebody else, the father's side is left. */
const expectApart = (boxes: ReadonlyMap<number, PedigreeBox>): void => {
  for (const a of boxes.values()) {
    for (const b of boxes.values()) {
      const isLater =
        a.sosa < b.sosa && slotGeneration(a.sosa) === slotGeneration(b.sosa);
      if (isLater) {
        const isCouple = childSlot(a.sosa) === childSlot(b.sosa);
        const [end, start] = isCouple
          ? [a.y + a.height, b.y]
          : [a.x + a.width, b.x];
        expect(end).toBeLessThanOrEqual(start);
      }
    }
  }
};

describe("computePedigreeLayout", () => {
  test("older is above, a couple is one block with the father on top", () => {
    const boxes = boxesOf(fullSlots(4), 4);
    expect(boxes.size).toBe(31);
    expectApart(boxes);
    for (let sosa = 1; sosa < 16; sosa += 1) {
      const child = boxes.get(sosa);
      const father = boxes.get(sosa * 2);
      const mother = boxes.get(sosa * 2 + 1);
      expect(father?.x).toBeCloseTo(mother?.x ?? Number.NaN, 9);
      expect((mother?.y ?? 0) + (mother?.height ?? 0)).toBeLessThan(
        child?.y ?? Number.NaN
      );
    }
  });

  test("a couple is in the middle under the parents of both", () => {
    const boxes = boxesOf(fullSlots(4), 4);
    for (let father = 2; father < 16; father += 2) {
      const above =
        (centreOf(boxes.get(father * 2)) +
          centreOf(boxes.get((father + 1) * 2))) /
        2;
      expect(centreOf(boxes.get(father))).toBeCloseTo(above, 9);
    }
  });

  test("a generation of many is smaller, and stays apart", () => {
    const boxes = boxesOf(fullSlots(6), 6);
    expectApart(boxes);
    expect(boxes.get(8)?.scale).toBe(1);
    expect(boxes.get(16)?.scale).toBeLessThan(1);
    expect(boxes.get(64)?.scale).toBeLessThan(boxes.get(32)?.scale ?? 0);
  });

  test("lines lead from the union of both parents into the child's box", () => {
    const { boxes, links, unions } = computePedigreeLayout(
      fullSlots(3),
      3,
      false
    );
    expect(unions).toHaveLength(7);
    expect(links.filter(({ kind }) => kind === "partner")).toHaveLength(14);
    const down = links.filter(({ kind }) => kind === "child");
    expect(down).toHaveLength(7);
    for (const { points, sosa } of down) {
      const child = boxes.find((box) => box.sosa === sosa);
      const end = points.at(-1);
      expect(end?.x).toBeWithin(
        child?.x ?? Number.NaN,
        (child?.x ?? 0) + (child?.width ?? 0) + 1
      );
      expect(end?.y).toBeWithin(
        child?.y ?? Number.NaN,
        (child?.y ?? 0) + (child?.height ?? 0) + 1
      );
      for (const [index, point] of points.entries()) {
        const next = points[index + 1];
        expect(!next || point.x === next.x || point.y === next.y).toBe(true);
      }
    }
  });

  test("draws empty slots only next to a known child", () => {
    const slots = fullSlots(2);
    slots[3] = null;
    slots[6] = null;
    slots[7] = null;
    const layout = computePedigreeLayout(slots, 2, true);
    const drawn = layout.boxes.map((box) => box.sosa).toSorted((a, b) => a - b);
    expect(drawn).toEqual([1, 2, 3, 4, 5]);
    expect(layout.boxes.find((box) => box.sosa === 3)).toMatchObject({
      childId: "p1",
      personId: null,
    });
  });
});

describe("a chart with gaps", () => {
  test("a branch without known parents takes no room above itself", () => {
    // The father's parents are not known; the mother's line goes back four
    // generations, one couple in each.
    const layout = computePedigreeLayout(
      sparse(5, [1, 2, 3, 6, 7, 12, 13, 24, 25]),
      5,
      false
    );
    expect(layout.bounds.width).toBeLessThan(2 * PEDIGREE_DEFAULTS.boxWidth);
    // No row is kept for the empty fifth generation.
    const top = Math.min(...layout.boxes.map(({ y }) => y));
    expect(layout.bounds.minY).toBeGreaterThan(top - 20);
  });

  test("nobody lies on anybody else, however uneven the branches are", () => {
    expectApart(boxesOf(sparse(4, [1, 2, 3, 4, 7, 8, 9, 14, 15, 29, 31]), 4));
  });
});

describe("moveSlot", () => {
  const drawn = new Set([1, 2, 3, 4, 7]);
  const exists = (sosa: number) => drawn.has(sosa);

  test("parent prefers the father slot and falls back to the mother", () => {
    expect(moveSlot(1, "parent", exists)).toBe(2);
    expect(moveSlot(3, "parent", exists)).toBe(7);
    expect(moveSlot(4, "parent", exists)).toBe(4);
  });

  test("child halves the number and stops at the root", () => {
    expect(moveSlot(7, "child", exists)).toBe(3);
    expect(moveSlot(1, "child", exists)).toBe(1);
  });

  test("sideways stays in the generation and skips gaps", () => {
    expect(moveSlot(4, "next", exists)).toBe(7);
    expect(moveSlot(7, "previous", exists)).toBe(4);
    expect(moveSlot(7, "next", exists)).toBe(7);
    expect(moveSlot(2, "previous", exists)).toBe(2);
    expect(moveSlot(2, "next", exists)).toBe(3);
  });
});
