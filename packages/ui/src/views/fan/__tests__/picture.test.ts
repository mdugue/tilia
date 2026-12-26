import { describe, expect, test } from "bun:test";

import { picture } from "../../tree/picture/__tests__/pictures";
import { planMotion, standsOf } from "../../tree/picture/motion";
import { AS_IS } from "../../tree/picture/outline";
import type { TreePicture } from "../../tree/picture/types";
import { computeFanLayout } from "../layout/fan";
import { computePedigreeLayout } from "../layout/pedigree";
import { fanDrawing, pedigreeDrawing, slotKeys } from "../picture";
import { buildFanScene } from "../scene/fan-scene";
import type { ChartLabels } from "../scene/types";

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

const pedigree = (
  persons: Record<number, string>,
  places = true
): TreePicture => {
  const slots = slotsOf(persons);
  const { lines, parts } = pedigreeDrawing(
    computePedigreeLayout(slots, GENERATIONS, places),
    slots,
    labelsFor(slots),
    places ? () => null : null
  );
  return picture(parts, lines, { kind: "pedigree" });
};

const fan = (persons: Record<number, string>, places = true): TreePicture => {
  const slots = slotsOf(persons);
  const labels = labelsFor(slots);
  const { lines, parts } = fanDrawing(
    buildFanScene(computeFanLayout(slots, GENERATIONS), labels, places),
    slots,
    labels
  );
  return picture(parts, lines, { kind: "fan" });
};

/** kid with both parents, and the father's parents. */
const KID = { 1: "kid", 2: "dad", 3: "mum", 4: "grandpa", 5: "grandma" };
/** The same family seen from the father. */
const DAD = { 1: "dad", 2: "grandpa", 3: "grandma" };

const PERSONS = ["p:dad", "p:grandma", "p:grandpa", "p:kid", "p:mum"];
/** Whose father or mother is missing, two for each of the last persons. */
const PLACES = ["grandma", "grandpa", "mum"].flatMap((id) => [
  `s:father:p:${id}`,
  `s:mother:p:${id}`,
]);

const keysOf = ({ parts }: TreePicture): string[] =>
  parts.map(({ key }) => key).toSorted();

const plan = (before: TreePicture, after: TreePicture) =>
  planMotion(
    { lines: before.lines, stands: standsOf(before, 1) },
    after,
    standsOf(after, 1),
    AS_IS
  );

describe("slotKeys", () => {
  test("an ancestor has the key of the person, wherever they stand", () => {
    expect(slotKeys(slotsOf(KID), [1, 2, 4]).get(2)).toBe("p:dad");
    expect(slotKeys(slotsOf(DAD), [1, 2]).get(1)).toBe("p:dad");
  });

  test("somebody who is there twice has a further one, and so their parents", () => {
    const slots = slotsOf({ ...KID, 6: "grandpa", 7: "aunt" });
    const keys = slotKeys(slots, [7, 6, 5, 4, 3, 2, 1, 12]);
    expect(keys.get(4)).toBe("p:grandpa");
    expect(keys.get(6)).toBe("p:grandpa#2");
    expect(keys.get(12)).toBe("s:father:p:grandpa#2");
  });
});

describe("places for missing parents", () => {
  test("a chart that is read shows persons and the lines to them", () => {
    expect(keysOf(pedigree(KID, false))).toEqual(PERSONS);
    expect(keysOf(fan(KID, false))).toEqual(PERSONS);
    expect(pedigree(KID, false).lines.map(({ id }) => id)).toContain(
      "p:kid>p:dad"
    );
    expect(pedigree(KID, false).lines).toHaveLength(4);
  });

  test("while the tree is edited every missing parent has a place", () => {
    expect(keysOf(pedigree(KID))).toEqual([...PERSONS, ...PLACES].toSorted());
    expect(keysOf(fan(KID))).toEqual([...PERSONS, ...PLACES].toSorted());
  });
});

describe("from one chart to another", () => {
  test("the branch of an ancestor becomes the chart, with its lines", () => {
    const motion = plan(pedigree(KID), pedigree(DAD));
    expect(motion.entering.size).toBe(0);
    expect([...motion.parts.keys()]).toContain("p:dad");
    expect([...motion.lines.keys()]).toContain("p:dad>p:grandpa");
  });

  test("columns bend into a fan with the same persons", () => {
    const motion = plan(pedigree(KID, false), fan(KID, false));
    expect([...motion.parts.keys()].toSorted()).toEqual(PERSONS);
    const dad = motion.parts.get("p:dad");
    expect(dad?.from.arc).toBeUndefined();
    expect(dad?.to.arc).toBeDefined();
  });

  test("the same chart again is no motion", () => {
    expect(plan(fan(KID), fan(KID)).parts.size).toBe(0);
  });
});
