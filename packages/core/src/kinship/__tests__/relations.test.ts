import { describe, expect, test } from "bun:test";

import {
  ancestorTerm,
  buildPathDiagram,
  findRelation,
  findRelations,
  relationFacts,
  relationKey,
  relationKind,
  relationTerm,
  reversePath,
  sharedDescent,
} from "..";
import type { Relation, RelationKind } from "..";
import { createDemoTree } from "../../demo";
import { openTestStore } from "../../demo/__tests__/support";
import { displayName } from "../../snapshot";
import type { TreeSnapshot } from "../../snapshot";
import { referenceFamily } from "./family";
import { createTree } from "./fixture";

const must = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) {
    throw new Error("Expected a value");
  }
  return value;
};

const loadDemo = async () => {
  const store = await openTestStore();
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

const names = (snapshot: TreeSnapshot, ids: string[]): string[] =>
  ids.map((personId) => displayName(snapshot, personId));

const rowIds = (rows: { persons: { personId: string }[] }[]): string[][] =>
  rows.map((row) => row.persons.map((person) => person.personId));

type Row = [to: string, de: string, en: string, kind: RelationKind];

describe("terms for the reference family", () => {
  const snapshot = referenceFamily().build();
  const rows: Row[] = [
    ["father", "Vater", "father", "blood"],
    ["ggm", "Urgroßmutter", "great-grandmother", "blood"],
    ["sister", "Schwester", "sister", "blood"],
    ["sibling", "Geschwisterteil", "sibling", "blood"],
    ["halfBrother", "Halbbruder", "half-brother", "blood"],
    ["uncle", "Onkel", "uncle", "blood"],
    ["cousin", "Cousine", "cousin", "blood"],
    ["cousinChild", "Neffe 2. Grades", "first cousin once removed", "blood"],
    ["greatUncle", "Großonkel", "great-uncle", "blood"],
    ["removedCousin", "Tante 2. Grades", "first cousin once removed", "blood"],
    ["secondCousin", "Cousin 2. Grades", "second cousin", "blood"],
    ["grandNiece", "Großnichte", "great-niece", "blood"],
    ["greatGrandson", "Urenkel", "great-grandson", "blood"],
    ["wife", "Ehefrau", "wife", "partner"],
    ["wifeFather", "Schwiegervater", "father-in-law", "in-law"],
    ["wifeBrother", "Schwager", "brother-in-law", "in-law"],
    ["sonWife", "Schwiegertochter", "daughter-in-law", "in-law"],
    ["stepSon", "Stiefsohn", "stepson", "in-law"],
    ["stepMother", "Stiefmutter", "stepmother", "in-law"],
    ["stepSister", "Stiefschwester", "stepsister", "other"],
  ];

  test.each(rows)("me → %s is %s / %s", (to, german, english, kind) => {
    const relation = must(findRelation(snapshot, "me", to));
    expect(relationTerm(relation.path, "de")).toBe(german);
    expect(relationTerm(relation.path, "en")).toBe(english);
    expect(relationKind(relation)).toBe(kind);
  });

  test("nothing connects a stranger; unknown ids yield nothing", () => {
    expect(findRelation(snapshot, "me", "stranger")).toBeNull();
    expect(findRelations(snapshot, "me", "stranger")).toEqual([]);
    expect(findRelations(snapshot, "me", "missing")).toEqual([]);
  });

  test("the reverse path names the first person", () => {
    const toUncle = must(findRelation(snapshot, "me", "uncle"));
    expect(relationTerm(reversePath(toUncle), "de")).toBe("Neffe");
    const toWifeMother = must(findRelation(snapshot, "me", "wifeMother"));
    expect(relationTerm(reversePath(toWifeMother), "en")).toBe("son-in-law");
  });

  test("facts of a blood line", () => {
    const facts = relationFacts(must(findRelation(snapshot, "me", "cousin")));
    expect(facts).toMatchObject({
      degree: 4,
      down: 2,
      half: false,
      kind: "blood",
      nonBiological: false,
      up: 2,
    });
    expect(facts.commonAncestorIds.toSorted()).toEqual(["gf", "gm"]);
    expect(sharedDescent(snapshot, "me", "cousin")).toBeCloseTo(0.125, 9);
    expect(sharedDescent(snapshot, "me", "sister")).toBeCloseTo(0.5, 9);
    expect(sharedDescent(snapshot, "me", "halfBrother")).toBeCloseTo(0.25, 9);
    expect(sharedDescent(snapshot, "me", "wife")).toBe(0);
    const half = relationFacts(
      must(findRelation(snapshot, "me", "halfBrother"))
    );
    expect(half).toMatchObject({ commonAncestorIds: ["father"], half: true });
  });
});

describe("ancestorTerm", () => {
  test("counts from the third repetition on", () => {
    expect(ancestorTerm(0, "M", "de")).toBe("");
    expect(ancestorTerm(1, "F", "de")).toBe("Mutter");
    expect(ancestorTerm(2, "U", "de")).toBe("Großelternteil");
    expect(ancestorTerm(3, "M", "de")).toBe("Urgroßvater");
    expect(ancestorTerm(4, "F", "de")).toBe("Ururgroßmutter");
    expect(ancestorTerm(5, "M", "de")).toBe("3×-Urgroßvater");
    expect(ancestorTerm(5, "M", "en")).toBe("3rd great-grandfather");
    expect(ancestorTerm(13, "X", "de")).toBe("11×-Urgroßelternteil");
  });

  test("speaks every language of the interface", () => {
    expect(ancestorTerm(3, "F", "es")).toBe("bisabuela");
    expect(ancestorTerm(6, "M", "es")).toBe("5.º abuelo");
    expect(ancestorTerm(3, "F", "fr")).toBe("arrière-grand-mère");
    expect(ancestorTerm(6, "M", "fr")).toBe("4× arrière-grand-père");
    expect(ancestorTerm(3, "F", "pt")).toBe("bisavó");
    expect(ancestorTerm(6, "M", "pt")).toBe("pentavô");
  });
});

describe("recorded parent links", () => {
  const snapshot = createTree()
    .person("father", "M")
    .person("mother", "F")
    .person("child", "F")
    .person("ward", "M")
    .family("f", ["father", "mother"])
    .child("f", "child", "adopted", "step")
    .child("f", "ward", "guardian", "foster")
    .build();
  const facts = (to: string): Relation =>
    must(findRelation(snapshot, "child", to));

  test("adoptive and step parents", () => {
    expect(relationTerm(facts("father").path, "de")).toBe("Adoptivvater");
    expect(relationFacts(facts("father"))).toMatchObject({
      degree: 1,
      kind: "blood",
      nonBiological: true,
    });
    expect(relationTerm(facts("mother").path, "de")).toBe("Stiefmutter");
    expect(relationFacts(facts("mother"))).toMatchObject({
      degree: null,
      kind: "step",
    });
    expect(sharedDescent(snapshot, "child", "father")).toBe(0);
    expect(buildPathDiagram(facts("father")).left[0]?.relationUp).toBe(
      "adopted"
    );
  });
});

describe("siblings without recorded parents", () => {
  const snapshot = createTree()
    .person("a", "M")
    .person("b", "F")
    .family("f", [])
    .child("f", "a")
    .child("f", "b")
    .build();

  test("are siblings; the stand-in parents stay out of sight", () => {
    const relation = must(findRelation(snapshot, "a", "b"));
    expect(relationTerm(relation.path, "de")).toBe("Schwester");
    expect(relationFacts(relation).commonAncestorIds).toEqual([]);
    const diagram = buildPathDiagram(relation);
    expect(diagram.top).toEqual([]);
    expect(rowIds(diagram.left)).toEqual([["a"]]);
    expect(rowIds(diagram.right)).toEqual([["b"]]);
  });
});

describe("findRelations in the demo tree", () => {
  test("cousins who married: the couple first, then the blood line", async () => {
    const { snapshot, id } = await loadDemo();
    const husband = id("Johann Gottlieb Lindner");
    const wife = id("Maria Rosina Richter");
    const relations = findRelations(snapshot, husband, wife);
    expect(relations.map(relationKind)).toEqual(["partner", "blood"]);
    expect(relations.map((entry) => relationTerm(entry.path, "de"))).toEqual([
      "Ehefrau",
      "Cousine",
    ]);
    expect(new Set(relations.map(relationKey)).size).toBe(2);
    expect(relationFacts(must(relations[1]))).toMatchObject({
      degree: 4,
      down: 2,
      up: 2,
    });
    expect(sharedDescent(snapshot, husband, wife)).toBeCloseTo(0.125, 9);
  });

  test("lines that pass through one person twice are no extra relationship", async () => {
    const { snapshot, id } = await loadDemo();
    const brother = id("Walter Hermann Lindner");
    const sister = id("Elsa Marie Lindner");
    expect(findRelations(snapshot, brother, sister)).toHaveLength(1);
  });

  test.each([
    ["Friederike Wilhelmine Lindner", "Henriette Amalie Schubert"],
    ["Sabine Wolf", "Johann Christoph Lindner"],
    ["Anna Martha Krause", "Carl August Lindner"],
    ["Hermann Otto Lindner", "Paul Richard Lindner"],
  ])("%s ↔ %s reads the same from both sides", async (first, second) => {
    const { snapshot, id } = await loadDemo();
    const forward = must(findRelation(snapshot, id(first), id(second)));
    const backward = must(findRelation(snapshot, id(second), id(first)));
    for (const locale of ["de", "en"] as const) {
      expect(relationTerm(reversePath(forward), locale)).toBe(
        relationTerm(backward.path, locale)
      );
    }
  });
});

describe("buildPathDiagram", () => {
  test("first cousins: both branches under the common couple", async () => {
    const { snapshot, id } = await loadDemo();
    const from = id("Johann Gottlieb Lindner");
    const to = id("Maria Rosina Richter");
    const cousin = must(findRelations(snapshot, from, to)[1]);
    const diagram = buildPathDiagram(cousin);
    expect(diagram).toMatchObject({ fromId: from, toId: to });
    expect(
      names(
        snapshot,
        diagram.top.map((person) => person.personId)
      ).toSorted()
    ).toEqual(["Anna Rosina Vogel", "Johann Christoph Lindner"]);
    expect(rowIds(diagram.left).map((ids) => names(snapshot, ids))).toEqual([
      ["Johann Gottfried Lindner"],
      ["Johann Gottlieb Lindner"],
    ]);
    expect(rowIds(diagram.right).map((ids) => names(snapshot, ids))).toEqual([
      ["Anna Dorothea Lindner"],
      ["Maria Rosina Richter"],
    ]);
    expect(diagram.left.every((row) => row.relationUp === null)).toBe(true);
    const captions = [...diagram.left, ...diagram.right].map((row) =>
      row.persons.map((person) =>
        person.role === "ego" ? "A" : relationTerm(person.path, "de")
      )
    );
    expect(captions).toEqual([["Vater"], ["A"], ["Tante"], ["Cousine"]]);
    expect(diagram.top.map((person) => person.role)).toEqual(["apex", "apex"]);
  });

  test("direct line: the ancestor on top, one branch only", async () => {
    const { snapshot, id } = await loadDemo();
    const child = id("August Wilhelm Lindner");
    const ancestor = id("Johann Christoph Lindner");
    const up = must(findRelation(snapshot, child, ancestor));
    const diagram = buildPathDiagram(up);
    expect(diagram.top.map((person) => person.personId)).toEqual([ancestor]);
    expect(diagram.right).toEqual([]);
    expect(rowIds(diagram.left).at(-1)).toEqual([child]);
    expect(diagram.left.length).toBe(up.metrics.up);
    const descending = buildPathDiagram(
      must(findRelation(snapshot, ancestor, child))
    );
    expect(descending.top.map((person) => person.personId)).toEqual([ancestor]);
    expect(descending.left).toEqual([]);
    expect(rowIds(descending.right).at(-1)).toEqual([child]);
  });

  test("in-law: the partner hop stays in the row of the relative", async () => {
    const { snapshot, id } = await loadDemo();
    const sister = id("Friederike Wilhelmine Lindner");
    const brother = id("August Wilhelm Lindner");
    const wife = id("Henriette Amalie Schubert");
    const toWife = must(findRelation(snapshot, sister, wife));
    expect(relationKind(toWife)).toBe("in-law");
    const diagram = buildPathDiagram(toWife);
    expect(rowIds(diagram.right)).toEqual([[brother, wife]]);
    expect(diagram.right[0]?.lineageId).toBe(brother);
    expect(rowIds(diagram.left)).toEqual([[sister]]);
    expect(diagram.top.length).toBeGreaterThan(0);

    const mirrored = buildPathDiagram(
      must(findRelation(snapshot, wife, sister))
    );
    expect(rowIds(mirrored.left)).toEqual([[wife, brother]]);
    expect(mirrored.left[0]?.lineageId).toBe(brother);
    expect(rowIds(mirrored.right)).toEqual([[sister]]);
  });

  test("spouses share the top row", async () => {
    const { snapshot, id } = await loadDemo();
    const husband = id("Johann Gottlieb Lindner");
    const wife = id("Maria Rosina Richter");
    const diagram = buildPathDiagram(
      must(findRelation(snapshot, husband, wife))
    );
    expect(diagram.left).toEqual([]);
    expect(diagram.right).toEqual([]);
    expect(diagram.top.map((person) => person.personId)).toEqual([
      husband,
      wife,
    ]);
  });
});
