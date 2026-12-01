import { beforeAll, describe, expect, test } from "bun:test";

import type { TreeSnapshot } from "@tilia/core";

import { toElkGraph } from "../../layout/elk-graph";
import { buildGraphModel } from "../build";
import { personNodeId, slotNodeId, unionNodeId } from "../types";
import type { GraphModel, GraphSlot } from "../types";
import { idByName, loadDemo, syntheticSnapshot } from "./fixtures";

let demo: TreeSnapshot;

beforeAll(async () => {
  demo = await loadDemo();
});

const slotsOf = (model: GraphModel): GraphSlot[] => model.slots ?? [];

const slot = (model: GraphModel, id: string): GraphSlot => {
  const found = slotsOf(model).find((entry) => entry.id === id);
  if (!found) {
    throw new Error(`No empty place ${id}`);
  }
  return found;
};

const names = (model: GraphModel): string[] =>
  model.persons.map((person) => person.name);

/** The row order ELK is given: persons and empty places, top to bottom. */
const rowOrder = (model: GraphModel): string[] =>
  (toElkGraph(model).children ?? [])
    .map((child) => child.id)
    .filter((id) => !id.startsWith("u:"));

describe("empty places of a tree that is being edited", () => {
  test("a tree that is only read has none", () => {
    const focusId = idByName(demo, "Sabine Wolf");
    const model = buildGraphModel(demo, { down: 2, focusId, up: 3 });
    expect(model.slots).toBeUndefined();
    expect(model.unions.some((union) => union.pending)).toBe(false);
  });

  test("a single person can get a parent, a partner and a child", () => {
    const snapshot = syntheticSnapshot(["solo"], []);
    const model = buildGraphModel(snapshot, {
      down: 2,
      editing: true,
      focusId: "solo",
      up: 3,
    });
    expect(slotsOf(model).map((entry) => [entry.role, entry.rank])).toEqual([
      ["parent", -1],
      ["partner", 0],
      ["child", 1],
    ]);
    expect(slot(model, slotNodeId("parent", "solo")).created).toEqual({
      childId: "solo",
      kind: "parent-of",
    });
    expect(slot(model, slotNodeId("partner", "solo")).existing).toEqual({
      kind: "partner",
      personId: "solo",
    });
    expect(slot(model, slotNodeId("child", "solo")).created).toEqual({
      kind: "child-of-person",
      parentId: "solo",
    });
    // The partner and the child hang on a union nobody has recorded.
    const pending = model.unions.find((union) => union.pending);
    expect(pending?.id).toBe(unionNodeId("new:solo"));
    const lines = model.edges
      .filter((edge) => edge.kind === "slot")
      .map((edge) => `${edge.source} > ${edge.target}`);
    expect(lines).toEqual([
      "s:parent:solo > p:solo",
      "p:solo > u:new:solo",
      "s:partner:solo > u:new:solo",
      "u:new:solo > s:child:solo",
    ]);
  });

  test("a family offers its missing partner, a child and a sibling", () => {
    // mum alone with kid; kid and partner have a child of their own.
    const snapshot = syntheticSnapshot(
      ["mum", "kid", "partner", "grandchild"],
      [
        { children: ["kid"], id: "parents", partners: ["mum"] },
        { children: ["grandchild"], id: "own", partners: ["kid", "partner"] },
      ]
    );
    const model = buildGraphModel(snapshot, {
      down: 2,
      editing: true,
      focusId: "kid",
      up: 3,
    });
    const second = slot(model, slotNodeId("parent", "parents"));
    expect(second.created).toEqual({
      familyId: "parents",
      kind: "partner-in-family",
    });
    expect(second.existing).toEqual({
      familyId: "parents",
      kind: "family-partner",
    });
    expect(second.beside).toEqual({ id: personNodeId("mum"), side: "after" });
    expect(slot(model, slotNodeId("sibling", "parents")).created).toEqual({
      familyId: "parents",
      kind: "child-of-family",
    });
    expect(slot(model, slotNodeId("child", "own")).existing).toEqual({
      familyId: "own",
      kind: "child",
      personId: "kid",
    });
    // A full union has no place for a third partner, and with a union of
    // their own the focus person's next child belongs to that one.
    const ids = slotsOf(model).map((entry) => entry.id);
    expect(ids).not.toContain(slotNodeId("partner", "own"));
    expect(ids).not.toContain(slotNodeId("child", "kid"));
    // Nobody below the focus person's generation is offered parents.
    expect(ids).not.toContain(slotNodeId("parent", "grandchild"));
    expect(ids).toContain(slotNodeId("parent", "partner"));
  });

  test("every place stands in its row next to who it belongs to", () => {
    const snapshot = syntheticSnapshot(
      ["mum", "kid", "partner", "grandchild"],
      [
        { children: ["kid"], id: "parents", partners: ["mum"] },
        { children: ["grandchild"], id: "own", partners: ["kid", "partner"] },
      ]
    );
    const model = buildGraphModel(snapshot, {
      down: 2,
      editing: true,
      focusId: "kid",
      up: 3,
    });
    expect(rowOrder(model)).toEqual([
      // mum's own parent first: nobody stands left of her.
      "s:parent:mum",
      "p:mum",
      "s:parent:parents",
      // The partner's parent opens right of what stands above the kid.
      "s:parent:partner",
      "s:sibling:parents",
      "p:kid",
      "p:partner",
      "s:partner:kid",
      "p:grandchild",
      "s:child:own",
    ]);
    // The pending union follows the recorded one of the same row.
    expect(model.unions.map((union) => union.id)).toEqual([
      "u:parents",
      "u:own",
      "u:new:kid",
    ]);
  });

  test("an ancestor's other union without a shown child lacks a partner", () => {
    const snapshot = syntheticSnapshot(
      ["kid", "dad", "grandpa"],
      [
        { children: ["kid"], id: "parents", partners: ["dad"] },
        { children: ["dad"], id: "first", partners: ["grandpa"] },
        { children: [], id: "second", partners: ["grandpa"] },
      ]
    );
    const model = buildGraphModel(snapshot, {
      down: 0,
      editing: true,
      focusId: "kid",
      includePartners: true,
      up: 2,
    });
    // The union the father comes from lacks a parent of his ...
    expect(slot(model, slotNodeId("parent", "first")).ofPersonId).toBe("dad");
    // ... the other one a partner of the grandfather.
    expect(slot(model, slotNodeId("partner", "second")).ofPersonId).toBe(
      "grandpa"
    );
  });

  test("the focus person's brothers and sisters are shown while editing", () => {
    const focusId = idByName(demo, "Renate Brandt");
    const options = { down: 2, focusId, up: 3 };
    const read = buildGraphModel(demo, options);
    const edited = buildGraphModel(demo, { ...options, editing: true });
    expect(names(read)).not.toContain("Klaus Brandt");
    expect(names(edited)).toContain("Klaus Brandt");
  });
});
