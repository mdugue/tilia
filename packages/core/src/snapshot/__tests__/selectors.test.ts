import { expect, test } from "bun:test";

import { createTree } from "../../kinship/__tests__/fixture";
import type { ParentRelation } from "../../schema";
import { META_KEYS } from "../../store/meta-keys";
import {
  homePersonOf,
  isChildOfUnion,
  isTakenIn,
  personToShow,
} from "../selectors";

const childOf = (
  partners: string[],
  relation1: ParentRelation,
  relation2: ParentRelation
) => {
  const snapshot = createTree()
    .person("father", "M")
    .person("mother", "F")
    .person("child", "F")
    .family("f", partners)
    .child("f", "child", relation1, relation2)
    .build();
  const [link] = snapshot.childrenByFamily.get("f") ?? [];
  if (!link) {
    throw new Error("the fixture has no child");
  }
  return {
    own: isChildOfUnion(snapshot, link),
    takenIn: isTakenIn(snapshot, link),
  };
};

test("a child of the union is both partners' own, by birth or adoption", () => {
  const couple = ["father", "mother"];
  expect(childOf(couple, "biological", "biological").own).toBe(true);
  expect(childOf(couple, "adopted", "unknown").own).toBe(true);
  expect(childOf(couple, "biological", "step")).toEqual({
    own: false,
    takenIn: false,
  });
  expect(childOf(couple, "foster", "foster")).toEqual({
    own: false,
    takenIn: true,
  });
});

test("only the partners a family names decide about its child", () => {
  expect(childOf(["father"], "step", "biological").takenIn).toBe(true);
  expect(childOf(["father"], "biological", "step").own).toBe(true);
});

test("a home person who left the tree is none", () => {
  const snapshot = createTree().person("anna", "F").build();
  const withHome = (id: string) =>
    homePersonOf({
      ...snapshot,
      meta: new Map([[META_KEYS.homePersonId, id]]),
    });
  expect(withHome("anna")).toBe("anna");
  expect(withHome("gone")).toBeNull();
  expect(homePersonOf(snapshot)).toBeNull();
});

test("a view shows whom it wants, else the home person, else the first", () => {
  const tree = createTree().person("anna", "F").person("berta", "F").build();
  const [first] = tree.persons.keys();
  const home = {
    ...tree,
    meta: new Map([[META_KEYS.homePersonId, "berta"]]),
  };
  expect(personToShow(home, "gone", "anna")).toBe("anna");
  expect(personToShow(home, null, "gone")).toBe("berta");
  expect(personToShow(tree)).toBe(first ?? null);
  expect(personToShow(createTree().build(), "anna")).toBeNull();
});
