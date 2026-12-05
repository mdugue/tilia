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
import type { PathDiagram, Relation, RelationKind } from "..";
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

/** Each person with their row and column. */
const grid = (diagram: PathDiagram): [string, number, number][] =>
  diagram.persons.map((person) => [person.personId, person.row, person.column]);

const couples = (diagram: PathDiagram): string[][] =>
  diagram.links.flatMap((link) =>
    link.kind === "couple" ? [[link.fromId, link.toId]] : []
  );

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
    const toFather = buildPathDiagram(facts("father")).links.find(
      (link) => link.kind === "parent"
    );
    expect(toFather).toMatchObject({ childId: "child", relation: "adopted" });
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
    expect(grid(diagram)).toEqual([
      ["a", 1, 0],
      ["b", 1, 1],
    ]);
    // Both lines start where the parents would stand, between the two.
    const starts = diagram.links.flatMap((link) =>
      link.kind === "parent" ? [link] : []
    );
    expect(starts.map((link) => [link.parentIds, link.from])).toEqual([
      [[], { column: 0.5, row: 0 }],
      [[], { column: 0.5, row: 0 }],
    ]);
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
  test("first cousins: the common couple on top, one line each below", async () => {
    const { snapshot, id } = await loadDemo();
    const from = id("Johann Gottlieb Lindner");
    const to = id("Maria Rosina Richter");
    const cousin = must(findRelations(snapshot, from, to)[1]);
    const diagram = buildPathDiagram(cousin);
    expect(diagram).toMatchObject({
      columns: 2,
      fromId: from,
      rows: 3,
      toId: to,
    });
    expect(
      grid(diagram).map(([personId, row, column]) => [
        displayName(snapshot, personId),
        row,
        column,
      ])
    ).toEqual([
      ["Johann Gottlieb Lindner", 2, 0],
      ["Johann Gottfried Lindner", 1, 0],
      ["Johann Christoph Lindner", 0, 0],
      ["Anna Rosina Vogel", 0, 1],
      ["Anna Dorothea Lindner", 1, 1],
      ["Maria Rosina Richter", 2, 1],
    ]);
    expect(couples(diagram).map((pair) => names(snapshot, pair))).toEqual([
      ["Johann Christoph Lindner", "Anna Rosina Vogel"],
    ]);
    const fromCouple = diagram.links.filter(
      (link) => link.kind === "parent" && link.parentIds.length === 2
    );
    expect(
      fromCouple.map((link) => link.kind === "parent" && link.from)
    ).toEqual([
      { column: 0.5, row: 0 },
      { column: 0.5, row: 0 },
    ]);
    const captions = diagram.persons.map((person) =>
      person.role === "ego" ? "A" : relationTerm(person.path, "de")
    );
    expect(captions).toEqual([
      "A",
      "Vater",
      "Großvater",
      "Großmutter",
      "Tante",
      "Cousine",
    ]);
  });

  test("direct line: one column from the ancestor down", async () => {
    const { snapshot, id } = await loadDemo();
    const child = id("August Wilhelm Lindner");
    const ancestor = id("Johann Christoph Lindner");
    const up = must(findRelation(snapshot, child, ancestor));
    const diagram = buildPathDiagram(up);
    expect(diagram.columns).toBe(1);
    expect(diagram.rows).toBe(up.metrics.up + 1);
    expect(grid(diagram).at(0)).toEqual([child, up.metrics.up, 0]);
    expect(grid(diagram).at(-1)).toEqual([ancestor, 0, 0]);
  });

  test("spouses share one row, joined as a couple", async () => {
    const { snapshot, id } = await loadDemo();
    const husband = id("Johann Gottlieb Lindner");
    const wife = id("Maria Rosina Richter");
    const diagram = buildPathDiagram(
      must(findRelation(snapshot, husband, wife))
    );
    expect(grid(diagram)).toEqual([
      [husband, 0, 0],
      [wife, 0, 1],
    ]);
    expect(couples(diagram)).toEqual([[husband, wife]]);
  });

  test("a path that climbs twice and crosses three couples keeps its shape", () => {
    // A ∞ W, W's cousin C ∞ D, D's second cousin E ∞ B.
    const tree = createTree();
    for (const [personId, sex] of [
      ["a", "M"],
      ["w", "F"],
      ["wf", "M"],
      ["g1", "M"],
      ["g2", "F"],
      ["aunt", "F"],
      ["c", "M"],
      ["d", "F"],
      ["df", "M"],
      ["dg", "M"],
      ["h1", "M"],
      ["h2", "F"],
      ["ha", "F"],
      ["hc", "M"],
      ["e", "F"],
      ["b", "M"],
    ] as const) {
      tree.person(personId, sex);
    }
    const snapshot = tree
      .family("aw", ["a", "w"])
      .family("wp", ["wf"])
      .child("wp", "w")
      .family("gp", ["g1", "g2"])
      .child("gp", "wf")
      .child("gp", "aunt")
      .family("ap", ["aunt"])
      .child("ap", "c")
      .family("cd", ["c", "d"])
      .family("dp", ["df"])
      .child("dp", "d")
      .family("dgp", ["dg"])
      .child("dgp", "df")
      .family("hp", ["h1", "h2"])
      .child("hp", "dg")
      .child("hp", "ha")
      .family("hap", ["ha"])
      .child("hap", "hc")
      .family("hcp", ["hc"])
      .child("hcp", "e")
      .family("eb", ["e", "b"])
      .build();
    const diagram = buildPathDiagram(must(findRelation(snapshot, "a", "b")));
    expect(diagram.rows).toBe(4);
    const row = new Map(grid(diagram).map(([personId, r]) => [personId, r]));
    // A, the couples in the middle and B all stand on the lowest row.
    for (const personId of ["a", "w", "c", "d", "e", "b"]) {
      expect(row.get(personId)).toBe(3);
    }
    expect(row.get("g1")).toBe(1);
    expect(row.get("h1")).toBe(0);
    expect(couples(diagram)).toEqual([
      ["a", "w"],
      ["c", "d"],
      ["e", "b"],
      ["g1", "g2"],
      ["h1", "h2"],
    ]);
    const columns = grid(diagram).map((entry) => entry[2]);
    expect(columns).toEqual(columns.toSorted((x, y) => x - y));
  });
});
