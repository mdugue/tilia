import { describe, expect, test } from "bun:test";

import { createTree, inYear, jdn } from "../../kinship/__tests__/fixture";
import { orderByKey } from "../order";

const childIds = (tree: ReturnType<ReturnType<typeof createTree>["build"]>) =>
  (tree.childrenByFamily.get("f") ?? []).map((child) => child.childId);

const key = (value: string) => (value.startsWith("-") ? null : Number(value));

const family = () =>
  createTree()
    .person("father", "M")
    .person("mother", "F")
    .person("a", "M")
    .person("b", "F")
    .person("c", "M")
    .person("d", "F")
    .family("f", ["father", "mother"]);

describe("life order", () => {
  test("dated entries by key, undated ones where they were", () => {
    expect(orderByKey(["3", "-x", "1", "2"], key)).toEqual([
      "1",
      "-x",
      "2",
      "3",
    ]);
    expect(orderByKey(["2a", "-x", "-y"], () => null)).toEqual([
      "2a",
      "-x",
      "-y",
    ]);
  });

  test("siblings stand in the order of their births", () => {
    const tree = family()
      .child("f", "a")
      .child("f", "b")
      .child("f", "c")
      .child("f", "d")
      .event({ date: jdn(1890, 5, 1), personId: "a", type: "birth" })
      .event({ date: jdn(1884, 9, 23), personId: "c", type: "birth" })
      .event({ date: jdn(1886, 1, 1), personId: "d", type: "baptism" })
      .build();
    // b has no date and keeps its place, the second one.
    expect(childIds(tree)).toEqual(["c", "b", "d", "a"]);
  });

  test("a date that leaves many years open decides nothing", () => {
    const tree = family()
      .child("f", "a")
      .child("f", "b")
      .event({
        date: { max: jdn(1899, 12, 31), min: jdn(1800, 1, 1) },
        personId: "a",
        type: "birth",
      })
      .event({ date: inYear(1820), personId: "b", type: "birth" })
      .build();
    expect(childIds(tree)).toEqual(["a", "b"]);
  });

  test("unions stand in the order of their marriages, else of their children", () => {
    const tree = createTree()
      .person("p", "M")
      .person("w1", "F")
      .person("w2", "F")
      .person("w3", "F")
      .person("k", "F")
      .family("late", ["p", "w1"])
      .family("none", ["p", "w2"])
      .family("early", ["p", "w3"])
      .child("none", "k")
      .event({ date: jdn(1920, 1, 1), familyId: "late", type: "marriage" })
      .event({ date: jdn(1900, 1, 1), familyId: "early", type: "marriage" })
      .event({ date: jdn(1910, 1, 1), personId: "k", type: "birth" })
      .build();
    expect(tree.familiesByPartner.get("p")).toEqual(["early", "none", "late"]);
  });
});
