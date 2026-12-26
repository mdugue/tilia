import { describe, expect, test } from "bun:test";

import { moveSlot, slotGeneration } from "../nav";
import { computePedigreeLayout, PEDIGREE_DEFAULTS } from "../pedigree";

const fullSlots = (generations: number): (string | null)[] =>
  Array.from({ length: 2 ** (generations + 1) }, (_unused, sosa) =>
    sosa === 0 ? null : `p${sosa}`
  );

/** Persons at the given slots, nobody elsewhere. */
const sparse = (generations: number, known: number[]): (string | null)[] =>
  Array.from({ length: 2 ** (generations + 1) }, (_unused, sosa) =>
    known.includes(sosa) ? `p${sosa}` : null
  );

const middleOf = (box: { height: number; y: number } | undefined): number =>
  box ? box.y + box.height / 2 : Number.NaN;

describe("computePedigreeLayout", () => {
  test("one column per generation, parents centred around the child", () => {
    const layout = computePedigreeLayout(fullSlots(4), 4, true);
    const bySosa = new Map(layout.boxes.map((box) => [box.sosa, box]));
    expect(layout.boxes).toHaveLength(31);
    for (const box of layout.boxes) {
      expect(box.x).toBe(
        slotGeneration(box.sosa) *
          (PEDIGREE_DEFAULTS.boxWidth + PEDIGREE_DEFAULTS.columnGap)
      );
    }
    for (let sosa = 1; sosa < 16; sosa += 1) {
      const child = bySosa.get(sosa);
      const father = bySosa.get(sosa * 2);
      const mother = bySosa.get(sosa * 2 + 1);
      expect(father?.y).toBeLessThan(mother?.y ?? 0);
      // A generation of many has smaller boxes: their middles say it.
      expect((middleOf(father) + middleOf(mother)) / 2).toBeCloseTo(
        middleOf(child),
        9
      );
    }
  });

  test("boxes of the last generation do not overlap", () => {
    const layout = computePedigreeLayout(fullSlots(5), 5, true);
    const last = layout.boxes
      .filter((box) => slotGeneration(box.sosa) === 5)
      .toSorted((a, b) => a.y - b.y);
    for (const [index, box] of last.entries()) {
      const next = last[index + 1];
      if (next) {
        expect(next.y).toBeGreaterThanOrEqual(box.y + box.height);
      }
    }
    const lowest = last.at(-1);
    expect(layout.bounds.height + layout.bounds.minY).toBeGreaterThanOrEqual(
      (lowest?.y ?? 0) + (lowest?.height ?? 0)
    );
  });

  test("links are elbows from the child's right to the parent's left", () => {
    const layout = computePedigreeLayout(fullSlots(2), 2, true);
    expect(layout.links).toHaveLength(6);
    const bySosa = new Map(layout.boxes.map((box) => [box.sosa, box]));
    for (const link of layout.links) {
      const child = bySosa.get(Math.floor(link.toSosa / 2));
      const parent = bySosa.get(link.toSosa);
      const [from, bend, turn, to] = link.points;
      expect(from.x).toBe((child?.x ?? 0) + (child?.width ?? 0));
      expect(to.x).toBe(parent?.x ?? Number.NaN);
      expect(bend.y).toBe(from.y);
      expect(turn.y).toBe(to.y);
      expect(bend.x).toBe(turn.x);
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

describe("compact pedigree", () => {
  const rowHeight = PEDIGREE_DEFAULTS.boxHeight + PEDIGREE_DEFAULTS.rowGap;

  test("a branch without known parents takes one row, not a whole grid", () => {
    // The father is known, his parents are not; the mother's line goes
    // back four generations.
    const layout = computePedigreeLayout(
      sparse(5, [1, 2, 3, 6, 7, 12, 13, 24, 25]),
      5,
      false
    );
    // Five rows of the deepest generation instead of 2^5.
    expect(layout.bounds.height).toBeLessThan(6 * rowHeight);
    // Persons only: no column is kept for the empty fifth generation.
    expect(layout.bounds.width).toBeLessThan(
      5 * (PEDIGREE_DEFAULTS.boxWidth + PEDIGREE_DEFAULTS.columnGap)
    );
  });

  test("boxes in one column never overlap, and children sit between parents", () => {
    const layout = computePedigreeLayout(
      sparse(4, [1, 2, 3, 4, 7, 8, 9, 14, 15, 29, 31]),
      4,
      false
    );
    const bySosa = new Map(layout.boxes.map((box) => [box.sosa, box]));
    for (let generation = 0; generation <= 4; generation += 1) {
      const column = layout.boxes
        .filter((box) => slotGeneration(box.sosa) === generation)
        .toSorted((a, b) => a.y - b.y);
      for (const [index, box] of column.entries()) {
        const next = column[index + 1];
        if (next) {
          expect(next.y).toBeGreaterThanOrEqual(box.y + box.height);
          // The father's line stays above the mother's.
          expect(next.sosa).toBeGreaterThan(box.sosa);
        }
      }
    }
    for (const box of layout.boxes) {
      const parents = [bySosa.get(box.sosa * 2), bySosa.get(box.sosa * 2 + 1)]
        .filter((parent) => parent !== undefined)
        .map((parent) => parent.y);
      if (parents.length > 0) {
        expect(box.y).toBeCloseTo(
          (Math.min(...parents) + Math.max(...parents)) / 2,
          9
        );
      }
    }
  });

  test("a full tree keeps the even grid", () => {
    const layout = computePedigreeLayout(fullSlots(3), 3, true);
    const last = layout.boxes
      .filter((box) => slotGeneration(box.sosa) === 3)
      .map((box) => box.y);
    expect(last).toEqual(last.map((_unused, index) => index * rowHeight));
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
