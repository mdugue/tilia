import { beforeAll, describe, expect, test } from "bun:test";

import type { TreeSnapshot } from "@urahn/core";

import { buildGraphModel } from "../build";
import { branchKey, personNodeId, unionNodeId } from "../types";
import type { ChildEdge, GraphModel } from "../types";
import {
  idByName,
  loadDemo,
  namesOf,
  personNamed,
  syntheticSnapshot,
} from "./fixtures";

let demo: TreeSnapshot;

beforeAll(async () => {
  demo = await loadDemo();
});

const childEdges = (model: GraphModel): ChildEdge[] =>
  model.edges.filter((edge) => edge.kind === "child");

const has = (model: GraphModel, name: string): boolean =>
  model.persons.some((person) => person.name === name);

/** Number of distinct downward paths between two nodes. */
const countPaths = (model: GraphModel, from: string, to: string): number => {
  if (from === to) {
    return 1;
  }
  let total = 0;
  for (const edge of model.edges) {
    if (edge.source === from) {
      total += countPaths(model, edge.target, to);
    }
  }
  return total;
};

describe("buildGraphModel on the demo tree", () => {
  test("shows both unions of Johann Christoph Lindner with their children", () => {
    const focusId = idByName(demo, "Johann Christoph Lindner");
    const model = buildGraphModel(demo, { down: 1, focusId, up: 0 });
    const own = model.unions.filter((union) =>
      union.partnerIds.includes(personNodeId(focusId))
    );
    expect(own).toHaveLength(2);
    const families = own.map((union) => ({
      children: namesOf(model, union.childIds),
      partners: namesOf(model, union.partnerIds),
      year: union.marriageYear,
    }));
    expect(families).toEqual([
      {
        children: ["Johann Gottfried Lindner", "Anna Dorothea Lindner"],
        partners: ["Johann Christoph Lindner", "Anna Rosina Vogel"],
        year: 1728,
      },
      {
        children: ["Carl Friedrich Lindner"],
        partners: ["Johann Christoph Lindner", "Maria Elisabeth Kühn"],
        year: 1742,
      },
    ]);
    // Never a direct parent → child edge: persons only connect to unions.
    for (const edge of model.edges) {
      const [from, to] = edge.kind === "partner" ? ["p:", "u:"] : ["u:", "p:"];
      expect(edge.source.startsWith(from ?? "")).toBe(true);
      expect(edge.target.startsWith(to ?? "")).toBe(true);
    }
  });

  test("draws the shared ancestors of the cousin marriage once, with two paths", () => {
    const focusId = idByName(demo, "August Wilhelm Lindner");
    const model = buildGraphModel(demo, { down: 0, focusId, up: 3 });
    for (const name of ["Johann Christoph Lindner", "Anna Rosina Vogel"]) {
      const shared = model.persons.filter((person) => person.name === name);
      expect(shared).toHaveLength(1);
      expect(shared[0]?.rank).toBe(-3);
      expect(
        countPaths(model, shared[0]?.id ?? "", personNodeId(focusId))
      ).toBe(2);
    }
    expect(new Set(model.persons.map((person) => person.id)).size).toBe(
      model.persons.length
    );
  });

  test("flags the adopted child's edge and keeps the birth family biological", () => {
    const adopted = idByName(demo, "Anna Martha Krause");
    const model = buildGraphModel(demo, { down: 0, focusId: adopted, up: 1 });
    const incoming = childEdges(model).filter(
      (edge) => edge.target === personNodeId(adopted)
    );
    expect(incoming.map((edge) => edge.relation).toSorted()).toEqual([
      "adopted",
      "biological",
    ]);
    const adoption = incoming.find((edge) => edge.relation !== "biological");
    expect(adoption?.appliesToPersonId).toBeNull();
    const adoptive = model.unions.find((u) => u.id === adoption?.source);
    expect(namesOf(model, adoptive?.partnerIds ?? [])).toEqual([
      "Carl August Lindner",
      "Clara Therese Neumann",
    ]);
  });

  test("keeps a union with a single known partner", () => {
    const adopted = idByName(demo, "Anna Martha Krause");
    const model = buildGraphModel(demo, { down: 0, focusId: adopted, up: 1 });
    const birth = childEdges(model).find(
      (edge) =>
        edge.target === personNodeId(adopted) && edge.relation === "biological"
    );
    const union = model.unions.find((entry) => entry.id === birth?.source);
    expect(union?.partnerIds).toHaveLength(1);
    expect(union?.type).toBe("unmarried");
    expect(union?.rank).toBe(-1);
  });

  test("ranks generations around the focus person", () => {
    const focusId = idByName(demo, "Hans Friedrich Brandt");
    const model = buildGraphModel(demo, { down: 2, focusId, up: 2 });
    const rank = (name: string) => personNamed(model, name).rank;
    expect(personNamed(model, "Hans Friedrich Brandt").isFocus).toBe(true);
    expect(rank("Hans Friedrich Brandt")).toBe(0);
    expect(rank("Ilse Margarete Winkler")).toBe(0);
    expect(rank("Friedrich Wilhelm Brandt")).toBe(-1);
    expect(rank("Elsa Marie Lindner")).toBe(-1);
    expect(rank("Hermann Otto Lindner")).toBe(-2);
    expect(rank("Renate Brandt")).toBe(1);
    expect(rank("Dieter Wolf")).toBe(1);
    expect(rank("Sabine Wolf")).toBe(2);
    const ranks = model.persons.map((person) => person.rank);
    expect(ranks).toEqual(ranks.toSorted((a, b) => a - b));
    for (const union of model.unions) {
      const partners = model.persons.filter((p) =>
        union.partnerIds.includes(p.id)
      );
      expect(union.rank).toBe(Math.max(...partners.map((p) => p.rank)));
    }
  });

  test("respects the generation limits and flags what is hidden", () => {
    const focusId = idByName(demo, "Hans Friedrich Brandt");
    const model = buildGraphModel(demo, { down: 1, focusId, up: 1 });
    const ranks = model.persons.map((person) => person.rank);
    expect(Math.min(...ranks)).toBe(-1);
    expect(Math.max(...ranks)).toBe(1);
    expect(personNamed(model, "Elsa Marie Lindner").hasHiddenParents).toBe(
      true
    );
    expect(personNamed(model, "Elsa Marie Lindner").hiddenParents).toBe(2);
    expect(personNamed(model, "Renate Brandt").hiddenChildren).toBeGreaterThan(
      0
    );
    const focus = personNamed(model, "Hans Friedrich Brandt");
    expect(focus.hasHiddenParents).toBe(false);
    expect(focus.hiddenParents).toBe(0);
    expect(focus.hiddenChildren).toBe(0);
  });

  test("expands single branches", () => {
    const focusId = idByName(demo, "Hans Friedrich Brandt");
    const mother = idByName(demo, "Elsa Marie Lindner");
    const daughter = idByName(demo, "Renate Brandt");
    const base = { down: 1, focusId, up: 1 };

    const expanded = buildGraphModel(demo, {
      ...base,
      expanded: new Set([branchKey("up", mother), branchKey("down", daughter)]),
    });
    expect(personNamed(expanded, "Hermann Otto Lindner").rank).toBe(-2);
    expect(personNamed(expanded, "Hermann Otto Lindner").hasHiddenParents).toBe(
      true
    );
    expect(personNamed(expanded, "Sabine Wolf").rank).toBe(2);
    const mum = personNamed(expanded, "Elsa Marie Lindner");
    expect(mum.hasHiddenParents).toBe(false);
    expect(mum.parentsOpened).toBe(true);
    expect(mum.childrenOpened).toBe(false);
  });

  test("adds siblings and further partners only when asked", () => {
    const focusId = idByName(demo, "Hans Friedrich Brandt");
    const base = { down: 0, focusId, up: 1 };
    const plain = buildGraphModel(demo, base);
    expect(has(plain, "Gertrud Elsa Brandt")).toBe(false);
    const withSiblings = buildGraphModel(demo, {
      ...base,
      includeSiblings: true,
    });
    expect(personNamed(withSiblings, "Gertrud Elsa Brandt").rank).toBe(0);

    const ancestor = idByName(demo, "Johann Gottfried Lindner");
    const line = { down: 0, focusId: ancestor, up: 1 };
    expect(has(buildGraphModel(demo, line), "Maria Elisabeth Kühn")).toBe(
      false
    );
    const withPartners = buildGraphModel(demo, {
      ...line,
      includePartners: true,
    });
    expect(personNamed(withPartners, "Maria Elisabeth Kühn").rank).toBe(-1);
  });

  test("places partners side by side and siblings in family order", () => {
    const focusId = idByName(demo, "Hans Friedrich Brandt");
    const model = buildGraphModel(demo, {
      down: 1,
      focusId,
      includeSiblings: true,
      up: 1,
    });
    const row = (rank: number) =>
      model.persons.filter((p) => p.rank === rank).map((p) => p.name);
    expect(row(-1)).toEqual(["Friedrich Wilhelm Brandt", "Elsa Marie Lindner"]);
    expect(row(0)).toEqual([
      "Hans Friedrich Brandt",
      "Ilse Margarete Winkler",
      "Gertrud Elsa Brandt",
    ]);
    expect(row(1)).toEqual(["Renate Brandt", "Klaus Brandt"]);
  });

  test("is deterministic", () => {
    const options = {
      down: 3,
      focusId: idByName(demo, "August Wilhelm Lindner"),
      includePartners: true,
      includeSiblings: true,
      up: 4,
    };
    const first = buildGraphModel(demo, options);
    const second = buildGraphModel(demo, options);
    expect(second).toEqual(first);
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  });

  test("returns an empty model for an unknown focus person", () => {
    const model = buildGraphModel(demo, { down: 2, focusId: "nope", up: 3 });
    expect(model).toEqual({ edges: [], persons: [], unions: [] });
  });
});

const father = (model: GraphModel) =>
  model.persons.find((person) => person.personId === "father");

describe("buildGraphModel on special shapes", () => {
  test("counts a partner without children for the children's handle", () => {
    const snapshot = syntheticSnapshot(
      ["father", "mother", "second", "focus"],
      [
        { children: ["focus"], id: "p", partners: ["father", "mother"] },
        { children: [], id: "s", partners: ["father", "second"] },
      ]
    );
    const options = { down: 1, focusId: "focus", up: 1 };
    expect(father(buildGraphModel(snapshot, options))).toMatchObject({
      hiddenChildren: 0,
      hiddenPartners: 1,
    });
    const opened = buildGraphModel(snapshot, {
      ...options,
      expanded: new Set(["down:father"]),
    });
    expect(father(opened)?.hiddenPartners).toBe(0);
    expect(opened.persons.some((person) => person.personId === "second")).toBe(
      true
    );
  });

  test("a shown union holds the one handle for its hidden children", () => {
    const snapshot = syntheticSnapshot(
      ["father", "mother", "focus", "uncle", "aunt", "c1", "c2"],
      [
        {
          children: ["uncle", "focus"],
          id: "p",
          partners: ["father", "mother"],
        },
        { children: ["c1", "c2"], id: "u", partners: ["uncle", "aunt"] },
      ]
    );
    const options = {
      down: 1,
      focusId: "focus",
      includePartners: true,
      includeSiblings: true,
      up: 1,
    };
    const closed = buildGraphModel(snapshot, options);
    const uncle = closed.persons.find((person) => person.personId === "uncle");
    expect(uncle?.hiddenChildren).toBe(0);
    expect(closed.unions.find((union) => union.familyId === "u")).toMatchObject(
      { childrenOpened: false, hiddenChildren: 2 }
    );
    const opened = buildGraphModel(snapshot, {
      ...options,
      expanded: new Set([branchKey("down", unionNodeId("u"))]),
    });
    expect(opened.unions.find((union) => union.familyId === "u")).toMatchObject(
      {
        childIds: [personNodeId("c1"), personNodeId("c2")],
        childrenOpened: true,
        hiddenChildren: 0,
      }
    );
  });

  test("the parents' union opens the brothers and sisters at its handle", () => {
    const snapshot = syntheticSnapshot(
      ["father", "mother", "focus", "b1", "b2"],
      [
        {
          children: ["b1", "focus", "b2"],
          id: "p",
          partners: ["father", "mother"],
        },
      ]
    );
    const options = { down: 0, focusId: "focus", up: 1 };
    const closed = buildGraphModel(snapshot, options);
    expect(closed.unions.find((union) => union.familyId === "p")).toMatchObject(
      { childrenOpened: false, hiddenChildren: 2 }
    );
    const opened = buildGraphModel(snapshot, {
      ...options,
      expanded: new Set([branchKey("down", unionNodeId("p"))]),
    });
    expect(opened.unions.find((union) => union.familyId === "p")).toMatchObject(
      { childrenOpened: true, hiddenChildren: 0 }
    );
  });

  test("a person's children handle opens only what it counted", () => {
    const snapshot = syntheticSnapshot(
      ["father", "mother", "focus", "b1", "b2", "second", "h1", "h2"],
      [
        {
          children: ["b1", "focus", "b2"],
          id: "p",
          partners: ["father", "mother"],
        },
        { children: ["h1", "h2"], id: "q", partners: ["father", "second"] },
      ]
    );
    const options = { down: 0, focusId: "focus", up: 1 };
    const closed = buildGraphModel(snapshot, options);
    expect(
      closed.persons.find((person) => person.personId === "father")
    ).toMatchObject({
      hiddenChildren: 2,
      hiddenPartners: 1,
    });
    const opened = buildGraphModel(snapshot, {
      ...options,
      expanded: new Set([branchKey("down", "father")]),
    });
    const shown = new Set(opened.persons.map((person) => person.personId));
    expect(["second", "h1", "h2"].every((id) => shown.has(id))).toBe(true);
    expect(shown.has("b1") || shown.has("b2")).toBe(false);
  });

  test("children opened at a person stay when all partners are shown", () => {
    const snapshot = syntheticSnapshot(
      ["focus", "partner", "c1", "c2"],
      [{ children: ["c1", "c2"], id: "u", partners: ["focus", "partner"] }]
    );
    const model = buildGraphModel(snapshot, {
      down: 0,
      expanded: new Set([branchKey("down", "focus")]),
      focusId: "focus",
      includePartners: true,
      up: 0,
    });
    expect(model.unions.find((union) => union.familyId === "u")).toMatchObject({
      childIds: [personNodeId("c1"), personNodeId("c2")],
      hiddenChildren: 0,
    });
  });

  test("puts cousins below their parents, not after the focus person", () => {
    const snapshot = syntheticSnapshot(
      ["gf", "gm", "uncle", "aunt", "c1", "c2", "father", "mother", "focus"],
      [
        { children: ["uncle", "father"], id: "g", partners: ["gf", "gm"] },
        { children: ["c1", "c2"], id: "u", partners: ["uncle", "aunt"] },
        { children: ["focus"], id: "p", partners: ["father", "mother"] },
      ]
    );
    const model = buildGraphModel(snapshot, {
      down: 2,
      expanded: new Set([branchKey("down", unionNodeId("u"))]),
      focusId: "focus",
      includePartners: true,
      includeSiblings: true,
      up: 2,
    });
    const row = (rank: number) =>
      model.persons.filter((p) => p.rank === rank).map((p) => p.personId);
    expect(row(-1)).toEqual(["uncle", "aunt", "father", "mother"]);
    expect(row(0)).toEqual(["c1", "c2", "focus"]);
  });

  test("says which parent a differing relation applies to", () => {
    const snapshot = syntheticSnapshot(
      ["mother", "stepfather", "child"],
      [
        {
          children: [{ id: "child", r1: "biological", r2: "step" }],
          id: "f",
          partners: ["mother", "stepfather"],
        },
      ]
    );
    const model = buildGraphModel(snapshot, {
      down: 0,
      focusId: "child",
      up: 1,
    });
    expect(childEdges(model)).toEqual([
      {
        appliesToPersonId: "stepfather",
        id: "e:f:c:child",
        kind: "child",
        relation: "step",
        source: unionNodeId("f"),
        target: personNodeId("child"),
      },
    ]);
  });

  test("an adoption by one parent shows beside an unknown relation to the other", () => {
    const snapshot = syntheticSnapshot(
      ["father", "mother", "child"],
      [
        {
          children: [{ id: "child", r1: "unknown", r2: "adopted" }],
          id: "f",
          partners: ["father", "mother"],
        },
      ]
    );
    const model = buildGraphModel(snapshot, {
      down: 0,
      focusId: "child",
      up: 1,
    });
    expect(childEdges(model)).toMatchObject([
      { appliesToPersonId: "mother", relation: "adopted" },
    ]);
  });

  test("handles unions without partners, same-sex and childless unions", () => {
    const snapshot = syntheticSnapshot(
      ["a", "b", "foundling", "sibling"],
      [
        { children: [], id: "pair", partners: ["a", "b"] },
        { children: ["a", "sibling"], id: "unknown-parents", partners: [] },
        { children: ["foundling"], id: "adoptive", partners: ["a", "b"] },
      ]
    );
    const model = buildGraphModel(snapshot, {
      down: 1,
      focusId: "a",
      includeSiblings: true,
      up: 1,
    });
    const union = (id: string) =>
      model.unions.find((entry) => entry.familyId === id);
    expect(union("pair")?.childIds).toEqual([]);
    expect(union("pair")?.partnerIds).toEqual(["p:a", "p:b"]);
    expect(union("unknown-parents")?.partnerIds).toEqual([]);
    expect(union("unknown-parents")?.rank).toBe(-1);
    expect(union("unknown-parents")?.childIds).toEqual(["p:a", "p:sibling"]);
    expect(union("adoptive")?.childIds).toEqual(["p:foundling"]);
  });

  test("resolves ranks of unequal-depth pedigree collapse downwards only", () => {
    // `old` is both the parent of `dad` and the grandparent of `mum`.
    const snapshot = syntheticSnapshot(
      ["old", "dad", "between", "mum", "focus"],
      [
        { children: ["dad", "between"], id: "f1", partners: ["old"] },
        { children: ["mum"], id: "f2", partners: ["between"] },
        { children: ["focus"], id: "f3", partners: ["dad", "mum"] },
      ]
    );
    const options = { down: 0, focusId: "focus", up: 4 };
    const model = buildGraphModel(snapshot, options);
    const rank = new Map(model.persons.map((p) => [p.id, p.rank]));
    expect(rank.get("p:focus")).toBe(0);
    expect(rank.get("p:old")).toBe(-3);
    expect(model.persons.filter((p) => p.personId === "old")).toHaveLength(1);
    for (const edge of childEdges(model)) {
      const union = model.unions.find((entry) => entry.id === edge.source);
      expect(rank.get(edge.target)).toBeGreaterThan(union?.rank ?? 0);
    }
    expect(buildGraphModel(snapshot, options)).toEqual(model);
  });

  test("terminates on cyclic data", () => {
    const snapshot = syntheticSnapshot(
      ["a", "b"],
      [
        { children: ["b"], id: "f1", partners: ["a"] },
        { children: ["a"], id: "f2", partners: ["b"] },
      ]
    );
    const model = buildGraphModel(snapshot, { down: 5, focusId: "a", up: 5 });
    expect(model.persons).toHaveLength(2);
    expect(model.unions).toHaveLength(2);
  });
});
