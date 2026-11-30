import { describe, expect, test } from "bun:test";

import {
  createDemoTree,
  describeKinship,
  displayName,
  findAllKinships,
  findKinship,
  kinshipTerm,
  openTreeStore,
} from "@tilia/core";
import type { TreeSnapshot } from "@tilia/core";
import { createBunSqliteTestAdapter } from "@tilia/core/testing";

import {
  buildPathDiagram,
  civilDegree,
  collectKinships,
  isIndependentLine,
  isMarkedRelation,
  kinshipKey,
  relatedness,
  reverseKinship,
  rowKinship,
} from "../model";

const loadDemo = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  const snapshot = await store.snapshot();
  const id = (name: string): string => {
    for (const personId of snapshot.persons.keys()) {
      if (displayName(snapshot, personId) === name) {
        return personId;
      }
    }
    throw new Error(`No demo person named ${name}`);
  };
  return { id, snapshot };
};

const must = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) {
    throw new Error("Expected a value");
  }
  return value;
};

const names = (snapshot: TreeSnapshot, ids: string[]): string[] =>
  ids.map((personId) => displayName(snapshot, personId));

describe("collectKinships", () => {
  test("cousins who married: the partnership first, then the blood line", async () => {
    const { snapshot, id } = await loadDemo();
    const husband = id("Johann Gottlieb Lindner");
    const wife = id("Maria Rosina Richter");
    const kinships = collectKinships(snapshot, husband, wife);
    expect(kinships.map((kinship) => kinship.kind)).toEqual([
      "partner",
      "blood",
    ]);
    expect(kinships[1]).toMatchObject({ down: 2, up: 2 });
    expect(new Set(kinships.map(kinshipKey)).size).toBe(2);
    expect(civilDegree(must(kinships[1]))).toBe(4);
    expect(relatedness(kinships)).toBeCloseTo(0.125, 9);
  });

  test("unrelated or unknown persons yield nothing; self is one entry", async () => {
    const { snapshot, id } = await loadDemo();
    const person = id("Sabine Wolf");
    expect(collectKinships(snapshot, person, "missing")).toEqual([]);
    expect(collectKinships(snapshot, person, person)).toHaveLength(1);
    expect(collectKinships(snapshot, person, person)[0]?.kind).toBe("self");
  });
});

describe("isIndependentLine", () => {
  test("lines that pass through one person twice are dropped", async () => {
    const { snapshot, id } = await loadDemo();
    const brother = id("Walter Hermann Lindner");
    const sister = id("Elsa Marie Lindner");
    // Both descend from the cousin marriage through the same father; core
    // already drops the remote lines that would run through him twice.
    const raw = findAllKinships(snapshot, brother, sister);
    expect(
      raw.filter((kinship) => isIndependentLine(kinship, brother))
    ).toHaveLength(1);
    expect(collectKinships(snapshot, brother, sister)).toHaveLength(1);
  });
});

describe("buildPathDiagram", () => {
  test("first cousins: both branches under the common couple", async () => {
    const { snapshot, id } = await loadDemo();
    const from = id("Johann Gottlieb Lindner");
    const to = id("Maria Rosina Richter");
    const cousin = must(collectKinships(snapshot, from, to)[1]);
    const diagram = buildPathDiagram(cousin, from);
    expect(names(snapshot, diagram.top).toSorted()).toEqual([
      "Anna Rosina Vogel",
      "Johann Christoph Lindner",
    ]);
    expect(diagram.left.map((row) => names(snapshot, row.personIds))).toEqual([
      ["Johann Gottfried Lindner"],
      ["Johann Gottlieb Lindner"],
    ]);
    expect(diagram.right.map((row) => names(snapshot, row.personIds))).toEqual([
      ["Anna Dorothea Lindner"],
      ["Maria Rosina Richter"],
    ]);
    expect(diagram.left.map((row) => [row.up, row.down])).toEqual([
      [1, 0],
      [0, 0],
    ]);
    expect(diagram.right.map((row) => [row.up, row.down])).toEqual([
      [2, 1],
      [2, 2],
    ]);
    expect(diagram.left.every((row) => row.relationUp === "biological")).toBe(
      true
    );
    const aunt = rowKinship(cousin, must(diagram.right[0]));
    expect(aunt && kinshipTerm(aunt, { sex: "F" }, "de")).toBe("Tante");
    const father = rowKinship(cousin, must(diagram.left[0]));
    expect(father && kinshipTerm(father, { sex: "M" }, "en")).toBe("father");
    expect(rowKinship(cousin, must(diagram.left[1]))).toBeNull();
  });

  test("direct line: the ancestor on top, one branch only", async () => {
    const { snapshot, id } = await loadDemo();
    const child = id("August Wilhelm Lindner");
    const ancestor = id("Johann Christoph Lindner");
    const [up] = collectKinships(snapshot, child, ancestor);
    const diagram = buildPathDiagram(must(up), child);
    expect(names(snapshot, diagram.top)).toContain("Johann Christoph Lindner");
    expect(diagram.right).toEqual([]);
    expect(diagram.left.at(-1)?.personIds).toEqual([child]);
    expect(diagram.left.length).toBe(must(up).up);
    const [down] = collectKinships(snapshot, ancestor, child);
    const descending = buildPathDiagram(must(down), ancestor);
    expect(descending.top).toEqual([ancestor]);
    expect(descending.left).toEqual([]);
    expect(descending.right.at(-1)?.personIds).toEqual([child]);
  });

  test("in-law: the partner hop stays in the row of the relative", async () => {
    const { snapshot, id } = await loadDemo();
    const sister = id("Friederike Wilhelmine Lindner");
    const brother = id("August Wilhelm Lindner");
    const wife = id("Henriette Amalie Schubert");
    const [toWife] = collectKinships(snapshot, sister, wife);
    expect(toWife).toMatchObject({ kind: "in-law", viaPartnerOfB: true });
    const diagram = buildPathDiagram(must(toWife), sister);
    expect(diagram.right).toHaveLength(1);
    expect(diagram.right[0]).toMatchObject({
      lineageId: brother,
      personIds: [brother, wife],
    });
    expect(diagram.left.map((row) => row.personIds)).toEqual([[sister]]);
    expect(diagram.top.length).toBeGreaterThan(0);

    const [toSister] = collectKinships(snapshot, wife, sister);
    expect(toSister).toMatchObject({ kind: "in-law", viaPartnerOfA: true });
    const mirrored = buildPathDiagram(must(toSister), wife);
    expect(mirrored.left).toHaveLength(1);
    expect(mirrored.left[0]).toMatchObject({
      lineageId: brother,
      personIds: [wife, brother],
    });
    expect(mirrored.right.map((row) => row.personIds)).toEqual([[sister]]);
  });

  test("spouses share the top row", async () => {
    const { snapshot, id } = await loadDemo();
    const husband = id("Johann Gottlieb Lindner");
    const wife = id("Maria Rosina Richter");
    const [partner] = collectKinships(snapshot, husband, wife);
    expect(buildPathDiagram(must(partner), husband)).toEqual({
      left: [],
      right: [],
      top: [husband, wife],
    });
  });

  test("adoptive links are carried on the row and marked", async () => {
    const { snapshot, id } = await loadDemo();
    const child = id("Anna Martha Krause");
    const adoptiveFather = id("Carl August Lindner");
    const [kinship] = collectKinships(snapshot, child, adoptiveFather);
    const diagram = buildPathDiagram(must(kinship), child);
    expect(diagram.left[0]?.relationUp).toBe("adopted");
    expect(isMarkedRelation(diagram.left[0]?.relationUp ?? null)).toBe(true);
    expect(isMarkedRelation("biological")).toBe(false);
    expect(isMarkedRelation(null)).toBe(false);
    expect(relatedness([must(kinship)])).toBe(0);
  });
});

describe("reverseKinship", () => {
  test.each([
    ["Friederike Wilhelmine Lindner", "Henriette Amalie Schubert"],
    ["Sabine Wolf", "Johann Christoph Lindner"],
    ["Anna Martha Krause", "Carl August Lindner"],
    ["Hermann Otto Lindner", "Paul Richard Lindner"],
  ])("%s ↔ %s reads the same as a fresh search", async (first, second) => {
    const { snapshot, id } = await loadDemo();
    const from = id(first);
    const to = id(second);
    const forward = findKinship(snapshot, from, to);
    const backward = findKinship(snapshot, to, from);
    expect(forward).not.toBeNull();
    const reversed = reverseKinship(must(forward), from);
    expect(reversed.path.at(-1)?.personId).toBe(from);
    expect(reversed.up).toBe(must(forward).down);
    for (const locale of ["de", "en"] as const) {
      expect(describeKinship(reversed, snapshot, locale)).toBe(
        describeKinship(must(backward), snapshot, locale)
      );
    }
    expect(reverseKinship(reversed, to)).toEqual(must(forward));
  });
});

describe("relatedness", () => {
  test("siblings share half, half-siblings a quarter", async () => {
    const { snapshot, id } = await loadDemo();
    const full = collectKinships(
      snapshot,
      id("Walter Hermann Lindner"),
      id("Elsa Marie Lindner")
    );
    expect(full).toHaveLength(1);
    expect(relatedness(full)).toBeCloseTo(0.5, 9);
    // Children of the cousin marriage are siblings and, twice more, second
    // cousins through their parents' common grandparents.
    const inbred = collectKinships(
      snapshot,
      id("August Wilhelm Lindner"),
      id("Friederike Wilhelmine Lindner")
    );
    expect(inbred.map((kinship) => [kinship.up, kinship.down])).toEqual([
      [1, 1],
      [3, 3],
      [3, 3],
    ]);
    expect(relatedness(inbred)).toBeCloseTo(0.5625, 9);
    const half = collectKinships(
      snapshot,
      id("Hermann Otto Lindner"),
      id("Paul Richard Lindner")
    );
    expect(half[0]).toMatchObject({ half: true, kind: "blood" });
    expect(relatedness(half)).toBeCloseTo(0.25, 9);
    expect(
      buildPathDiagram(must(half[0]), id("Hermann Otto Lindner")).top
    ).toEqual([id("Carl August Lindner")]);
  });
});
