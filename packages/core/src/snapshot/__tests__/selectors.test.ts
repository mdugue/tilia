import { expect, test } from "bun:test";

import { createTree, inYear, jdn } from "../../kinship/__tests__/fixture";
import type { ParentRelation } from "../../schema";
import { META_KEYS } from "../../store/meta-keys";
import { livingStatusOf } from "../living";
import {
  deathOf,
  hasGenderChange,
  homePersonOf,
  isChildOfUnion,
  isTakenIn,
  personToShow,
} from "../selectors";
import type { TreeSnapshot } from "../types";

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

test("somebody recorded as not dead did not die", () => {
  const tree = createTree()
    .person("anna", "F")
    .event({
      date: inYear(2020),
      id: "denied",
      isNegated: true,
      personId: "anna",
      type: "death",
    })
    .event({ isNegated: true, personId: "anna", type: "gender_change" });
  const alive = tree.build();
  expect(deathOf(alive, "anna")).toBeUndefined();
  expect(hasGenderChange(alive, "anna")).toBe(false);
  expect(livingStatusOf(alive, "anna")).toBe("unknown");
  // A real death beside it counts, though the other one came first.
  const dead = tree
    .event({ date: inYear(2024), id: "real", personId: "anna", type: "death" })
    .build();
  expect(deathOf(dead, "anna")?.id).toBe("real");
  expect(livingStatusOf(dead, "anna")).toBe("deceased");
});

/** Anna with her daughter Berta. */
const annaBorn = (date: string) =>
  createTree()
    .person("anna", "F")
    .person("berta", "F")
    .family("f", ["anna"])
    .child("f", "berta")
    .event({ date, personId: "anna", type: "birth" });

test("a birth after a year says nothing of how late it was", () => {
  const today = jdn(2026);
  const statusOf = (snapshot: TreeSnapshot, id = "anna") =>
    livingStatusOf(snapshot, id, today);

  expect(statusOf(annaBorn("nach 1890").build())).toBe("unknown");
  expect(statusOf(annaBorn("vor 1890").build())).toBe("presumed-deceased");
  expect(statusOf(annaBorn("nach 1950").build())).toBe("presumed-living");
  // Nor does it say anything of the children.
  expect(statusOf(annaBorn("nach 1890").build(), "berta")).toBe("unknown");

  const withChild = (year: number) =>
    annaBorn("nach 1890")
      .event({ date: inYear(year), personId: "berta", type: "birth" })
      .build();
  expect(statusOf(withChild(1925))).toBe("presumed-deceased");
  expect(statusOf(withChild(1975))).toBe("presumed-living");
});
