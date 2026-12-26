import { describe, expect, test } from "bun:test";

import { computeFanLayout } from "../layout/fan";
import { computePedigreeLayout } from "../layout/pedigree";
import {
  counterparts,
  graft,
  isStill,
  leavingOf,
  mixShape,
  planChartMotion,
} from "../motion";
import { buildFanScene } from "../scene/fan-scene";
import { buildPedigreeScene } from "../scene/pedigree-scene";
import type { ChartLabels, ChartScene } from "../scene/types";

const GENERATIONS = 3;
const SLOTS = 2 ** (GENERATIONS + 1);

/** Sosa slots from the persons at them, e.g. `{ 1: "kid", 2: "dad" }`. */
const slotsOf = (persons: Record<number, string>): (string | null)[] =>
  Array.from({ length: SLOTS }, (_unused, sosa) => persons[sosa] ?? null);

const labelsFor = (slots: readonly (string | null)[]): ChartLabels => ({
  addParent: () => "add",
  description: "",
  slots: new Map(
    slots.flatMap((id, sosa) =>
      id === null
        ? []
        : [
            [
              sosa,
              {
                aria: id,
                called: id,
                circle: null,
                given: id,
                hasFace: false,
                name: id,
                sex: "U" as const,
                surname: "",
                years: "",
              },
            ] as const,
          ]
    )
  ),
  title: "",
});

/** The charts as the edit mode shows them unless `places` says otherwise. */
const pedigree = (
  persons: Record<number, string>,
  places = true
): ChartScene => {
  const slots = slotsOf(persons);
  return buildPedigreeScene(
    computePedigreeLayout(slots, GENERATIONS, places),
    labelsFor(slots),
    places
  );
};

const fan = (persons: Record<number, string>, places = true): ChartScene => {
  const slots = slotsOf(persons);
  return buildFanScene(
    computeFanLayout(slots, GENERATIONS),
    labelsFor(slots),
    places
  );
};

/** kid with both parents, and the father's parents. */
const KID = { 1: "kid", 2: "dad", 3: "mum", 4: "grandpa", 5: "grandma" };
/** The same family seen from the father. */
const DAD = { 1: "dad", 2: "grandpa", 3: "grandma" };
/** kid's sister: the same ancestors in the same slots. */
const SISTER = { ...KID, 1: "sister" };

const sosas = (scene: ChartScene): number[] =>
  scene.nodes.map((node) => node.sosa).toSorted((a, b) => a - b);

describe("places for missing parents", () => {
  test("a pedigree that is read shows persons and the lines to them", () => {
    const scene = pedigree(KID, false);
    expect(sosas(scene)).toEqual([1, 2, 3, 4, 5]);
    expect(scene.links.map((link) => link.id).toSorted()).toEqual([
      "l2",
      "l3",
      "l4",
      "l5",
    ]);
  });

  test("a fan that is read shows persons only", () => {
    expect(sosas(fan(KID, false))).toEqual([1, 2, 3, 4, 5]);
  });

  test("while the tree is edited every missing parent has a place", () => {
    expect(sosas(pedigree(KID))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(sosas(fan(KID))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  test("leaving the edit mode fades the empty places and nothing else", () => {
    const leaving = leavingOf(pedigree(KID), pedigree(KID, false));
    expect([...leaving.nodes].toSorted((a, b) => a - b)).toEqual([
      6, 7, 8, 9, 10, 11,
    ]);
  });
});

describe("graft", () => {
  test("keeps the line of fathers and mothers below another slot", () => {
    // The father's mother (5) is the mother (3) of the father (2).
    expect(graft(3, 1, 2)).toBe(5);
    expect(graft(5, 2, 1)).toBe(3);
    expect(graft(7, 1, 6)).toBe(27);
    expect(graft(1, 1, 6)).toBe(6);
  });

  test("knows who is no ancestor of the slot", () => {
    expect(graft(3, 2, 1)).toBeNull();
    expect(graft(6, 2, 1)).toBeNull();
    expect(graft(1, 2, 1)).toBeNull();
  });
});

describe("counterparts", () => {
  test("an ancestor's branch becomes the chart", () => {
    const pairs = counterparts(pedigree(KID), pedigree(DAD));
    expect([...pairs]).toEqual([
      [1, 2],
      [2, 4],
      [3, 5],
      // The empty slots above the grandparents come along as well.
      [4, 8],
      [5, 9],
      [6, 10],
      [7, 11],
    ]);
  });

  test("on the way back the chart becomes a branch again", () => {
    const pairs = counterparts(pedigree(DAD), pedigree(KID));
    expect(pairs.get(2)).toBe(1);
    expect(pairs.get(4)).toBe(2);
    expect(pairs.get(5)).toBe(3);
    expect(pairs.has(1)).toBe(false);
    expect(pairs.has(3)).toBe(false);
  });

  test("brothers and sisters share every slot but their own", () => {
    const pairs = counterparts(fan(KID), fan(SISTER));
    expect(pairs.has(1)).toBe(false);
    expect(pairs.get(2)).toBe(2);
    expect(pairs.get(5)).toBe(5);
  });

  test("a person who stands elsewhere is still found", () => {
    // Seen from a cousin the shared grandparents are the mother's parents.
    const cousin = { 1: "cousin", 3: "aunt", 6: "grandpa", 7: "grandma" };
    const pairs = counterparts(pedigree(KID), pedigree(cousin));
    expect(pairs.get(6)).toBe(4);
    expect(pairs.get(7)).toBe(5);
  });

  test("charts of another kind share nothing that could move", () => {
    expect(counterparts(fan(KID), pedigree(KID)).size).toBe(0);
  });
});

describe("planChartMotion", () => {
  test("who both charts show glides, with the lines between them", () => {
    const before = pedigree(KID);
    const after = pedigree(DAD);
    const motion = planChartMotion(before, after);
    const old = new Map(before.nodes.map((node) => [node.sosa, node.shape]));
    const next = new Map(after.nodes.map((node) => [node.sosa, node.shape]));
    expect(old.get(2)).toBeDefined();
    expect(motion.nodes.get(1)?.from).toEqual(old.get(2));
    expect(motion.nodes.get(1)?.to).toEqual(next.get(1));
    expect(motion.nodes.get(3)?.from).toEqual(old.get(5));
    expect(motion.nodes.get(3)?.to).toEqual(next.get(3));
    // dad's lines to his parents existed before, one column further out.
    expect([...motion.links.keys()]).toContain("l2");
    expect([...motion.links.keys()]).toContain("l3");
    expect(motion.enteringNodes.size).toBe(0);
  });

  test("the fan bends a slot from its old place into the new one", () => {
    const motion = planChartMotion(fan(KID), fan(DAD));
    const move = motion.nodes.get(1);
    expect(move?.from.kind).toBe("arc");
    const half = move ? mixShape(move, 0.5) : null;
    const arcs =
      move?.from.kind === "arc" &&
      move.to.kind === "arc" &&
      half?.kind === "arc"
        ? { from: move.from, half, to: move.to }
        : null;
    expect(arcs).not.toBeNull();
    expect(arcs?.half.outerRadius).toBeCloseTo(
      ((arcs?.from.outerRadius ?? 0) + (arcs?.to.outerRadius ?? 0)) / 2,
      9
    );
    expect(arcs?.to.innerRadius).toBe(0);
  });

  test("the same chart again is no motion", () => {
    expect(isStill(planChartMotion(fan(KID), fan(KID)))).toBe(true);
  });
});

describe("leavingOf", () => {
  test("whoever the next chart no longer shows fades first", () => {
    const leaving = leavingOf(pedigree(KID), pedigree(DAD));
    // kid, mum and the empty slots above mum; dad's side comes along.
    expect([...leaving.nodes].toSorted((a, b) => a - b)).toEqual([1, 3, 6, 7]);
    expect([...leaving.links]).toContain("l3");
    expect([...leaving.links]).not.toContain("l4");
  });

  test("a sister replaces only the root person", () => {
    const leaving = leavingOf(fan(KID), fan(SISTER));
    expect([...leaving.nodes]).toEqual([1]);
  });
});
