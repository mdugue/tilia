import { describe, expect, test } from "bun:test";

import { nearest } from "tree-utile/relate";
import { term } from "tree-utile/terms";
import { de } from "tree-utile/terms/de";

import { toCanonical } from "../../dates";
import type { HistoricalDate } from "../../dates";
import { isPlaceholderId, kinGraphOf, toKinData } from "../kin-data";
import { createTree } from "./fixture";
import type { TreeBuilder } from "./fixture";

const dated = (tree: TreeBuilder, date: HistoricalDate): TreeBuilder => {
  const event = tree.rows.events.at(-1);
  if (event) {
    event.dateValue = toCanonical(date);
  }
  return tree;
};

const termFor = (tree: TreeBuilder, fromId: string, toId: string): string => {
  const { index } = kinGraphOf(tree.build());
  const [best] = nearest(index, fromId, toId);
  return best ? term(best.path, de).text : "—";
};

describe("toKinData", () => {
  test("maps sex, parent relations and family types", () => {
    const tree = createTree()
      .person("father", "M")
      .person("mother", "F")
      .person("child", "X")
      .person("ward", "U")
      .family("f", ["father", "mother"], "civil_union")
      .child("f", "child", "adopted", "unknown")
      .child("f", "ward", "guardian", "foster");
    const data = toKinData(tree.build());
    expect(data.persons).toEqual([
      { gender: "male", id: "father" },
      { gender: "female", id: "mother" },
      { gender: "diverse", id: "child" },
      { gender: "unknown", id: "ward" },
    ]);
    expect(data.parentChild).toEqual([
      { child: "child", parent: "father", type: "adoptive" },
      { child: "child", parent: "mother", type: "unknown" },
      { child: "ward", parent: "father", type: "guardian" },
      { child: "ward", parent: "mother", type: "foster" },
    ]);
    expect(data.couples).toEqual([
      { id: "f", partners: ["father", "mother"], type: "civilUnion" },
    ]);
  });

  test("reads vital dates, death without a date and a divorce", () => {
    const tree = createTree()
      .person("a", "M")
      .person("b", "F", { isLiving: false })
      .family("f", ["a", "b"]);
    dated(tree.event({ personId: "a", type: "birth" }), {
      date: { calendar: "GREGORIAN", day: 14, month: 3, year: 1887 },
      kind: "point",
      qualifier: "EXACT",
    });
    dated(tree.event({ personId: "a", type: "death" }), {
      date: { calendar: "GREGORIAN", year: 1950 },
      kind: "point",
      qualifier: "ABOUT",
    });
    dated(tree.event({ familyId: "f", type: "marriage" }), {
      date: { calendar: "GREGORIAN", year: 1910 },
      kind: "before",
    });
    tree.event({ familyId: "f", type: "divorce" });
    const data = toKinData(tree.build());
    expect(data.persons).toEqual([
      {
        born: { on: { day: 14, month: 3, year: 1887 } },
        deceased: true,
        died: { approx: "about", on: { year: 1950 } },
        gender: "male",
        id: "a",
      },
      { deceased: true, gender: "female", id: "b" },
    ]);
    expect(data.couples).toEqual([
      {
        end: { reason: "divorce" },
        id: "f",
        partners: ["a", "b"],
        start: { before: { year: 1910 } },
        type: "marriage",
      },
    ]);
  });

  test("converts other calendars to Gregorian days", () => {
    const tree = createTree().person("a", "M");
    dated(tree.event({ personId: "a", type: "birth" }), {
      date: { calendar: "JULIAN", day: 1, month: 1, year: 1700 },
      kind: "point",
      qualifier: "EXACT",
    });
    expect(toKinData(tree.build()).persons[0]?.born).toEqual({
      on: { day: 11, month: 1, year: 1700 },
    });
  });

  test("a wedding day that does not exist still makes a couple", () => {
    const tree = createTree()
      .person("a", "M")
      .person("b", "F")
      .family("f", ["a", "b"], "marriage");
    dated(tree.event({ familyId: "f", type: "marriage" }), {
      date: { calendar: "GREGORIAN", day: 29, month: 2, year: 1900 },
      kind: "point",
      qualifier: "ABOUT",
    });
    expect(toKinData(tree.build()).couples[0]?.start).toEqual({
      approx: "about",
      on: { day: 1, month: 3, year: 1900 },
    });
    expect(kinGraphOf(tree.build()).issues).toEqual([]);
    expect(termFor(tree, "a", "b")).toBe("Ehefrau");
  });

  test("keeps the closest bond when a pair is linked in two families", () => {
    const tree = createTree()
      .person("parent", "F")
      .person("child", "M")
      .family("f1", ["parent"])
      .family("f2", ["parent"])
      .child("f1", "child", "step")
      .child("f2", "child", "adopted");
    expect(toKinData(tree.build()).parentChild).toEqual([
      { child: "child", parent: "parent", type: "adoptive" },
    ]);
    expect(kinGraphOf(tree.build()).issues).toEqual([]);
  });
});

describe("more parents than two", () => {
  test("a child of three biological parents is related to all of them", () => {
    const tree = createTree()
      .person("mother", "F")
      .person("one", "M")
      .person("other", "M")
      .person("child", "F")
      .person("grandfather", "M")
      .family("f1", ["one", "mother"])
      .family("f2", ["other", "mother"])
      .family("f3", ["grandfather"])
      .child("f1", "child")
      .child("f2", "child")
      .child("f3", "other");
    expect(kinGraphOf(tree.build()).issues).toEqual([]);
    expect(
      ["mother", "one", "other", "grandfather"].map((id) =>
        termFor(tree, "child", id)
      )
    ).toEqual(["Mutter", "Vater", "Vater", "Großvater"]);
  });

  test("a third adoptive parent does not take the first two away", () => {
    const tree = createTree().person("child", "F");
    for (const id of ["one", "two", "three"]) {
      tree
        .person(id, "M")
        .family(`f-${id}`, [id])
        .child(`f-${id}`, "child", "adopted");
    }
    expect(termFor(tree, "child", "one")).toBe("Adoptivvater");
    expect(termFor(tree, "child", "two")).toBe("Adoptivvater");
  });
});

describe("siblings without recorded parents", () => {
  const tree = createTree()
    .person("anna", "F")
    .person("bernd", "M")
    .person("carl", "M")
    .family("f", [])
    .child("f", "anna")
    .child("f", "bernd")
    .family("f-anna", ["anna"])
    .child("f-anna", "carl");

  test("get two placeholder parents and are full siblings", () => {
    const placeholders = toKinData(tree.build()).persons.filter(
      (person) => person.placeholder
    );
    expect(placeholders.map((person) => isPlaceholderId(person.id))).toEqual([
      true,
      true,
    ]);
    expect(isPlaceholderId("anna")).toBe(false);
    expect(termFor(tree, "anna", "bernd")).toBe("Bruder");
    expect(termFor(tree, "carl", "bernd")).toBe("Onkel");
  });

  test("a lone recorded parent needs no placeholder", () => {
    const lone = createTree()
      .person("mother", "F")
      .person("anna", "F")
      .person("bernd", "M")
      .family("f", ["mother"])
      .child("f", "anna")
      .child("f", "bernd");
    expect(toKinData(lone.build()).persons).toHaveLength(3);
    expect(termFor(lone, "anna", "bernd")).toBe("Bruder");
  });
});

describe("kinGraphOf", () => {
  test("builds the index once per snapshot", () => {
    const snapshot = createTree().person("a").build();
    expect(kinGraphOf(snapshot)).toBe(kinGraphOf(snapshot));
    expect(kinGraphOf(snapshot).index.has("a")).toBe(true);
  });
});
